/* ───────── the bureau, tier III (16 December 2026) ─────────
   The owner: "lets add tier III buildings to the inteligence bureau, give me ideas for 2 choices for each building, each
   upgrade costs gold bars and materials", then "Build as proposed". docs/bureau-tier3.md has the whole design.
   A department at gold II can be refitted to tier III, once and for good, as one of two lines, and five more blocks follow
   (grey III to gold III), as at the outfitters. Every price carries gold bars: BU3_REFIT_GOLD for the refit and BU3_GOLD
   for the blocks (13 a department, 78 for all six). In materials the refit costs BU3_REFIT_MUL times the department's base
   and takes BU3_REFIT_H hours; each block costs BU3_UG times its tier I block and takes BU3_UH times as long (the dearest
   are more than a bare stockpile of 400 holds: they need a Warehouse). Tier III needs a Secret Police Headquarters
   (BU3_REQ). Purple III and gold III are a land credit each (buCredits), 36 from the bureau in all. With all six
   departments refitted, the bureau can open the Station Chief's office (BU3_CHIEF: one job, gold on its price too).
   Record: n.bl3 {department: line}, n.bu3 {department: blocks 1-5, chief: 1}; the training job n.buw carries x 3 and g,
   the bars paid (u 0 and ln for the refit, k chief and u 1 for the office), n.bul likewise. n.bch {i, g, t}: the agent
   appointed chief, and when. n.agd [{i, g, by, nm, sp, x, u, t}]: defectors working for the nation (Defectors' Desk), in
   roster slots 10 and 11, which no recruit reaches. Operations carry im (Diplomatic Immunity: the agent came straight
   home), au (Gilders: a gold bar skimmed) and fr (Front Companies: the day's free operation). The record is shared, so a
   foreign service reads its target's Cipher Room, Field Network and Diplomatic Immunity from it. Honorary Consuls raise
   what the Assembly's server lets a sway take (functions/civic.js swayBureau). The hooks in the Bureau's own part
   (buT3Row and the rest) are filled in here. */
const BU3_GOLD=[1,1,2,2,3],BU3_REFIT_GOLD=4,BU3_UG=6,BU3_UH=2,BU3_REFIT_MUL=10,BU3_REFIT_H=18,BU3_REQ={k:['secpol']};
const BU3_CHIEF={n:'Station Chief',gold:30,cost:{goods:300,food:150},h:24,b:4,re:7*DAY};
const BU3_AGD=[10,11],BU3_AGD_MS=7*DAY,BU3_TAP_MS=12*3600e3,BU3_TAP_OPS=4*DAY;
const BU3={
  safe:{n:'Sleeper Network',lines:{
    sleep:{n:'Sleeper Cells',s:'The wait between covert operations is 15 minutes shorter for each block. At gold III a second operation can wait ready.'},
    front:{n:'Front Companies',s:'Covert operations cost 8% less in materials for each block. At gold III one operation a day costs no materials at all.'}}},
  school:{n:'Spy College',lines:{
    legend:{n:'Legends',s:'Agents climb past level 5: grey III opens level 6 and purple III level 7, each worth 2 more on the roll. Green, blue and gold III add 1 experience a mission each.'},
    cross:{n:'Cross-Training',s:'An agent outside its specialty gets +1 on the roll for each block, towards the specialist’s +6. At gold III every agent gets the full +6.'}}},
  forge:{n:'Shadow Mint',lines:{
    gild:{n:'Gilders',s:'A counterfeiting operation that succeeds unseen brings home a gold bar on a 6% chance for each block, 40% at gold III.'},
    plan:{n:'Plan Room',s:'Stolen blueprints stay usable 1 day longer for each block, 12 days at gold III. At gold III each plan is good for two buildings.'}}},
  listen:{n:'Signals Directorate',lines:{
    cipher:{n:'Cipher Room',s:'Foreign agents gathering intelligence on you are 3 less likely to succeed for each block. Blue III and gold III each let you classify one more topic.'},
    tap:{n:'Wiretaps',s:'After a successful gather, your file on that nation stays live for 12 hours for each block. At gold III it also lists the operations they ran in the last 4 days.'}}},
  recruit:{n:'Personnel Directorate',lines:{
    field:{n:'Field Network',s:'One more agent at blue III and another at gold III. Grey, green and purple III each make every agent on home duty 1 better at defence, up to three agents.'},
    defect:{n:'Defectors’ Desk',s:'Turning a captured agent is 4 likelier for each block. At gold III a turned agent also works for you for 7 days, at its own level.'}}},
  cover:{n:'Consular Service',lines:{
    consul:{n:'Honorary Consuls',s:'+2 on swaying an Assembly vote for each block. At gold III your agents lean on three computer nations instead of two.'},
    immune:{n:'Diplomatic Immunity',s:'An exposed agent comes straight home instead of being held, on a 10% chance for each block. At gold III your agents can no longer be turned.'}}}
};
const BU3_KEYS=Object.keys(BU3);

