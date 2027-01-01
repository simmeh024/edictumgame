/* ───────── Citadel Ares: the military buildings move to the first base (#808; docs/ca-bld-move.md; ideas 49, 438 and 494) ─────────
   Once a nation is mustered and holds a base, the server moves its city Barracks, Drill Ground, Arsenal, Military Hospital and
   General Staff into that base (functions/ca-bld-move.js) and says so in the nation's public summary: mb, the time. This part
   reads that mark. The saved nation never changes: a building that has moved stays in its city's record (ct.mv), out of its
   blocks, its queue and its upkeep, and comes back by itself when Citadel Ares 1 is turned back.
     - What it did for the nation before (army strength, the cut in people lost to war, readiness, the conquest limit, training
       pacts) it still does, for the nation and not for whoever holds the city (CT_MOVED.add, milOwn, gsOwn).
     - The blocks it leaves are free: at once in the Forbidden Reach, in a real region 48 hours after Citadel Ares 1 went live
       there, for as long as it can be turned back (#778).
     - None of the five can be built in a city any more: the base's own buildings take their place, and count wherever one of
       them is asked for (research, the outfitters, the bases and the land a General Staff allows).
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
/* the city's building and the base's (functions/ca-move-core.js MOVE_BLD; test/ca-bld-move.test.mjs) */
const MV_B={barracks:'barracks',milhosp:'hospital',staffhq:'staff',armoury:'depot',drillyard:'drill'},MV_HOLD=48*3600000,MV_HIGH=4;
/* when nation id's buildings moved, or 0; whether a record is the player's own */
const mvSince=id=>{const s=caHere('ca1')?CAB.sum.get(id):null;return s&&s.mb>0?s.mb:0;};
const mvMe=n=>!!n&&!!S.nation&&(n===S.nation||n.founded===S.nation.founded&&n.seed===S.nation.seed);
/* the player's base with the best base building for a city's building k, {lv, b}, or null */
function mvBase(k){
  const t=MV_B[k];let out=null;if(!t||!caHere('ca1'))return out;
  for(const b of cabMine()){const x=b.bb&&b.bb[t],lv=x&&x.lv|0;if(lv>0&&(!out||lv>out.lv))out={lv,b};}
  return out;
}
CT_MOVED.of=id=>mvSince(id)?MV_B:null;
/* what they still do for the nation whose city they stood in, whoever holds it now: no upkeep, nothing for the city */
CT_MOVED.add=(all,agg,now)=>{
  for(const ct of all){
    const a=ct.mv&&agg[ct.fi];if(!a)continue;
    for(const b of ct.mv){
      if(!(b.d<=now))continue;const k=b.k,tq=ct.tr&&ct.tr[k],B=tq?bEff(k,tq.t,tq.ln):BUILDINGS[k],u=ct.ug&&ct.ug[k]||0;
      a.dev++;if(bldAgg(a,B,k,{n:ct.fn}))continue;
      if(B.army){const F=rsFxN(ct.fn);a.army+=B.army*(u?CX_LV[u]:1)*(1+(F&&F.bx&&F.bx[k]||0));}
      if(k==='milhosp'){const m=a.mil||(a.mil={});if(!((m[k]|0)>u))m[k]=u+1;}
    }
  }
};
/* a nation's mark counts in the cities' memo */
cityEpochKey=(f=>function(now){let k=f.apply(this,arguments);if(caHere('ca1'))for(const [id,s] of CAB.sum)if(s.mb)k+='|'+id+s.mb;return k;})(cityEpochKey);

/* ── the blocks they leave ── held: kept free until the turn-back's 48 hours are over (mvFreeAt: when, 0 once they are). The
   Forbidden Reach has no go-live of its own (mvLive) */
const mvLive=()=>REG&&REG.id===CA_REG?0:caSinceLive().ca1||0;
function mvFreeAt(now=regNow()){const s=mvLive();return s>0&&s+MV_HOLD>now?s+MV_HOLD:0;}
blkOf=(f=>function(ct,T){const b=f.apply(this,arguments),k=ct&&ct.mv?ct.mv.length:0;return k&&mvFreeAt()?Object.assign(b,{n:Math.max(1,b.n-k),held:k}):b;})(blkOf);
/* a moved building in gold still counts for its city's milestone block: no city gets smaller by it */
blkMs=(f=>function(ct,doc,now){const t=now||Date.now(),g=ct&&ct.mv?ct.mv.filter(b=>b.d<=t).map(b=>b.k):[];return f.call(this,g.length?{...ct,done:(ct.done||[]).concat(g)}:ct,doc,now);})(blkMs);
const mvHeldTxt=k=>`${k===1?'1 block is':k+' blocks are'} kept free until ${c3Until(mvFreeAt())}.`;
blkFullText=(f=>function(ct){const t=f.apply(this,arguments),k=blkOf(ct).held;return k?t+' '+mvHeldTxt(k):t;})(blkFullText);
blkProblem=(f=>function(ct){const p=f.apply(this,arguments),k=p&&blkOf(ct).held;return k?{k:p.k,t:p.t+' '+mvHeldTxt(k)}:p;})(blkProblem);

