/* ───────── the Edicts page redrawn: a picture to every edict, and the stories (docs/edict-page.md) ─────────
   0450 draws the list, the open edict and the result. Here is what they lean on and what goes over them:
     the picture    every edict has a drawing, never the same twice on a desk (docs/edict-pictures.md, EDP)
     the colour     --k, by topic; a story has its own, and red is a crisis and nothing else (edTc)
     the speeches   what is said stands out from who says it (edSay), and a switch shows what each motion moves
     a phone        votes from a bar at the foot of the screen (edBar)
     the stories    every story of three chapters or more, how far it is and what comes next (EST): the four to look at
                    first on the Edicts page, all of them on a page of their own (#stories, #stories/<id>)
   Its styles are css/2026-12-31-edict-page.css. */

/* ── the picture ──
   EDP keeps which drawing each edict on the desk has, and the last dozen that left it, on this device: a drawing stays
   with its edict, and does not come back on the next few. The table is a lazy page (game/lazy/edpics.js); until it is in,
   the page has no pictures, and it is drawn again when it is. */
LZ_API.edpics=()=>({});
/* no pictures at all: put away by the player (Settings › Display › Your layout, on this device), or a browser that saves
   data. The mark on the page takes away the room they had as well (the last rules of the styles). */
const EDP_OFF='edictum.edpicoff';
function edPicShown(){try{return localStorage.getItem(EDP_OFF)!=='1';}catch(e){return true;}}
function edPicOff(){return !edPicShown()||bldArtOff();}
function edPicMark(){const r=document.documentElement;if(edPicOff())r.setAttribute('data-nopics','');else r.removeAttribute('data-nopics');}/* (the server runs this too, on a page with little else: functions/exile-world.js) */
edPicMark();
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='set-edpic')return;
  try{if(t.checked)localStorage.removeItem(EDP_OFF);else localStorage.setItem(EDP_OFF,'1');}catch(x){}edPicMark();});
UX_SETTINGS.push({v:'focus:set-layout',l:'Pictures on edicts',g:'Settings',words:'pictures images drawings illustrations art edicts stories hide turn off disable layout data',view:'settings',target:'#set-layout'});
for(const [k,v] of Object.entries({'Show pictures on edicts':'Afficher les images sur les édits',
  'The drawings beside your edicts and stories. Without them the cards take less room, and the drawings are not downloaded. On this device.':'Les dessins à côté de vos édits et de vos histoires. Sans eux, les cartes prennent moins de place et les dessins ne sont pas téléchargés. Sur cet appareil.'}))if(!(k in FR_UI))FR_UI[k]=v;
const EDP={m:null,s:[]},EDP_KEY='edictum.edpics',EDP_SEEN=12;
function edpGet(){
  if(!EDP.m){let o=null;try{o=JSON.parse(localStorage.getItem(EDP_KEY)||'null');}catch(e){}
    EDP.m=o&&o.m&&typeof o.m==='object'?o.m:{};EDP.s=o&&Array.isArray(o.s)?o.s.filter(x=>Array.isArray(x)&&x.length===2).slice(-EDP_SEEN):[];}
  return EDP;
}
/* the desk's edicts get their drawings, in the desk's own order; called by the three views before they draw */
function edDesk(v){
  const M=!edPicOff()&&v&&S.nation&&lzMod('edpics');if(!M)return;
  const P=edpGet(),list=edictDesk(v).map(x=>[x.id,edictTopic(ISSUE_BY_ID[x.id])[0]]),on=new Set(list.map(x=>x[0])),was=JSON.stringify(P);
  for(const id of Object.keys(P.m))if(!on.has(id)){P.s=P.s.filter(y=>y[0]!==id).concat([[id,P.m[id]]]).slice(-EDP_SEEN);delete P.m[id];}
  P.m=M.desk(list,P.m,P.s.map(y=>y[1]));
  const to=JSON.stringify(P);if(to!==was)try{localStorage.setItem(EDP_KEY,to);}catch(e){}
}
/* a drawing by its name, b/… the buildings', r/… the technologies', e/… the edicts' own; the theme shows one of the two */
function edArt(nm,cls){
  if(!nm||edPicOff())return '';
  const k=nm[0],f='/'+(k==='b'?'bld':k==='r'?'rsart':'edart')+nm.slice(1),img=t=>`<img class="ed-pic-${t[0]}" src="${f}-${t}.webp" alt="" loading="lazy" decoding="async">`;
  return `<span class="ed-pic ed-pic-${k}${cls?' '+cls:''}" aria-hidden="true">${img('dark')}${img('light')}</span>`;
}
function edPic(id,cls){const P=edpGet(),s=P.m[id]||(P.s.find(y=>y[0]===id)||[])[1];return s?edArt(s,cls):'';}

