/* ───────── Citadel Ares: a war's goal, its score, and how it ends (#844; docs/ca-wars.md; idea 443) ─────────
   A war that began with a casus belli has a goal, what its sender demands, and a score. The server keeps each one
   (caWars/{pair}, functions/ca-war.js) and ends it with a sealed peace: when the attacker has held all the land it demands for
   war.hold hours, when it has won no battle for war.idle days, after war.max days in all, or when the defender does what is
   demanded after all. Then a truce of war.truce days keeps the two apart, as it does after any other peace.
   This part keeps what must work before the pages arrive: following the region's wars and this nation's own; the peace the
   server made, which counts from its own moment for every page (pairWar) and is written into this nation's record (cwrTake);
   the truce's length (truceMs); the clock; the notices, the news and the Dispatch. The score, the war box and the peace card
   are a lazy page, cawar, beside those of the casus belli (cacasuscore, cacasus).
   Dark: followed and drawn only where Citadel Ares 1 is on: the Forbidden Reach while the switch is off. */
/* live: the region's, on or not yet written down by both sides; a, d: this nation's own, as the attacker and as the defender,
   until their truce is over; each by its pair */
const CWR={key:'',off:[],reads:0,live:new Map(),a:new Map(),d:new Map(),ph:'',asked:0,t:0,at:0};
const cwrHere=()=>caHere('ca1');
/* what each peace is called (functions/ca-war-core.js WAR_ENDS) */
const CWR_ENDS={held:'Demands met',give:'Demands accepted',idle:'Peace with no gains',max:'Peace of exhaustion',terms:'Peace by agreement',surr:'Surrender'};
LZ_API.cawar=()=>({S,CWR,CWR_ENDS,CCB,esc,flagSVG,fmtDate,peaceWhen,findNation,casName,casLeft,casUI,casSeen,lzMod,ccfBox:W=>ccfBox(W),pceHexes,pceTerms,can:()=>!OBS&&!PV&&!!S.nation&&S.mode==='world'});
const cwrPair=(a,b)=>a<b?a+'~'+b:b+'~'+a;
/* the latest war of two nations as the server keeps it, or null */
function cwrOf(a,b){if(!cwrHere())return null;const p=cwrPair(a,b);return CWR.a.get(p)||CWR.d.get(p)||CWR.live.get(p)||null;}
const cwrMine=()=>[...CWR.a.values(),...CWR.d.values()];
/* the casus belli of one of this nation's wars, from the war itself: its own days may be over long before the war is */
function cwrCas(id){const W=cwrMine().find(w=>w.c===id);return W?{id,reg:W.reg,p:W.p,u:W.a,un:W.an,d:W.d,dn:W.dn,m:W.m,r:W.r,a:W.ca,at:W.at,w:0,x:0,wt:W.at,st:'war',...(W.ba?{brk:W.at}:{})}:null;}
/* a span as it passes for the player: 24 hours, 7 days (functions/ca-war-due.js spanWord) */
const cwrSpan=ms=>{const h=Math.round(ms/360000)/10;return h===1?'an hour':h<72?h+' hours':Math.round(h/2.4)/10+' days';};

/* ── the peace, and the truce after it ── */
/* a war the server has ended is over from that moment, whatever the two records still say; one declared since is a war. After
   a peace between two players' nations the truce is the server's own, or as long as it would make it */
pairWar=(f=>function(a,b){
  const r=f.apply(this,arguments);if(!r||!cwrHere())return r;const W=cwrOf(a,b),pc=W&&W.st==='peace'?W.pc:null;
  if(r.war)return pc&&pc.t>=r.since?{war:false,peaceAt:pc.t,truceUntil:W.tu,srv:pc.w}:r;
  /* also when the records know of no war any more: one refused under this truce was taken back out of them */
  return pc&&!(r.peaceAt>pc.t)&&!r.fell&&!r.fade?{...r,peaceAt:r.peaceAt||pc.t,truceUntil:W.tu,srv:pc.w}:r;
})(pairWar);
truceMs=(f=>function(a,b){
  const d=casHere()&&!NPC_SET.has(a)&&!NPC_SET.has(b)&&caCfg('war.truce');return typeof d==='number'?regMs(d*DAY):f.apply(this,arguments);
})(truceMs);
/* written into this nation's own record, once: the peace, a line in its history, and the relief of its people. Only from a
   record the server has given (S.ownIn), so nothing is written over it */
