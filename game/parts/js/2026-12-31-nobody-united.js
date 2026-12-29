/* ───────── Nobody United: the worst club in the country writes to the player (docs/nobody-united.md) ─────────
   A citizen story in letters, as Willow Street's is (0600, 0610), of which this is Act I: eight letters from Nobody
   United, the club of one of the nation's own towns, the first after 1,100 enacted edicts. The letters are written for
   each of the eight kinds of state (js/2026-12-31-nobody-letters.js); what the player's answers did is the same in all.
     n.nu    private: {v: 1, c: a record for each letter resolved (nuRec), tn ci sp an one: the club's town (its name, its
             city's id), sport and mascot as letter 1 found them, sh: the shirt, once the player has chosen it}
     n.nul   shared: the land credits it brought (3 a letter answered), so that every player counts them
     n.nus   shared: the club's shirt, once Act I is over; it lies in a case in the office
   The facts (nuFacts) are never stored: they follow from the answers. */
const NU_AT=[1100,1175,1225,1275,1325,1375,1425,1475],NU_N=NU_AT.length,NU_GAP=10,NU_LAND=3,NU_IDS=NU_AT.map((a,k)=>'nu-'+(k+1));
const nuK=id=>NU_IDS.indexOf(id);
/* which letters bring something for Customise beside their land */
const NU_KEEP={1:'e-whistle',4:'f-scarf',7:'t-goodloser'};
/* who writes each letter, and its three answers in every kind of state: [what it does to the nation, the facts it leaves].
   The facts: lf the rule, one last season or one win; tm the old players, trials or the works; mg Magda Gantry back, at
   the fence or banned; mn the state's money, the tin or Mr Moule; sh the shirts; fp the point claimed, let stand (and w1, a
   win on paper) or played again; ky the key sent, the state looked first, or not found; th what became of the order.
   ht, sk and fr add up: the town's Heart, the team's Skill, and Fairness. A Skill of 3 wins the last match */
const NU_STEPS=[
  ['ib',[[{happy:2,culture:1,econ:-1},{lf:'rule',ht:1}],[{pol:1,culture:1,happy:-1},{lf:'last',sk:1}],[{econ:1,tour:1,equal:-1},{lf:'one',fr:1}]]],
  ['zc',[[{culture:2,happy:1,health:-1},{tm:'old',fr:1}],[{happy:2,equal:1,econ:-1},{tm:'open',ht:1}],[{econ:1,culture:1,wealth:-1},{tm:'works',sk:1}]]],
  ['ib',[[{civil:2,happy:1,pol:-1},{mg:'back',sk:2}],[{happy:1,weird:1,corrupt:1},{mg:'fence',sk:1,ht:1}],[{corrupt:-1,pol:1,happy:-1},{mg:'ban',fr:1}]]],
  ['hr',[[{culture:1,equal:1,econ:-1},{mn:'state',sk:1}],[{happy:2,culture:1,wealth:-1},{mn:'tin',ht:1}],[{econ:1,weird:1,happy:1},{mn:'moule',fr:1}]]],
  ['hr',[[{happy:2,culture:1,equal:1},{sh:'town',ht:1}],[{culture:2,happy:1,civil:-1},{sh:'nation',sk:1}],[{culture:1,tour:1,weird:1},{sh:'new',ht:1}]]],
  ['zc',[[{pol:1,econ:1,happy:-1},{fp:'claim',w1:'yes',fr:-1}],[{happy:2,corrupt:-1,econ:-1},{fp:'stand',fr:1,ht:1}],[{econ:1,tour:1,happy:1},{fp:'again',sk:1}]]],
  ['ib',[[{civil:1,happy:1,corrupt:-1},{ky:'key',fr:1}],[{safety:1,civil:-1,pol:-1},{ky:'state'}],[{pol:-1,culture:1,happy:1},{ky:'shut',ht:1}]]],
  ['ib',[[{pol:2,corrupt:-1,happy:1},{th:'public',ht:1,fr:1}],[{corrupt:-1,safety:1,pol:-1},{th:'quiet',fr:1}],[{civil:1,happy:1,corrupt:1},{th:'asked',ht:1}]]]
];
const nuBy=k=>NU_STORY.who[NU_STEPS[k][0]];
/* the facts after these answers (o, one a letter; -1 a letter filed unanswered leaves none) */
function nuFacts(h){
  const x={ht:0,sk:0,fr:0};
  h.forEach((o,k)=>{const s=NU_STEPS[k]&&NU_STEPS[k][1][o];if(s)for(const [q,v] of Object.entries(s[1]))x[q]=typeof v==='number'?x[q]+v:v;});
  return x;
}

/* ── the letters as edicts: after every other edict, so no number moves, and never drawn at random (fo). Their words come
   from where the story stands ({NU…}, resolved by fill below) ── */