/* ── the record ── */
/* the line a department was refitted as at tier III ('' for none), counting a refit whose time is up before the save */
function bu3Line(n,k,now){
  if(!n||typeof n!=='object'||!BU3[k])return '';const w=n.buw;
  if(w&&w.k===k&&w.x===3&&!w.u&&typeof w.ln==='string'&&Object.hasOwn(BU3[k].lines,w.ln)&&w.d<=(now||Date.now()))return w.ln;
  const l=n.bl3&&n.bl3[k];return typeof l==='string'&&Object.hasOwn(BU3[k].lines,l)?l:'';
}
/* tier III blocks fitted, 0 to 5; for the Station Chief's office (k chief), 0 or 1 */
function bu3Lv(n,k,now){
  if(!n||typeof n!=='object')return 0;const w=n.buw,due=!!(w&&w.k===k&&w.x===3&&w.u>0&&w.d<=(now||Date.now()));
  if(k==='chief')return (n.bu3&&n.bu3.chief)>=1||due?1:0;
  if(!bu3Line(n,k,now))return 0;let b=(n.bu3&&n.bu3[k])|0;if(due)b=Math.max(b,w.u|0);return clamp(b,0,5);
}
/* the blocks of one tier III line: 0 when the department was refitted as the other, or not at all */
function bb3(n,k,ln){return n&&typeof n==='object'&&(n.bl3||n.buw&&n.buw.x===3)?(bu3Line(n,k)===ln?bu3Lv(n,k):0):0;}
function bu3All(n,now){return BU3_KEYS.reduce((a,k)=>a+bu3Lv(n,k,now),0);}
/* a tier III job's materials, gold bars and hours: i a block (0-4), or -1 for the refit; the office is k chief */
function bu3Cost(k,i){
  if(k==='chief')return Object.assign({},BU3_CHIEF.cost);const U=BU[k],o={};if(!U)return o;
  if(i<0){for(const r in U.base)o[r]=Math.max(1,Math.round(U.base[r]*BU3_REFIT_MUL));return o;}
  const c=buCost(k,i);for(const r in c)o[r]=c[r]*BU3_UG;return o;
}
function bu3Gold(k,i){return k==='chief'?BU3_CHIEF.gold:i<0?BU3_REFIT_GOLD:BU3_GOLD[i]||0;}
function bu3Hours(k,i){return k==='chief'?BU3_CHIEF.h:i<0?BU3_REFIT_H:XU_H[i]*BU3_UH;}
function bu3JobI(w){return w.k==='chief'?0:w.u>0?w.u-1:-1;}
function bu3JobCost(w){return bu3Cost(w.k,bu3JobI(w));}
function bu3JobGold(w){return w&&w.x===3&&(BU3[w.k]||w.k==='chief')?bu3Gold(w.k,bu3JobI(w)):0;}
/* the bars a job in training was paid with, never more than its price */
function bu3PaidGold(w){const g=Number(w&&w.g);return Number.isFinite(g)&&g>0?Math.min(Math.round(g),bu3JobGold(w)):0;}
/* a department's name at tier II: its line's, or its own */
function bu3Was(n,k){const l=n?buLine(n,k):'';return l&&BU2[k]?BU2[k].lines[l].n:BU[k].n;}
/* a job in words: "the refit of Bolt-holes as Sleeper Cells", "Sleeper Cells, purple III", "the Station Chief’s office" */
function bu3JobName(w,n){
  if(w.k==='chief')return 'the Station Chief’s office';const T=BU3[w.k];if(!T)return 'a department';
  if(!w.u){const L=T.lines[w.ln];return `the refit of ${bu3Was(n,w.k)}${L?' as '+L.n:''}`;}
  const ln=n?bu3Line(n,w.k):'',L=ln&&T.lines[ln];return `${L?L.n:T.n}, ${XU_COL[w.u-1]} III`;
}
/* a finished tier III job written into the record (buSettle, which deletes the job) */
function bu3Settle(n,w,now){
  const k=w.k;
  if(k==='chief'){n.bu3=Object.assign({},n.bu3||{},{chief:1});n.bul={k,u:1,t:w.d,x:3};return;}
  if(!BU3[k])return;
  if(!w.u){if(Object.hasOwn(BU3[k].lines,w.ln)){n.bl3=Object.assign({},n.bl3||{},{[k]:w.ln});n.bul={k,u:0,t:w.d,x:3,ln:w.ln};}}
  else if(bu3Line(n,k,now)){n.bu3=Object.assign({},n.bu3||{});n.bu3[k]=Math.max(n.bu3[k]|0,clamp(w.u|0,1,5));n.bul={k,u:n.bu3[k],t:w.d,x:3};}
}
/* a tier III job as the save reads it back (the Bureau's NORM hook has checked its k and times) */
function bu3NormJob(w){
  const ch=w.k==='chief';
  if(ch){if(w.u!==1)return null;}
  else if(!BU3[w.k]||!Number.isInteger(w.u)||w.u<0||w.u>5||!w.u&&!Object.hasOwn(BU3[w.k].lines,w.ln))return null;
  const o={k:w.k,u:w.u,s:w.s,d:w.d,x:3};if(!ch&&!w.u)o.ln=w.ln;
  const p=paidClean(w.p,bu3JobCost(o));if(p)o.p=p;const g=bu3PaidGold({...o,g:w.g});if(g)o.g=g;return o;
}
/* the lines and blocks, the office, the chief and the defectors, as the save reads them back */
buT3Norm=(f=>function(n,d){f.apply(this,arguments);if(!d)return;
  const o={},b={};
  if(d.bl3&&typeof d.bl3==='object'&&!Array.isArray(d.bl3))for(const k of BU3_KEYS){const ln=d.bl3[k];if(typeof ln!=='string'||!Object.hasOwn(BU3[k].lines,ln))continue;o[k]=ln;const v=d.bu3&&d.bu3[k];if(Number.isInteger(v)&&v>0)b[k]=Math.min(v,5);}
  if(d.bu3&&typeof d.bu3==='object'&&d.bu3.chief===1)b.chief=1;
  if(Object.keys(o).length)n.bl3=o;if(Object.keys(b).length)n.bu3=b;
  const c=d.bch;if(c&&typeof c==='object'&&Number.isInteger(c.i)&&c.i>=0&&c.i<BU3_AGD[0]&&Number.isFinite(c.t))n.bch={i:c.i,g:Number.isInteger(c.g)&&c.g>0?Math.min(c.g,9999):0,t:c.t};
  if(Array.isArray(d.agd)){const out=[];
    for(const a of d.agd.slice(0,4)){if(!a||!BU3_AGD.includes(a.i)||out.some(x=>x.i===a.i)||typeof a.by!=='string'||!a.by||a.by.length>60||!AG_NAMES.includes(a.nm)||!AG_SPK.includes(a.sp)||!Number.isFinite(a.u)||!Number.isFinite(a.t)||a.u<=a.t||a.u-a.t>BU3_AGD_MS+6e4)continue;
      out.push({i:a.i,g:Number.isInteger(a.g)&&a.g>0?Math.min(a.g,9999):1,by:a.by,nm:a.nm,sp:a.sp,x:Number.isInteger(a.x)&&a.x>0?Math.min(a.x,999):0,u:a.u,t:a.t});}
    if(out.length)n.agd=out;}
})(buT3Norm);