function cwrTake(){
  const n0=S.nation,now=Date.now();if(!n0||n0.npc||!S.ownIn||S.mode!=='world'||OBS||PV||tabPassive||S.moving||regBlocked()||!cwrHere()||now-CWR.at<3000)return;
  for(const W of cwrMine()){
    if(W.st!=='peace')continue;const foe=W.a===S.uid?W.d:W.a,t=W.pc.t,them=docOf(foe),at=o=>o&&typeof o.t==='number'?o.t:0;
    const decl=Math.max(at((n0.wars||{})[foe]),NPC_SET.has(foe)?0:at(((them&&them.wars)||{})[S.uid]));
    if(!decl||decl>t||((n0.peace||{})[foe]||0)>decl||((n0.surr||{})[foe]||0)>decl||(n0.founded||0)>W.at)continue;
    const n=clone(n0),name=casName(foe,W.a===foe?W.an:W.dn);CWR.at=now;
    /* a peace agreed on by a card (#848) goes into the history as one agreed on in the records does: with goodwill for land handed back */
    const by=W.pc.w==='terms'&&W.pc.by,back=by&&((W.pc.by===S.uid?W.pc.g:W.pc.k)||[]).length>0;if(back)n.gw={...(n.gw||{}),[foe]:clamp(((n.gw||{})[foe]||0)+8,-GW_MAX,GW_MAX)};
    n.peace={...(n.peace||{}),[foe]:t};applyEffects(n,{happy:2});n.log=[by?{t,k:'peace',a:foe,b:name,fx:back?'return':'keep'}:{t,k:'warend',a:foe,b:name,fx:W.pc.w}].concat(n.log||[]).slice(0,60);
    commit(n);if(S.view==='map'){updateMapPanel();redrawMaps();}return;
  }
}
logLine=(f=>function(l,n){return l&&l.k==='warend'?`The war with ${casName(l.a,l.b)} is over: ${(CWR_ENDS[l.fx]||'peace').toLowerCase()}.`:f.apply(this,arguments);})(logLine);
Object.assign(ST_LOG,{warend:['war','Saw its war with {b} end']});

/* ── following them ── */
const cwrAll=()=>new Map([...CWR.live,...CWR.a,...CWR.d]);
function cwrDraw(){if(S.view==='map'){updateMapPanel();redrawMaps();}else quietRender();}
/* the time left, each minute; when one of this nation's own has run its course the server is asked to seal it, once every 30
   seconds at most */
function cwrTick(){
  clearTimeout(CWR.t);const now=Date.now();let next=Infinity,ph='',late=false;
  for(const W of cwrAll().values()){const me=W.a===S.uid||W.d===S.uid;ph+=[W.p,W.st,W.xw,W.x,W.sc,W.st==='war'&&now>=W.x?'l':'',W.st==='peace'&&now>=W.tu?'f':''].join('|')+';';
    if(W.st==='war'){if(now>=W.x)late=late||me;else next=Math.min(next,W.x-now+300);}else if(W.st==='peace'&&W.tu>now)next=Math.min(next,W.tu-now+300);}
  if(ph!==CWR.ph){CWR.ph=ph;cwrDraw();}
  if(late&&now-CWR.asked>=30000){CWR.asked=now;window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});}
  if(ph)CWR.t=setTimeout(()=>{try{cwrTick();}catch(e){}},Math.min(late?30500:60000,Math.max(1000,next)));
}
function cwrStop(){for(const f of CWR.off)try{f();}catch(e){}clearTimeout(CWR.t);Object.assign(CWR,{off:[],key:'',live:new Map(),a:new Map(),d:new Map(),ph:'',asked:0});}
function cwrFollow(){
  const on=!!(S.db&&REG&&cwrHere()),me=S.nation&&S.uid?S.uid:'',key=on?REG.id+'|'+me:'';if(key===CWR.key)return;
  cwrStop();if(!on)return;CWR.key=key;
  const C=S.db.collection('caWars'),take=k=>qs=>{CWR.reads++;if(CWR.key!==key)return;CWR[k]=new Map(qs.docs.map(d=>[d.id,d.data()]).filter(([,W])=>W.reg===REG.id));cwrTick();cwrTake();},bad=()=>{};
  CWR.off.push(C.where('reg','==',REG.id).where('live','==',true).limit(200).as('ca.wars').onSnapshot(take('live'),bad));
  if(!me)return;
  CWR.off.push(C.where('a','==',me).where('open','==',true).limit(60).as('ca.wars-a').onSnapshot(take('a'),bad));
  CWR.off.push(C.where('d','==',me).where('open','==',true).limit(60).as('ca.wars-d').onSnapshot(take('d'),bad));
}
shell=(f=>function(){try{cwrFollow();cwrTake();}catch(e){}return f.apply(this,arguments);})(shell);