const NU_ISSUES=NU_STEPS.map(([,o],k)=>({id:NU_IDS[k],c:'society',nu:k+1,t:'{NUT}',q:'{NUQ}',o:o.map(([e],i)=>({t:'{NU'+(i+1)+'}',e,fx:'{NUX'+(i+1)+'}'}))}));
for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;}
/* letter 5 asks for the shirt: each motion shows the one it would bring, and the player makes it their own (docs/edict-colours.md) */
ISSUE_BY_ID[NU_IDS[4]].o.forEach((o,i)=>{o.hue={ask:'The shirt',q:['First colour','Second colour'],pt:1,d:n=>nuDye(n,i),later:'You can change it later, on the story’s own page.'};});

/* ── where the story stands ── */
function nuOf(n){const w=n&&n.nu;return w&&w.v===1&&Array.isArray(w.c)?w:null;}
const nuDone=n=>{const w=nuOf(n);return w?w.c.length:0;};
/* the club's town: the newest and least built of the nation's own cities beside the capital (not one that was captured);
   a nation without one has the club at the last stop of the capital's tram line */
const nuCities=n=>n&&Array.isArray(n.cities)?n.cities.filter(c=>c&&c.id):[];
function nuTown(n){
  const cap=cellOf(n&&n.loc),l=nuCities(n).filter(c=>c.c!==cap&&!c.cq&&c.nm).sort((a,b)=>(a.b||[]).length-(b.b||[]).length||(b.t||0)-(a.t||0)||(a.id<b.id?-1:1));
  const w={sp:wsName(n&&n.sport),an:wsName(n&&n.animal)};
  return l.length?{tn:wsName(l[0].nm),ci:String(l[0].id),...w}:{tn:'Tramway End',one:1,...w};
}
/* what a letter needs to read the same whenever it is opened: with letter 1 the club's town, sport and mascot, which the
   story keeps from then on; ex, once the club's city is no longer the nation's */
function nuCtx(n,k){
  const c={v:1,k,f:fdFam(n)},w=nuOf(n);if(!k)return Object.assign(c,nuTown(n));
  if(w&&w.ci&&!nuCities(n).some(x=>String(x.id)===w.ci))c.ex=1;return c;
}
const NU_WHERE=['tn','ci','sp','an','one'],nuPick=x=>{const o={};for(const k of NU_WHERE)if(x&&x[k]!==undefined)o[k]=x[k];return o;};
function nuWhere(x){
  const o={};if(!x||typeof x!=='object')return o;
  for(const k of ['tn','sp','an'])if(typeof x[k]==='string'&&wsName(x[k]))o[k]=wsName(x[k]);
  if(x.one===1)o.one=1;else if(typeof x.ci==='string'&&/^[\w:.-]{1,60}$/.test(x.ci))o.ci=x.ci;return o;
}
function nuCtxNorm(c,k){
  if(!c||typeof c!=='object'||c.v!==1||c.k!==k||!WS_FAMS.includes(c.f))return null;
  const o={v:1,k,f:c.f};if(c.ex===1)o.ex=1;return k?o:Object.assign(o,nuWhere(c));
}
/* the context with everything its text reads: the story as it stood when the letter came */
function nuFull(n,c){
  const w=nuOf(n),A=(w?w.c:[]).slice(0,c.k),o=Object.assign(nuPick(w&&w.tn?w:nuTown(n)),c),city=o.ci&&nuCities(n).find(x=>String(x.id)===o.ci);
  o.town=city&&wsName(city.nm)||o.tn;o.last=A[A.length-1]||null;o.x=nuFacts(A.map(r=>r.o));return o;
}
/* a nation as the club knows it: the sport it plays and its mascot stay what they were in letter 1 */
const nuAs=(n,c)=>n&&(c.sp&&c.sp!==n.sport||c.an&&c.an!==n.animal)?{...n,sport:c.sp||n.sport,animal:c.an||n.animal}:n;

/* ── the text ── */
function nuTerm(a,c){
  if(a[0]==='!')return !nuTerm(a.slice(1),c);if(a==='one')return !!c.one;
  let m=/^(ht|sk|fr)(\d)$/.exec(a);if(m)return c.x[m[1]]>=+m[2];
  m=/^(\w+):([\w/-]+)$/.exec(a);if(!m)throw new Error('unknown condition '+a);return m[2].split('/').includes(c.x[m[1]]||'-');
}
function nuText(t,c){
  const S0=NU_STORY;t=String(t==null?'':t);for(let i=0;i<4&&t.includes('{~');i++)t=t.replace(/\{~(\w+)\}/g,(m,k)=>S0.sh[k]||'');
  return wsTidy(t.replace(WS_DSL,(m,q,yes,no)=>q.split('&').every(a=>nuTerm(a,c))?yes:no||'').replace(/\{(TOWN|COM)\}/g,(m,k)=>k==='COM'?S0.fam[c.f].com:c.town));
}
/* the letter, a paragraph each: what changed since the last one comes first (another kind of state, the town lost, a letter
   that had no answer) */
