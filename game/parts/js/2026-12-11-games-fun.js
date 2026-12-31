/* ───────── the Games, round four (2026-12-11): skill drills, cheers, dirty tricks, the wooden spoon and the novelty event ─────────
   The owner's picks from the Games ideas of 11 Dec (11, 13, 16, 23, 25, 26), and "an option on every event to improve
   your team's skill". Everything lives in the nation's own record, like the rest of the Games, and every reader works out
   the same results from the records:
   - a skill drill per event (en.sk {event: best 0-100}, en.sn {event: runs}): a short game in the page, G4_TRIES runs a
     week, the best counts for up to G4_SK_MAX points. It runs in the player's browser, so a forged record could always
     claim a perfect run: that is why it is worth so little;
   - cheers (en.ch [{id, ev, t}], G4_CHEER_MAX a week): fans sent to another team for G4_CHEER_PTS in one event, paid for in
     materials; a team gains at most G4_CHEER_CAP from cheers in one event, however many nations cheer;
   - a dirty trick (en.dt {id, ev, k, t}, one a week): G4_TRICK_PTS off a rival team in one event, at most G4_TRICK_CAP
     from tricks in one event; one trick in G4_TRICK_ODDS is found out, and then it fails and the trickster's own team
     loses G4_TRICK_FAIL in that event, its people are embarrassed and the region hears of it. Tricks count only once the
     Games are over (nobody sees them during the week), and whether one is found out turns on the target's last entry,
     so it cannot be known in advance;
   - the wooden spoon: last place in an event with G4_SPOON_MIN teams or more; spoons are counted (games.sp) and three
     give a title;
   - the novelty event (G4_NV): one silly event a week besides the six, outside the medal table, records and
     achievements; its winner takes the Novelty Cup (games.nw), three give a title. The region votes for next week's
     (games.vt [{e, k, t}]) from three drawn for that week; a vote counts if cast before its week begins; with no votes the
     first of the three is held.
   All of it from GAMES_V4 (the week of Mon 14 Dec 2026): no earlier podium, cabinet or record changes. */
const GAMES_V4=49;
const G4_SK_MAX=2,G4_TRIES=3,G4_SPOON_MIN=4,G4_SPOON_HAPPY=0.5,G4_CUP_HAPPY=1;
const G4_CHEER_PTS=1.5,G4_CHEER_MAX=2,G4_CHEER_CAP=3,G4_CHEER_COST={food:10,goods:15};
const G4_TRICK_PTS=2.5,G4_TRICK_CAP=5,G4_TRICK_FAIL=3,G4_TRICK_ODDS=3,G4_TRICK_GW=5,G4_TRICK_COST={food:10,goods:30};
const G4_TRICKS={
  band:{n:'A brass band at their hotel',d:'sent a brass band to play outside their hotel at four in the morning',p:'a brass band at four in the morning'},
  bags:{n:'Lost luggage',d:'arranged for their luggage to go to the wrong country',p:'luggage sent to the wrong country'},
  dinner:{n:'A very rich dinner',d:'treated their team to a seven-course dinner the night before',p:'a seven-course dinner the night before'},
  map:{n:'The wrong map',d:'gave their coach a map to the wrong stadium',p:'a map to the wrong stadium'}
};
/* the deed, with the target's name: "sent a brass band to play outside Oskaloo’s hotel at four in the morning" */
const g4Deed=(k,name)=>(G4_TRICKS[k]||G4_TRICKS.band).d.replace('their',`${name}’s`);
/* the novelty events: f scores the census figures (no buildings, no training); m the drill it plays */
const G4_NV={
  queue:{n:'Competitive Queueing',h:'tradition, low crime and taxes paid on time',f:s=>0.4*s.cons+0.3*(100-s.crime)+0.3*s.tax,m:'time',t:'Step forward',dh:'Step forward the moment the queue moves: stop the needle in the green.'},
  nap:{n:'Synchronised Napping',h:'happiness, health and a small army',f:s=>0.4*s.happy+0.3*s.health+0.3*(100-s.mil),m:'beat',t:'Snore together',dh:'Snore on the beat with the rest of the team.'},
  pigeon:{n:'Pigeon Racing',h:'clean air, weirdness and tourists to watch',f:s=>0.4*s.env+0.3*s.weird+0.3*s.tour,m:'pick',t:'Feed the pigeon',dh:'Feed your pigeon the crumbs. Not the buttons, and not Gerald’s lunch.',good:['Crumb','Seed','Crust','Pea','Grain'],bad:['Button','Pebble','Gerald’s lunch']},
  hurdles:{n:'Bureaucratic Hurdles',h:'taxes, education and, frankly, corruption',f:s=>0.35*s.tax+0.3*s.edu+0.35*s.corrupt,m:'pick',t:'Clear the hurdles',dh:'Stamp the approved forms as they come. Leave the rejected ones.',good:['Approved','Signed','Stamped','In triplicate','Filed'],bad:['Rejected','Unsigned','Wrong colour']},
  ironing:{n:'Extreme Ironing',h:'weirdness, health and a free economy',f:s=>0.4*s.weird+0.3*s.health+0.3*s.econ,m:'time',t:'Press the shirt',dh:'Press the iron down at the top of the climb: stop the needle in the green.'},
  talk:{n:'Competitive Small Talk',h:'culture, civil rights and happiness',f:s=>0.4*s.culture+0.3*s.civil+0.3*s.happy,m:'memo',t:'Keep the conversation going',dh:'Watch the topics go by, then bring them up again in the same order.',sym:['Weather','Traffic','Holidays','Weather again']},
  umbrella:{n:'Umbrella Fencing',h:'a strong military, weirdness and rain-proof safety',f:s=>0.4*s.mil+0.3*s.weird+0.3*s.safety,m:'beat',t:'Parry',dh:'Parry on the beat.'},
  cheese:{n:'Cheese Chasing',h:'health, weirdness and not much safety',f:s=>0.4*s.health+0.3*s.weird+0.3*(100-s.safety),m:'time',t:'Leap for the cheese',dh:'Leap as the cheese bounces: stop the needle in the green.'},
  hedge:{n:'Hedge Sculpture',h:'clean air, culture and wealth',f:s=>0.4*s.env+0.4*s.culture+0.2*s.wealth,m:'pick',t:'Trim the hedge',dh:'Snip the stray twigs. Spare the swan’s neck.',good:['Stray twig','Loose leaf','Wild shoot','Bramble'],bad:['Swan’s neck','Swan’s beak','The gardener']},
  chairs:{n:'Ministerial Musical Chairs',h:'political freedom, corruption and weirdness',f:s=>0.4*s.pol+0.3*s.corrupt+0.3*s.weird,m:'time',t:'Grab a chair',dh:'Sit down the moment the music stops: stop the needle in the green.'}
};
const G4_NV_KEYS=Object.keys(G4_NV);
/* the drill each event plays: time (stop the needle), beat (tap on the beat), pick (tap the right ones), memo (repeat) */
const G4_DRILL={
  national:{m:'time',t:'Take the shot',dh:'Stop the needle in the green. Three shots, each faster.'},
  athletics:{m:'time',t:'Off the blocks',dh:'Go with the gun: stop the needle in the green. Three starts.'},
  regatta:{m:'time',t:'The starting gun',dh:'Cross the line as the gun goes: stop the needle in the green.'},
  strongman:{m:'time',t:'The big lift',dh:'Lock the lift out at the top: stop the needle in the green.'},
  architecture:{m:'time',t:'Level the beam',dh:'Lower the beam when it is level: stop the needle in the green.'},
  fire:{m:'time',t:'Aim the hose',dh:'Turn the water on when the hose points at the fire: stop the needle in the green.'},
  marathon:{m:'beat',t:'Keep the pace',dh:'Tap on every stride, in time with the pulse.'},
  song:{m:'beat',t:'Hit the notes',dh:'Tap on the beat as the band plays.'},
  choir:{m:'beat',t:'Breathe together',dh:'Tap on the conductor’s beat.'},
  tattoo:{m:'beat',t:'March in step',dh:'Tap on every step of the march.'},
  tug:{m:'beat',t:'Heave!',dh:'Pull on every call of the coach: tap on the beat.'},
  cookery:{m:'pick',t:'Into the pot',dh:'Tap the ingredients as they appear. Leave out the rest.',good:['Tomato','Onion','Garlic','Basil','Cheese','Pepper'],bad:['Boot','Sock','Soap']},
  flowers:{m:'pick',t:'Weed the bed',dh:'Pull the weeds as they come up. Spare the flowers.',good:['Weed','Thistle','Nettle','Dandelion'],bad:['Rose','Tulip','Prize lily']},
  inventors:{m:'pick',mach:1,t:'Build the machine',dh:'Tap the parts on the pegboard and they fly into the machine. Leave the banana. And the cat.',say:['It works. It peels an apple and files your taxes.','It runs. Mostly forwards.','It wheezes, but it moves.','It coughed once and is now a shelf.'],good:['Cog','Spring','Bolt','Valve','Lever'],bad:['Banana','Cat','Teacup']},
  paperwork:{m:'pick',t:'Stamp the forms',dh:'Stamp every form as it arrives. Not the sandwich.',good:['Form A-38','Tax return','Permit','Licence','Receipt'],bad:['Sandwich','Love letter','Takeaway menu']},
  chess:{m:'memo',t:'The opening',dh:'Watch the moves, then play them back in the same order.',sym:['King','Queen','Rook','Knight']},
  olympiad:{m:'memo',t:'The experiment',dh:'Watch the steps of the experiment, then repeat them in the same order.',sym:['Heat','Stir','Measure','Write down']},
  debate:{m:'memo',t:'Make your case',dh:'Watch the order of the argument, then make it again.',sym:['Firstly','Moreover','However','Therefore']}
};

