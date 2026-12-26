/* ───────── Citadel Ares: spies in the fog of war (#853; docs/ca-spies.md; ideas 96, 433 and 458) ─────────
   A player's armed forces are private, so what agents bring home about them is the server's to write. On the Intelligence
   page, against another player's nation:
   - the file (cspFile): after a gathering that succeeded, or a military mission that read their army, the page asks the server
     for it (civic op caSpy, functions/ca-spy.js) once its own record, with the mission in it, is saved. It says how many
     divisions there are, how strong they are together, both as a range, and which models were seen. The exact army and
     readiness of today's game are no longer copied into the file or the report (dossierOf, while an agent is out);
   - the limit (cspBlock): so many hostile missions a week against one nation (spy.week), and none against one too small to
     attack, as the server says (caPower's vs.spy). Retaliation and war open a nation that is too small; neither adds a mission.
     The page says so before the mission. The server judges it again with the save that carries it, and a mission it refuses is
     taken back out of the record here, as if it had never been sent (cspRefused, through cpwRefused).
   The nation's own documents about others (caForces/{uid}/spy/{nation}: f the file, w when its hostile missions went) are
   followed while the Intelligence page is open. Computer nations have no private forces and no limit.
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
/* all: the documents by nation, or null before they are read; undo: how to take a mission back, by its id; ask: what was asked
   for, by nation: {i the mission, at, n how often, say why there is none}; hide: an agent is out, so no exact army is copied;
   out: what the mission being sent changed */
const CSP={key:'',all:null,off:null,undo:new Map(),ask:new Map(),hide:false,out:null,reads:0,asks:0};
/* as the server has them (functions/ca-spy-core.js SPY_HOSTILE, SPY_READS; test/ca-spies.test.mjs) */
const CSP_HOSTILE=['s','b','d','c','r','y','w'],CSP_READS=['dossier','informant','master'],CSP_WEEK=7*DAY,CSP_AGAIN=30000;
const cspOn=()=>!!(S.nation&&S.uid&&REG&&S.mode==='world'&&!OBS&&!PV&&caHere('ca1'));
/* a player's nation other than this one, where the part is on */
const cspAim=x=>!!x&&!x.me&&!x.npc&&cspOn();
function cspDrawn(){if(S.view!=='intel'||S.spyRolling)return;const a=document.activeElement;if(a&&['cv-tg','ib-jn'].includes(a.id)){clearTimeout(CSP.t);CSP.t=setTimeout(cspDrawn,1500);return;}render();}
function cspFollow(){
  const key=cspOn()&&S.db&&S.view==='intel'?S.uid+'|'+REG.id:'';if(key===CSP.key)return;
  if(CSP.off)try{CSP.off();}catch(e){}
  Object.assign(CSP,{key,off:null,all:null});if(!key)return;
  CSP.off=S.db.collection('caForces/'+S.uid+'/spy').limit(300).as('ca.spies').onSnapshot(qs=>{CSP.reads++;if(CSP.key!==key)return;
    CSP.all=new Map(qs.docs.map(d=>[d.id,d.data()||{}]).filter(([,o])=>o.reg===REG.id));cspDrawn();},()=>{});
}
shell=(f=>function(){try{cspFollow();}catch(e){}return f.apply(this,arguments);})(shell);

/* ── how often ── */
/* when this nation's hostile missions against nation id went, in the week behind it: the server's count, or its own record's
   when that knows of more (one not saved yet) */
function cspTimes(n,id,now){
  const from=now-regMs(CSP_WEEK),D=CSP.all&&CSP.all.get(id),w=(D&&Array.isArray(D.w)?D.w:[]).map(m=>m&&m.t).filter(t=>t>from);
  const own=((n&&n.cov)||[]).filter(o=>o&&o.tg===id&&o.rg===REG.id&&CSP_HOSTILE.includes(o.k)).concat(((n&&n.intel)||[]).filter(r=>r&&r.tg===id)).map(o=>o.t).filter(t=>t>from);
  return (own.length>w.length?own:w).sort((a,b)=>a-b);
}
/* why a hostile mission k against nation x has to wait, or '' */
function cspBlock(n,x,k,now){
  if(!CSP_HOSTILE.includes(k)||!cspAim(x))return '';
  const max=caCfg('spy.week'),nm=x.n.name;
  if(typeof max==='number'){const w=cspTimes(n,x.id,now);if(max<1)return 'Hostile missions are closed for now.';
    if(w.length>=max)return `You have run ${max} hostile ${max===1?'mission':'missions'} against ${nm} within a week. The next is possible in ${fmtDur(w[w.length-max]+regMs(CSP_WEEK)-now)}.`;}
  const W=warWith(x.id);if((W.war&&W.direct!==false)||(k!=='w'&&cvRetal(x.id,n,now)))return '';
  const v=cpwVs(x.id);if(!v)return `Your service is sizing up ${nm}. Try again in a moment.`;
  return v.spy&&v.spy.why?v.spy.say:'';
}
/* how many went, beside the operation chosen */
function cspLine(n,x,k,now){
  const max=caCfg('spy.week');if(!CSP_HOSTILE.includes(k)||!cspAim(x)||!(max>0))return '';
  return `<p class="hint csp-left" data-ca="ca1">Hostile missions against ${esc(x.n.name)} within a week: ${Math.min(max,cspTimes(n,x.id,now).length)} of ${max}. Gathering intelligence and bribing a minister do not count.</p>`;
}
cvBlock=(f=>function(n,x,k,now){return f.apply(this,arguments)||cspBlock(n,x,k,now);})(cvBlock);
/* what a mission changed, read as the game reads it for its own actions (actRead): before the commit adds what the hour brought.
   The stock goes apart, as differences */