function nuParas(c){
  const S0=NU_STORY,l=c.last,out=[];
  if(l&&l.f&&l.f!==c.f)out.push(S0.trans[c.f]);
  if(c.ex&&!(l&&l.ex))out.push(S0.exile);
  if(l&&l.o===-1)out.push(nuBy(c.k).un);
  return out.map(t=>nuText(t,c)).concat(nuText(S0.fam[c.f].L[c.k].q,c).split(/\n\n+/)).filter(Boolean);
}
const nuSaid=(c,i)=>nuText(NU_STORY.fam[c.f].L[c.k].o[i][0],c),nuCame=(c,i)=>nuText(NU_STORY.fam[c.f].L[c.k].o[i][1],c);
function nuPiece(c,q){
  if(!c)return q==='T'?'A letter from Nobody United':q==='Q'?'A letter from Nobody United, the worst club in the country.':q[0]==='X'?'a letter from Nobody United has been answered':'Answer the letter';
  return q==='T'?NU_STORY.t[c.k]:q==='Q'?nuParas(c).join(' '):q[0]==='X'?nuText(NU_STORY.fx[c.k][+q[1]-1],c):nuSaid(c,+q-1);
}
fill=(f=>function(t,n,x){
  if(typeof t!=='string'||t.indexOf('{NU')<0)return f.apply(this,arguments);
  const c=x&&x.nu&&n?nuFull(n,x.nu):null;
  return f.call(this,t.replace(/\{NU(T|Q|[123]|X[123])\}/g,(m,q)=>nuPiece(c,q)),c?nuAs(n,c):n,x);
})(fill);

/* ── reading a stored story: bounded, and known values only ──
   a record: o the answer (0 to 2, -1 filed unanswered), f the kind of state it was written for, t when, e the enacted
   edicts then, x what the history says of it, ex the club was playing outside its town */
function nuRec(r){
  if(!r||typeof r!=='object'||!Number.isInteger(r.o)||r.o<-1||r.o>2)return null;
  const o={o:r.o,f:WS_FAMS.includes(r.f)?r.f:'',t:Number.isFinite(r.t)&&r.t>0?r.t:0,e:Number.isInteger(r.e)&&r.e>=0&&r.e<=1e7?r.e:0,x:wsStr(r.x,240)};if(r.ex===1)o.ex=1;return o;
}
function nuNorm(raw,n){
  const w={v:1,c:[]};
  if(raw&&typeof raw==='object'&&raw.v===1&&Array.isArray(raw.c)){
    for(const r of raw.c.slice(0,NU_N)){const o=nuRec(r);if(!o)break;w.c.push(o);}
    if(w.c.length)Object.assign(w,nuWhere(raw));const s=nuShirtNorm(raw.sh);if(s&&w.c.length>4)w.sh=s;
  }else for(const id of NU_IDS){/* a record that was lost: what the last decisions still hold */
    const a=(Array.isArray(n.answered)?n.answered:[]).filter(a=>a&&a.id===id).pop();if(!a)break;w.c.push(nuRec({o:clamp(a.o,-1,2),t:a.t,x:a.fx,e:0}));}
  return w.c.length?w:null;
}
function nuLand(n){const w=nuOf(n);return w?w.c.filter(r=>r.o>=0).length*NU_LAND:0;}
/* the shared half, from the story itself */
function nuShare(n){
  const l=nuLand(n);if(l)n.nul=l;else delete n.nul;
  if(nuDone(n)>=NU_N){const h=n.nus&&n.nus.h===1;n.nus=nuShirt(n);if(h)n.nus.h=1;}else delete n.nus;
}
NORM_HOOKS.push((n,d)=>{
  const w=d&&d.nu||d&&Array.isArray(d.inbox)?nuNorm(d.nu,n):null;if(w)n.nu=w;else delete n.nu;
  /* the letter on the desk keeps what it arrived with; one that is not the letter the story waits for leaves the desk */
  const src=Array.isArray(d&&d.inbox)?d.inbox:[],next=nuDone(n);let held=false;
  n.inbox=n.inbox.filter(x=>{const k=nuK(x.id);if(k<0)return true;
    const raw=src.find(y=>y&&y.id===x.id&&y.at===x.at),c=nuCtxNorm(raw&&raw.nu,k);if(held||k!==next||!c)return false;held=true;x.nu=c;return true;});
  if(w){n.nus=d.nus&&d.nus.h===1?{h:1}:null;nuShare(n);return;}
  if(d&&Number.isInteger(d.nul)&&d.nul>0&&d.nul<=NU_N*NU_LAND&&d.nul%NU_LAND===0)n.nul=d.nul;else delete n.nul;
  const s=d&&nuShirtNorm(d.nus,1);if(s){n.nus=s;if(d.nus.h===1)s.h=1;}else delete n.nus;
});

/* ── delivery: in an ordinary arrival slot, as Willow Street's letters come ──
   One story letter on the desk at a time, Willow Street's first; and NU_GAP edicts between two of these, for a nation that
   was past the first counts when the story began. The count is Willow Street's (wsOf(n).e), which leaves letters out */