/* ── words ── */
/* what tier III block i of a line adds */
function bu3LvText(k,ln,i){
  const b=i+1;
  switch(ln){
    case 'sleep':return `the next operation ${15*b} minutes sooner${b>=5?', and a second can wait ready':''}`;
    case 'front':return `operations ${8*b}% cheaper in materials${b>=5?', and one a day with no materials at all':''}`;
    case 'legend':return ['agents can reach level 6','+1 experience a mission','+1 more experience a mission','agents can reach level 7','+1 more experience a mission'][i]||'';
    case 'cross':return b>=5?'every agent gets the full +6 outside its specialty':`+${b} for an agent outside its specialty`;
    case 'gild':return `a ${b>=5?40:6*b}% chance of a gold bar from counterfeiting that succeeds unseen`;
    case 'plan':return `stolen plans usable for ${7+b} days${b>=5?', and each good for two buildings':''}`;
    case 'cipher':return `foreign agents gathering intelligence on you ${3*b} less likely to succeed${b===3||b===5?', and one more topic you may classify':''}`;
    case 'tap':return `files live for ${12*b} hours after a gather${b>=5?', with the operations they ran':''}`;
    case 'field':return ['agents on home duty 1 better at defence','agents on home duty 2 better at defence','+1 agent','agents on home duty 3 better at defence','+1 more agent'][i]||'';
    case 'defect':return `turning a captured agent ${4*b} likelier${b>=5?', and a turned agent works for you for 7 days':''}`;
    case 'consul':return `+${2*b} on swaying a vote${b>=5?', and a third computer nation':''}`;
    case 'immune':return `a ${10*b}% chance an exposed agent comes straight home${b>=5?', and your agents cannot be turned':''}`;
  }
  return '';
}
/* what a line does with b blocks */
function bu3NowText(k,ln,b){
  if(!b)return 'No tier III blocks yet.';
  if(ln==='legend'){const x=(b>=2)+(b>=3)+(b>=5);return `Agents can reach level ${5+(b>=1)+(b>=4)}${x?`, +${x} experience a mission`:''}.`;}
  if(ln==='field'){const d=(b>=1)+(b>=2)+(b>=4),a=(b>=3)+(b>=5);return `Agents on home duty ${d} better at defence${a?`, +${a} ${a===1?'agent':'agents'}`:''}.`;}
  if(ln==='cipher'){const t=(b>=3)+(b>=5);return `Foreign agents gathering intelligence on you ${3*b} less likely to succeed${t?`; ${t} more ${t===1?'topic':'topics'} you may classify`:''}.`;}
  return cap1(bu3LvText(k,ln,b-1))+'.';
}
/* the bell's words for a finished tier III job, with the land credit a purple or gold block brings */
function bu3DoneText(n,w){
  if(w.k==='chief')return 'The bureau has opened the Station Chief’s office. Appoint a chief on an agent’s card.';
  const T=BU3[w.k];if(!T)return 'The bureau has finished its work.';
  const ln=w.ln||bu3Line(n,w.k),L=T.lines[ln];if(!L)return `The bureau has finished work on ${BU[w.k].n}.`;
  if(!w.u)return `The bureau has refitted ${bu3Was(n,w.k)} as ${L.n}. Its five tier III blocks can begin.`;
  return `The bureau has finished ${L.n}, ${XU_COL[w.u-1]} III: ${bu3LvText(w.k,ln,w.u-1)}.${w.u>=4?' And a land credit for the map.':''}`;
}

/* ── training ── */
/* why a department's next tier III job (the refit, or its next block), or the office, cannot start now, or '' */
function bu3Why(n,k,now){
  now=now||Date.now();
  if(k==='chief'){if(bu3Lv(n,'chief',now))return 'The Station Chief’s office is open.';const left=BU3_KEYS.filter(q=>!bu3Line(n,q,now)).length;if(left)return `Refit every department to tier III first: ${left} still to go.`;}
  else{if(!BU3[k])return 'This department has no tier III.';if(!buLine(n,k,now)||bu2Lv(n,k,now)<5)return 'Fit all five tier II blocks first.';
    if(bu3Line(n,k,now)&&bu3Lv(n,k,now)>=5)return 'Every block is fitted, tier III too.';}
  const w=n.buw&&n.buw.d>now?n.buw:null;if(w)return w.k===k?'This one is in training.':`The bureau is busy with ${buJobName(w,n)} for ${fmtDur(w.d-now)}.`;
  if(!xuHave(n,BU3_REQ,now))return `Tier III needs ${xuReqText(BU3_REQ)} in one of your cities.`;
  const i=k==='chief'?0:bu3Line(n,k,now)?bu3Lv(n,k,now):-1,c=bu3Cost(k,i),cap=stockCap(n,now),big=RES.filter(r=>(c[r]||0)>cap);
  if(big.length)return `This takes ${list(big.map(r=>c[r]+' '+resName(r)))}, more than your stockpile holds (${cap}). A Warehouse in one of your cities holds more.`;
  const miss=lacking(c,stockNow(n,now)),g=bu3Gold(k,i),gm=xu3GoldShort(n,g,now);
  if(miss.length||gm)return `You need ${list(miss.concat(gm?[`${gm} gold ${gm===1?'bar':'bars'}`]:[]))} more.`;
  return '';
}
/* the refit as a line (ln), the next tier III block (no ln), or the office (k chief) */
function bu3Start(k,ln){
  const n0=S.nation,now=Date.now();if(!n0||!(BU3[k]||k==='chief'))return;
  const cur=k==='chief'?'':bu3Line(n0,k,now);if(k!=='chief'&&(ln?(cur||!Object.hasOwn(BU3[k].lines,ln)):!cur))return;
  const why=bu3Why(n0,k,now);if(why){toast(why);return;}
  const n=clone(n0),i=k==='chief'?0:ln?-1:bu3Lv(n0,k,now),cost=bu3Cost(k,i),g=bu3Gold(k,i),h=bu3Hours(k,i),st=stockNow(n0,now);
  buSettle(n,now);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  if(g>0)rareAdd(n,'gold',-g);
  n.buw={k,u:k==='chief'?1:ln?0:i+1,s:now,d:now+regMs(h*3600e3),p:cost,x:3,g};if(ln)n.buw.ln=ln;S.ibPick3=null;commit(n);render();
  const ready=` Ready in ${fmtDur(h*3600e3)}.`,paid=` It took ${g} gold ${g===1?'bar':'bars'}.`;
  toast(k==='chief'?`The bureau has started on the Station Chief’s office.${paid}${ready}`:ln?`The bureau has started refitting ${bu3Was(n0,k)} as ${BU3[k].lines[ln].n}, tier III.${paid}${ready}`:`The bureau has started on ${BU3[k].lines[cur].n}, ${XU_COL[i]} III.${paid}${ready}`);
}