actRecord=(f=>function(n){
  if(CSP.out&&S.nation&&n!==S.nation)try{const ops=[];let ds=null;actDiff(n,S.nation,[],ops,0);
    if(n._stockSet&&n.stock){const st=stockNow(S.nation,n.stockAt||Date.now());for(const r of RES){const d=num0(n.stock[r])-num0(st[r]);if(Math.abs(d)>0.005)(ds=ds||{})[r]=d;}}CSP.out={ops,ds};}catch(e){}
  return f.apply(this,arguments);
})(actRecord);
/* a mission sent: how to take it back is kept until the page goes, and what it read is asked for */
function cspSent(f,self,args){
  const before=S.nation;CSP.hide=true;CSP.out={};let r,out;try{r=f.apply(self,args);}finally{CSP.hide=false;out=CSP.out;CSP.out=null;}
  const n=S.nation;if(!before||!n||n===before||!cspOn())return r;
  const o=(n.cov||[])[0],p=(n.intel||[])[0],i=o&&!(before.cov||[]).some(q=>q&&q.id===o.id)?o.id:p&&!(before.intel||[]).some(q=>q&&q.t===p.t&&q.tg===p.tg)?'w'+p.t:'';
  if(i){if(out&&out.ops)CSP.undo.set(i,out);if(CSP.undo.size>20)CSP.undo.delete(CSP.undo.keys().next().value);setTimeout(cspDue,0);}
  return r;
}
cvLaunch=(f=>function(){return cspSent(f,this,arguments);})(cvLaunch);
sendSpy=(f=>function(id){
  const why=S.nation&&!S.spyRolling?cspBlock(S.nation,findNation(id),'w',Date.now()):'';if(why){S.cvMsg=why;render();return;}
  return cspSent(f,this,arguments);
})(sendSpy);
/* a save refused for a mission: it leaves the record with all it brought and cost, and the save goes again without it */
function cspRefused(e){
  if(!e||!/^ca_spy_(week|small)$/.test(e.code)||!S.nation)return false;
  const q=e.details||{},i=String(q.i||''),is=o=>o&&(o.id===i||(o.tg===q.d&&'w'+o.t===i)),has=n=>(n.cov||[]).some(is)||(n.intel||[]).some(is);
  if(!i||!has(S.nation))return false;
  const n=clone(S.nation),now=Date.now(),op0=(n.cov||[]).find(is);let U=CSP.undo.get(i);
  /* one sent before this page was loaded: at least its price goes back */
  if(!U){const c=op0?cvOpCost(op0.k,!!op0.rv):{};U={ops:[],ds:Object.fromEntries(Object.keys(c).map(r=>[r,-c[r]]))};}
  for(const op of U.ops)try{actApply(n,op);}catch(x){}
  if(U.ds){const st=stockNow(S.nation,now);for(const r in U.ds)st[r]=Math.max(0,num0(st[r])-U.ds[r]);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;}
  if(has(n)){n.cov=(n.cov||[]).filter(o=>!is(o));n.intel=(n.intel||[]).filter(o=>!is(o));}
  CSP.undo.delete(i);CPW.vs.delete(q.d);if(S.cvShow===i)S.cvShow=null;if(S.spyShow&&is(S.spyShow))S.spyShow=null;
  commit(n);S.cvMsg=e.message||'That mission could not be sent.';toast(S.cvMsg);if(S.view==='intel')render();
  return true;
}
cpwRefused=(f=>function(e){return f.apply(this,arguments)||cspRefused(e);})(cpwRefused);

/* ── the file ── */
/* what an agent copies of a player's nation leaves out its exact army and readiness: those are the server's to tell */
dossierOf=(f=>function(x){const d=f.apply(this,arguments);return CSP.hide&&d&&x&&!x.npc&&caHere('ca1')?Object.assign(d,{b:null,rd:null}):d;})(dossierOf);
ibGather=(f=>function(){const was=CSP.hide;CSP.hide=true;try{return f.apply(this,arguments);}finally{CSP.hide=was;}})(ibGather);
/* the last mission of the day behind it that read nation id's forces, by the name the server gives it; '' for none */
function cspMission(n,id,now){
  let b=null;const see=(i,t)=>{if(now-t<DAY&&(!b||t>b.t))b={i,t};};
  for(const o of (n&&n.cov)||[])if(o&&o.k==='g'&&o.tg===id&&o.rg===REG.id&&cvRoll(o).ok)see('g'+o.id,o.t);
  for(const r of (n&&n.intel)||[])if(r&&r.tg===id&&CSP_READS.includes(r.k))see('w'+r.t,r.t);
  return b?b.i:'';
}
const cspFileOf=id=>{const D=CSP.all&&CSP.all.get(id);return D&&D.f&&Array.isArray(D.f.dv)&&Array.isArray(D.f.st)?D.f:null;};
/* ask for the files that missions brought home and that are not here yet: each once, and again after half a minute, three
   times at most */