function nuNeed(n){const w=nuOf(n),k=w?w.c.length:0;return k>=NU_N?Infinity:Math.max(NU_AT[k],k?w.c[k-1].e+NU_GAP:0);}
const nuCount=n=>{const w=wsOf(n);return w?w.e:0;};
function nuDue(n){
  if(!n||n.npc||!n.name||nuCount(n)<nuNeed(n))return -1;
  return (n.inbox||[]).some(x=>nuK(x.id)>=0||wsK(x.id)>=0)?-1:nuDone(n);
}
nextEntry=(f=>function(m){
  const k=nuDue(m);if(k<0||wsChainDue(m)||wsDue(m))return f.apply(this,arguments);
  return {id:NU_IDS[k],at:m.issueClock,nu:nuCtx(m,k)};
})(nextEntry);

/* ── deciding ── */
let NU_ACT=null;
/* the letters' text is a file of its own: an answer waits until it is in, or the history would keep a hole */
const nuIn=()=>{if(typeof lteReady!=='function'||lteReady('nu'))return true;lteLoad('nu').catch(()=>{});toast('The letter is still loading. Try again in a moment.');return false;};
answer=(f=>function(id){
  if(nuK(id)<0||!S.nation)return f.apply(this,arguments);
  const x=syncInbox(S.nation,Date.now()).inbox.find(x=>x.id===id);if(!x||!x.nu||!nuIn())return;
  /* the shirt is kept once the player has touched it; until then it follows the answer (nuDye) */
  const h=id===NU_IDS[4]&&edcMade(id,+arguments[1])?edcHue(S.nation,ISSUE_BY_ID[id],+arguments[1]):null;
  NU_ACT={id,ctx:x.nu,sh:h&&nuShirtNorm({a:h.c[0],b:h.c[1],p:h.p})};
  try{const r=f.apply(this,arguments);if(S.result&&S.result.id===id)S.result.ctx=Object.assign({},S.result.ctx,{nu:x.nu});return r;}finally{NU_ACT=null;}
})(answer);
/* a veto files the letter unanswered: the story goes on, and remembers */
dismiss=(f=>function(id){
  const k=nuK(id);if(k<0||!S.nation)return f.apply(this,arguments);
  const now=Date.now(),n=clone(syncInbox(S.nation,now)),x=n.inbox.find(x=>x.id===id);if(!x||!nuIn())return;
  NU_ACT={id,ctx:x.nu};
  try{markSeen(n,id);if(deskN(n.inbox)>=edictCapAt(now))n.issueClock=now;n.inbox=n.inbox.filter(x=>x.id!==id);
    n.answered.push({id,o:-1,t:now,fx:''});n.answered=n.answered.slice(-80);commit(n);}finally{NU_ACT=null;}
  S.openIssue=null;render();window.scrollTo(0,0);
  toast(`Filed unanswered. ${nuBy(k).n} will not hear back${k<NU_N-1?', and the next letter will remember it':''}.`);
})(dismiss);
/* at every commit: a letter decided since the last record moves the story on, once */
COMMIT_HOOKS.unshift((n,old)=>{
  if(!n||n.npc||!n.name)return [];const out=[];
  if(old&&old.founded===n.founded&&old.seed===n.seed){
    const had=new Set((old.answered||[]).filter(a=>nuK(a.id)>=0).map(a=>a.id+a.t));
    for(const a of n.answered||[]){const k=nuK(a.id);if(k<0||had.has(a.id+a.t)||k!==nuDone(n))continue;
      const c=NU_ACT&&NU_ACT.id===a.id?NU_ACT.ctx:((old.inbox||[]).find(x=>x.id===a.id)||{}).nu||nuCtx(old,k),w=nuOf(n);
      const r={o:a.o,f:c.f,t:a.t,e:nuCount(n),x:wsStr(a.fx,240)};if(c.ex)r.ex=1;
      n.nu={...(w||{v:1,...nuPick(c)}),c:(w?w.c:[]).concat(r),...(NU_ACT&&NU_ACT.id===a.id&&NU_ACT.sh?{sh:NU_ACT.sh}:{})};
      if(k===NU_N-1)out.push(`Nobody United: Act I is complete, with ${n.nu.c.filter(r=>r.o>=0).length} of eight letters answered. The club’s shirt lies in a case in your office.`);}
  }
  if(nuOf(n))nuShare(n);
  return out;
});
geoAfter=(f=>function(n,opt,ent){
  const l=f.apply(this,arguments)||[],k=nuK(ent&&ent.id);
  if(k>=0&&n&&!n.npc)l.push(['Nobody United',`${NU_LAND} land credits to spend on the map${NU_KEEP[k]?`, and new in Customise: ${achUnlockWords(NU_KEEP[k])}`:''}.`]);
  return l;
})(geoAfter);
landEarned=(f=>function(n){return f.apply(this,arguments)+(n&&Number.isInteger(n.nul)?n.nul:0);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+(n&&Number.isInteger(n.nul)?n.nul:0);})(earnedAt);