/* ── the Station Chief: one agent, chosen, +4 on every operation it runs; the post changes hands once a week ── */
/* the chief: the agent appointed, while the office is open and that agent still serves (same slot, same generation) */
function bu3Chief(n,now){const c=n&&n.bch;if(!c||!bu3Lv(n,'chief',now))return null;return agRoster(n).find(a=>a.i===c.i&&(a.g|0)===(c.g|0)&&!a.df)||null;}
function bu3ChiefAt(n){const c=n&&n.bch;return c&&Number.isFinite(c.t)?c.t+BU3_CHIEF.re:0;}
function bu3IsChief(n,a){const c=n&&n.bch;return !!(a&&c&&!a.df&&a.i===c.i&&(a.g|0)===(c.g|0)&&bu3Lv(n,'chief'));}
function bu3Appoint(i){
  const n0=S.nation,now=Date.now();if(!n0||!bu3Lv(n0,'chief',now))return;const a=agRoster(n0).find(a=>a.i===i);if(!a)return;
  if(a.df){toast(`${a.nm} is a defector, and cannot be Station Chief.`);return;}
  const c=bu3Chief(n0,now);if(c&&c.i===a.i)return;
  if(c&&bu3ChiefAt(n0)>now){toast(`${c.nm} stays Station Chief until ${fmtDate(bu3ChiefAt(n0))} at least: the post changes hands once a week.`);return;}
  const n=clone(n0);n.bch={i:a.i,g:a.g|0,t:now};commit(n);render();
  toast(`${a.nm} is your Station Chief: +${BU3_CHIEF.b} on every operation ${a.nm} runs.`);
}

/* ── defectors (Defectors' Desk at gold III): a turned agent works for the captor for BU3_AGD_MS, in slot 10 or 11 ── */
function bu3Defectors(n,now){return n&&Array.isArray(n.agd)?n.agd.filter(d=>d&&BU3_AGD.includes(d.i)&&d.u>now&&d.t<=now+6e4):[];}
function bu3Agd(n,i,g){return n&&Array.isArray(n.agd)?n.agd.find(d=>d&&d.i===i&&(g==null||(d.g|0)===(g|0)))||null:null;}
agRoster=(f=>function(n){const R=f.apply(this,arguments);try{
  const D=bu3Defectors(n,Date.now());if(!D.length)return R;const by=new Map();
  for(const a of Array.isArray(n.ag)?n.ag:[])if(a&&Number.isInteger(a.i))by.set(a.i,a);
  for(const d of D){const s=by.get(d.i),ok=!!s&&(s.g|0)===d.g;
    const a={i:d.i,g:d.g,x:Math.max(ok&&Number.isInteger(s.x)?s.x:0,d.x),r:ok&&Number.isFinite(s.r)?s.r:0,h:ok&&s.h===1?1:0,l:0,df:1,du:d.u,dby:d.by};
    a.nm=d.nm;a.sp=d.sp;a.lv=agLv(a.x,n);R.push(a);}
}catch(e){}return R;})(agRoster);
/* a defector's codename and specialty are its own, wherever its slot is read (a captor naming it, too) */
agNameAt=(f=>function(n,i,g){if(i>=BU3_AGD[0]){const d=bu3Agd(n,i,g);if(d)return d.nm;}return f.apply(this,arguments);})(agNameAt);
agSpAt=(f=>function(n,i,g){if(i>=BU3_AGD[0]){const d=bu3Agd(n,i,g);if(d)return d.sp;}return f.apply(this,arguments);})(agSpAt);
/* Defectors' Desk: turning is likelier, and at gold III the turned agent joins the roster (the slot free longest, or the
   one whose defector leaves soonest) */