/* ── the save's new fields, cleaned (normGames and every reader) ── */
const g4Own=(o,k)=>!!o&&typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,k);
const g4EvKey=k=>k==='nv'||gmEvOk(k);
const g4Id=v=>typeof v==='string'&&v.length>0&&v.length<=64&&!/[<>"'&\s]/.test(v)?v:'';
function g4SkClean(v){if(!v||typeof v!=='object')return null;const o={};for(const k of Object.keys(v))if(g4EvKey(k)){const q=Math.round(+v[k]);if(q>0)o[k]=Math.min(100,q);}return Object.keys(o).length?o:null;}
function g4SnClean(v){if(!v||typeof v!=='object')return null;const o={};for(const k of Object.keys(v))if(g4EvKey(k)){const q=Math.floor(+v[k]);if(q>0)o[k]=Math.min(G4_TRIES,q);}return Object.keys(o).length?o:null;}
function g4ChClean(v){if(!Array.isArray(v))return null;const o=[];for(const c of v){if(o.length>=G4_CHEER_MAX)break;if(!c||typeof c!=='object')continue;const id=g4Id(c.id);if(!id||!gmEvOk(c.ev))continue;o.push({id,ev:c.ev,t:typeof c.t==='number'&&isFinite(c.t)?c.t:0});}return o.length?o:null;}
function g4DtClean(v){if(!v||typeof v!=='object')return null;const id=g4Id(v.id);if(!id||!gmEvOk(v.ev))return null;return {id,ev:v.ev,k:g4Own(G4_TRICKS,v.k)?v.k:'band',t:typeof v.t==='number'&&isFinite(v.t)?v.t:0};}
function g4VtClean(v){if(!Array.isArray(v))return null;const o=[],seen=new Set();for(const x of v.slice(-6)){if(!x||!Number.isInteger(x.e)||!g4Own(G4_NV,x.k)||seen.has(x.e))continue;seen.add(x.e);o.push({e:x.e,k:x.k,t:typeof x.t==='number'&&isFinite(x.t)?x.t:0});}return o.length?o.slice(-4):null;}
/* one entry's new fields onto o (normGames) */
function g4EnClean(x,o){const sk=g4SkClean(x.sk),sn=g4SnClean(x.sn),ch=g4ChClean(x.ch),dt=g4DtClean(x.dt);if(sk)o.sk=sk;if(sn)o.sn=sn;if(ch)o.ch=ch;if(dt)o.dt=dt;return o;}
/* the record's: spoons, cups and votes */
function g4GamesClean(g,o){const c=v=>Math.max(0,Math.floor(typeof v==='number'&&isFinite(v)?v:0));const sp=c(g.sp),nw=c(g.nw),vt=g4VtClean(g.vt);if(sp)o.sp=sp;if(nw)o.nw=nw;if(vt)o.vt=vt;return o;}
/* an entry entered again (gamesEnter) keeps them */
function g4Keep(cur,en){if(!cur)return;for(const k of ['sk','sn','ch','dt'])if(cur[k])en[k]=JSON.parse(JSON.stringify(cur[k]));}
const g4SkPts=(en,k)=>{const sk=g4SkClean(en&&en.sk);return sk&&sk[k]?Math.round(G4_SK_MAX*sk[k]/10)/10*1:0;};

/* ── results: what drills, cheers and tricks add to each team, event by event ── */
/* whether a trick was found out: one in G4_TRICK_ODDS, by the target's last entry (unknown until the week is over) */
function g4Caught(e,id,d,parts){const tg=parts.find(p=>p.id===d.id),tt=tg&&tg.en&&typeof tg.en.t==='number'?tg.en.t:0;return hash(id+':trick:'+e+':'+d.id+':'+d.ev+':'+d.k+':'+tt)%G4_TRICK_ODDS===0;}
/* Map id -> {event -> {sk, ch, cf:[ids], dt, db:[{id,k}], cg, v}}; tricks only once the Games are over (past) */
function g4Mods(e,parts,host,past){
  if(!(e>=GAMES_V4))return null;
  const evs=edEvents(e),ids=new Set(parts.map(p=>p.id)),M=new Map();
  const at=(id,ev)=>{let a=M.get(id);if(!a)M.set(id,a={});return a[ev]||(a[ev]={sk:0,ch:0,cf:[],dt:0,db:[],cg:0,v:0});};
  for(const p of parts){if(p.npc||!p.en)continue;
    const sk=g4SkClean(p.en.sk);if(sk)for(const ev of evs)if(sk[ev])at(p.id,ev).sk=Math.round(G4_SK_MAX*sk[ev]/10)/10;
    for(const c of g4ChClean(p.en.ch)||[]){if(c.id===p.id||!ids.has(c.id)||!evs.includes(c.ev))continue;const a=at(c.id,c.ev);a.ch+=G4_CHEER_PTS;if(!a.cf.includes(p.id))a.cf.push(p.id);}
    const d=past?g4DtClean(p.en.dt):null;
    if(d&&d.id!==p.id&&ids.has(d.id)&&evs.includes(d.ev)){if(g4Caught(e,p.id,d,parts))at(p.id,d.ev).cg=-G4_TRICK_FAIL;else{const a=at(d.id,d.ev);a.dt-=G4_TRICK_PTS;a.db.push({id:p.id,k:d.k});}}
  }
  for(const a of M.values())for(const r of Object.values(a)){r.ch=Math.min(G4_CHEER_CAP,r.ch);r.dt=Math.max(-G4_TRICK_CAP,r.dt);r.v=Math.round((r.sk+r.ch+r.dt+r.cg)*10)/10;r.cf.sort();r.db.sort((x,y)=>x.id<y.id?-1:1);}
  return M;
}
const g4ModOf=(X,id,ev)=>{const a=X&&X.get(id);return a&&a[ev]?a[ev]:null;};
/* the tricks played at edition e, found out or not: [{id, n, d, caught}] (past editions only) */
function g4TricksAt(e){
  if(!(e>=GAMES_V4)||e>=edOf(b1Now())||typeof gwkWait==='function'&&gwkWait(e,'r',Date.now()))return [];
  const R=gamesResults(e),out=[];
  for(const p of R.parts){if(p.npc||!p.en)continue;const d=g4DtClean(p.en.dt);if(!d||d.id===p.id||!R.parts.some(q=>q.id===d.id)||!R.evs.includes(d.ev))continue;out.push({id:p.id,n:p.n,d,caught:g4Caught(e,p.id,d,R.parts)});}
  return out;
}

/* ── the wooden spoon: last place in an event with G4_SPOON_MIN teams or more ── */
function g4Spoon(R,ev){if(!R||!(R.e>=GAMES_V4))return null;const rows=R.res&&R.res[ev]||[];return rows.length>=G4_SPOON_MIN?rows[rows.length-1]:null;}
function g4Spoons(R,id){return R&&R.evs?R.evs.filter(ev=>{const s=g4Spoon(R,ev);return s&&s.p.id===id;}):[];}

/* ── the novelty event: three drawn for each week, the region's vote picks one ── */
function g4NovShort(E){const r=rng(hash('novelty:'+E)),a=G4_NV_KEYS.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,3);}
/* the votes for week E's novelty, cast before it began: {key: count}, and who voted what */
function g4NovVotes(E){
  const sh=g4NovShort(E),c=Object.fromEntries(sh.map(k=>[k,0])),by={};
  for(const x of allNations()){if(x.npc)continue;const v=(g4VtClean(x.n&&x.n.games&&x.n.games.vt)||[]).find(q=>q.e===E);if(!v||!sh.includes(v.k)||!(v.t<edStart(E)))continue;c[v.k]++;by[x.id]=v.k;}
  return {sh,c,by};
}
function g4Novelty(E){if(!(E>=GAMES_V4))return null;const W=typeof gwkNov==='function'?gwkNov(E):'';if(W)return W;const V=g4NovVotes(E);let best=V.sh[0];for(const k of V.sh)if(V.c[k]>V.c[best])best=k;return best;}
/* the novelty's standings: every team in the Games (not the disqualified), scored from its census figures then (past)
   or now, its drill and a little form */
function g4NovRes(e,parts,host,past,end){
  const k=g4Novelty(e);if(!k)return null;const N=G4_NV[k];
  const rows=parts.filter(p=>!p.dq).map(p=>{let s=null;
    if(p.npc){const x=npcAt(p.id,edStart(e))||p.n;s=x&&x.s;}else s=(past&&typeof gamesStatsAt==='function'?gamesStatsAt(p.n,end):null)||p.n.s;
    let base=0;try{base=N.f(s||{});}catch(x){base=0;}if(!isFinite(base))base=0;
    const sk=p.npc?0:g4SkPts(p.en,'nv'),form=formOf(p.id,e,'nv:'+k)*2/3;
    return {p,v:Math.round(Math.max(0,base+sk+form)*10)/10,sk};}).sort((a,b)=>b.v-a.v||(a.p.id<b.p.id?-1:1));
  return {k,n:N.n,rows};
}

/* ── after the Games (claimGames, inside commit): spoons, the cup, and the nation's own trick ── */
function g4Claim(n,en,R,id,notes){
  if(!R||!(R.e>=GAMES_V4))return;const g=n.games,fx={};
  const sp=g4Spoons(R,id);if(sp.length){g.sp=(g.sp||0)+sp.length;fx.happy=(fx.happy||0)+G4_SPOON_HAPPY*sp.length;
    notes.push(`Your team won the wooden spoon in the ${list(sp.map(ev=>evName(ev,R.host)))} at ${edName(R.e)}. Your people love a gallant loser.`);}
  const nv=R.nov&&R.nov.rows[0];if(nv&&nv.p.id===id){g.nw=(g.nw||0)+1;fx.happy=(fx.happy||0)+G4_CUP_HAPPY;notes.push(`Your team won the Novelty Cup in ${R.nov.n} at ${edName(R.e)}.`);}
  const d=g4DtClean(en&&en.dt);
  if(d&&d.id!==id&&R.parts.some(p=>p.id===d.id)&&R.evs.includes(d.ev)){const T=R.parts.find(p=>p.id===d.id),TN=T&&T.n?T.n.name:'your rival',EV=evName(d.ev,R.host);
    if(g4Caught(R.e,id,d,R.parts)){fx.happy=(fx.happy||0)-1;
      if(NPC_SET.has(d.id)){n.gw={...(n.gw||{})};n.gw[d.id]=clamp((n.gw[d.id]||0)-G4_TRICK_GW,-GW_MAX,GW_MAX);}
      notes.push(`Your dirty trick on ${TN} before the ${EV} was found out. It failed, and your team lost ${G4_TRICK_FAIL} points in that event.`);}
    else notes.push(`Your dirty trick on ${TN} worked (${G4_TRICKS[d.k].p}): they lost ${G4_TRICK_PTS} points in the ${EV}.`);}
  if(Object.keys(fx).length)applyEffects(n,fx);
}