/* ── the Edicts desk: the row, the letter and what came of it ── */
function nuNext(n,v,now){
  const k=nuDone(n);if(k>=NU_N)return 'Nobody United will write again';
  if(v.inbox.some(x=>nuK(x.id)>=0))return `Letter ${k+1} is waiting for you`;
  const need=nuNeed(n),e=nuCount(n);
  return e<need?`Letter ${k+1} comes at ${fmt0(need)} enacted edicts, you have ${fmt0(e)}`:`Letter ${k+1} arrives ${deskN(v.inbox)>=edictCapAt(now)?'once your desk has room':awayOn(n,now)?'after your holiday':v.inbox.some(x=>wsK(x.id)>=0)?'after the letter from Willow Street':'with a coming edict'}`;
}
issuesView=(f=>function(v){
  const h=f.apply(this,arguments),x=v.inbox.find(e=>nuK(e.id)>=0);if(!x||!x.nu||!S.nation)return h;const k=nuK(x.id);
  return h.replace(new RegExp(`(data-id="${x.id}" data-at="${x.at}"><span class="edict-tags">)([\\s\\S]*?<span class="form-code">)`),(m,a,b)=>`${a}<span class="edict-story">Citizen story · Letter ${roman(k+1)} of ${roman(NU_N)}</span>${b}From ${nuBy(k).n}, Nobody United · `);
})(issuesView);
function nuLetterHTML(n,x){
  const c=nuFull(n,x.nu),N=nuAs(n,c),F=t=>esc(fill(t,N,x)),w=nuBy(c.k),s=c.k>4?nuShirt(n):null;
  return `<div class="ws-letter nu-letter">${s?`<span class="nu-pin">${nuShirtSVG(s)}</span>`:''}<p class="ws-addr">Nobody United<br>${esc(c.ex?`A field outside ${n.capital}`:c.town)}</p><p class="ws-to">${F('Dear {L},')}</p>${nuParas(c).map(p=>`<p>${F(p)}</p>`).join('')}<p class="ws-sign"><span class="ws-name">${esc(w.n)}</span>${esc(w.j)}</p></div>`;
}
issueView=(f=>function(v){
  const h=f.apply(this,arguments),id=S.openIssue,k=nuK(id),x=k>=0&&v.inbox.find(e=>e.id===id),n=S.nation;if(!x||!x.nu||!n)return h;
  const r=k&&nuOf(n)?nuOf(n).c[k-1]:null,said=!r?'':r.o<0?'You filed it unanswered.':r.x?'Your ruling: '+estDot(r.x):'';
  return h.replace(/<p class="form-code">[\s\S]*?<\/p>/,()=>`<p class="form-code">Letter ${roman(k+1)} of ${roman(NU_N)} · Nobody United, Act I · ${esc(chamberOf(n).house)} of ${esc(n.name)} · ${annoOf(n)}</p>`)
    .replace(/<p class="issue-q">[\s\S]*?<\/p>/,()=>(said?`<span class="issue-recap ws-recap" role="note"><span class="issue-recap-from">Letter ${roman(k)}, “${esc(NU_STORY.t[k-1])}”</span><span>${esc(said)}</span></span>`:'')+nuLetterHTML(n,x))
    .replace(/<div class="issue-foot">[\s\S]*?<\/div>/,()=>`<div class="issue-foot"><button class="btn ghost" data-act="dismiss" data-id="${id}" aria-label="Veto: file this letter unanswered">Veto</button><span class="hint">A veto files the letter unanswered, and Nobody United remembers. An answer brings ${NU_LAND} land credits${NU_KEEP[k]?` and ${esc(achUnlockWords(NU_KEEP[k]))} for Customise`:''}.</span></div>`);
})(issueView);
resultView=(f=>function(){
  const r=S.result,k=r?nuK(r.id):-1,n=S.nation;
  /* the decision process draws the result before answer() returns: the letter's context is attached here then */
  if(k>=0&&!(r.ctx&&r.ctx.nu)&&NU_ACT&&NU_ACT.id===r.id)r.ctx=Object.assign({},r.ctx,{nu:NU_ACT.ctx});
  const h=f.apply(this,arguments);if(k<0||!n||!r.ctx||!r.ctx.nu)return h;
  const c=nuFull(n,r.ctx.nu),need=nuNeed(n),next=need===Infinity?'That ends Act I. The club’s shirt lies in a case in your office, and Nobody United will write again.':`The next letter comes at ${fmt0(need)} enacted edicts. You have enacted ${fmt0(nuCount(n))}.`;
  return h.replace(/<p class="form-code">[\s\S]*?<\/p>/,()=>`<p class="form-code">Letter ${roman(k+1)} of ${roman(NU_N)} · ${esc(chamberOf(n).form)} · ${annoOf(n,r.t)}, ${fmtTime(r.t)}</p>`)
    .replace(/(<p class="result-fx">[\s\S]*?<\/p>)/,m=>`${m}<div class="ws-out nu-out"><h2 class="lbl-h">From ${esc(c.town)}</h2><p>${esc(fill(nuCame(c,r.o),nuAs(n,c),{nu:r.ctx.nu}))}</p><p class="hint ws-next">${next}</p></div>`);
})(resultView);