/* ── the colour ── */
function edStoryOf(id){return grStep(id)?'gerald':bhStep(id)?'hammer':snStep(id)?'snail':wsK(id)>=0?'willow':nuK(id)>=0?'nobody':mcK(id)>=0?'mc':'';}
/* what lies on the desk beside the places it has: crises, and the few edicts that take up none (a gold rush, Bartholomew's
   and the hammer's letters: deskN) */
function edBeside(list,dn){
  const k=list.length-dn,cr=list.filter(x=>x.cr).length;if(k<=0)return '';
  return k===cr?(k===1?', and a crisis':`, and ${k} crises`):k===1?', and one that takes up no place':`, and ${k} that take up no place`;
}
/* the edicts of a place or a service keep the colour they were asked in: the Office crimson, the Anthem Studio royal blue,
   the Great Dam blue, the Hall purple, a summons laurel green, Mission Control and National Research gold (and framed) */
function edPlaceOf(is){return is.ofc?'office':is.an?'anthem':is.dam?'dam':is.hal?'hall':is.asj?'summons':is.gws?is.gws:is.mof?'mof':is.rno?'rno':is.isle||is.isd?'isle':is.gru?'rush':is.rsx||is.id==='mc-pre'?'mc':'';}
function edTc(is,x){return 'tc tc-'+(x&&x.cr?'crisis':edStoryOf(is.id)||edPlaceOf(is)||edictTopic(is)[0]);}

/* ── the switch for the effects under each motion: the setting of Settings › Display (NTR_FX_KEY) ── */
function edFxSwitch(is){
  if(!is||!Array.isArray(is.o)||!is.o.some(o=>ntrChips(o).length))return '';
  return `<button type="button" class="ed-sw" role="switch" aria-checked="${ntrFxOn(S.nation)}" data-act="ed-fx"><i aria-hidden="true"></i>Show the effects</button>`;
}

/* ── the open edict's last touch ──
   What a speaker says is set in the ink, the rest a step lighter. Only the text between tags is touched, so a speech that
   0005 or 1220 has already marked up (a text still loading, Read more) keeps its marks. */
function edSay(t){
  let on=false;
  return t.split(/(<[^>]+>)/).map((c,i)=>{if(i%2||!c)return c;
    let o=on?'<span class="ed-q">':'';
    for(const p of c.split(/([“”])/)){if(p==='“'){o+=(on?'':'<span class="ed-q">')+p;on=true;}else if(p==='”'){o+=p+(on?'</span>':'');on=false;}else o+=p;}
    return o+(on?'</span>':'');}).join('');
}
/* a phone's voting bar: choose a motion, then vote. Its last button is the article's own kind of button (data-act answer
   or dismiss), so whatever listens to a vote (the seal that is held or tapped twice, a story's own answer) hears it too */
function edBar(h,id){
  const o=[...h.matchAll(/<button class="btn" data-act="answer" data-id="([^"]*)" data-o="(\d+)"/g)].filter(m=>m[1]===id).map(m=>+m[2]);if(!o.length)return '';
  const veto=/data-act="dismiss"/.test(h),p=S.edPick&&S.edPick.id===id&&(S.edPick.o==='v'?veto:o.includes(S.edPick.o))?S.edPick.o:null;
  const b=(k,l,a)=>`<button type="button" class="ed-bar-m${k==='v'?' ed-bar-v':''}" data-act="ed-pick" data-o="${k}" aria-pressed="${p===k}"${a?` aria-label="${a}"`:''}>${l}</button>`;
  return `<div class="ed-bar tc-in" role="group" aria-label="Vote"><div class="ed-bar-ms">${o.map(k=>b(k,roman(k+1),'Motion '+roman(k+1))).join('')}${veto?b('v','Veto'):''}</div>${p===null?'<button type="button" class="btn" disabled>Choose a motion</button>':p==='v'?`<button type="button" class="btn" data-act="dismiss" data-id="${esc(id)}">Veto this edict</button>`:`<button type="button" class="btn" data-act="answer" data-id="${esc(id)}" data-o="${p}">${esc(chamberOf(S.nation).vote)} ${roman(p+1)}</button>`}</div>`;
}
issueView=(f=>function(v){
  let h=f.apply(this,arguments);const id=S.openIssue,x=id&&v.inbox.find(e=>e.id===id),is=x&&ISSUE_BY_ID[id];if(!is||S.result)return h;
  const bar=/<article class="paper edict xd"/.test(h)?'':edBar(h,id)/* the Christmas parcel is answered by its own buttons */,tc=edTc(is,x);
  h=h.replace(/<article class="paper([^"]*)"/,(m,c)=>`<article class="paper${c} ${tc}${bar?' has-bar':''}"`)
    .replace(/(<div class="opt-b">\s*<p>)([\s\S]*?)(<\/p>)/g,(m,a,t,z)=>a+edSay(t)+z);
  if(bar){const p=S.edPick&&S.edPick.id===id?S.edPick.o:null;
    if(typeof p==='number')h=h.replace(/<li class="(opt[^"]*)">(?=(?:(?!<\/li>)[\s\S])*?data-act="answer" data-id="[^"]*" data-o="(\d+)")/g,(m,c,o)=>+o===p?`<li class="${c} is-picked">`:m);
    h+=bar.replace('tc-in',tc);}
  return h;
})(issueView);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]'),a=el&&el.dataset.act;
  if(a==='ed-fx'){const on=!ntrFxOn(S.nation);try{localStorage.setItem(NTR_FX_KEY,on?'1':'0');}catch(x){}render();const b=document.querySelector('.ed-sw');if(b)b.focus({preventScroll:true});return;}
  if(a==='ed-pick'){const k=el.dataset.o==='v'?'v':+el.dataset.o,id=S.openIssue;S.edPick=S.edPick&&S.edPick.id===id&&S.edPick.o===k?null:{id,o:k};render();
    const b=document.querySelector(`.ed-bar [data-act="ed-pick"][data-o="${k}"]`);if(b)b.focus({preventScroll:true});
    const li=S.edPick&&document.querySelector('.opt.is-picked');if(li){const r=li.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-190)li.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}}
});