/* ── the Games page ── */
const g4On=e=>e>=GAMES_V4;
const g4F=v=>(v>=0?'+':'−')+Math.abs(v).toFixed(1);
/* my extras in an event this week, as the live results have them (drill and cheers; tricks wait for the end) */
function g4Mine(live,ev,id){const r=live&&live.res&&(live.res[ev]||[]).find(q=>q.p.id===id);return r&&r.x?r.x.v:0;}
/* "Why this score": the drill and the cheers */
function g4WhyAdd(W,live,ev,id){
  const r=live&&live.res&&(live.res[ev]||[]).find(q=>q.p.id===id),x=r&&r.x;if(!x)return W;
  const rows=W.rows.slice();let t=W.total;
  if(x.sk){rows.push([`Skill drill (your best run this week)`,x.sk]);t+=x.sk;}
  if(x.ch){rows.push([`Fans sent by ${list(x.cf.map(i=>{const X=findNation(i);return X?X.n.name:'a friend';}))}`,x.ch]);t+=x.ch;}
  return {rows,total:Math.max(0,t)};
}
/* one event's drill: the button, the best run and the runs left */
function g4SkillHTML(e,ev,en,away){
  if(!g4On(e)||OBS||away)return '';const sk=(g4SkClean(en&&en.sk)||{})[ev]||0,sn=(g4SnClean(en&&en.sn)||{})[ev]||0,left=G4_TRIES-sn;
  return `<div class="g4-sk">${left>0?`<button type="button" class="btn ghost small-btn" data-act="g4-drill" data-ev="${ev}" style="--g4c:${g4Look(ev)[1]}">${g4Ico(g4Look(ev)[0],'g4-bi')}Improve your team’s skill</button>`:''}${sk?`<span class="chip g4-skc">Skill ${sk}% · ${g4F(Math.round(G4_SK_MAX*sk/10)/10)}</span>`:''}<span class="hint">${left>0?`${left} of ${G4_TRIES} runs left this week${sk?', your best counts':''}`:'No runs left this week'}</span></div>`;
}
function g4TeamOpts(live,id,sel){
  const seen=new Set();return live.parts.filter(p=>p.id!==id&&!seen.has(p.id)&&seen.add(p.id)).sort((a,b)=>String(a.n.name).localeCompare(String(b.n.name))).map(p=>`<option value="${esc(p.id)}"${p.id===sel?' selected':''}>${esc(p.n.name)}${p.npc?'':' (player)'}</option>`).join('');
}
function g4EvOpts(evs,host){return evs.map(ev=>`<option value="${ev}">${esc(evName(ev,host))}</option>`).join('');}
const g4Name=id=>{const X=findNation(id);return X&&X.n?X.n.name:'a nation';};
/* the sections after this week's events: the novelty event and its vote, then cheers and tricks */
function g4NowHTML(e,host,en,live,away){
  if(!g4On(e)&&!g4On(e+1))return '';
  const n=S.nation,id=myId(),st=stockNow(n,Date.now());let out='';
  /* the novelty event */
  if(g4On(e)&&live.nov){const N=G4_NV[live.nov.k],rows=live.nov.rows,mi=rows.findIndex(r=>r.p.id===id),sk=(g4SkClean(en&&en.sk)||{}).nv||0,sn=(g4SnClean(en&&en.sn)||{}).nv||0,left=G4_TRIES-sn;
    out+=`<section class="section g4-nv" id="g4-nv"><p class="eyebrow">Novelty event of the week</p><h2 class="h2">${G4_CUP_SVG} ${esc(N.n)}</h2>
      <p class="muted">${Object.values(g4NovVotes(e).c).some(v=>v>0)?'Chosen by the region’s vote':'Drawn for this week (nobody voted)'}. It counts for no medals, records or achievements: the winner takes the Novelty Cup. Scores come from ${esc(N.h)}, the team’s drill and a little form.</p>
      <div class="g4-nv-row"><div><span class="lbl">Your team</span> <b class="num">${en&&!away&&mi>=0?rows[mi].v.toFixed(1):'—'}</b> <span class="hint">${away?'Staying home':mi>=0?ordinal(mi+1)+' of '+rows.length+' so far':en?'Disqualified':'Not entered'}</span></div>
      <div class="gev-lead"><span class="lbl">Leading</span>${rows.slice(0,3).map((r,i)=>`<span class="gl"><span class="medal m${i}">${i+1}</span>${r.p.id===id?'<b>'+esc(r.p.n.name)+'</b>':esc(r.p.n.name)}</span>`).join('')}</div></div>
      ${OBS||away?'':`<div class="g4-sk">${left>0?`<button type="button" class="btn ghost small-btn" data-act="g4-drill" data-ev="nv" style="--g4c:${g4Look('nv')[1]}">${g4Ico(g4Look('nv')[0],'g4-bi')}Improve your team’s skill</button>`:''}${sk?`<span class="chip g4-skc">Skill ${sk}% · ${g4F(Math.round(G4_SK_MAX*sk/10)/10)}</span>`:''}<span class="hint">${left>0?`${left} of ${G4_TRIES} runs left this week`:'No runs left this week'}</span></div>`}</section>`;}
  /* next week's novelty, by vote */
  if(g4On(e+1)){const V=g4NovVotes(e+1),mine=V.by[id]||'',tot=Object.values(V.c).reduce((a,b)=>a+b,0);
    out+=`<section class="section g4-vote" id="g4-vote"><h2 class="h2">Vote for next week’s novelty event</h2><p class="hint">The region’s players choose one of these three for ${esc(edName(e+1))}. Votes close when this week’s Games end; a tie goes to the first. ${tot?`${tot} ${tot===1?'vote':'votes'} so far.`:'No votes yet: without any, the first is held.'}</p>
      <ul class="g4-vl">${V.sh.map(k=>`<li><button type="button" class="g4-vb${mine===k?' on':''}" data-act="g4-vote" data-k="${k}" aria-pressed="${mine===k}"${OBS?' disabled':''}><b>${esc(G4_NV[k].n)}</b><span class="hint">${esc(cap1(G4_NV[k].h))}</span><span class="g4-vc num">${V.c[k]} ${V.c[k]===1?'vote':'votes'}</span></button></li>`).join('')}</ul></section>`;}
  if(!g4On(e)||OBS)return out;
  /* cheers */
  const evs=live.evs,myCh=g4ChClean(en&&en.ch)||[],chLeft=G4_CHEER_MAX-myCh.length,chMiss=lacking(G4_CHEER_COST,st);
  const got=[];for(const ev of evs){const x=g4ModOf(live.X,id,ev);if(x&&x.ch)got.push(`${list(x.cf.map(g4Name).map(esc))} in the ${esc(evName(ev,host))} (${g4F(x.ch)})`);}
  const myDt=g4DtClean(en&&en.dt),dtMiss=lacking(G4_TRICK_COST,st);
  out+=`<section class="section g4-fr" id="g4-fr"><h2 class="h2">Friends and rivals</h2>
    ${away?`<p class="hint">Your team is staying home this week, and so are its fans.</p>`:`<div class="g4-box"><h3 class="h3">Cheer for another team</h3><p class="hint">Send fans to cheer a friend’s team in one event: +${G4_CHEER_PTS} for them. A team gains at most +${G4_CHEER_CAP} from cheers in an event. ${G4_CHEER_MAX} a week, ${esc(costText(G4_CHEER_COST))} each.</p>
      ${myCh.length?`<ul class="g4-ul">${myCh.map(c=>`<li>You cheered for <b>${esc(g4Name(c.id))}</b> in the ${esc(evName(c.ev,host))}.</li>`).join('')}</ul>`:''}
      ${chLeft>0?`<div class="row g4-form"><div class="field"><label for="g4-ch-t">Team</label><select class="input" id="g4-ch-t">${g4TeamOpts(live,id)}</select></div><div class="field"><label for="g4-ch-e">Event</label><select class="input" id="g4-ch-e">${g4EvOpts(evs,host)}</select></div>
        <button type="button" class="btn small-btn" data-act="g4-cheer"${chMiss.length?' disabled':''}>Send fans · ${esc(costText(G4_CHEER_COST))}</button></div>${chMiss.length?`<p class="hint">You need ${esc(list(chMiss))} more.</p>`:''}`:`<p class="hint">Your fans are all out cheering this week.</p>`}</div>`}
    ${got.length?`<p class="g4-got">Cheering for your team: ${got.join('; ')}.</p>`:''}
    ${away?'':`<div class="g4-box g4-dt"><h3 class="h3">Dirty tricks</h3>${myDt?`<p>You ${esc(g4Deed(myDt.k,g4Name(myDt.id)))} before the ${esc(evName(myDt.ev,host))}. You will hear how it went when the Games end.</p>`
      :S.g4TrickAsk?`<div role="group" aria-labelledby="g4-dt-h"><p id="g4-dt-h">One trick a week takes ${G4_TRICK_PTS} points off a rival team in one event (at most ${G4_TRICK_CAP} from tricks in an event). Nobody knows until the Games end. <b>One trick in ${G4_TRICK_ODDS} is found out:</b> then it fails, your own team loses ${G4_TRICK_FAIL} points in that event, your people are embarrassed and the whole region hears of it.</p>
        <div class="row g4-form"><div class="field"><label for="g4-dt-t">Team</label><select class="input" id="g4-dt-t">${g4TeamOpts(live,id)}</select></div><div class="field"><label for="g4-dt-e">Event</label><select class="input" id="g4-dt-e">${g4EvOpts(evs,host)}</select></div>
        <div class="field"><label for="g4-dt-k">Trick</label><select class="input" id="g4-dt-k">${Object.keys(G4_TRICKS).map(k=>`<option value="${k}">${esc(G4_TRICKS[k].n)}</option>`).join('')}</select></div></div>
        <div class="row"><button type="button" class="btn danger small-btn" data-act="g4-trick"${dtMiss.length?' disabled':''}>Play the trick · ${esc(costText(G4_TRICK_COST))}</button><button type="button" class="btn ghost small-btn" data-act="g4-trick-no">Think better of it</button></div>${dtMiss.length?`<p class="hint">You need ${esc(list(dtMiss))} more.</p>`:''}</div>`
      :`<p class="hint">Play one dirty trick a week on a rival team. Risky.</p><p><button type="button" class="linkish small" data-act="g4-trick-ask">Play a dirty trick…</button></p>`}</div>`}</section>`;
  return out;
}
const G4_SPOON_SVG='<svg class="g4-spi" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="8" cy="8" rx="5" ry="6.2" transform="rotate(-40 8 8)" fill="#B07A45" stroke="#7A5230" stroke-width="1"/><path d="M11.5 11.5 21 21" stroke="#7A5230" stroke-width="2.6" stroke-linecap="round"/><path d="M11.5 11.5 21 21" stroke="#C99260" stroke-width="1.4" stroke-linecap="round"/></svg>';
const G4_CUP_SVG='<svg class="g4-cup" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v4a6 6 0 0 1-12 0z" fill="#9B6CC9" stroke="#6E4596" stroke-width="1"/><path d="M6 5H3.5a3 3 0 0 0 3.5 4M18 5h2.5a3 3 0 0 1-3.5 4" fill="none" stroke="#6E4596" stroke-width="1.4"/><path d="M10.5 13h3l.5 4h-4z" fill="#6E4596"/><rect x="7.5" y="17.5" width="9" height="3" rx="1" fill="#6E4596"/></svg>';
/* under a podium: the wooden spoon */
function g4SpoonHTML(R,ev,me){const s=g4Spoon(R,ev);if(!s)return '';return `<p class="g4-spoon">${G4_SPOON_SVG}<span>Wooden spoon: ${s.p.id===me?'<b>'+esc(s.p.n.name)+'</b>':esc(s.p.n.name)}</span><span class="num">${s.v.toFixed(1)}</span></p>`;}
/* last week's novelty, as a podium card */
function g4LastNovHTML(R,me){
  if(!R||!R.nov||!R.nov.rows.length)return '';
  return `<div class="g4-nvc"><p class="lbl-h">${G4_CUP_SVG} ${esc(R.nov.n)} <span class="hint">· Novelty Cup</span></p><ol class="pod">${R.nov.rows.slice(0,3).map((r,i)=>`<li class="pod-${i}"><span class="medal m${i}" aria-label="${['First','Second','Third'][i]}">${i+1}</span><span class="pod-n">${r.p.id===me?'<b>'+esc(r.p.n.name)+'</b>':esc(r.p.n.name)}</span><span class="pod-v">${r.v.toFixed(1)}</span></li>`).join('')}</ol></div>`;
}
/* the ceremony: the novelty's podium and what friends and rivals did to the team */
function g4CerHTML(R,e,me,entered,home,k){
  if(!R||!(e>=GAMES_V4))return '';let out='';
  if(R.nov&&R.nov.rows.length){const w=R.nov.rows[0];out+=`<section class="g4-cnv" style="--d:${k}"><h3>${G4_CUP_SVG} ${esc(R.nov.n)} · the Novelty Cup</h3><p class="g4-cw">${gcerFlag(w.p.n)}<span>${w.p.id===me?'<b>'+esc(w.p.n.name)+'</b>':esc(w.p.n.name)} takes the cup with ${w.v.toFixed(1)}.</span></p></section>`;}
  if(entered&&!home){const li=[];
    for(const ev of R.evs){const x=g4ModOf(R.X,me,ev),E=esc(evName(ev,R.host));if(!x)continue;
      if(x.sk)li.push(`<li><span>Skill drill, ${E}</span><span class="num">${g4F(x.sk)}</span></li>`);
      if(x.ch)li.push(`<li><span>Fans from ${esc(list(x.cf.map(g4Name)))}, ${E}</span><span class="num">${g4F(x.ch)}</span></li>`);
      for(const b of x.db)li.push(`<li><span>Someone’s dirty trick: ${esc(G4_TRICKS[b.k].p)}, ${E}</span><span class="num">${g4F(-G4_TRICK_PTS)}</span></li>`);
      if(x.dt&&x.db.length*G4_TRICK_PTS>-x.dt)li.push(`<li class="hint"><span>The judges stopped counting tricks at ${G4_TRICK_CAP} points, ${E}</span><span></span></li>`);
      if(x.cg)li.push(`<li><span>Your trick was found out, ${E}</span><span class="num">${g4F(x.cg)}</span></li>`);}
    const sp=g4Spoons(R,me);if(sp.length)li.push(`<li><span>${G4_SPOON_SVG} The wooden spoon: ${esc(list(sp.map(ev=>evName(ev,R.host))))}</span><span></span></li>`);
    if(li.length)out+=`<div class="gc-day g4-cday" style="--d:${k+1}"><p class="lbl">Friends, rivals and spoons</p><ul>${li.join('')}</ul></div>`;}
  return out;
}