ibTurnChance=(f=>function(n){const c=f.apply(this,arguments),b=bb3(n,'recruit','defect');return b?Math.min(90,c+4*b):c;})(ibTurnChance);
ibTurnExtra=(f=>function(n,e,now){let s=f.apply(this,arguments);try{
  if(bb3(n,'recruit','defect')<5)return s;
  const L=ibRec(e.by),ai=e.op.ai|0,ag=e.op.ag|0;if(!L)return s;
  const a=agRoster(L).find(a=>a.i===ai&&(a.g|0)===ag),nm=agNameAt(L,ai,ag),sp=agSpAt(L,ai,ag);if(!AG_NAMES.includes(nm)||!AG_SPK.includes(sp))return s;
  const D=Array.isArray(n.agd)?n.agd.slice():[],live=bu3Defectors(n,now);
  let slot=BU3_AGD.find(i=>!live.some(d=>d.i===i));if(slot==null)slot=live.slice().sort((p,q)=>p.u-q.u)[0].i;
  const old=D.find(d=>d.i===slot),keep=D.filter(d=>d.i!==slot);
  keep.push({i:slot,g:(old?old.g|0:0)+1,by:e.by,nm,sp,x:Math.min(a?a.x|0:0,999),u:now+BU3_AGD_MS,t:now});n.agd=keep.sort((p,q)=>p.i-q.i);
  if(Array.isArray(n.ag)){n.ag=n.ag.filter(x=>x&&x.i!==slot);if(!n.ag.length)delete n.ag;}
  s+=` ${nm} also works for you for seven days: you will find ${nm} on your roster.`;
}catch(err){}return s;})(ibTurnExtra);
/* Diplomatic Immunity at gold III: that service's agents cannot be turned */
ibUnturnable=(f=>function(by){if(f.apply(this,arguments))return true;return bb3(ibRec(by),'cover','immune')>=5;})(ibUnturnable);

/* ── the effects ── */
/* Sleeper Cells: a shorter wait, and at gold III a second operation banked (a bucket of two, refilled one a wait) */
buGap=(f=>function(n){const b=bb3(n,'safe','sleep');return f.apply(this,arguments)-15*60000*b;})(buGap);
function bu3Bank(n,now){
  const gap=buGap(n),T=((n&&n.cov)||[]).map(o=>o&&o.t).filter(t=>Number.isFinite(t)&&t<=now+6e4).sort((a,b)=>a-b);if(!T.length)return {tok:2,prev:0,gap};
  let tok=2,prev=T[0];for(const t of T){tok=Math.min(2,tok+(t-prev)/gap);tok=Math.max(0,tok-1);prev=t;}
  return {tok:Math.min(2,tok+Math.max(0,now-prev)/gap),prev,gap,left:tok};
}
cvNextAt=(f=>function(n,now){if(bb3(n,'safe','sleep')<5)return f.apply(this,arguments);
  const B=bu3Bank(n,now||Date.now());if(B.tok>=1)return 0;return B.prev+(1-B.left)*B.gap;})(cvNextAt);
cvReadyWords=(f=>function(n,now){if(bb3(n,'safe','sleep')>=5&&bu3Bank(n,now).tok>=2)return 'ready, and a second waiting';return f.apply(this,arguments);})(cvReadyWords);
/* Front Companies: cheaper operations, and at gold III one a day free (marked fr) */
function bu3FreeOp(n,now){return bb3(n,'safe','front')>=5&&!((n&&n.cov)||[]).some(o=>o&&o.fr===1&&now-o.t<DAY&&o.t<=now+6e4);}
cvOpCost=(f=>function(k,rv){const c=f.apply(this,arguments);try{const n=S.nation,b=bb3(n,'safe','front');if(!b)return c;
  if(bu3FreeOp(n,Date.now()))return {};const o={};for(const r in c)o[r]=Math.max(1,Math.round(c[r]*(1-0.08*b)));return o;}catch(e){return c;}})(cvOpCost);
cvFreeWords=(f=>function(){return bu3FreeOp(S.nation,Date.now())?'No materials: your front companies pay today':f.apply(this,arguments);})(cvFreeWords);
/* what a launched operation adds: the free one marked, a gilders' bar, an agent sent home under immunity */
cvOpExtra=(f=>function(n,n0,op,R,x,now,nm){let s=f.apply(this,arguments);try{
  if(bu3FreeOp(n0,now))op.fr=1;
  if(op.k==='c'&&R.ok&&!R.ex){const b=bb3(n0,'forge','gild');if(b&&hash(op.id+':gild')%100<(b>=5?40:6*b)){op.au=1;rareAdd(n,'gold',1);s+=' Your gilders skimmed a gold bar.';}}
  if(R.ex){const b=bb3(n0,'cover','immune');if(b&&hash(op.id+':imm')%100<10*b){op.im=1;s+=` ${nm} claimed diplomatic immunity and is on the next train home.`;}}
}catch(e){}return s;})(cvOpExtra);
/* Legends: two more levels, and more experience a mission */
agTopLv=(f=>function(n){const b=n&&typeof n==='object'?bb3(n,'school','legend'):0;return f.apply(this,arguments)+(b>=1?1:0)+(b>=4?1:0);})(agTopLv);
agXpPlus=(f=>function(n){const b=bb3(n,'school','legend');return f.apply(this,arguments)+(b>=2?1:0)+(b>=3?1:0)+(b>=5?1:0);})(agXpPlus);
/* Field Network: more agents, and better home duty (grey, green and purple III, 1 each) */
buRecruits=(f=>function(n){const b=bb3(n,'recruit','field');return f.apply(this,arguments)+(b>=3?1:0)+(b>=5?1:0);})(buRecruits);
function bu3FieldDef(n){const b=bb3(n,'recruit','field');return (b>=1?1:0)+(b>=2?1:0)+(b>=4?1:0);}
/* Cross-Training, the Station Chief, and the target's Cipher Room and Field Network; both chances worked out again */
cvOdds=(f=>function(me,x,k,rv,o){const r=f.apply(this,arguments);try{
  if(!r||!Array.isArray(r.ps)||!Array.isArray(r.px))return r;const ag=o&&o.ag,t=x&&x.n;let ch=false;
  const add=(a,l,v)=>{v=Math.round(v);if(v){a.push([l,v]);ch=true;}};
  if(ag&&!agFits(ag,k)){const b=bb3(me,'school','cross');if(b)add(r.ps,'cross-training',b>=5?6:b);}
  if(ag&&bu3IsChief(me,ag))add(r.ps,`${ag.nm}, your station chief`,BU3_CHIEF.b);
  if(t&&!x.npc){
    if(k==='g'){const b=bb3(t,'listen','cipher');if(b)add(r.ps,'their cipher room',-3*b);}
    const fd=bu3FieldDef(t);if(fd){const h=Math.min(3,agRoster(t).filter(g=>g.h).length);if(h){add(r.ps,'their field network',-fd*h);add(r.px,'their field network',fd*h);}}
  }
  if(ch){const K=CV_KINDS[k]||CV_KINDS.s;let p=K.base,xp=30+K.xb;for(const a of r.ps)p+=a[1];for(const a of r.px)xp+=a[1];r.p=clamp(p,10,90);r.x=clamp(xp,5,80);}
}catch(e){}return r;})(cvOdds);
/* a sway: Cross-Training inside the old cap of 14, Honorary Consuls and the Station Chief above it (the Assembly's server
   allows them: functions/civic.js swayExtra) */