/* ── the shirt: two colours and a pattern, the player's own once letter 5 is answered ── */
const NU_PAT={plain:['Plain',''],hoops:['Hoops','M0 34h100v12H0zM0 58h100v12H0zM0 82h100v12H0z'],stripes:['Stripes','M28 0h9v110h-9zM46 0h9v110h-9zM64 0h9v110h-9z'],halves:['Halves','M50 0h50v110H50z'],sash:['Sash','M18 10l16-8 52 92-16 14z']};
/* what Hettie Radley begins with, until the player chooses: the town's own two, the flag's, or two that never met */
const NU_DYE={town:[['#1F5F3A','#F2E3B3'],['#7A1F2B','#F3C64B'],['#1E3F7A','#F4F1E6'],['#5B2A6E','#E9B6CF'],['#B4531D','#1F2F45'],['#0F6B74','#F5D9A8']],
  new:[['#FF7AB6','#19A58C'],['#D6F04B','#5A2E91'],['#F47A1F','#7AD3F0'],['#8C5A2B','#9BE564']]};
function nuShirtNorm(s,old){
  if(!s||typeof s!=='object')return null;if(old&&s.p==='old')return {p:'old'};
  const a=safeColor(s.a,''),b=safeColor(s.b,'');return a&&b&&Object.hasOwn(NU_PAT,s.p)?{a,b,p:s.p}:null;
}
/* old: letter 5 was filed unanswered, so they still play in what is left of the old ones */
function nuShirt(n){
  const w=nuOf(n),r=w&&w.c[4];if(!r)return null;return r.o<0?{p:'old'}:w.sh?{...w.sh}:nuDye(n,r.o);
}
/* the shirt an answer to letter 5 brings by itself */
function nuDye(n,o){
  const w=nuOf(n),h=hash(String(w&&w.tn)+n.seed),d=l=>l[h%l.length];
  if(o===1){let c=[];try{c=ppFlagCols(n).map(x=>safeColor(x,'')).filter((x,i,A)=>x&&A.indexOf(x)===i);}catch(e){}return {a:c[0]||'#1E3F7A',b:c[1]||'#F4F1E6',p:'halves'};}
  const [a,b]=d(o?NU_DYE.new:NU_DYE.town);return {a,b,p:o?'sash':h%2?'hoops':'stripes'};
}
let NU_SEQ=0;
const nuShirtIn=(s,ink)=>{
  const i='nus'+(++NU_SEQ),d='M34 8L10 20 2 44l16 6 4-8v60h56V42l4 8 16-6-8-24L66 8q-16 12-32 0z',o=s.p==='old';
  return `<defs><clipPath id="${i}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${o?'#EDEAE0':s.a}"${o?' fill-opacity=".45"':''}/>${o?'':`<path clip-path="url(#${i})" fill="${s.b}" d="${NU_PAT[s.p][1]}"/>`}<path d="${d}" fill="none" stroke="${ink}" stroke-width="2" stroke-linejoin="round"${o?' stroke-dasharray="5 4"':''}/>`;
};
const nuShirtSVG=s=>`<svg class="nu-shirt" viewBox="0 0 100 110" role="img" aria-label="The club’s shirt${s.p==='old'?', washed to no colour at all':''}">${nuShirtIn(s,'currentColor')}</svg>`;
function nuKitHTML(n){
  const s=nuShirt(n);if(!s||s.p==='old')return '';const off=OBS||S.mode==='readonly'?' disabled':'';
  return `<section class="nu-kit" aria-labelledby="nu-kit-h"><span class="nu-kit-pic">${nuShirtSVG(s)}</span><div><h2 class="lbl-h" id="nu-kit-h">The shirt of Nobody United</h2><p class="hint">Hettie Radley keeps the bath ready, in case you would like other colours or another pattern.</p>
    <div class="nu-kit-f"><label>First colour <input type="color" data-nu="a" value="${s.a.toLowerCase()}"${off}></label><label>Second colour <input type="color" data-nu="b" value="${s.b.toLowerCase()}"${off}></label><label>Pattern <select class="input" data-nu="p"${off}>${Object.entries(NU_PAT).map(([k,x])=>`<option value="${k}"${k===s.p?' selected':''}>${x[0]}</option>`).join('')}</select></label></div></div></section>`;
}
const nuKitEl=e=>e.target&&e.target.closest?e.target.closest('.nu-kit [data-nu]'):null;
/* while a colour is being chosen only the picture follows; it is saved when the choice is made */
document.addEventListener('input',e=>{const el=nuKitEl(e),s=el&&S.nation&&nuShirt(S.nation);if(!s)return;
  el.closest('.nu-kit').querySelector('.nu-kit-pic').innerHTML=nuShirtSVG(nuShirtNorm({...s,[el.dataset.nu]:el.value})||s);});
document.addEventListener('change',e=>{
  const el=nuKitEl(e),s=el&&S.nation&&!OBS&&S.mode!=='readonly'?nuShirt(S.nation):null,q=el&&el.dataset.nu,to=s&&nuShirtNorm({...s,[q]:el.value});if(!to)return;
  const n=clone(S.nation);n.nu={...n.nu,sh:to};nuShare(n);commit(n);render();const b=document.querySelector(`.nu-kit [data-nu="${q}"]`);if(b)b.focus({preventScroll:true});
});