/* ── the actions ── */
function g4NowEntry(){const now=Date.now(),e=edOf(now);if(!g4On(e)||!S.nation||OBS)return null;const host=gamesHost(e),cur=entryOf(S.nation,e);if(cur&&cur.bo&&!gmIsHost(host,myId())){S.gamesMsg='Your team is staying home this week.';render();return null;}return {now,e,host};}
function g4Cheer(){
  const c=g4NowEntry();if(!c)return;const id=myId(),t=(document.getElementById('g4-ch-t')||{}).value||'',ev=(document.getElementById('g4-ch-e')||{}).value||'';
  const live=gamesResults(c.e);if(!t||t===id||!live.parts.some(p=>p.id===t)||!gmEvOk(ev)||!live.evs.includes(ev))return;
  const cur=entryOf(S.nation,c.e),ch=g4ChClean(cur&&cur.ch)||[];if(ch.length>=G4_CHEER_MAX){S.gamesMsg='Your fans are all out cheering this week.';render();return;}
  const st=stockNow(S.nation,c.now),miss=lacking(G4_CHEER_COST,st);if(miss.length){S.gamesMsg='Fans cost '+costText(G4_CHEER_COST)+'. You need '+list(miss)+' more.';render();return;}
  const n=clone(S.nation);gamesEnter(n,c.now);const en=entryOf(n,c.e);
  for(const r of RES)st[r]-=G4_CHEER_COST[r]||0;n.stock=roundStock(st);n.stockAt=c.now;n._stockSet=true;
  en.ch=ch.concat({id:t,ev,t:c.now});commit(n);S.gamesMsg='';render();
  const f=document.querySelector('#main [data-act="g4-cheer"]')||document.getElementById('g4-fr');if(f)try{f.focus({preventScroll:true});}catch(x){}
  toast(`Your fans are on their way to cheer ${g4Name(t)} in the ${evName(ev,c.host)}: +${G4_CHEER_PTS} for them.`);
}
function g4Trick(){
  const c=g4NowEntry();if(!c)return;const id=myId(),t=(document.getElementById('g4-dt-t')||{}).value||'',ev=(document.getElementById('g4-dt-e')||{}).value||'',k=(document.getElementById('g4-dt-k')||{}).value||'';
  const live=gamesResults(c.e);if(!t||t===id||!live.parts.some(p=>p.id===t)||!gmEvOk(ev)||!live.evs.includes(ev)||!g4Own(G4_TRICKS,k))return;
  const cur=entryOf(S.nation,c.e);if(g4DtClean(cur&&cur.dt)){S.gamesMsg='You have played your trick for this week.';render();return;}
  const st=stockNow(S.nation,c.now),miss=lacking(G4_TRICK_COST,st);if(miss.length){S.gamesMsg='A trick costs '+costText(G4_TRICK_COST)+'. You need '+list(miss)+' more.';render();return;}
  const n=clone(S.nation);gamesEnter(n,c.now);const en=entryOf(n,c.e);
  for(const r of RES)st[r]-=G4_TRICK_COST[r]||0;n.stock=roundStock(st);n.stockAt=c.now;n._stockSet=true;
  en.dt={id:t,ev,k,t:c.now};commit(n);S.g4TrickAsk=false;S.gamesMsg='';render();
  const f=document.getElementById('g4-fr');if(f)try{f.setAttribute('tabindex','-1');f.focus({preventScroll:true});}catch(x){}
  toast(`Done: you ${g4Deed(k,g4Name(t))} before the ${evName(ev,c.host)}. You will hear how it went when the Games end.`);
}
function g4Vote(k){
  const now=Date.now(),E=edOf(now)+1;if(!g4On(E)||!S.nation||OBS||!g4Own(G4_NV,k)||!g4NovShort(E).includes(k))return;
  const n=clone(S.nation);n.games=n.games||{en:[],bids:[],ref:[],cl:[],hc:[],med:{g:0,s:0,b:0}};
  const vt=(g4VtClean(n.games.vt)||[]).filter(v=>v.e!==E);vt.push({e:E,k,t:now});n.games.vt=vt.slice(-4);
  commit(n);render();const f=document.querySelector(`#main [data-act="g4-vote"][data-k="${k}"]`);if(f)try{f.focus({preventScroll:true});}catch(x){}
  toast(`Your vote for next week’s novelty event: ${G4_NV[k].n}.`);
}

/* ── the drill's looks: an icon and a colour for every event and novelty event ── */
const G4_ICO={
  ball:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.6h-5L8 10.4z M12 3v4.5 M20.6 9.6l-4.6.8 M17.3 19.4l-2.8-4.4 M6.7 19.4l2.8-4.4 M3.4 9.6l4.6.8"/>',
  shoe:'<path d="M3 16c0-3.5 1-7.5 2-10l4 1.2c0 2 1.2 3.2 3.2 3.6l5.6 1.3c2.2.5 3.2 2 3.2 3.9v1H3z M3 19h18 M9.5 9.5l1.8-.8 M11 11.5l1.8-.8"/>',
  boat:'<path d="M4 15h16l-2.6 4H6.6z M12 3v12 M12 4l6.5 8.5H12"/><path d="M2 21.5c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1"/>',
  weight:'<path d="M9 8.5a3 3 0 1 1 6 0"/><path d="M6.8 9.5h10.4l1.4 8.8a2 2 0 0 1-2 2.2H7.4a2 2 0 0 1-2-2.2z"/>',
  crane:'<path d="M6 21V4 M6 5h14 M6 9l4-4 M18 5v4 M15 9h6v3h-6z M3 21h7"/>',
  flame:'<path d="M12 2.5c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-3 2-5 3-7 .8 1.8 1.8 2.8 3 3 0-2.5-1-4.5 0-7.5z"/><path d="M12 20a2.5 2.5 0 0 1-2.5-2.5c0-1.6 1.5-2.6 2.5-4.5 1 1.9 2.5 2.9 2.5 4.5A2.5 2.5 0 0 1 12 20z"/>',
  note:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  voice:'<circle cx="9" cy="11" r="5.5"/><path d="M7 13q2 2 4 0 M7.2 9.5h.01 M10.8 9.5h.01 M16.5 7.5q2 3.5 0 7 M19.5 5q3.5 6 0 12"/>',
  drum:'<ellipse cx="12" cy="9" rx="8" ry="3"/><path d="M4 9v7c0 1.7 3.6 3 8 3s8-1.3 8-3V9 M4.5 10.5l15 6 M19.5 10.5l-15 6 M7 2l3 5 M17 2l-3 5"/>',
  rope:'<path d="M2 10c2.5-2.5 4.5 2.5 7 0s4.5 2.5 7 0 4.5 2.5 6 1 M2 14c2.5-2.5 4.5 2.5 7 0s4.5 2.5 7 0 4.5 2.5 6 1"/>',
  pot:'<path d="M4 10h16v5.5a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5z M2 10h20 M9 7c0-1.2 1.2-1.2 1.2-2.4S9 3.4 9 2.2 M14 7c0-1.2 1.2-1.2 1.2-2.4S14 3.4 14 2.2"/>',
  flower:'<circle cx="12" cy="8.5" r="2"/><path d="M12 6.5c-1.5-3 1.5-4.5 2.5-2.5 1.8-1.5 4 .8 2.2 2.6 2 1.2.6 4.2-1.6 3.2.2 2.2-3 3-3.6.8-1.2 2-4.2.6-3.2-1.6-2.2-.2-2-3.4.2-3.4-.5-2.3 2.6-3.2 3.5-.6z M12 13v8.5 M12 18c-1.8-1.8-3.8-2-5-1 M12 17c1.8-1.8 3.8-2 5-1"/>',
  cog:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9 7 7 M17 17l2.1 2.1 M4.9 19.1 7 17 M17 7l2.1-2.1"/>',
  stamp:'<path d="M9.5 3h5v3.5L13.5 11H19v4H5v-4h5.5l-1-4.5z M5 18.5h14"/>',
  knight:'<path d="M6.5 20.5h11 M8 20.5c0-3.8 1.2-6 3.2-7.8L8 12l.8-3.2 3.2-1.2c1-2 2.4-3.6 3.6-3.6-.2 2.2 2.4 5 2.4 9.5v7"/><path d="M13 8h.01"/>',
  flask:'<path d="M9 3h6 M10 3v6L4.6 19a1.5 1.5 0 0 0 1.3 2.2h12.2a1.5 1.5 0 0 0 1.3-2.2L14 9V3 M7.2 15h9.6"/>',
  speech:'<path d="M4 4.5h16v10.5H10.5L6 19v-4H4z M8 8.5h8 M8 11.5h5"/>',
  people:'<circle cx="5.5" cy="8" r="2"/><circle cx="12" cy="8" r="2"/><circle cx="18.5" cy="8" r="2"/><path d="M2.5 19v-3.5a3 3 0 0 1 6 0V19 M9 19v-3.5a3 3 0 0 1 6 0V19 M15.5 19v-3.5a3 3 0 0 1 6 0V19"/>',
  moon:'<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z M15 3.5h4l-4 4h4"/>',
  bird:'<path d="M3.5 14c0-4 3-7 7-7 2.2 0 3.2-2.2 5.2-2.2 1.6 0 2.6 1 3.1 2.2l2.2 1-2.2 1.2c0 5-4 9-9 9-3 0-5.1-1-6.3-2.2l3-1z M9 13.5c2.2 0 4.2-1.2 5.2-3.2"/><path d="M16.2 7h.01"/>',
  iron:'<path d="M2.5 18h18.5a1 1 0 0 0 1-1c0-5-3-8.5-8-8.5H7.5l-2 4H3.5z M9 8.5V5.5h7.5 M7 21h11"/>',
  umbrella:'<path d="M12 3.5a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9z M12 12.5v6.5a2 2 0 0 1-4 0 M12 2v1.5"/>',
  cheese:'<path d="M2.5 18.5v-7.5l14-6.5 5 6.5v7.5z M2.5 11h19"/><circle cx="8" cy="14.8" r="1.3"/><circle cx="14" cy="15.5" r="1"/><circle cx="17.5" cy="13.6" r="1"/>',
  bush:'<path d="M5 18a4 4 0 0 1-.2-7.4A5 5 0 0 1 14 7a4.2 4.2 0 0 1 5.6 3.4A3.8 3.8 0 0 1 19 18z M12 18v3.5 M8 21.5h8"/>',
  chair:'<path d="M7 2.5v19 M7 12.5h10.5v9 M7 12.5v-10h9.5v10 M7 16.5h10.5"/>'
};
const G4_LOOK={national:['ball','#2E86AB'],athletics:['shoe','#E07A2E'],regatta:['boat','#1F6FA8'],strongman:['weight','#7A4E9C'],architecture:['crane','#8C6D46'],fire:['flame','#C0392B'],
  marathon:['shoe','#D9822B'],song:['note','#C2185B'],choir:['voice','#B8860B'],tattoo:['drum','#2F6D5A'],tug:['rope','#6B7B8C'],
  cookery:['pot','#D35400'],flowers:['flower','#3E8E41'],inventors:['cog','#5D6D7E'],paperwork:['stamp','#A93226'],chess:['knight','#34495E'],olympiad:['flask','#16A085'],debate:['speech','#8E44AD'],
  queue:['people','#5D6D7E'],nap:['moon','#5B7FC7'],pigeon:['bird','#7D8B99'],hurdles:['stamp','#A93226'],ironing:['iron','#C0392B'],talk:['speech','#16A085'],umbrella:['umbrella','#5B7FC7'],cheese:['cheese','#C99A06'],hedge:['bush','#2E7D32'],chairs:['chair','#8E44AD']};