cvSwayOdds=(f=>function(n,a){const r=f.apply(this,arguments);try{
  const cr=bb3(n,'school','cross'),raw=a?2*(a.lv-1)+(agFits(a,'v')?6:cr>=5?6:cr):0;
  const b=Math.min(14,raw)+2*bb3(n,'cover','consul')+(a&&bu3IsChief(n,a)?BU3_CHIEF.b:0);
  if(b!==r.b)return Object.assign({},r,{b,p:45+b});
}catch(e){}return r;})(cvSwayOdds);
/* Plan Room: longer, and at gold III twice */
cvBpMs=(f=>function(n){return f.apply(this,arguments)+DAY*bb3(n,'forge','plan');})(cvBpMs);
cvBpUses=(f=>function(n){return bb3(n,'forge','plan')>=5?2:f.apply(this,arguments);})(cvBpUses);
/* Cipher Room: more topics to classify */
clsMax=(f=>function(n){const b=bb3(n,'listen','cipher');return f.apply(this,arguments)+(b>=3?1:0)+(b>=5?1:0);})(clsMax);
/* Wiretaps: the last successful gather on id within the line's hours, or null */
function bu3TapOp(n,id,now,b){let best=null;for(const o of (n&&n.cov)||[])if(o&&o.k==='g'&&o.tg===id&&o.rg===REG.id&&o.t<=now&&now-o.t<b*BU3_TAP_MS&&(!best||o.t>best.t)&&cvRoll(o).ok)best=o;return best;}
/* a wiretapped file is read live: a fresh gather onto a copy of the record, never saved */
ibFileDetail=(f=>function(n,id,now){now=now||Date.now();try{
  const b=bb3(n,'listen','tap'),x=b?findNation(id):null,g=x&&!x.me?bu3TapOp(n,id,now,b):null;
  if(g){const s={ifl:{[id]:ibFile(n,id)}};ibGather(s,x,now);const n2=Object.assign({},n,{ifl:Object.assign({},n.ifl||{},{[id]:s.ifl[id]})}),until=g.t+b*BU3_TAP_MS;
    let h=f.call(this,n2,id,now);
    const tap=`<p class="hint bu3-tap">Wiretaps: this file is live until ${esc(fmtTime(until))}${esc(dayTail(until,now))}.</p>`;
    let ops='';if(b>=5){const L=x.npc?[]:((x.n.cov)||[]).filter(o=>o&&o.rg===REG.id&&o.t<=now&&now-o.t<BU3_TAP_OPS).slice(0,8),me=myId();
      ops=`<div class="ib-fs"><h3 class="lbl-h">Their operations, the last 4 days</h3>${L.length?`<ul class="ib-bl">${L.map(o=>{const R=cvRoll(o);return `<li><b>${esc(cvNameOfK(o.k))}</b> against ${esc(o.tg===me?'you':o.tn||'a nation')}, ${esc(rel(o.t))}: ${R.ok?'a success':'it failed'}${R.ex?', and exposed':''}</li>`;}).join('')}</ul>`:`<p>${x.npc?'Computer nations run no covert operations.':'None.'}</p>`}</div>`;}
    h=h.replace('<div class="ib-fs">',tap+'$&');if(ops)h=h.replace('<div class="ib-fs"><h3 class="lbl-h">Between you',ops+'$&');return h;}
}catch(e){}return f.apply(this,arguments);})(ibFileDetail);
/* Your defences: the Cipher Room and the Field Network */
buT3Def=(f=>function(n,now){const o=f.apply(this,arguments).slice();
  const c=bb3(n,'listen','cipher');if(c)o.push(['Cipher Room',`−${3*c} success on gathering intelligence`]);
  const d=bu3FieldDef(n),h=Math.min(3,agRoster(n).filter(a=>a.h).length);if(d&&h)o.push(['Field Network',`−${d*h} success, +${d*h} exposure`]);
  return o;})(buT3Def);