/* ── what the letters give for Customise: the Whistle, an emblem; Scarf, a frame; and an epithet ── */
Object.assign(UNLOCKS,{'e-whistle':{k:'emblem',n:'Whistle',src:'nu'},'f-scarf':{k:'frame',n:'Scarf',src:'nu'},'t-goodloser':{k:'title',n:'the Good Loser',src:'nu'}});
UNLOCK_SOURCES.push({earned:n=>{const w=nuOf(n);return w?w.c.map((r,k)=>r.o>=0&&NU_KEEP[k]).filter(Boolean):[];},
  how:id=>{const k=Object.keys(NU_KEEP).find(k=>NU_KEEP[k]===id);return k?`Answer letter ${roman(+k+1)} from Nobody United, which arrives after ${fmt0(NU_AT[k])} enacted edicts.`:null;}});
uxUnlockInfo=(f=>function(id){return UNLOCKS[id]&&UNLOCKS[id].src==='nu'?{label:'See the letters',view:'stories',target:'#est-nobody'}:f.apply(this,arguments);})(uxUnlockInfo);
EMBLEMS['e-whistle']='Whistle';if(!CZ_EMBS.includes('e-whistle'))CZ_EMBS.push('e-whistle');FG_EU.add('e-whistle');
/* a referee's whistle: the mouthpiece to the left, the slot, the pea in it and the ring for its cord */
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-whistle')return f.apply(this,arguments);const s=r/40,d='rgba(0,0,0,.28)';
  return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-54*s).toFixed(2)}) scale(${s.toFixed(4)})">${czSil([['M10,33H62A24,24 0 1 1 38,57V52H10Z',0],[czCirc(88,30,6.5),3.6]],col,d,1)}<path d="M44,33V43H58" fill="none" stroke="${d}" stroke-width="3.4" stroke-linecap="round"/><circle cx="62" cy="57" r="9.5" fill="${d}"/></g>`;
})(czEmblemSVG);
/* a club scarf wound round the flag and knotted at the foot, its two fringed ends hanging below */
CZ_FR['f-scarf']=[17,17,266,42];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-scarf')return f.apply(this,arguments);
  const A='#1f6b43',B='#f0dfae',b=H-42,q=v=>v.toFixed(2),st=(x,y,w,h)=>`M${q(x)},${q(y)}h${w}v${h}h${-w}z`;let bars='';
  for(let k=0;k<9;k++){const x=17+266*(k+.5)/9-6;bars+=st(x,1,12,16)+st(x,b,12,16);}
  for(let k=0;k<6;k++){const y=17+(b-17)*(k+.5)/6-6;bars+=st(1,y,16,12)+st(283,y,16,12);}
  const rib=`M5,5H295V${q(b+12)}H5zM12.5,12.5H287.5V${q(b+4.5)}H12.5z`,end=(x,a)=>`<g transform="translate(${x},${q(b+9)}) rotate(${a})"><path d="M-9,0H9V25H-9z" fill="${A}"/><path d="M-9,10H9V17H-9z" fill="${B}"/><path d="M-7.6,25v6M-3.8,25v6.6M0,25v6M3.8,25v6.6M7.6,25v6" stroke="${B}" stroke-width="2" stroke-linecap="round"/><path d="M-9,0H9V25H-9z" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".8"/></g>`;
  return [`<path d="M8,1H292a7,7 0 0 1 7,7V${q(b+9)}a7,7 0 0 1-7,7H8a7,7 0 0 1-7-7V8a7,7 0 0 1 7-7z" fill="${A}"/><path d="${bars}" fill="${B}"/><path d="${rib}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1" stroke-dasharray="2 2"/>${end(142,15)}${end(158,-15)}<rect x="137" y="${q(b-1)}" width="26" height="18.5" rx="6" fill="#17553a"/><path d="M144,${q(b+2)}v12M150,${q(b+1.5)}v13M156,${q(b+2)}v12" stroke="#000" stroke-opacity=".2" stroke-width="1.2" stroke-linecap="round"/>`,''];
})(czFrameArt);

/* ── the office: the shirt in a case of glass and wood on the floor, seen from above as the rooms are ── */
/* where it lies in each room (1280 × 800): its middle, its size and how it is turned */
const NU_OFC={oval:[418,246,.95,-32],throne:[789,318,.72,0],glass:[588,286,1,0],bunker:[800,592,.95,90],squat:[985,572,.9,8],board:[790,186,1,0],committee:[1012,386,.95,0],
  gilded:[712,606,1,90],atrium:[312,440,.95,0],parlour:[884,384,1,0],patriarch:[296,286,1,0],circle:[620,549,.82,0],sanctum:[746,310,.8,0]};