function g4Look(ev){const k=ev==='nv'?g4Novelty(edOf(Date.now())):ev;return G4_LOOK[k]||G4_LOOK.national;}
const g4Ico=(k,cls)=>`<svg class="${cls||'g4-ico'}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${G4_ICO[k]||G4_ICO.ball}</svg>`;
const g4Pips=(n,on,cls)=>`<span class="g4-pips${cls?' '+cls:''}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i${i<on?' class="on"':''}></i>`).join('')}</span>`;
/* the memory drill's four tiles: a colour and a shape each */
const G4_TILE=[['#2E86AB','<path d="M12 4l9 16H3z"/>'],['#C0392B','<circle cx="12" cy="12" r="8.5"/>'],['#C99A06','<rect x="4" y="4" width="16" height="16" rx="2"/>'],['#3E8E41','<path d="M12 2.5l9.5 9.5-9.5 9.5L2.5 12z"/>']];
const g4Shape=i=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${G4_TILE[i%4][1]}</svg>`;

/* the play areas, drawn the same for the start screen (still) and the run */
function g4GaugeArc(a1,a2,r){const p=a=>[120+r*Math.sin(a*Math.PI/180),132-r*Math.cos(a*Math.PI/180)],[x1,y1]=p(a1),[x2,y2]=p(a2);return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 ${a2-a1>180?1:0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;}
function g4Stage(m,ic,D){
  if(m==='time'){let t='';for(let i=0;i<=12;i++){const a=(-90+i*15)*Math.PI/180,r0=i%3?80:74;t+=`<line x1="${(120+r0*Math.sin(a)).toFixed(1)}" y1="${(132-r0*Math.cos(a)).toFixed(1)}" x2="${(120+86*Math.sin(a)).toFixed(1)}" y2="${(132-86*Math.cos(a)).toFixed(1)}"/>`;}
    return `<svg class="g4-gauge" viewBox="0 0 240 150" aria-hidden="true"><path class="g4-g-track" d="${g4GaugeArc(-90,90,100)}"/><path class="g4-g-zone" d="${g4GaugeArc(-11,11,100)}"/><g class="g4-g-ticks">${t}</g>
      <svg class="g4-g-ic" x="104" y="76" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${G4_ICO[ic]||G4_ICO.ball}</svg>
      <g class="g4-g-needle" transform="rotate(-90 120 132)"><path d="M120 132 116.5 128 120 40 123.5 128z"/></g><circle class="g4-g-hub" cx="120" cy="132" r="9"/></svg>`;}
  if(m==='beat')return `<div class="g4-bt"><div class="g4-rings"></div><div class="g4-target"><span class="g4-tc">${g4Ico(ic)}</span><span class="g4-cnt"></span></div></div><div class="g4-dots" aria-hidden="true">${'<i></i>'.repeat(8)}</div>`;
  if(m==='pick'&&D.mach)return `<div class="g4-pk g4-mk"><div class="g4-tbar" aria-hidden="true"><i></i></div>
    <div class="g4-mach"><div class="g4-mhead"><span class="g4-mcount"><b>0</b> of 10 parts fitted</span><span class="g4-tally" aria-hidden="true"><span class="g4-ok">✓ <b>0</b></span><span class="g4-no">✗ <b>0</b></span></span></div>${g4MachineSVG()}</div>
    <div class="g4-grid g4-peg">${Array.from({length:9},(_,i)=>`<button type="button" class="g4-cell" data-i="${i}" tabindex="-1" disabled><span class="g4-pa"></span><span class="g4-wd"></span><i class="g4-fuse"></i></button>`).join('')}</div></div>`;
  if(m==='pick')return `<div class="g4-pk"><div class="g4-tbar" aria-hidden="true"><i></i></div><div class="g4-tally" aria-hidden="true"><span class="g4-ok">✓ <b>0</b></span><span class="g4-no">✗ <b>0</b></span></div>
    <div class="g4-grid">${Array.from({length:9},(_,i)=>`<button type="button" class="g4-cell" data-i="${i}" tabindex="-1" disabled><span class="g4-wd"></span><i class="g4-fuse"></i></button>`).join('')}</div></div>`;
  const sym=D.sym||['A','B','C','D'];
  return `<div class="g4-mm"><div class="g4-show"><span class="g4-card"></span></div><div class="g4-prog" aria-hidden="true"></div>
    <div class="g4-keys">${sym.map((s,i)=>`<button type="button" class="g4-key" data-i="${i}" style="--k:${G4_TILE[i%4][0]}" disabled><span class="g4-kg">${g4Shape(i)}</span><span class="g4-kw">${esc(s)}</span></button>`).join('')}</div></div>`;
}

/* ── "Build the machine" (the Inventors' Fair): the pick drill on a blueprint. Each right part flies from the pegboard into
   its outline on the machine: the gears turn, the springs bounce, the gauge climbs, and with all ten the bulb lights. A
   wrong one (a banana, the cat) makes it sputter ── */
function g4Gear(cx,cy,r,n,h){let d='';for(let i=0;i<n*4;i++){const a=i/(n*4)*Math.PI*2-Math.PI/2+Math.PI/(n*4),q=i%4,rr=q===1||q===2?r:r-h;d+=(i?'L':'M')+(cx+rr*Math.cos(a)).toFixed(1)+' '+(cy+rr*Math.sin(a)).toFixed(1);}return d+'Z';}
/* the parts and the wrong things, drawn on 40×40 */
const G4_PART={
  cog:()=>`<path d="${g4Gear(20,20,17,10,4)}" fill="#D4A94A" stroke="#7A5C1E" stroke-width="1.3" stroke-linejoin="round"/><circle cx="20" cy="20" r="9" fill="#E8C46A" stroke="#7A5C1E" stroke-width="1.1"/><circle cx="20" cy="20" r="3.4" fill="#5A4214"/>`,
  spring:()=>`<path d="M14 4h12 M14 36h12" stroke="#4E616B" stroke-width="3" stroke-linecap="round"/><path d="M20 5l9 3.5-18 4.5 18 4.5-18 4.5 18 4.5-18 4.5 9 3.5" fill="none" stroke="#9FB3BD" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>`,
  bolt:()=>`<path d="M11 5h18l4.5 6.5L29 18H11l-4.5-6.5z" fill="#9FB3BD" stroke="#4E616B" stroke-width="1.3" stroke-linejoin="round"/><path d="M15 9.5h10" stroke="#D5E1E7" stroke-width="1.6" stroke-linecap="round"/><rect x="15.5" y="18" width="9" height="18" rx="1" fill="#B7C7CF" stroke="#4E616B" stroke-width="1.3"/><path d="M15.5 22.5l9-2.4M15.5 27l9-2.4M15.5 31.5l9-2.4" stroke="#4E616B" stroke-width="1.1"/>`,
  valve:()=>`<rect x="3" y="29" width="34" height="7" rx="2" fill="#C07A3A" stroke="#6E4520" stroke-width="1.3"/><path d="M20 29v-7" stroke="#6E4520" stroke-width="3.2"/><circle cx="20" cy="14" r="10" fill="none" stroke="#C0392B" stroke-width="3.2"/><path d="M20 4.5v19M10.5 14h19M13.3 7.3l13.4 13.4M26.7 7.3 13.3 20.7" stroke="#C0392B" stroke-width="1.9"/><circle cx="20" cy="14" r="3" fill="#7E2018"/>`,
  lever:()=>`<path d="M4 37h14l-7-9z" fill="#9FB3BD" stroke="#4E616B" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 33 31 9" stroke="#4E616B" stroke-width="4.2" stroke-linecap="round"/><circle cx="11" cy="29.5" r="2.4" fill="#D5E1E7" stroke="#4E616B"/><circle cx="32" cy="8" r="5.2" fill="#C0392B" stroke="#7E2018" stroke-width="1.3"/><circle cx="30.5" cy="6.5" r="1.4" fill="#F5B7B1"/>`,
  banana:()=>`<path d="M7 9c1.5 14 11 23 27 21-1.5 3.6-5 5.5-9.5 5.5C13 35.5 5 25 5 12z" fill="#F2C94C" stroke="#A5821F" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 14c2 9 8 15 17 17" fill="none" stroke="#E0A92E" stroke-width="1.2"/><path d="M5 12 3.5 7.5l4 1.5" fill="#6B4E16" stroke="#6B4E16" stroke-linejoin="round"/>`,
  cat:()=>`<path d="M8 35V17L6 5l8.5 6.5h11L34 5l-2 12v18z" fill="#8A97A5" stroke="#3E4A55" stroke-width="1.3" stroke-linejoin="round"/><path d="M8.5 7.5l4 4M31.5 7.5l-4 4" stroke="#E8A0A0" stroke-width="1.6"/><ellipse cx="14.5" cy="20.5" rx="2.4" ry="2.8" fill="#F2C94C"/><ellipse cx="25.5" cy="20.5" rx="2.4" ry="2.8" fill="#F2C94C"/><path d="M14.5 19v3M25.5 19v3" stroke="#222" stroke-width="1.2"/><path d="M20 25l-2.2 2.2h4.4z" fill="#E8A0A0"/><path d="M2 25l10 1M2 29l10-1.5M38 25l-10 1M38 29l-10-1.5" stroke="#3E4A55" stroke-width=".9"/>`,
  teacup:()=>`<path d="M7 16h22v6a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9z" fill="#fff" stroke="#5B7FC7" stroke-width="1.7"/><path d="M29 18h3a4 4 0 0 1 0 8h-4" fill="none" stroke="#5B7FC7" stroke-width="1.7"/><path d="M3.5 34.5h30" stroke="#5B7FC7" stroke-width="2.2" stroke-linecap="round"/><path d="M11 21.5h14" stroke="#E07A9B" stroke-width="1.6"/><path d="M14 12c0-2.2 2.2-2.2 2.2-4.4M20 12c0-2.2 2.2-2.2 2.2-4.4" stroke="#9AA9B5" stroke-width="1.3" fill="none" stroke-linecap="round"/>`
};
const G4_PART_OF={Cog:'cog',Spring:'spring',Bolt:'bolt',Valve:'valve',Lever:'lever',Banana:'banana',Cat:'cat',Teacup:'teacup'};
const g4PartArt=p=>(G4_PART[p]||G4_PART.cog)();
/* the machine on its blueprint: fixed lines, and ten outlines for the parts (slot, number, x, y, scale, how it moves) */
const G4_SLOTS=[['cog',0,30,58,1.5,'spin'],['cog',1,72,50,1,'spin r'],['lever',0,14,10,1,'rock'],['spring',0,120,86,1,'boing'],['valve',0,140,14,1,'wheel'],['valve',1,228,14,1,'wheel'],['lever',1,254,86,1,'rock'],['spring',1,300,86,1,'boing'],['bolt',0,12,112,.55,''],['bolt',1,326,112,.55,'']];
function g4MachineSVG(){
  const slots=G4_SLOTS.map(([p,n,x,y,s,mv])=>`<g class="g4-slot" data-p="${p}" data-n="${n}" transform="translate(${x} ${y}) scale(${s})"><g class="g4-cl"><g class="g4-sa${mv?' g4-'+mv.split(' ').join(' g4-'):''}">${g4PartArt(p)}</g></g></g>`).join('');
  return `<svg class="g4-msvg" viewBox="0 0 360 160" aria-hidden="true">
    <g class="g4-bp"><path class="g4-bench" d="M4 152h352"/><rect class="g4-plate" x="8" y="128" width="344" height="12" rx="2"/>
      <path class="g4-pipe" d="M126 44h182"/><path class="g4-chim" d="M118 46V22h16v24"/><path d="M114 22h24"/><path d="M6 50h52"/>
      <rect class="g4-boiler" x="165" y="58" width="80" height="70" rx="9"/><path d="M165 74h80M165 112h80"/><circle cx="172" cy="66" r="1.6"/><circle cx="238" cy="66" r="1.6"/><circle cx="172" cy="120" r="1.6"/><circle cx="238" cy="120" r="1.6"/>
      <circle class="g4-gface" cx="205" cy="93" r="15"/><path d="M193 99a14 14 0 0 1 0-12M217 87a14 14 0 0 1 0 12" class="g4-gscale"/>
      <path d="M308 44V36"/><circle class="g4-bulb" cx="308" cy="25" r="11"/><path d="M304 33h8"/><path class="g4-fil" d="M304 27l2-4 2 4 2-4 2 4"/>
      <path d="M60 88 92 70" class="g4-axle"/></g>
    <g class="g4-gneedle"><path d="M205 93V81"/><circle cx="205" cy="93" r="2.6"/></g>
    ${slots}<g class="g4-smoke"></g></svg>`;
}
function g4MachProg(d,R){
  const m=d.querySelector('.g4-mach');if(!m)return;const k=R.fit||0;
  const nd=m.querySelector('.g4-gneedle');if(nd)nd.style.transform=`rotate(${-120+24*k}deg)`;
  const c=m.querySelector('.g4-mcount b');if(c)c.textContent=String(k);
  if(k>=10&&!m.classList.contains('done')){m.classList.add('done');for(let i=0;i<4;i++)setTimeout(()=>g4Puff(d,'steam'),i*220);g4Sfx('win');}
}
function g4Puff(d,kind){
  const g=d.querySelector('.g4-smoke');if(!g||g4Calm())return;
  const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',String(126+(Math.random()*6-3)));c.setAttribute('cy','20');c.setAttribute('r',kind==='soot'?'6':'5');
  c.setAttribute('class','g4-puff'+(kind==='soot'?' soot':''));c.style.setProperty('--dx',(Math.random()*20-6).toFixed(0)+'px');g.appendChild(c);setTimeout(()=>c.remove(),1300);
}
function g4Sputter(d){g4Sfx('lose');const m=d.querySelector('.g4-mach');if(!m)return;m.classList.remove('sputter');void m.getBoundingClientRect();m.classList.add('sputter');g4Puff(d,'soot');setTimeout(()=>g4Puff(d,'soot'),160);}
/* a right part flies from its card to the next empty outline of its kind, and clunks in */
function g4Fit(d,cell,p,R){
  const slot=d.querySelector(`.g4-slot[data-p="${p}"]:not(.on):not(.coming)`);if(!slot)return;slot.classList.add('coming');
  const land=()=>{if(R.dead&&!slot.isConnected)return;slot.classList.remove('coming');slot.classList.add('on');R.fit=(R.fit||0)+1;g4MachProg(d,R);g4Puff(d,'steam');g4Sfx('count');};
  const pa=cell.querySelector('.g4-pa');if(g4Calm()||!pa){land();return;}
  const a=pa.getBoundingClientRect(),b=slot.getBoundingClientRect(),f=document.createElement('div');
  f.className='g4-fly';f.innerHTML=`<svg viewBox="0 0 40 40" aria-hidden="true">${g4PartArt(p)}</svg>`;f.style.cssText='left:0px;top:0px;width:'+a.width+'px;height:'+a.height+'px';
  d.appendChild(f);const o=f.getBoundingClientRect();f.style.left=(a.left-o.left)+'px';f.style.top=(a.top-o.top)+'px';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transform=`translate(${(b.left+b.width/2-a.left-a.width/2).toFixed(1)}px,${(b.top+b.height/2-a.top-a.height/2).toFixed(1)}px) scale(${(b.width/a.width).toFixed(3)}) rotate(360deg)`;}));
  setTimeout(()=>{f.remove();land();},460);
}
/* the end of the run: it works, or it does not */
function g4MachEnd(d,R,pop){
  const k=R.fit||0,M=d.querySelector('.g4-mach');if(M)M.classList.add(k>=10?'done':k>=7?'wheeze':'dead');
  if(k>=10)pop('It works! It peeled an apple.','good');else if(k>=7)pop('It wheezes into life','ok');else pop('It coughs, and stops','bad');
  if(k<7){g4Puff(d,'soot');setTimeout(()=>g4Puff(d,'soot'),200);}g4Sfx(k>=7?'win':'lose');
}
/* the game's own sounds, if the player has them on: the drills have their own switch (Settings › Sound), whichever sound
   they play. The browser's audio is woken by the presses that open and start a drill: a beat comes from a timer, and a
   browser may keep audio that no press asked for silent. Audio can take a while to begin, and says it runs before its clock
   moves; until it does a beat is left out, or they would all sound at once */