window.addEventListener('pagehide',edReadNow);/* that an edict was read is saved just after it opened (0450) */

/* ── the page opens out of the edict that was pressed ── */
edictOpen=(f=>function(){
  let r=null;try{const c=document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.issue-item,.ed-next');if(c){const b=c.getBoundingClientRect();if(b.height&&b.bottom>0&&b.top<innerHeight)r=b;}}catch(e){}
  const z=f.apply(this,arguments);
  try{const a=r&&document.querySelector('.paper.edict');if(a&&a.animate&&!mfxRM()){const b=a.getBoundingClientRect(),t=clamp(r.top-b.top,0,b.height),d=clamp(b.height-t-r.height,0,b.height);
    a.animate([{clipPath:`inset(${t}px 0 ${d}px 0 round 5px)`,opacity:.6},{clipPath:'inset(0 0 0 0 round 5px)',opacity:1}],{duration:340,easing:'cubic-bezier(.3,.7,.1,1)'});}}catch(e){}
  return z;
})(edictOpen);

/* ── after a decision the page comes first, and the menu's counts of the other pages a moment later (nvxLater) ── */
answer=(f=>function(){NVX.hold=Date.now()+1500;S.edPick=null;return f.apply(this,arguments);})(answer);
dismiss=(f=>function(){NVX.hold=Date.now()+1500;S.edPick=null;return f.apply(this,arguments);})(dismiss);

/* ───────── the stories ─────────
   A story is a run of edicts that follow one another: three chapters or more (a single follow-up is only that). There are
   the great ones, each with a record of its own (Willow Street n.ws, Nobody United n.nu, Mission Control n.mc, Gerald n.gr, the hammer n.bhr,
   the snail n.snl, Christmas n.xm, the Club's cases), and the chains among the edicts themselves (estChains), found by
   their options' follow-ups. A nation keeps only its last eighty decisions, so what it decided in a chain is written down
   as it happens: n.sto {z: the last decision looked at, c: {first edict: {o: what was decided, a digit a chapter, - a
   veto, ? before the record began, t: when}}}. */
let EST_CH=null;
function estChains(){
  if(EST_CH)return EST_CH;const into=new Set(),all=[],by=new Map();
  for(const is of ISSUES)for(const o of is.o||[])if(o&&o.nx)into.add(o.nx);
  for(const is of ISSUES){
    if(into.has(is.id)||!(is.o||[]).some(o=>o&&o.nx))continue;
    const lv=[[is.id]],seen=new Set(lv[0]);
    for(;;){const l=[...new Set(lv[lv.length-1].flatMap(id=>ISSUE_BY_ID[id].o.map(o=>o&&o.nx)))].filter(y=>y&&ISSUE_BY_ID[y]&&!seen.has(y));if(!l.length)break;l.forEach(y=>seen.add(y));lv.push(l);}
    if(lv.length<3)continue;
    const C={id:is.id,lv};all.push(C);lv.forEach((l,k)=>l.forEach(id=>by.set(id,[C,k])));
  }
  return EST_CH={all,by};
}
const EST_O=/^[0-9?-]{1,12}$/;
NORM_HOOKS.push((n,d)=>{
  delete n.sto;const s=d&&d.sto;if(!s||typeof s!=='object'||!Number.isFinite(+s.z)||+s.z<=0)return;
  const c={};for(const [id,r] of Object.entries(s.c&&typeof s.c==='object'?s.c:{}))if(Object.hasOwn(ISSUE_BY_ID,id)&&r&&typeof r.o==='string'&&EST_O.test(r.o)&&Number.isFinite(+r.t))c[id]={o:r.o,t:+r.t};
  n.sto={z:+s.z,c};
});
COMMIT_HOOKS.push(n=>{
  const A=n&&!n.npc&&n.name&&Array.isArray(n.answered)?n.answered:[],z=n&&n.sto?n.sto.z:0,A1=A.filter(a=>a&&+a.t>z);if(!A1.length)return [];
  const by=estChains().by,c=Object.assign({},n.sto&&n.sto.c);
  for(const a of A1){const k=by.get(a.id);if(!k)continue;const [C,i]=k,o=a.o>=0&&a.o<10?String(a.o):'-',op=ISSUE_BY_ID[a.id].o[a.o];
    if(!i&&!(op&&op.nx)){delete c[C.id];continue;}/* no more than a single edict */
    c[C.id]={o:(i&&c[C.id]?c[C.id].o:'').padEnd(i,'?').slice(0,i)+o,t:+a.t};}
  n.sto={z:Math.max(...A1.map(a=>+a.t)),c};return [];
});

/* what a decided chapter did, as the record would say it */
function estLaw(n,id,k){try{const o=ISSUE_BY_ID[id].o[k];return o&&o.fx?estDot(fill(o.fx,n)):'';}catch(e){return '';}}
const estDot=t=>{const s=cap1(String(t||''));return s&&!/[.!?…]$/.test(s)?s+'.':s;};
const estTitle=(n,id)=>{try{return fill(ISSUE_BY_ID[id].t,n);}catch(e){return '';}};
const estIn=ms=>ms<45*60e3?'within the hour':ms<36*3600e3?`in about ${Math.max(1,Math.round(ms/3600e3))} h`:`in ${Math.round(ms/DAY)} days`;
/* A story as the pages show it: {id, t title, tc colour, kind, N chapters, gap: where a new act begins, pic: the edict whose
   drawing it takes, done: [{k, t, fx, gift}], pre: chapters decided before the record began, st: wait (a chapter is on the
   desk), soon or fin, nx: what comes next in words, at: when, open: the edict to read, page: a page of its own, ng: the next gift,
   t0: when it last moved, keep: what it left, w: what a chapter is called} */
function estRow(o){return Object.assign({w:'Chapter',done:[],pre:0,gap:[],tc:'story',kind:'',nx:'',ng:'',keep:'',at:Infinity,t0:0},o);}
/* a story told by delivery (Gerald, the hammer, the snail): step s of N, each gap after the last answer */
function estTold(n,v,now,o){
  const {rec,N,ID,GAP,VETO,GIFT}=o,s=rec.s,k=s+1,id=ID(k),x=v.inbox.find(e=>e.id===id);if(!s&&!x)return null;
  const g=typeof rec.o==='string'?rec.o:'',done=[];
  for(let i=1;i<=s;i++){const c=g[i-1];done.push({k:i,t:estTitle(n,ID(i)),fx:c>='0'&&c<='9'?estLaw(n,ID(i),+c):'',gift:GIFT[i]||''});}
  const q={id:o.id,t:o.t,tc:o.id,kind:o.kind,N,pic:ID(1),done,t0:rec.t||0};
  if(s>=N)return estRow({...q,st:'fin',keep:GIFT[N]||''});
  let at=(rec.t||0)+GAP,veto=0;for(const a of n.answered||[])if(a&&a.id===id&&a.o<0){at=Math.max(at,+a.t+VETO);veto=1;}
  let ng='';for(let i=k;i<=N&&!ng;i++)if(GIFT[i])ng=GIFT[i];
  return estRow({...q,ng,...(x?{st:'wait',nx:`Chapter ${k} is waiting for you`,nt:estTitle(n,id),open:x,at:x.at}:{st:'soon',at,nx:`Chapter ${k} ${veto&&at>now?'comes back':'arrives'} ${estIn(at-now)}`})});
}
function estChain(n,v,now,C,r){
  const done=[],N=C.lv.length;let id=C.id,pre=0,end=false;
  for(let i=0;i<r.o.length&&i<N;i++){const c=r.o[i],is=ISSUE_BY_ID[id];if(c==='?')pre++;else done.push({k:i+1,t:estTitle(n,id),fx:c==='-'?'Vetoed, and the matter was closed.':estLaw(n,id,+c)});
    const op=c>='0'&&c<='9'?is.o[+c]:null,to=c==='?'?(C.lv[i+1]||[])[0]:op&&op.nx;if(!to||!ISSUE_BY_ID[to]){end=true;break;}id=to;}
  const k=r.o.length+1,L=C.lv[k-1]||[],x=end?null:v.inbox.find(e=>L.includes(e.id)),p=end||x?null:(n.chain||[]).find(e=>e&&L.includes(e.id));
  const q={id:C.id,t:estTitle(n,C.id),tc:edictTopic(ISSUE_BY_ID[C.id])[0],kind:`A story in ${estN(N)} chapters`,N,pic:C.id,done,pre,t0:r.t};
  if(x)return estRow({...q,st:'wait',nx:`Chapter ${k} is waiting for you`,nt:estTitle(n,x.id),open:x,at:x.at});
  if(p)return estRow({...q,st:'soon',at:p.at,nx:`Chapter ${k} arrives ${p.at>now?estIn(p.at-now):'with a coming edict'}`});
  return done.length+pre<2?null:estRow({...q,N:done.length+pre,kind:`A story in ${estN(done.length+pre)} chapters`,st:'fin'});
}
const estN=k=>['no','one','two','three','four','five','six','seven','eight','nine','ten'][k]||String(k);
function estWillow(n,v,now){
  const w=wsOf(n);if(!w||!w.c.length&&typeof pgGuided==='function'&&pgGuided(n))return null;
  const k=w.c.length,x=v.inbox.find(e=>wsK(e.id)>=0),un=i=>UNLOCKS[WS_KEEP[i]],gift=i=>un(i)?`${un(i).n}, for Customise`:'';
  return estRow({id:'willow',t:'Letters from Willow Street',tc:'willow',w:'Letter',kind:'Twenty-four letters in three acts',N:WS_N,gap:[WS_ACT1,WS_ACT2],pic:'ws-1',t0:k?w.c[k-1].t:0,
    done:w.c.map((r,i)=>({k:i+1,t:r.n||`Letter ${i+1}`,fx:r.o===-1?'Filed unanswered.':estDot(r.x),gift:r.o>=0?gift(i):''})),
    st:w.d||k>=WS_N?'fin':x?'wait':'soon',open:x,nx:wsNext(n,v,now),nt:x&&ISSUE_BY_ID[x.id]?estTitle(n,x.id):'',ng:k<WS_N?gift(k):'',keep:w.d?'the Willow Street office and the Music hall style':''});
}
function estMission(n,v,now){
  const w=mcOf(n),x=v.inbox.find(e=>mcK(e.id)>=0);if(!w||!w.c.length&&!x)return null;const k=w.c.length;
  return estRow({id:'mission',t:'Mission Control',tc:'mc',w:'Letter',kind:'Fourteen letters from Dr. Okafor',N:MC_N,pic:'mc-2',t0:k?w.c[k-1].t:0,
    done:w.c.map((r,i)=>({k:i+1,t:MC_TITLES[i],fx:r.o===-1?'The proposal failed.':estDot(r.x)})),
    st:w.d||k>=MC_N?'fin':x?'wait':'soon',open:x,nt:x?MC_TITLES[k]:'',nx:x?`Letter ${k+1} is waiting for you`:k<MC_N?`Letter ${k+1} ${mcWaitText(n,k,now)}`:''});
}
/* told on pages of their own: Christmas on Willow Street, and the Club's cases for its members */
function estChristmas(n){
  const t=xmNow(),ph=xmPhase(t),d=xmCount(n);if(ph==='before'||ph==='closed'&&!d)return null;
  const arr=xmArrived(t),k=arr-d,last=xmRec(n).reduce((m,x)=>Math.max(m,x.t||0),0);
  return estRow({id:'christmas',t:'Christmas on Willow Street',tc:'xmas',w:'Letter',kind:'An Advent calendar of twenty-five letters',N:XM_EV.days,n:d,pic:'r/x-winter-quarters',page:'christmas',t0:last,
    st:ph==='closed'||d>=XM_EV.days?'fin':k>0||ph==='pre'&&!xmAns(n,0)?'wait':'soon',at:ph==='pre'?XM_EV.start:XM_EV.start+arr*DAY,
    nx:ph==='pre'?(xmAns(n,0)?'Letter 1 arrives on 1 December':'A letter is waiting for you'):k>0?(k===1?'A letter is waiting for you':`${k} letters are waiting for you`):`Letter ${d+1} arrives tomorrow`});
}
function estCases(n){
  if(OBS||PV)return [];let t=0;try{t=shopNow();if(!shopMember(t))return [];}catch(e){return [];}
  return cr4Cases().filter(c=>cr4CaseOpens(c,0)<=t&&CASE_TEXT[c.m]).map(c=>{
    const X=CASE_TEXT[c.m],a=cr4CaseAns(c),k=a.length,open=k<c.ch?cr4CaseOpens(c,k):0,shut=t>=cr4CaseCloses(c);if(shut&&!k)return null;
    const U=c.keep&&UNLOCKS[c.keep],keep=U?U.n:'';
    return estRow({id:'case-'+c.m,t:X.t,tc:'case',kind:`A Chancery case, ${cr4Month(c)}`,N:c.ch,n:k,pic:'ch-juror-1',page:'cases',st:k>=c.ch||shut?'fin':open<=t?'wait':'soon',at:open,t0:cr4CaseOpens(c,Math.max(0,k-1)),
      ng:keep,keep:k>=c.ch?keep:'',nx:k>=c.ch||shut?'':open<=t?`Chapter ${k+1} is waiting for you`:`Chapter ${k+1} opens ${estIn(open-t)}`});}).filter(Boolean);
}
/* every story of the nation: first those with a chapter to read, then by when the next comes; the finished ones last */
function estAll(n,v,now){
  if(!n||n.npc)return [];const out=[],add=f=>{try{const q=f();if(q)out.push(...[].concat(q));}catch(e){console.warn('story',e);}};
  add(()=>estWillow(n,v,now));add(()=>estNobody(n,v,now));add(()=>estMission(n,v,now));
  add(()=>estTold(n,v,now,{id:'gerald',t:'Gerald',kind:'The story of a small grey cloud, in ten chapters',rec:{...grOf(n),...grProg(n)},N:GR_N,ID:GR_ID,GAP:GR_GAP,VETO:GR_VETO,GIFT:GR_GIFT}));
  add(()=>bhOn(n)&&estTold(n,v,now,{id:'hammer',t:'A Bigger Hammer',kind:'A story in five chapters',rec:{...bhOf(n),...bhProg(n)},N:BH_N,ID:BH_ID,GAP:BH_GAP,VETO:BH_VETO,GIFT:BH_GIFT}));
  add(()=>snNew(n)&&estTold(n,v,now,{id:'snail',t:'Bartholomew the Snail',kind:'A story in three chapters',rec:{...snOf(n),...snProg(n)},N:SN_N,ID:SN_ID,GAP:SN_GAP,VETO:SN_VETO,GIFT:SN_GIFT}));
  add(()=>estChristmas(n));add(()=>estCases(n));
  const by=estChains().by,c=n.sto?n.sto.c:{};for(const id of Object.keys(c)){const C=by.get(id);if(C&&!C[1])add(()=>estChain(n,v,now,C[0],c[id]));}
  const o={wait:0,soon:1,fin:2};
  return out.sort((a,b)=>o[a.st]-o[b.st]||(a.st==='fin'?b.t0-a.t0:a.st==='wait'?b.t0-a.t0:a.at-b.at||b.t0-a.t0));
}
/* the bar of chapters: decided, the one on the desk, to come */
function estSegs(q){
  const d=q.n!=null?q.n:q.done.length+q.pre,w=q.w.toLowerCase();
  return `<span class="est-sg" role="img" aria-label="${d} of ${q.N} ${w}s decided">${Array.from({length:q.N},(_,i)=>`<i class="${i<d?'on':i===d&&q.st==='wait'?'cur':''}${q.gap.includes(i)?' gap':''}"></i>`).join('')}</span>`;
}
const estSeal=q=>`<span class="est-seal" aria-hidden="true">${esc(q.t.replace(/^(?:The|A|An|Letters from|Christmas on) /i,'').slice(0,1).toUpperCase())}</span>`;
const estGo=q=>q.page?`data-act="go" data-v="${q.page}"`:`data-act="est-open" data-id="${esc(q.id)}"`;
const estCard=q=>`<button type="button" class="est-card tc tc-${q.tc}" ${estGo(q)}>${estSeal(q)}<span class="est-card-b"><span class="issue-title">${esc(q.t)}</span><span class="est-nx${q.st==='wait'?' wait':''}">${esc(q.nx||'Finished')}</span>${estSegs(q)}</span>${edChev()}</button>`;
/* on the Edicts page: the last touch of all, after every other part has had its say */
issuesView=(f=>function(v,now){
  let h=f.apply(this,arguments),a='';const n=S.nation;if(!n||n.npc||OBS)return h;
  try{const t=now||Date.now(),q=estAll(n,v,t),on=q.filter(x=>x.st!=='fin').slice(0,4),day=edToday(n,t);
    a=day+(on.length||q.length?`<section class="est" aria-labelledby="est-h"><div class="est-h"><h2 id="est-h">Stories</h2><button type="button" class="btn ghost" data-act="est-all">More stories${edChev()}</button></div>${on.length?`<div class="est-cards">${on.map(estCard).join('')}</div>`:'<p class="muted">Every story so far is finished. New ones begin by themselves as your nation grows.</p>'}</section>`:'');}catch(e){console.warn('stories',e);}
  /* a row says when it came; its number is on the edict itself */
  h=h.replace(/<span class="form-code">Edictum [^·<]*· /g,'<span class="form-code">');
  return a?h.replace('<div class="issue-meta">',()=>a+'<div class="issue-meta">'):h;
})(issuesView);
/* what was decided in the last day, the newest three */
function edToday(n,now){
  const L=(n.answered||[]).filter(a=>a&&now-a.t<DAY&&ISSUE_BY_ID[a.id]&&(a.o<0||a.fx)).slice(-3).reverse();if(!L.length)return '';
  return `<section class="ed-day" aria-labelledby="ed-day-h"><h2 id="ed-day-h">Decided in the last day</h2><ul>${L.map(a=>`<li><span class="est-seal ${a.o<0?'no':'yes'}" aria-hidden="true">${a.o<0?'V':'✓'}</span><span class="ed-day-l">${a.o<0?`${esc(estTitle(n,a.id))}: vetoed.`:esc(estDot(a.fx))+edcDots(a.k)}</span><span class="ed-day-t">${rel(a.t)}</span></li>`).join('')}</ul></section>`;
}
/* under a decision: the story it belongs to, and what comes next in it */
resultView=(f=>function(){
  let h=f.apply(this,arguments);const r=S.result,n=S.nation,is=r&&ISSUE_BY_ID[r.id];if(!is||!n)return h;
  h=h.replace(/<article class="paper result([^"]*)"/,(m,c)=>`<article class="paper result${c} ${edTc(is,r.crs?{cr:1}:null)}"`);
  try{const k=edStoryOf(r.id),c=k?null:estChains().by.get(r.id),id=k==='mc'?'mission':k||c&&c[0].id,now=Date.now(),q=id&&estAll(n,syncInbox(n,now),now).find(x=>x.id===id);
    if(q)h=h.replace('</article>',()=>'</article>'+estCard(q));}catch(e){}
  return h;
})(resultView);