/* ── built at a base from now on ── '' where a city may still have one: a nation not mustered yet, in the Forbidden Reach */
function mvWhy(n,k){
  if(!MV_B[k]||!caHere('ca1')||!mvMe(n))return '';
  if(!mvSince(myId()))return mvLive()>0?'Built at a military base now.':'';
  const h=mvBase(k);return h?`It stands at ${h.b.nm||'your base'} now. Upgrade it there.`:'Built at your military base now.';
}
buildProblem=(f=>function(n,ct,key){const t=mvWhy(n,key);return t?{k:'have',t}:f.apply(this,arguments);})(buildProblem);

/* ── where one of them is asked for, the base's own counts ── */
nationBuilt=(f=>function(n,key){return f.apply(this,arguments)||mvMe(n)&&!!mvBase(key);})(nationBuilt);
aStanding=(f=>function(x){const o=f.apply(this,arguments);if(!x||!mvMe(x.n)||!caHere('ca1'))return o;const r={...o};for(const k in MV_B)if(!r[k]&&mvBase(k))r[k]=1;return r;})(aStanding);
/* the outfitters and the Intelligence Bureau: a base building of level II and up has that many upgrades less one */
xuHave=(f=>function(n,req){
  const r=f.apply(this,arguments);if(r||!req||!mvMe(n))return r;
  for(const k of req.k){const h=mvBase(k);if(h&&h.lv>(req.ug||0)&&!req.wl)return {c:{nm:h.b.nm||'Your base'},b:{k}};}
  return r;
})(xuHave);
/* the General Staff belongs to the nation: a moved one counts wherever its city is, and the Staff HQ counts as one, High Command
   from level IV (functions/ca-bld-core.js bldHQ) */
gsOwn=(f=>function(n,now){
  if(!mvMe(n)||!caHere('ca1'))return f.apply(this,arguments);
  const g=mvSince(myId())?gsBest(n,now):f.apply(this,arguments),h=mvBase(GS_K),l=h?h.lv>=MV_HIGH?2:1:0;
  return l>g.l?{l,ln:'',b:null,c:null,nm:h.b.nm||'your base'}:g;
})(gsOwn);
milOwn=(f=>function(n,k,now){
  const r=f.apply(this,arguments);if(!MV_B[k]||!mvMe(n)||!mvSince(myId()))return r;
  now=now||Date.now();return Math.max(r,...cityList(n).flatMap(c=>(c.b||[]).filter(b=>b&&b.k===k&&b.d<=now).map(b=>cxUps(b,now))));
})(milOwn);
/* a base hosts a training pact's drills, as a Barracks does */
drHosts=(f=>function(C){const h=f.apply(this,arguments);if(caHere('ca1'))for(const ct of C.all){const s=ct.fi===undefined?null:CAB.sum.get(ct.fid);if(s&&s.bases.length)h.add(ct.fi);}return h;})(drHosts);

/* ── said in the city, and on the bell ── */
function mvNote(ct){
  if(!ct||!ct.mv||ct.fid!==myId())return '';
  const nm=[...new Set(ct.mv.map(b=>BUILDINGS[b.k].n))],at=[...new Set(ct.mv.map(b=>mvBase(b.k)).filter(Boolean).map(h=>h.b.nm))],k=ct.mv.length,T=mvFreeAt();
  return `<p class="hint mv-note" data-ca="ca1">${esc(`The ${list(nm)} ${k===1?'has':'have'} moved to ${list(at)||'your military base'}. ${T?`The ${k===1?'block is':k+' blocks are'} free from ${c3Until(T)}.`:`${k===1?'Its block is':`Their ${k} blocks are`} free.`}`)}</p>`;
}
cxLately=(f=>function(ct){return f.apply(this,arguments)+mvNote(ct);})(cxLately);
NOTIF_SOURCES.push((n,now)=>{
  const t=n&&n===S.nation?mvSince(myId()):0;if(!t||now-t>14*DAY)return [];
  const at=[...new Set(cabMine().filter(b=>Object.values(b.bb||{}).some(x=>x&&x.mu===true)).map(b=>b.nm))];
  return at.length?[{t,k:'build',kl:'Cities',go:'cities',txt:`Your military buildings have moved to ${list(at)}, with their upgrades. They need no upkeep there.`}]:[];
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caMove={MV_B,mvSince,mvBase,mvWhy,mvFreeAt,mvNote,blkOf:(...a)=>blkOf(...a),gsOwn:(...a)=>gsOwn(...a),milOwn:(...a)=>milOwn(...a),nationBuilt:(...a)=>nationBuilt(...a),xuHave:(...a)=>xuHave(...a),build:(...a)=>buildProblem(...a),state:()=>cityState(territory())};}catch(e){}