function g4Sfx(k,ms){try{if(k==='drum'||k==='count'){g4Wake();if(SFX.ctx&&!(SFX.ctx.state==='running'&&SFX.ctx.currentTime>0))return;}if(typeof sfx==='function')sfx(k,ms||0,'games');}catch(x){}}
function g4Wake(){try{if(SND.k.games)sfxCtx();}catch(x){}}
/* ── the drill: a short game in a dialog; the best of G4_TRIES runs a week counts ── */
function g4DrillOf(ev){return ev==='nv'?(()=>{const k=g4Novelty(edOf(Date.now()));return k?G4_NV[k]:null;})():G4_DRILL[ev]||null;}
function g4DrillName(ev){const e=edOf(Date.now());if(ev==='nv'){const k=g4Novelty(e);return k?G4_NV[k].n:'the novelty event';}return evName(ev,gamesHost(e));}
/* a finished run: the best of the week is kept, every run counted */
function g4DrillSave(ev,q){
  const now=Date.now(),e=edOf(now);if(!g4On(e)||!S.nation||OBS||!(ev==='nv'?!!g4Novelty(e):gmEvOk(ev)&&edEvents(e).includes(ev)))return null;
  const cur=entryOf(S.nation,e);if(cur&&cur.bo&&gamesHost(e).id!==myId())return null;
  const sn0=(g4SnClean(cur&&cur.sn)||{})[ev]||0;if(sn0>=G4_TRIES)return null;
  q=Math.max(0,Math.min(100,Math.round(+q||0)));
  const n=clone(S.nation);gamesEnter(n,now);const en=entryOf(n,e);
  const sk=Object.assign({},g4SkClean(en.sk)||{}),sn=Object.assign({},g4SnClean(en.sn)||{});
  sn[ev]=(sn[ev]||0)+1;const best=Math.max(sk[ev]||0,q);if(best>0)sk[ev]=best;en.sn=sn;if(Object.keys(sk).length)en.sk=sk;
  commit(n);return {q,best,left:G4_TRIES-sn[ev]};
}
let G4_RUN=null;
function g4DrillOpen(ev){
  const D=g4DrillOf(ev);if(!D||OBS)return;const e=edOf(Date.now()),en=entryOf(S.nation,e),sn=(g4SnClean(en&&en.sn)||{})[ev]||0;if(sn>=G4_TRIES)return;
  let d=document.getElementById('g4-drill');if(d)d.remove();
  d=document.createElement('dialog');d.id='g4-drill';d.className='g-cer g4-dr';d.setAttribute('aria-labelledby','g4-dr-h');d.dataset.ev=ev;d.dataset.m=D.m;d.style.setProperty('--g4c',g4Look(ev)[1]);
  document.body.appendChild(d);d.addEventListener('close',()=>{g4DrillStop();d.remove();const b=document.querySelector(`#main [data-act="g4-drill"][data-ev="${ev}"]`)||document.querySelector('#main .gevs');if(b)try{b.focus({preventScroll:true});}catch(x){}},{once:true});
  d.addEventListener('click',x=>{if(x.target===d)d.close();});
  g4Wake();g4DrillIntro(d,ev,D);d.showModal();
}
function g4DrillStop(){if(G4_RUN){G4_RUN.dead=true;for(const t of G4_RUN.timers)clearTimeout(t);if(G4_RUN.raf)cancelAnimationFrame(G4_RUN.raf);G4_RUN=null;}}
function g4DrillHead(ev,D,right){const [ic]=g4Look(ev);return `<div class="g4-dh"><span class="g4-badge">${g4Ico(ic)}</span><div class="g4-dht"><p class="eyebrow">Improve your team’s skill · ${esc(g4DrillName(ev))}</p><h2 id="g4-dr-h" tabindex="-1">${esc(D.t)}</h2></div>${right||''}</div>`;}
function g4DrillIntro(d,ev,D){
  const e=edOf(Date.now()),en=entryOf(S.nation,e),sk=(g4SkClean(en&&en.sk)||{})[ev]||0,sn=(g4SnClean(en&&en.sn)||{})[ev]||0,[ic]=g4Look(ev);
  d.innerHTML=`<div class="gc-in">${g4DrillHead(ev,D,`<span class="g4-runs" title="Runs left this week">${g4Pips(G4_TRIES,G4_TRIES-sn,'g4-pl')}</span>`)}<div class="g4-stage g4-idle g4-${D.m}">${g4Stage(D.m,ic,D)}</div>
    <p class="g4-how">${esc(D.dh)}</p><p class="hint">About ten seconds. ${G4_TRIES-sn} of ${G4_TRIES} runs left this week; your best run counts for up to +${G4_SK_MAX} points${sk?` (best so far ${sk}%)`:''}. Use the big button, or press Space.</p>
    <div class="row gc-act"><button type="button" class="btn g4-go" data-g4="go" autofocus>Start</button><button type="button" class="btn ghost" data-g4="close">Not now</button></div></div>`;
  d.querySelector('[data-g4="go"]').addEventListener('click',()=>g4DrillRun(d,ev,D));d.querySelector('[data-g4="close"]').addEventListener('click',()=>d.close());
  try{d.querySelector('[data-g4="go"]').focus({preventScroll:true});}catch(x){}
}
const g4Calm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(x){return false;}};
const G4_STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.1l-5.7 3.2 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
function g4DrillDone(d,ev,D,q){
  if(!G4_RUN||G4_RUN.dead)return;g4DrillStop();const keep=D.mach?d.querySelector('.g4-mach'):null;const r=g4DrillSave(ev,q),stars=(q>=40)+(q>=70)+(q>=90),C=2*Math.PI*50;
  const W=D.say||['Superb.','Well done.','Not bad.','The coach has seen worse. Not often.'],word=W[q>=90?0:q>=70?1:q>=40?2:3];if(!D.mach)g4Sfx(q>=70?'win':q>=40?'count':'lose');
  d.innerHTML=`<div class="gc-in">${g4DrillHead(ev,D)}<div class="g4-result">
      <div class="g4-ringw">${q>=90&&typeof toastConfetti==='function'?toastConfetti():''}<svg class="g4-ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="g4-ring-bg" cx="60" cy="60" r="50"/><circle class="g4-ring-fg" cx="60" cy="60" r="50" style="stroke-dasharray:${C.toFixed(2)};stroke-dashoffset:${(C*(1-q/100)).toFixed(2)};--c0:${C.toFixed(2)}"/></svg><span class="g4-ring-n"><b class="num">${g4Calm()?q:0}</b>%</span></div>
      <div class="g4-rx"><div class="g4-stars" role="img" aria-label="${stars} of 3 stars">${[0,1,2].map(i=>`<span class="g4-star${i<stars?' on':''}" style="--i:${i}">${G4_STAR}</span>`).join('')}</div>
      <p class="g4-res" data-q="${q}"><b>${q}%.</b> ${esc(word)}</p>
      <p class="g4-best">${r?`Your best this week: <b>${r.best}%</b>, worth <b>${g4F(Math.round(G4_SK_MAX*r.best/10)/10)}</b> in the ${esc(g4DrillName(ev))}.<span class="g4-bb" aria-hidden="true"><i style="width:${r.best}%"></i></span>${g4Pips(G4_TRIES,r.left,'g4-pl')} ${r.left?`${r.left} ${r.left===1?'run':'runs'} left`:'No runs left this week'}`:'This run could not be counted.'}</p></div></div>
    ${keep?'<div class="g4-rkeep"></div>':''}
    <div class="row gc-act">${r&&r.left?`<button type="button" class="btn ghost" data-g4="again">Try again</button>`:''}<button type="button" class="btn" data-g4="close">Done</button></div></div>`;
  if(keep){const k=d.querySelector('.g4-rkeep');if(k)k.appendChild(keep);}
  /* the number counts up with the ring */
  if(!g4Calm()){const n=d.querySelector('.g4-ring-n b'),t0=performance.now();const up=t=>{if(!n.isConnected)return;const f=Math.min(1,(t-t0)/850);n.textContent=String(Math.round(q*(1-Math.pow(1-f,3))));if(f<1)requestAnimationFrame(up);};requestAnimationFrame(up);}
  const a=d.querySelector('[data-g4="again"]');if(a)a.addEventListener('click',()=>g4DrillIntro(d,ev,D));
  const c=d.querySelector('[data-g4="close"]');c.addEventListener('click',()=>d.close());try{c.focus({preventScroll:true});}catch(x){}
  render();
}
/* the run itself, one of four kinds; d._g4 holds the state (the browser check reads it) */
function g4DrillRun(d,ev,D){
  g4DrillStop();g4Wake();const R=G4_RUN={dead:false,timers:[],raf:0,m:D.m};d._g4=R;const [ic]=g4Look(ev);
  const T=(f,ms)=>{const t=setTimeout(()=>{if(!R.dead)f();},Math.max(0,ms));R.timers.push(t);return t;};
  const now=()=>performance.now(),rounds=D.m==='time'?3:D.m==='memo'?2:0;
  d.innerHTML=`<div class="gc-in">${g4DrillHead(ev,D,rounds?`<span class="g4-runs" title="Rounds">${g4Pips(rounds,0,'g4-rd')}</span>`:'')}<div class="g4-stage g4-${D.m}">${g4Stage(D.m,ic,D)}<span class="g4-pop" aria-hidden="true"></span></div>
    <p class="g4-msg hint" aria-live="polite"></p>${D.m==='time'?`<div class="row gc-act"><button type="button" class="btn g4-big" data-g4="hit">Stop!</button></div>`:D.m==='beat'?`<div class="row gc-act"><button type="button" class="btn g4-big" data-g4="hit">Tap</button></div>`:''}</div>`;
  const msg=t=>{const m=d.querySelector('.g4-msg');if(m)m.textContent=t;};
  const pop=(t,k)=>{const p=d.querySelector('.g4-pop');if(!p)return;p.textContent=t;p.className='g4-pop';void p.offsetWidth;p.className='g4-pop show '+(k||'');};
  const pip=i=>{const p=d.querySelectorAll('.g4-rd i')[i];if(p)p.classList.add('on');};
  const stage=d.querySelector('.g4-stage');
  if(D.m==='time'){
    /* three rounds: the needle swings, faster each time; stop it in the green */
    const g=d.querySelector('.g4-gauge'),zone=g.querySelector('.g4-g-zone'),nd=g.querySelector('.g4-g-needle'),W=0.14;
    R.round=0;R.scores=[];
    const put=()=>nd.setAttribute('transform',`rotate(${(-90+R.pos*180).toFixed(2)} 120 132)`);
    const start=()=>{R.c=0.2+Math.random()*0.6;R.per=[1700,1350,1050][R.round];R.t0=now();R.live=true;
      zone.setAttribute('d',g4GaugeArc(-90+180*(R.c-W/2),-90+180*(R.c+W/2),100));g.classList.remove('hit','near','miss');msg(`Round ${R.round+1} of 3`);
      R.to=T(()=>stop(true),4200);
      const step=()=>{if(R.dead||!R.live)return;const ph=((now()-R.t0)%R.per)/R.per;R.pos=ph<0.5?ph*2:2-ph*2;put();R.raf=requestAnimationFrame(step);};step();};
    const stop=late=>{if(!R.live)return;R.live=false;clearTimeout(R.to);cancelAnimationFrame(R.raf);
      const ph=((now()-R.t0)%R.per)/R.per;R.pos=ph<0.5?ph*2:2-ph*2;put();
      const dd=Math.abs(R.pos-R.c),s=late?0:dd<=W/2?1:Math.max(0,1-(dd-W/2)/0.3);R.scores.push(s);g.dataset.s=String(Math.round(s*100));
      g.classList.add(s>=1?'hit':s>=0.5?'near':'miss');pip(R.round);g4Sfx(s>=0.5?'count':'lose');
      pop(late?'Too slow!':s>=1?'Perfect!':s>=0.5?'Close!':'Missed',s>=1?'good':s>=0.5?'ok':'bad');R.round++;
      if(R.round>=3)T(()=>g4DrillDone(d,ev,D,Math.round(100*R.scores.reduce((a,b)=>a+b,0)/3)),800);else T(start,850);};
    R.hit=()=>stop(false);
    d.querySelector('[data-g4="hit"]').addEventListener('click',R.hit);try{d.querySelector('[data-g4="hit"]').focus({preventScroll:true});}catch(x){}
    start();return;
  }
  if(D.m==='beat'){
    /* three beats to count in, then eight to tap on; a ring closes on the target at every beat */
    const P=620,N=8,lead=3,AP=900;
    const rings=d.querySelector('.g4-rings'),tg=d.querySelector('.g4-target'),cnt=d.querySelector('.g4-cnt'),dots=[...d.querySelectorAll('.g4-dots i')];
    R.t0=now()+AP+200;R.beats=[];R.taps=[];R.got=Array(N).fill(null);R.extra=0;
    for(let i=0;i<lead+N;i++){const at=R.t0+i*P,sc=i>=lead;if(sc)R.beats.push(at);
      T(()=>{const r=document.createElement('i');r.className='g4-ring-a'+(sc?'':' lead');r.style.animationDuration=AP+'ms';rings.appendChild(r);T(()=>r.remove(),AP+120);},at-AP-now());
      T(()=>{tg.classList.remove('on');void tg.offsetWidth;tg.classList.add('on');cnt.textContent=i<lead?String(lead-i):'';g4Sfx(sc?'drum':'count');if(i===lead)pop('Go!','ok');msg(i<lead?`Count in: ${lead-i}`:`Beat ${i-lead+1} of ${N}`);},at-now());
      if(sc)T(()=>{const j=i-lead;if(R.got[j]===null){R.got[j]=0;dots[j].className='m';}},at+270-now());}
    R.hit=()=>{const t=now();R.taps.push(t);tg.classList.add('tap');T(()=>tg.classList.remove('tap'),120);
      let bj=-1,bd=1e9;R.beats.forEach((b,j)=>{if(R.got[j]!==null)return;const dd=Math.abs(t-b);if(dd<bd){bd=dd;bj=j;}});
      if(bj>=0&&bd<=260){const s=bd<=120?1:0.5;R.got[bj]=s;dots[bj].className=s===1?'p':'g';pop(s===1?'Perfect':'Good',s===1?'good':'ok');}else{R.extra++;pop('Off beat','bad');}};
    d.querySelector('[data-g4="hit"]').addEventListener('click',R.hit);try{d.querySelector('[data-g4="hit"]').focus({preventScroll:true});}catch(x){}
    T(()=>{const s=R.got.reduce((a,v)=>a+(v||0),0);g4DrillDone(d,ev,D,Math.round(100*Math.max(0,Math.min(1,(s-0.25*R.extra)/N))));},R.t0+(lead+N)*P+400-now());
    return;
  }
  if(D.m==='pick'){
    /* fourteen cards in a 3×3 grid, ten wanted and four not: tap the wanted ones before their fuse runs out */
    const cells=[...d.querySelectorAll('.g4-cell')],G=D.good||['Yes'],B=D.bad||['No'],items=[],STEP=680,LIFE=1150;
    for(let i=0;i<10;i++)items.push({g:1,w:G[i%G.length]});for(let i=0;i<4;i++)items.push({g:0,w:B[i%B.length]});
    for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}
    R.items=items;R.hits=0;R.bad=0;const total=300+items.length*STEP+LIFE;
    const bar=d.querySelector('.g4-tbar i');bar.style.animationDuration=total+'ms';bar.classList.add('run');
    const tally=()=>{d.querySelector('.g4-ok b').textContent=R.hits;d.querySelector('.g4-no b').textContent=R.bad;};
    const show=(it,k)=>{const free=cells.filter(c=>!c.dataset.on);if(!free.length)return;const c=free[Math.floor(Math.random()*free.length)];
      c.dataset.on='1';c.dataset.g=String(it.g);c.dataset.k=String(k);c.querySelector('.g4-wd').textContent=it.w;const pa=c.querySelector('.g4-pa');if(pa)pa.innerHTML=`<svg viewBox="0 0 40 40" aria-hidden="true">${g4PartArt(G4_PART_OF[it.w])}</svg>`;c.style.setProperty('--life',LIFE+'ms');c.disabled=false;c.tabIndex=0;c.classList.remove('ok','no','up');void c.offsetWidth;c.classList.add('up');
      T(()=>{if(c.dataset.k===String(k)){delete c.dataset.on;delete c.dataset.g;c.querySelector('.g4-wd').textContent='';const pa=c.querySelector('.g4-pa');if(pa)pa.innerHTML='';c.disabled=true;c.tabIndex=-1;c.classList.remove('up','ok','no');}},LIFE);};
    cells.forEach(c=>c.addEventListener('click',()=>{if(!c.dataset.on||c.dataset.done===c.dataset.k)return;c.dataset.done=c.dataset.k;
      if(c.dataset.g==='1'){R.hits++;c.classList.add('ok');pop('+1','good');if(D.mach)g4Fit(d,c,G4_PART_OF[R.items[+c.dataset.k].w],R);}else{R.bad++;c.classList.add('no');pop(D.mach?'That is not a part':'Oops','bad');if(D.mach)g4Sputter(d);}tally();msg(`${R.hits} right${R.bad?`, ${R.bad} wrong`:''}`);}));
    items.forEach((it,k)=>T(()=>show(it,k),300+k*STEP));
    const q=()=>Math.round(100*Math.max(0,Math.min(1,(R.hits-R.bad)/10)));
    if(D.mach)T(()=>{msg('Switching it on…');g4MachEnd(d,R,pop);T(()=>g4DrillDone(d,ev,D,q()),1500);},total+500);
    else T(()=>g4DrillDone(d,ev,D,q()),total+50);
    return;
  }
  /* memo: two sequences, of four and five; watch the tiles light up, then repeat them */
  const sym=D.sym||['A','B','C','D'],card=d.querySelector('.g4-card'),keys=[...d.querySelectorAll('.g4-key')],prog=d.querySelector('.g4-prog');R.got=0;R.total=9;R.round=0;
  const showCard=i=>{card.innerHTML=i<0?'':`<span class="g4-cg" style="color:${G4_TILE[i%4][0]}">${g4Shape(i)}</span>${esc(sym[i])}`;card.classList.remove('flip');void card.offsetWidth;if(i>=0)card.classList.add('flip');};
  const play=()=>{const L=R.round?5:4;R.seq=Array.from({length:L},()=>Math.floor(Math.random()*sym.length));R.in=[];keys.forEach(k=>k.disabled=true);stage.classList.remove('ask');msg(`Watch: ${L} in a row`);
    prog.innerHTML=Array.from({length:L},()=>'<i></i>').join('');
    R.seq.forEach((v,i)=>{T(()=>{showCard(v);keys[v].classList.add('lit');},400+i*800);T(()=>{keys[v].classList.remove('lit');},400+i*800+600);});
    T(()=>{showCard(-1);card.textContent='Your turn';keys.forEach(k=>k.disabled=false);stage.classList.add('ask');msg('Now repeat them in order');try{keys[0].focus({preventScroll:true});}catch(x){}},400+L*800);};
  keys.forEach(k=>k.addEventListener('click',()=>{if(!R.seq||R.in.length>=R.seq.length)return;const i=+k.dataset.i,j=R.in.length,good=R.seq[j]===i;R.in.push(i);if(good)R.got++;
    showCard(i);k.classList.remove('good','bad');void k.offsetWidth;k.classList.add(good?'good':'bad');const pd=prog.children[j];if(pd)pd.className=good?'p':'m';
    if(R.in.length===R.seq.length){keys.forEach(x=>x.disabled=true);stage.classList.remove('ask');pip(R.round);R.round++;pop(R.in.every((v,x)=>v===R.seq[x])?'All right!':'Nearly',R.in.every((v,x)=>v===R.seq[x])?'good':'ok');
      if(R.round>=2)T(()=>g4DrillDone(d,ev,D,Math.round(100*R.got/R.total)),700);else T(play,900);}}));
  play();
}
/* Space presses the drill's big button, wherever the focus is in the dialog */
document.addEventListener('keydown',x=>{if(x.key!==' '&&x.code!=='Space')return;const d=document.getElementById('g4-drill');if(!d||!d.open||!G4_RUN||!G4_RUN.hit)return;if(x.target&&x.target.closest&&x.target.closest('[data-g4="hit"]'))return;x.preventDefault();G4_RUN.hit();});
document.addEventListener('click',x=>{
  const b=x.target&&x.target.closest&&x.target.closest('[data-act]');if(!b||!S.nation||OBS)return;const a=b.dataset.act;
  if(a==='g4-drill'){g4DrillOpen(b.dataset.ev);return;}
  if(a==='g4-cheer'){g4Cheer();return;}
  if(a==='g4-trick-ask'){S.g4TrickAsk=true;render();const f=document.getElementById('g4-dt-t');if(f)try{f.focus({preventScroll:true});}catch(e){}return;}
  if(a==='g4-trick-no'){S.g4TrickAsk=false;render();const f=document.querySelector('#main [data-act="g4-trick-ask"]');if(f)try{f.focus({preventScroll:true});}catch(e){}return;}
  if(a==='g4-trick'){g4Trick();return;}
  if(a==='g4-vote'){g4Vote(b.dataset.k);return;}
});