function cspDue(){
  if(!cspOn()||!CSP.all)return;const n=S.nation,now=Date.now();
  for(const id of new Set([...(n.cov||[]),...(n.intel||[])].map(o=>o&&o.tg))){
    if(!cspAim(findNation(id)))continue;const i=cspMission(n,id,now),f=cspFileOf(id),a=CSP.ask.get(id);
    if(!i||(f&&f.i===i)||(a&&a.i===i&&(a.say||a.n>=3||now-a.at<CSP_AGAIN)))continue;
    cspAsk(id,i,a&&a.i===i?a.n+1:1);
  }
}
async function cspAsk(id,i,n){
  const key=CSP.key,a={i,at:Date.now(),n,say:''};CSP.ask.set(id,a);CSP.asks++;let r=null;
  /* the server looks the mission up in the saved record */
  try{if(await cabSaved()){const api=await window.claude.use('civic');r=await api.request({op:'caSpy',d:id});}}catch(e){if(e&&/^ca_(spy_cfg|spy_gone|off)$/.test(e.code))a.say=e.message;}
  if(CSP.key!==key)return;
  if(r&&r.ok&&r.f&&CSP.all)CSP.all.set(id,Object.assign({reg:REG.id},CSP.all.get(id),{f:r.f}));
  else if(!a.say&&n<3)setTimeout(cspDue,CSP_AGAIN+500);
  cspDrawn();
}
const cspRange=(a,f)=>a[0]===a[1]?f(a[0]):`${f(a[0])} to ${f(a[1])}`;
/* the file on nation id's armed forces, as a list, or why there is none */
function cspFile(n,id,now){
  const f=cspFileOf(id),a=CSP.ask.get(id),i=cspMission(n,id,now),K=f&&f.md&&f.md.length?lzMod('cadivcore'):null,num=v=>v.toLocaleString('en-US');
  const wait=i&&!(f&&f.i===i)?`<p class="hint" role="status">${a&&a.i===i&&a.say?esc(a.say):a&&a.i===i&&a.n>=3?'Your agents’ report could not be fetched just now.':'Your agents are writing their report…'}</p>`:'';
  if(!f)return {t:0,h:wait||'<p class="muted">Nothing on file. Gathering intelligence, or a military mission that reads their army, fills this in.</p>'};
  const md=(f.md||[]).map(m=>esc(K&&K.CAT&&K.CAT[m]?K.CAT[m].name:m));
  return {t:f.t,h:`${wait}<dl class="mp-dl"><div><dt>Divisions</dt><dd>${cspRange(f.dv,num)}</dd></div><div><dt>Strength together</dt><dd>${cspRange(f.st,num)}</dd></div><div><dt>Models seen</dt><dd>${md.length?md.join(', '):'None'}</dd></div></dl><p class="hint">Agents bring home a range, never the exact number: the truth lies somewhere in it. A new mission finds the same range until their forces have really changed.</p>`};
}
/* in the file on the Intelligence page, after what it says of the army */
ibFileDetail=(f=>function(n,id,now){
  const h=f.apply(this,arguments);if(!cspAim(findNation(id)))return h;cspDue();
  const F=cspFile(n,id,now||Date.now()),x=`<div class="ib-fs csp-file" data-ca="ca1"><h3 class="lbl-h">Armed forces${F.t?`<span class="ib-age">${esc(rel(F.t))}</span>`:''}</h3>${F.h}</div>`;
  return h.replace(/<div class="ib-fs"><h3 class="lbl-h">(Stockpile|Spare output)/,m=>x+m);
})(ibFileDetail);
/* and in the report of a military mission that read their army */
reportHTML=(f=>function(r){
  const h=f.apply(this,arguments);if(!r||!CSP_READS.includes(r.k)||!cspAim(findNation(r.tg)))return h;
  if(cspMission(S.nation,r.tg,Date.now())!=='w'+r.t)return h;cspDue();
  return h+`<div class="csp-file" data-ca="ca1"><h3 class="lbl-h">Armed forces</h3>${cspFile(S.nation,r.tg,Date.now()).h}</div>`;
})(reportHTML);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caSpies={CSP,cspBlock,cspLine,cspTimes,cspDue,cspFile,cspRefused,cvBlock:(n,x,k,t)=>cvBlock(n,x,k,t),sendSpy:id=>sendSpy(id),cvLaunch:()=>cvLaunch(),stockNow};}catch(e){}