function nuCaseHTML(s,room){
  const [x,y,z,r]=NU_OFC[room],w=96*z,h=112*z;
  return `<span class="nu-case" style="left:${((x-w/2)/12.8).toFixed(2)}%;top:${((y-h/2)/8).toFixed(2)}%;width:${(w/12.8).toFixed(2)}%${r?`;transform:rotate(${r}deg)`:''}" role="img" aria-label="The shirt of Nobody United, in a glass case"><svg viewBox="0 0 96 112" aria-hidden="true"><rect x="5" y="8" width="90" height="104" rx="4" fill="#1d1209" opacity=".32"/><rect width="90" height="104" rx="4" fill="#6b4524"/><rect x="2" y="2" width="86" height="100" rx="3" fill="none" stroke="#a47744" stroke-width="1.5"/><rect x="7" y="7" width="76" height="90" fill="#22362c"/><g transform="translate(13 9) scale(.64)">${nuShirtIn(s,'#14201a')}</g><rect x="30" y="84" width="30" height="8" rx="1" fill="#d8b45a"/><path d="M34 88h22" stroke="#6b4a12" stroke-width="1.4"/><path d="M7 7H40L7 62ZM52 7H64L7 97V82Z" fill="#fff" opacity=".13"/></svg></span>`;
}
ofcPic=(f=>function(n,id,room){
  const h=f.apply(this,arguments),s=n&&id!=null&&n.nus&&n.nus.h!==1&&NU_OFC[room]?nuShirtNorm(n.nus,1):null;if(!s||typeof h!=='string')return h;
  const c=nuCaseHTML(s,room),i=h.indexOf('<img class="ofc-fx');return i>=0?h.slice(0,i)+c+h.slice(i):h.replace(/<\/span>$/,()=>c+'</span>');
})(ofcPic);
ofcPicSig=(f=>function(n){const g=f.apply(this,arguments);return g&&g!=='flat'&&n&&n.nus?g+JSON.stringify(n.nus):g;})(ofcPicSig);
/* in the office's own pane: whose shirt it is, and to its owner a way to put it away or show it again */
ofcPaint=(f=>function(){
  const r=f.apply(this,arguments);
  try{const n=OFC.on&&!OFE.on?ofcNat(OFC.id):null,side=n&&n.nus&&document.querySelector('#ofc-st .ofc-side');if(!side)return r;
    const me=n===S.nation,hid=n.nus.h===1;if(hid&&!me)return r;
    side.insertAdjacentHTML('beforeend',`<div class="gr-ofc"><p class="hint">${hid?'The shirt of Nobody United is put away for now.':`The shirt in the glass case is that of Nobody United, the worst club in ${esc(me?'the country':n.name)}.`}</p>${me?`<div class="row"><button type="button" class="btn ghost small" data-nuo="1">${hid?'Show the shirt':'Put the shirt away'}</button></div>`:''}</div>`);
  }catch(e){console.warn('nobody',e);}
  return r;
})(ofcPaint);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('[data-nuo]'):null;if(!b||!S.nation||!S.nation.nus||OBS||S.mode==='readonly')return;e.preventDefault();
  const m=clone(S.nation);if(m.nus.h===1)delete m.nus.h;else m.nus.h=1;commit(m);ofcPaint();render();const x=document.querySelector('[data-nuo]');if(x)x.focus({preventScroll:true});
});

/* ── among the stories (2026-12-31-edict-page.js): from the first letter on, not before: the story is a surprise ── */
function estNobody(n,v,now){
  const w=nuOf(n),k=w?w.c.length:0,x=v.inbox.find(e=>nuK(e.id)>=0);if(!k&&!x)return null;
  const gift=i=>`${NU_LAND} land credits${NU_KEEP[i]?` and ${achUnlockWords(NU_KEEP[i])}`:''}`;
  return estRow({id:'nobody',t:'Nobody United',tc:'nobody',w:'Letter',kind:'Act I, in eight letters',N:NU_N,pic:'nu-1',t0:k?w.c[k-1].t:0,
    done:(w?w.c:[]).map((r,i)=>({k:i+1,t:NU_STORY.t[i],fx:r.o<0?'Filed unanswered.':estDot(r.x),gift:r.o<0?'':gift(i)})),
    st:k>=NU_N?'fin':x?'wait':'soon',open:x,nx:nuNext(n,v,now),nt:x?NU_STORY.t[k]:'',ng:k<NU_N?gift(k):'',keep:k>=NU_N?'the club’s shirt, in a case in your office':''});
}
/* on the story's own page: the shirt, and that this was only the first act */
const nuActsHTML=n=>nuKitHTML(n)+(nuDone(n)>=NU_N?'<p class="hint">That was Act I. Nobody United will write again.</p>':'');
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.NU=()=>({NU_STORY,NU_AT,NU_STEPS,NU_IDS,NU_KEEP,NU_OFC,NU_PAT,nuFacts,nuFull,nuParas,nuSaid,nuCame,nuText,nuNorm,nuDue,nuNeed,nuTown,nuCtx,nuShirt,nuShare,nuNext,nextEntry:m=>nextEntry(m),estNobody,ofcPic:(...a)=>ofcPic(...a),czEmblemSVG:(...a)=>czEmblemSVG(...a)});}catch(e){}