/* ── the region chat: cheers as they are sent, and tricks found out once the Games end ── */
function g4ChatLines(e,out){
  for(const q of [e-1,e]){if(!g4On(q))continue;
    for(const x of allNations()){if(x.npc)continue;const en=entryOf(x.n,q);if(!en||en.bo)continue;
      (g4ChClean(en.ch)||[]).forEach((c,i)=>{if(c.t>0&&c.id!==x.id)out.push({id:'gm-ch-'+q+'-'+x.id+'-'+i,t:Math.max(edStart(q)+3000,c.t),sys:'games',gk:'cheer',e:q,a:x.id,b:c.id,ev:c.ev});});}}
  if(g4On(e-1))for(const T of g4TricksAt(e-1))if(T.caught)out.push({id:'gm-sc-'+(e-1)+'-'+T.id,t:edStart(e)+2000,sys:'games',gk:'scandal',e:e-1,a:T.id,b:T.d.id,ev:T.d.ev,k:T.d.k});
}
function g4ChatBits(m,who){
  const A=findNation(m.a),B=findNation(m.b),an=A&&A.n?A.n.name:'A nation',bn=B&&B.n?B.n.name:'a rival',host=gamesHost(m.e),E=esc(gmEvOk(m.ev)?evName(m.ev,host):'Games');
  if(m.gk==='cheer'){let fl='';try{fl=A?flagSVG(A.n.flag,'Flag of '+an):'';}catch(x){}return {lab:'The Games · Fans',fl,x:`${who(m.a,an)} sent fans to cheer ${B&&!B.npc?who(m.b,bn):esc(bn)} in the ${E}.`};}
  if(m.gk==='scandal'){const k=g4Own(G4_TRICKS,m.k)?m.k:'band';return {lab:'The Games · Scandal',fl:G4_SPOON_SVG,x:`${who(m.a,an)} was caught trying a dirty trick on ${B&&!B.npc?who(m.b,bn):esc(bn)} before the ${E} at ${esc(edName(m.e))}: ${esc(G4_TRICKS[k].p)}. The trick failed, and the judges took ${G4_TRICK_FAIL} points off.`};}
  return null;
}
/* the results line's extra: the novelty winner */
function g4ChatRes(R){return R&&R.nov&&R.nov.rows[0]?` The Novelty Cup (${esc(R.nov.n)}): ${esc(R.nov.rows[0].p.n.name)}.`:'';}

