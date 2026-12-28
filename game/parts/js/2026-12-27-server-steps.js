/* ───────── steps kept on the server (27 December 2026; docs/server-pages.md, Steps) ─────────
   A nation that has reached the pages kept on the server starts, pays for, finishes and uses the steps on them. The server
   keeps what it has done (functions/server-steps.js); the page asks (spsDo), and takes over what it answers (spsTake): the
   credits spent, and what the steps give the nation.

   n.sx {f: {hook: figure}, c: {hook: choice}, w: {hook: words}} is what they give, written by the server at every save. The game reads it by
   hook, a plain name: sxN(n, hook) is the figure or 0, sxC(n, hook) the choice or undefined, sxW(n, hook) the words that
   came with it. */
const SX_HOOK=/^[a-z][A-Za-z0-9]{0,15}$/;
function sxClean(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return null;
  const f={},c={};
  for(const [k,v] of Object.entries(d.f&&typeof d.f==='object'?d.f:{}))if(SX_HOOK.test(k)&&typeof v==='number'&&isFinite(v))f[k]=v;
  for(const [k,v] of Object.entries(d.c&&typeof d.c==='object'?d.c:{}))if(SX_HOOK.test(k)&&v!==null&&v!==undefined)c[k]=v;
  /* w: the pack's words for them, for a neighbour's page too, which has no pack */
  const w={};for(const [k,v] of Object.entries(d.w&&typeof d.w==='object'?d.w:{}))if(SX_HOOK.test(k)&&(k in f||k in c)&&v&&typeof v==='object')w[k]=v;
  /* o: what the nation's own figures gain by them in all (sxOnce) */
  const o={};for(const [k,v] of Object.entries(d.o&&typeof d.o==='object'?d.o:{}))if(STATS[k]&&Number.isInteger(v)&&v>0&&v<=100)o[k]=v;
  return Object.keys(f).length||Object.keys(c).length?Object.assign({f},Object.keys(c).length?{c}:{},Object.keys(w).length?{w}:{},Object.keys(o).length?{o}:{}):null;
}
NORM_HOOKS.push((n,d)=>{const x=sxClean(d&&d.sx);if(x)n.sx=x;else delete n.sx;});
const sxN=(n,h)=>{const f=n&&n.sx&&n.sx.f,v=f?f[h]:0;return typeof v==='number'&&isFinite(v)?v:0;};
const sxC=(n,h)=>n&&n.sx&&n.sx.c?n.sx.c[h]:undefined;
const sxW=(n,h)=>n&&n.sx&&n.sx.w&&n.sx.w[h]||{};

/* what the steps raise the nation's own figures by, once: n.sxo {figure: points given so far} is what it has had of n.sx.o */
function sxOnce(n){
  const o=n&&n.sx&&n.sx.o;if(!o||n.npc||!n.s)return false;let ch=false;const had=Object.assign({},n.sxo);
  for(const [k,v] of Object.entries(o)){const d=v-(+had[k]||0);if(!(d>0)||!Number.isFinite(n.s[k]))continue;n.s[k]=clamp(Math.round((n.s[k]+d)*10)/10,0,100);had[k]=v;ch=true;}
  if(ch)n.sxo=had;return ch;
}
COMMIT_HOOKS.push(n=>{try{sxOnce(n);}catch(e){}return [];});
/* the last answer: st as the server told it, at by this device's clock, skew the difference between the two clocks */
const SXS={st:null,v:0,at:0,skew:0,busy:''};
const spsNow=()=>Date.now()-SXS.skew;
/* what an answer changes in the nation, on a copy: the credits the server spent or gave, what was handed in, what the steps give */
function spsInto(n,r){
  const p=rsOf(n);let ch=false;
  const due=p?Math.max(0,(+r.st.sp||0)-(p.zs||0)):0;
  if(due>0){rsAccrue(n);p.rs=Math.round((p.rs+due)*100)/100;p.zs=+r.st.sp;ch=true;}
  const got=p?Math.max(0,(+r.st.g||0)-(p.zg||0)):0;if(got>0){rsAccrue(n);p.re=Math.round((p.re+got)*100)/100;p.zg=+r.st.g;ch=true;}
  if(Array.isArray(r.took)){const now=Date.now(),st=stockNow(n,now);['goods','timber','iron'].forEach((k,i)=>{st[k]=Math.max(0,st[k]-num0(r.took[i]));});n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;ch=true;}
  const x=sxClean(r.mark);if(JSON.stringify(x)!==JSON.stringify(n.sx||null)){if(x)n.sx=x;else delete n.sx;ch=true;}
  return ch;
}
function spsTake(r){
  if(!r||!r.st||typeof r.st!=='object')return r;
  SXS.st=r.st;SXS.v=r.v||0;SXS.at=Date.now();SXS.skew=clamp(SXS.at-(+r.st.now||SXS.at),-36e5,36e5);
  if(S.nation&&!OBS&&!PV){const n=clone(S.nation);if(spsInto(n,r))commit(n);}
  return r;
}
/* one request at a time. A price is held against the nation as the server saved it, so what it has earned since goes in first */
async function spsDo(k,more){
  if(OBS||PV||S.mode!=='world'||!S.nation)throw new Error('This needs the online game.');
  if(SXS.busy)throw new Error('One moment: the last request is still on its way.');
  SXS.busy=k;
  try{
    if(k==='start'&&rsOf(S.nation)){const n=clone(S.nation);if(rsAccrue(n)>0)commit(n);saveSoon();await flushNow();}
    return spsTake(await alReq(Object.assign({op:'spDo',k},more)));
  }finally{SXS.busy='';}
}
/* a save's answer says when the steps gave the nation something new (a study that finished meanwhile) */
window.addEventListener('edictum:saved',e=>{
  const k=e&&e.detail&&e.detail.rs;if(!k||typeof k!=='object'||k.sx===undefined||!S.nation)return;
  const x=sxClean(k.sx);if(JSON.stringify(x)===JSON.stringify(S.nation.sx||null))return;
  const n=clone(S.nation);if(x)n.sx=x;else delete n.sx;commit(n);
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.serverSteps={SXS,spsDo,spsTake,sxN,sxC,sxW,sxOnce};}catch(e){}