/* ── the page of all the stories, and a story's own ── */
EXT_PAGES.push('stories');NAV_LABELS.stories='Stories';NAV_PARENT.stories='issues';
/* its icon where pages are listed: a book lying open */
NAV_ICONS.stories=NAV_SVG('<path d="M12 6.8C10 5.3 7 4.8 3.5 5.2v13c3.5-.4 6.5.1 8.5 1.6 2-1.5 5-2 8.5-1.6v-13C17 4.8 14 5.3 12 6.8Z"/><path d="M12 6.8v13M6.3 9.3c1.2 0 2.2.2 3.1.6M6.3 12.7c1.2 0 2.2.2 3.1.6M17.7 9.3c-1.2 0-2.2.2-3.1.6M17.7 12.7c-1.2 0-2.2.2-3.1.6"/>');
/* never in the menu itself: the Edicts page leads to it */
navGroups=(f=>function(){return f.apply(this,arguments).map(g=>({...g,items:g.items.filter(([v])=>v!=='stories')})).filter(g=>g.items.length);})(navGroups);
VIEWS_EXT.stories=now=>storiesView(now||Date.now());
VIEW_HASH_FN.stories=()=>'stories'+(S.story?'/'+S.story:'');
uxHashView=(f=>function(h){const m=/^stories(?:\/([\w-]{1,40}))?$/.exec(h||'');if(m){S.story=m[1]||null;return 'stories';}return f.apply(this,arguments);})(uxHashView);
go=(f=>function(v){if(v!=='stories')S.story=null;return f.apply(this,arguments);})(go);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="est-open"],[data-act="est-all"]');if(!el||!S.nation)return;
  S.story=el.dataset.act==='est-open'?el.dataset.id:null;
  if(S.view!=='stories'){go('stories');return;}
  try{history.pushState(null,'','#'+VIEW_HASH_FN.stories());}catch(x){}
  render();window.scrollTo(0,0);const h=document.querySelector('main h1');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}
});
/*@lazy-view*/
function storiesView(now){
  const n=S.nation;if(!n)return '';const v=syncInbox(n,now),all=estAll(n,v,now),q=S.story&&all.find(x=>x.id===S.story&&!x.page);
  const M=!edPicOff()&&lzMod('edpics'),own=x=>x.pic[1]==='/',art=M?M.desk(all.filter(x=>!own(x)).map(x=>[x.pic,edictTopic(ISSUE_BY_ID[x.pic]||ISSUES[0])[0]]),{},all.filter(own).map(x=>x.pic)):{},pic=(x,c)=>edArt(M&&own(x)?x.pic:art[x.pic],c);
  if(q)return estPage(n,q,pic,now);
  const on=all.filter(x=>x.st!=='fin'),fin=all.filter(x=>x.st==='fin'),last=x=>{const d=x.done[x.done.length-1];return d&&d.fx?`<span class="est-last">${esc(d.fx)}</span>`:'';};
  const row=x=>`<li class="est-row tc tc-${x.tc}" id="est-${esc(x.id)}">${pic(x,'ed-pic-row')}<button type="button" class="est-op" ${estGo(x)}><span class="issue-title">${esc(x.t)}</span><span class="est-nx${x.st==='wait'?' wait':''}">${esc(x.nx)}</span>${estSegs(x)}${last(x)}${x.ng?`<span class="est-gift">${EST_GIFT}<span>Next gift: ${esc(x.ng)}</span></span>`:''}</button>${x.st==='wait'?`<span class="est-go">${estRead(x)}</span>`:''}</li>`;
  const end=x=>`<li class="tc tc-${x.tc}" id="est-${esc(x.id)}"><button type="button" class="est-fin" ${estGo(x)}>${estSeal(x)}<span><span class="issue-title">${esc(x.t)}</span>${last(x)}${x.keep?`<span class="est-gift">${EST_GIFT}<span>Yours to keep: ${esc(x.keep)}</span></span>`:''}</span><span class="est-when"><b>${x.t0?esc(fmtDate(x.t0)):''}</b><br>${x.n!=null?x.n:x.done.length+x.pre} ${x.w.toLowerCase()}s</span></button></li>`;
  return `<button class="back" data-act="go" data-v="issues">${edChev(1)}All edicts</button><header class="vh ed-head"><div class="ed-head-l"><p class="eyebrow">${esc(chamberOf(n).house)} of ${esc(n.name)}</p><h1>Stories</h1></div><p class="ed-room"><b>${on.length}</b> ongoing, <b>${fin.length}</b> finished</p></header>
  <section class="est"><h2>Ongoing</h2>${on.length?`<ul class="est-rows">${on.map(row).join('')}</ul>`:'<p class="muted">No story is running now. The next one begins with an edict on your desk.</p>'}</section>
  ${fin.length?`<section class="est"><h2>Finished</h2><ul class="est-rows">${fin.map(end).join('')}</ul></section>`:''}
  <p class="muted est-foot">New stories begin by themselves as your nation grows.</p>`;
}
const EST_GIFT='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16v9H4zM3 7.500h18V11H3zM12 7.500V20M12 7.500C9 7.500 7.500 6.500 7.500 5s2.800-2.200 4.500 2.500C13.700 2.800 16.500 3.500 16.500 5S15 7.500 12 7.500z"/></svg>';
function estRead(q){return q.open?`<button type="button" class="btn" data-act="open" data-id="${esc(q.open.id)}" data-at="${q.open.at}">Read ${q.w.toLowerCase()} ${q.done.length+q.pre+1}</button>`:`<button type="button" class="btn" ${estGo(q)}>Read it now</button>`;}
function estPage(n,q,pic,now){
  const d=q.done.length+q.pre,w=q.w.toLowerCase(),rest=q.N-d-1,gift=(g,s)=>g?`<span class="est-gift">${EST_GIFT}<span>${s||''}${esc(g)}</span></span>`:'';
  const acts=q.id==='willow'&&typeof wsActsHTML==='function'?wsActsHTML(n):q.id==='nobody'?nuActsHTML(n):'';
  return `<button class="back" data-act="est-all">${edChev(1)}All stories</button><article class="paper est-page tc tc-${q.tc}">${pic(q)}<div class="est-top"><p class="est-kind">${esc(q.kind)}</p><h1 class="h1">${esc(q.t)}</h1>${estSegs(q)}<p class="est-of">${d} of ${q.N} ${w}s decided</p></div>
  <ol class="est-tl">${q.pre?`<li><span class="est-nb">${q.pre>1?'1–'+q.pre:1}</span><div><p class="muted">${q.pre>1?`${cap1(w)}s 1 to ${q.pre} were`:`${cap1(w)} 1 was`} decided before this record began.</p></div></li>`:''}
  ${q.done.map(c=>`<li><span class="est-nb">${c.k}</span><div><h2>${esc(c.t)}</h2>${c.fx?`<p class="est-last">${esc(c.fx)}</p>`:''}</div>${gift(c.gift)}</li>`).join('')}
  ${q.st==='wait'?`<li><span class="est-nb now">${d+1}</span><div>${q.nt?`<h2>${esc(q.nt)}</h2>`:''}<p class="est-nx wait">${esc(q.nx)}</p>${estRead(q)}</div>${gift(q.ng,'Next gift: ')}</li>`:q.st==='soon'?`<li class="to"><span class="est-nb no">${d+1}</span><div><p class="est-nx">${esc(q.nx)}</p></div>${gift(q.ng,'Next gift: ')}</li>`:''}
  ${q.st!=='fin'&&rest>0?`<li class="to"><span class="est-nb no">+${rest}</span><div><p class="muted">${rest===1?`One more ${w}`:`${rest} more ${w}s`} to come</p></div></li>`:''}</ol>${acts}
  ${q.st==='fin'?`<p class="est-end">Finished${q.t0?` on ${esc(fmtDate(q.t0))}`:''}.${q.keep?` Yours to keep: ${esc(q.keep)}.`:''}</p>`:''}</article>`;
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.EST=()=>({ISSUES,ISSUE_BY_ID,EDP,edDesk,edTc,edSay,edBar,estChains,estAll,estChain,estTold,wsNext});}catch(e){}