/* ── the war box, and the peace card ── */
const cwrUI=()=>{const c=casUI(),u=lzMod('cawar');return c&&u?u:null;};
warControls=(f=>function(x){
  const h=f.apply(this,arguments);if(!h||!x||x.me||!S.nation||!cwrHere())return h;const W=cwrOf(S.uid,x.id);if(!W||W.st==='void')return h;
  const w=warWith(x.id),now=Date.now();if(W.st==='war'?!(w.war&&w.direct):!(w.srv||W.tu>now&&!w.war))return h;
  const u=cwrUI();return u?u.box(h,W,x):h;
})(warControls);
/* the card of a peace the server made, once on each device, for a fortnight: not for one this nation brought about itself */
function cwrNews(){const now=Date.now();return cwrMine().filter(W=>W.st==='peace'&&now-W.pc.t<14*DAY&&(W.pc.w==='held'||W.pc.w==='idle'||W.pc.w==='max'||W.pc.w==='give'&&W.a===S.uid||W.pc.w==='terms'&&!!W.pc.by&&W.pc.ok!==S.uid)&&!casSeen('w:'+W.p+'@'+W.pc.t)).sort((a,b)=>a.pc.t-b.pc.t)[0]||null;}
setInterval(()=>{try{
  if(!(CWR.a.size+CWR.d.size)||!cwrHere()||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode!=='world'||S.moving||!S.nation)return;
  cwrTake();const W=cwrNews();if(!W||document.querySelector('[aria-modal="true"],.m50-bg'))return;const u=cwrUI();if(u)u.pop(W);}catch(e){}},1500);

/* ── notices, news and the Dispatch ── */
/* one war's end in a sentence, for everyone. An apology that was demanded and accepted is made here and in the Dispatch */
const cwrSorry=W=>W.pc.w==='give'&&W.m.some(x=>x.k==='sorry');
function cwrSay(W){const a=casName(W.a,W.an),b=casName(W.d,W.dn),k=W.pc.w;
  return k==='held'?`${a} has held all the land it demanded of ${b} for ${cwrSpan(W.T.h)}. The war between them is over.`:k==='give'?`${b} accepts the demands of ${a}${cwrSorry(W)?', and apologises to it in public':''}. The war between them is over.`
    :k==='idle'?`The war between ${a} and ${b} ends with no gains: ${a} won no battle for ${cwrSpan(W.T.i)}.`:k==='max'?`The war between ${a} and ${b} is over after ${cwrSpan(W.T.m)}, the longest a war can last.`:'';}
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n!==S.nation||!cwrHere())return [];const out=[],say=(t,txt)=>out.push({t,k:'war',kl:'War office',txt,go:'war'});
  for(const W of cwrMine()){const att=W.a===S.uid,who=casName(att?W.d:W.a,att?W.dn:W.an),truce=W.tu>now?` A truce holds until ${peaceWhen(W.tu,now)}.`:'';
    if(W.st==='war'&&W.xw==='held'&&now<W.x)say(W.hs,att?`You hold all the land you demand of ${who}. Hold it until ${peaceWhen(W.x,now)}, and the war ends with your demands met.`:`${who} holds all the land it demands of you. Take a hex of it back before ${peaceWhen(W.x,now)}, or the war ends and it keeps that land.`);
    if(W.st!=='peace')continue;const k=W.pc.w;
    if(k==='give'&&att)say(W.pc.t,`${who} accepts your demands. The war is over.${truce}`);
    else if(k==='held')say(W.pc.t,`The war with ${who} is over: ${att?'your demands are met':'its demands are met'}.${truce}`);
    else if(k==='idle')say(W.pc.t,`The war with ${who} is over: ${att?'your army won no battle':'it won no battle'} for ${cwrSpan(W.T.i)}, and ${W.m.length?`${att?'your':'its'} demands fall`:'each side keeps the land it holds'}.${truce}`);
    else if(k==='max')say(W.pc.t,`The war with ${who} is over after ${cwrSpan(W.T.m)}, the longest a war can last.${truce}`);}
  return out;
});
HAP_REGION_SOURCES.push(()=>cwrHere()?[...CWR.live.values()].filter(W=>W.st==='peace').map(W=>({t:W.pc.t,txt:esc(cwrSay(W))})).filter(x=>x.txt):[]);
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||!cwrHere())return [];const out=[];
  for(const W of cwrAll().values()){if(W.st!=='peace'||!(W.pc.t>=ctx.from&&W.pc.t<ctx.to)||!cwrSay(W))continue;const a=casName(W.a,W.an),b=casName(W.d,W.dn),k=W.pc.w;
    out.push({t:W.pc.t,sec:'world',kick:'Peace',h:k==='held'?`${a} gets what it fought for`:k==='give'?`${b} accepts the demands of ${a}`:`${a} and ${b} lay down their arms`,b:`${cwrSay(W)}${cwrSorry(W)?` “We regret the offence we gave ${a}, and we say so in public,” said the government of ${b}.`:''} ${W.wa+W.wd?`${a} won ${W.wa} of the ${W.wa+W.wd} battles between them.`:'They fought no battle.'} A truce holds until ${peaceWhen(W.tu,ctx.to)}.`,who:[W.a,W.d],w:9,k:'cawar:'+W.p+W.pc.t});}
  return out;
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caWars={CWR,CWR_ENDS,cwrOf,cwrCas,cwrTake,cwrTick,cwrNews,cwrSay,cwrSpan,truceMs:(a,b,s)=>truceMs(a,b,s),pairWar:(a,b)=>pairWar(a,b),warControls:x=>warControls(x),ui:()=>lzMod('cawar')};}catch(e){}