/* ── the Dispatch: the novelty winner and the scandals on the day the results are in ── */
function g4Dsp(C,out,e,di){
  if(di!==0||!g4On(e-1)||typeof gwkWait==='function'&&gwkWait(e-1,'r',Date.now()))return;const q=e-1,R=gamesResults(q),G=edName(q);
  if(R.nov&&R.nov.rows[0]){const w=R.nov.rows[0],N=dspClean(w.p.n.name,40),EV=dspClean(R.nov.n,40);
    out.push({k:'gnv:'+q,t:C.from,sec:'sport',kick:'Novelty Cup',w:5,h:dspPick([`${N} wins the ${EV}`,`${EV}: the cup goes to ${N}`,`${N} lift the Novelty Cup`],C.no,'gnv'),
      b:`${N} won the ${EV} at ${G}, ${dspPick(['to polite applause','to the bafflement of the foreign press','in front of a crowd of several hundred and one dog','after a steward’s inquiry lasting most of the afternoon'],C.no,'gnvb')}. The Novelty Cup counts for no medals, which nobody in ${N} has mentioned.`,who:[w.p.id],go:'games'});}
  for(const T of g4TricksAt(q).filter(x=>x.caught).slice(0,2)){const N=dspClean(T.n.name,40),X=findNation(T.d.id),V=dspClean(X&&X.n?X.n.name:'a rival',40),EV=dspClean(evName(T.d.ev,R.host),40);
    out.push({k:'gsc:'+q+':'+T.id,t:C.from,sec:'sport',kick:'Scandal',w:7,h:`${N} caught playing dirty at ${G}`,b:`Officials say ${N} ${g4Deed(T.d.k,V)} before the ${EV}. The trick failed: ${V} competed as normal and the judges docked ${N} ${G4_TRICK_FAIL} points.`,who:[T.id,T.d.id],go:'games'});}
}

/* ── keepsakes: three wooden spoons, three Novelty Cups ── */
GAMES_KEEP.push(['t-gallant','sp',3],['t-eccentric','nw',3]);
Object.assign(UNLOCKS,{'t-gallant':{k:'title',n:'the Gallant',src:'games'},'t-eccentric':{k:'title',n:'the Eccentric',src:'games'}});
const g4KeepWord=(w,t)=>w==='sp'?`wooden spoon${t===1?'':'s'}`:w==='nw'?`Novelty Cup${t===1?'':'s'}`:w==='g'?`gold${t===1?'':'s'}`:`medal${t===1?'':'s'}`;

/* the browser tests' window */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GF={GAMES_V4,G4_SK_MAX,G4_TRIES,G4_CHEER_PTS,G4_CHEER_CAP,G4_CHEER_MAX,G4_TRICK_PTS,G4_TRICK_FAIL,G4_TRICK_CAP,G4_NV,G4_DRILL,G4_TRICKS,g4Mods,g4NovShort,g4NovVotes,g4Novelty,g4Spoon,g4Spoons,g4TricksAt,g4Caught,g4DrillSave,g4DrillOpen,g4Vote,gamesResults,gamesCount};}catch(e){}