/* ── on the page ── */
const bu3ReqNeed=(n,now)=>{const h=xuHave(n,BU3_REQ,now);return h?`<span class="xu-need ok">Needs ${esc(xuReqText(BU3_REQ))}: ${esc(cityLabel(n,h.c))} has one</span>`:`<span class="xu-need no">Needs ${esc(xuReqText(BU3_REQ))}. ${dlReqBtn(n,BU3_REQ)}</span>`;};
/* a department at gold II: its tier III refit and lines, then the line's five blocks */
buT3Row=(f=>function(n,k,now,w,ic){
  const T3=BU3[k],ln=buLine(n,k,now),LN2=ln&&BU2[k]?BU2[k].lines[ln]:null;if(!T3||!LN2)return f.apply(this,arguments);
  const wip=w&&w.k===k&&w.x===3,l3=bu3Line(n,k,now),b3=l3?bu3Lv(n,k,now):0,refit=wip&&!w.u,L3=l3?T3.lines[l3]:null,why=bu3Why(n,k,now),short=/^You need/.test(why),big=/stockpile holds/.test(why),L=buLv(n,k,now);
  const blocks=l3?Array.from({length:5},(_,i)=>`<i class="ugb-${XU_COL[i]}${i<b3?' on':wip&&w.u===i+1?' wip':''}"></i>`).join(''):Array.from({length:5},(_,i)=>`<i class="ugb-${XU_COL[i]} on"></i>`).join('');
  const head=`<div class="xu-t"><b>${esc(L3?L3.n:LN2.n)} <span class="tier-b${L3?' tier-b3':''}" role="img" aria-label="Tier ${L3?'III':'II'}" title="${L3?`Tier III: ${esc(LN2.n)} refitted as ${esc(L3.n)}`:`Tier II: ${esc(BU[k].n)} refitted as ${esc(LN2.n)}`}">${L3?'III':'II'}</span></b><span class="ugb xu-blk" role="img" aria-label="${L3?`${b3} of 5 tier III blocks`:'5 of 5 tier II blocks'}">${blocks}</span></div>`;
  const now1=`<p class="xu-now">${esc(buNowText(n,k,L))} ${esc(bu2NowText(k,ln,5))}${L3&&b3?' '+esc(bu3NowText(k,l3,b3)):''}</p>`;
  const shortH=(c,g)=>short?dlShortHTML(c,stockNow(n,now))+xu3GoldShortHTML(n,g,now):big?`<span class="ux-short">${esc(why)}</span>`:'';
  let body='';
  if(refit){const RL=T3.lines[w.ln];body=`<p class="xu-next">Refitting as ${esc(RL?RL.n:T3.n)}, tier III.</p><div class="xu-f"><span class="xu-need ok">${esc(T3.n)}: its five blocks start when the refit is done</span><span class="xp-pill sm">In training</span></div>`;}
  else if(!L3){const pk=S.ibPick3===k,c=bu3Cost(k,-1),g=bu3Gold(k,-1),soft=why&&!short;
    body=`<p class="xu-next">Tier III: ${esc(T3.n)} · ${esc(costText(c))} + ${xu3GoldTag(g)} · ${BU3_REFIT_H} h · five more blocks follow</p><div class="xu-f">${bu3ReqNeed(n,now)}<button type="button" class="btn xu-btn${soft?' ghost':''}" data-act="ib-refit3" data-k="${k}" aria-expanded="${pk}">${pk?'Not now':'Refit to tier III'}</button></div>`
      +(pk?`<div class="tier-pick xu-pick" id="ib-pick3-${k}" role="group" aria-label="What ${esc(LN2.n)} becomes"><p class="hint">Choose one of two lines; the choice is for good. Its five tier III blocks then follow, each costing six times its tier I block and gold bars (${BU3_GOLD.join(', ')}), and the department keeps everything it does now.${soft&&!big?' '+esc(why):''}</p><ul class="tier-l">${Object.entries(T3.lines).map(([lk,LL])=>`<li><b>${esc(LL.n)}</b><span class="hint">${esc(LL.s)}</span><button type="button" class="btn small-btn" data-act="ib-fit3" data-k="${k}" data-ln="${lk}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Refit as ${esc(LL.n)}</button></li>`).join('')}</ul>${shortH(c,g)}</div>`:shortH(c,g));}
  else if(b3<5){const c=bu3Cost(k,b3),g=bu3Gold(k,b3),bw=wip&&w.u===b3+1;
    const btn=bw?'<span class="xp-pill sm">In training</span>':`<button type="button" class="btn${why?' ghost':''} xu-btn" data-act="ib-up3" data-k="${k}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Upgrade</button>`;
    body=`<p class="xu-next">${esc(cap1(XU_COL[b3]))} III: ${esc(bu3LvText(k,l3,b3))} · ${esc(costText(c))} + ${xu3GoldTag(g)} · ${bu3Hours(k,b3)} h${b3>=3?' · +1 land credit':''}</p><div class="xu-f">${bu3ReqNeed(n,now)}${btn}</div>${bw?'':shortH(c,g)}`;}
  else body='<p class="xu-next">Every block fitted, tier III too.</p>';
  return `<li class="xu-row xu-t2${L3?' xu-t3':''}${b3>=5?' done':''}" data-k="${k}">${ic}<div class="xu-b">${head}${now1}${body}</div></li>`;
})(buT3Row);
/* the panel's count, its intro and its pills */
buT3Count=(f=>function(n,now){const t=bu3All(n,now);return f.apply(this,arguments)+(t?` · ${t} tier III`:'');})(buT3Count);
buT3Intro=(f=>function(n,now){const s=f.apply(this,arguments);return BU_KEYS.some(k=>bu2Lv(n,k,now)>=5)?s+' With all five tier II blocks it can go on to tier III, for gold bars as well as materials.':s;})(buT3Intro);
buT3Pills=(f=>function(n,now){const o=f.apply(this,arguments).slice();
  for(const k of BU3_KEYS){const l=bu3Line(n,k,now),b=bu3Lv(n,k,now);if(l)o.push(`${BU3[k].lines[l].n}${b?`, ${b} of 5 tier III`:''}`);}
  const c=bu3Chief(n,now);if(c)o.push(`Station Chief: ${c.nm}`);return o;})(buT3Pills);
/* the Station Chief's office, once some department has reached gold II */
buT3Foot=(f=>function(n,now,w){const base=f.apply(this,arguments);
  if(!BU_KEYS.some(k=>bu2Lv(n,k,now)>=5)&&!bu3Lv(n,'chief',now))return base;
  const on=bu3Lv(n,'chief',now)>=1,ic='<span class="xu-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/></svg></span>';
  let body;
  if(on){const c=bu3Chief(n,now),re=bu3ChiefAt(n);
    body=`<p class="xu-now">${c?`${esc(c.nm)} is your Station Chief: +${BU3_CHIEF.b} on every operation ${esc(c.nm)} runs.`:'Nobody holds the post yet.'}</p><p class="xu-next">${c&&re>now?`The post can change hands from ${esc(fmtDate(re))}.`:'Appoint the chief on an agent’s card above. The post changes hands once a week, and a defector cannot hold it.'}</p>`;}
  else{const wip=w&&w.k==='chief'&&w.x===3,why=bu3Why(n,'chief',now),short=/^You need/.test(why),c=bu3Cost('chief',0),g=bu3Gold('chief',0),got=BU3_KEYS.filter(q=>bu3Line(n,q,now)).length;
    const need=got>=BU3_KEYS.length?bu3ReqNeed(n,now):`<span class="xu-need no">Needs every department refitted to tier III: ${got} of ${BU3_KEYS.length}</span>`;
    const btn=wip?'<span class="xp-pill sm">In training</span>':`<button type="button" class="btn${why?' ghost':''} xu-btn" data-act="ib-up3" data-k="chief"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Open it</button>`;
    body=`<p class="xu-now">One agent of your choice gets +${BU3_CHIEF.b} on every operation it runs. The post changes hands once a week, and a defector cannot hold it.</p><p class="xu-next">Tier III: the Station Chief’s office · ${esc(costText(c))} + ${xu3GoldTag(g)} · ${BU3_CHIEF.h} h</p><div class="xu-f">${need}${btn}</div>${short&&!wip?dlShortHTML(c,stockNow(n,now))+xu3GoldShortHTML(n,g,now):''}`;}
  return base+`<ul class="xu-list bu3-chief"><li class="xu-row xu-t2 xu-t3${on?' done':''}" data-k="chief">${ic}<div class="xu-b"><div class="xu-t"><b>${esc(BU3_CHIEF.n)} <span class="tier-b tier-b3" role="img" aria-label="Tier III" title="Tier III: the bureau’s Station Chief">III</span></b></div>${body}</div></li></ul>`;
})(buT3Foot);
/* on an agent's card: the chief and the defectors, and the button that appoints a chief */
agCardTags=(f=>function(n,a,now){let h=f.apply(this,arguments);
  if(bu3IsChief(n,a))h+=`<p class="bu3-tag">Station Chief · +${BU3_CHIEF.b}</p>`;
  if(a.df){let from='a rival service';try{const x=findNation(a.dby);if(x&&x.n&&x.n.name)from=x.n.name;}catch(e){}h+=`<p class="bu3-tag df">A defector from ${esc(from)}, with you until ${esc(fmtDate(a.du))}</p>`;}
  return h;})(agCardTags);
agCardBtns=(f=>function(n,a,now,s){let h=f.apply(this,arguments);
  if(bu3Lv(n,'chief',now)&&!a.df&&!bu3IsChief(n,a)){const c=bu3Chief(n,now);if(!c||bu3ChiefAt(n)<=now)h+=`<button type="button" class="linkish small" data-act="ib-chief" data-i="${a.i}">${c?'Make chief instead':'Make station chief'}</button>`;}
  return h;})(agCardBtns);
/* How to play: tier III, before the land credits */
{const hb=HELP_EXT.find(e=>e&&e.k==='bureau');if(hb){const f=hb.body;hb.body=n=>String(f(n)).replace('<p><b>Land credits.</b>',`<p><b>Tier III.</b> A department with all five tier II blocks can be refitted to tier III as one of two lines, again for good. Tier III needs ${esc(xuReqText(BU3_REQ))} in one of your cities, and every price carries gold bars: ${BU3_REFIT_GOLD} for the refit, then ${BU3_GOLD.join(', ')} for the five blocks. The refit costs ${BU3_REFIT_MUL} times the department’s base price in materials (${esc(costText(bu3Cost('safe',-1)))} for the Sleeper Network) and takes ${BU3_REFIT_H} hours; each block costs ${BU3_UG} times its tier I block and takes twice as long. The dearest need more than a bare stockpile holds, so build a Warehouse first. The lines: ${esc(BU3_KEYS.map(k=>BU[k].n+' becomes the '+BU3[k].n+' ('+Object.values(BU3[k].lines).map(l=>l.n).join(' or ')+')').join('; '))}. With all six refitted, the Station Chief’s office (${BU3_CHIEF.gold} gold bars) gives one agent of your choice +${BU3_CHIEF.b} on every operation it runs; the post changes hands once a week.</p>$&`);}}

/* clicks: open the tier III lines (ib-refit3), refit as one (ib-fit3), the next block or the office (ib-up3), appoint a
   chief (ib-chief) */
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-act^="ib-"]');if(!el)return;const a=el.dataset.act,d=el.dataset;
  if(a==='ib-refit3'){S.ibPick3=S.ibPick3===d.k?null:d.k;render();if(S.ibPick3)setTimeout(()=>{const b=document.querySelector(`[data-act="ib-fit3"][data-k="${CSS.escape(d.k)}"]`);if(b)try{b.focus({preventScroll:false});}catch(err){}},0);return;}
  if(a==='ib-fit3'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}bu3Start(d.k,d.ln);return;}
  if(a==='ib-up3'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}bu3Start(d.k);return;}
  if(a==='ib-chief'){bu3Appoint(+d.i);return;}
});

/* the test probe (test/bureau-tier3-page.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.BU3={BU3,BU3_KEYS,BU3_GOLD,BU3_REFIT_GOLD,BU3_CHIEF,BU3_AGD,BU_CR_MAX,bu3Line,bu3Lv,bb3,bu3All,bu3Cost,bu3Gold,bu3Hours,bu3Why,bu3Start,bu3Chief,bu3Appoint,bu3Bank,bu3FreeOp,buSettle,buCredits,buJobCost,buJobName,buGap,buGapWords,cvNextAt,cvOpCost,cvOdds,cvSwayOdds,cvBpMs,cvBpUses,clsMax,agRoster,agTopLv,ibTurnChance,ibUnturnable,ibTurnExtra,agHeldUntil,buRecruits,agentsMax,rareNow,rareAdd,stockNow,stockCap,clone,commit,render};}catch(e){}
