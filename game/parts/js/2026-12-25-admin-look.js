/*@eager: the portal's notices and its tab icon are right from the first paint, and they wrap toast, go and tabIcon*/
/* ───────── the admin portal: a tab of its own, and no game in it (owner's picks 11 and 12, 25 Dec 2026) ─────────
   The rest of this round is where it was: the refresh line beside admFresh (0520-portal-round-two.js), the look in
   css/2026-12-25-admin-look.css, and the staff section at the end of this part (trend lines, reported things drawn as
   they were, empty pages).

   Notices. While a staff member is in the portal, what the game itself has to tell them (a reward, an artefact, a step
   done, a reminder, something with a way into the game) waits, and shows when they go back; the bell has it all the while.
   What always shows: the answer to a press in the portal (plain words within ADH_ANSWER of a press or a key, or p), and a
   notice that leads to a portal page. The windows that open by themselves (the gifts, the founders' letters, the
   Assembly's letter, a war's cards, the survey) ask admHere() where they ask whether the tab is in the background. */
function admHere(){return /^(admin|amb)(-|$)/.test(String(S.view||''));}
const ADH={q:[],press:0,was:false},ADH_ANSWER=20000,ADH_MAX=5;
['pointerdown','keydown'].forEach(t=>document.addEventListener(t,()=>{ADH.press=Date.now();},{capture:true,passive:true}));
/* does this notice wait? msg is what toast() takes: the words, or {m, links, k, go, act, p} */
function admHolds(msg,now){
  if(!admHere())return false;
  const o=msg&&typeof msg==='object'?msg:{m:msg},to=o.go&&typeof o.go.v==='string'?o.go.v:'';
  if(o.p||/^(admin|amb)(-|$)/.test(to))return false;
  if(to||o.act||Array.isArray(o.links)&&o.links.length||toastKind({m:String(o.m??''),k:o.k||''}))return true;
  return now-ADH.press>ADH_ANSWER;
}
function admHoldKeep(msg){ADH.q.push(msg);while(ADH.q.length>ADH_MAX)ADH.q.shift();}
toast=(f=>function(msg){if(admHolds(msg,Date.now())){admHoldKeep(msg);return;}return f.apply(this,arguments);})(toast);
/* in at the door: what the game was still telling waits too. Out again: it is told */
function admDoor(){
  const here=admHere();if(here===ADH.was)return;ADH.was=here;
  if(!here){ADH.q.splice(0).forEach(m=>toast(m));return;}
  const wait=TOASTQ.q.filter(x=>!x.p);TOASTQ.q=TOASTQ.q.filter(x=>x.p);
  const c=TOASTQ.cur;if(c){admHoldKeep({m:c.m,links:c.links,act:c.act});toastClose();}
  wait.forEach(admHoldKeep);
}
go=(f=>function(){const r=f.apply(this,arguments);try{admDoor();}catch(e){}return r;})(go);

/* The tab. In the portal the site's seal is purple with a white E, and the title names the page: a staff member has the
   game and the portal open side by side. tabIcon (0790) draws the game's icon, with its red dot; on the way back it
   starts from the site's own */
const ADT={svg:'',on:false,busy:false};
function admTabSvg(t){return t.replace(/#1d6a5c/gi,'#6a3db3').replace(/#f3f8f5/gi,'#6a3db3').replace(/(<circle[^>]*stroke=")#6a3db3/i,'$1#c9b6ee').replace(/#12292a/gi,'#ffffff');}
function admTabIcon(l){
  if(!TAB.href)TAB.href=l.getAttribute('href')||'';ADT.on=true;
  if(ADT.svg){if(l.getAttribute('href')!==ADT.svg)l.setAttribute('href',ADT.svg);return;}
  if(ADT.busy||!/\.svg$/.test(TAB.href))return;ADT.busy=true;
  fetch(TAB.href).then(r=>r.ok?r.text():'').then(t=>{if(!/<\/svg>\s*$/.test(t))return;ADT.svg='data:image/svg+xml,'+encodeURIComponent(admTabSvg(t));if(ADT.on)l.setAttribute('href',ADT.svg);}).catch(()=>{});
}
tabIcon=(f=>function(on){
  const l=document.querySelector('link[rel="icon"]');
  if(l&&admHere()){admTabIcon(l);return;}
  if(l&&ADT.on){ADT.on=false;TAB.dot=false;l.setAttribute('href',TAB.href);}
  return f.apply(this,arguments);
})(tabIcon);
tabTitle=(f=>function(){
  if(admHere()){const p=document.querySelector('.adm-nav a[aria-current="page"] .adm-nav-l');TAB.base=(p&&p.textContent.trim()?p.textContent.trim()+' · ':'')+'Edictum portal';}
  return f.apply(this,arguments);
})(tabTitle);

/*@lazy staff*/
/* ── the trend on every figure of the Overview (pick 14) ──
   The nights come from the server (op 'trend', functions/trend.js): the players' figures since the nightly record began,
   the others from the night of 25 December 2026 on, so those lines grow a night at a time. A card has its line, and what
   changed in a week, from its second night on; until then the share bar it had. Night is held against night, never
   against the live count above it, so a day half gone does not read as a fall. Playing now has the server's five-minute
   counts instead, hour by hour, held against the same hour a week ago. */
const AOQ={at:0,busy:false,d:null,wk:null,mor:null,nights:null},AOQ_ASK=600e3,AOQ_WEEK=7;
function aoqLoad(){
  const now=Date.now();if(AOQ.busy||AOQ.at&&now-AOQ.at<AOQ_ASK)return;AOQ.busy=true;AOQ.at=now;
  Promise.all([
    adminRequest({op:'trend'}).then(r=>{if(r&&Array.isArray(r.days)){AOQ.d=r.days;AOQ.mor=r.mor||null;AOQ.nights=r.nights||null;}},()=>{}),
    adminRequest({op:'onlineRange',from:now-AOQ_WEEK*DAY-2*AO_HOUR,to:now}).then(r=>{if(r&&Array.isArray(r.t)&&Array.isArray(r.n))AOQ.wk=r;},()=>{})
  ]).then(()=>{AOQ.busy=false;if(!AOQ.d||!AOQ.wk)AOQ.at=now-AOQ_ASK+6e4;/* one that did not come is asked for again after a minute */if(S.view==='admin')render();});
}
const aoqNum=v=>Number(v).toLocaleString('en-GB'),aoqDay=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
/* the line: scaled to what it did, but never so close that a change of a hundredth fills the card */
function aoqLine(v,title){
  if(v.length<2)return '';
  const W=200,H=34,hi=Math.max(...v),lo=Math.min(...v),pad=Math.max((hi-lo)*0.1,hi*0.02,0.5),a=lo-pad,b=hi+pad;
  const P=v.map((y,i)=>(4+i/(v.length-1)*(W-8)).toFixed(1)+' '+(H-2-(y-a)/(b-a)*(H-4)).toFixed(1));
  return `<span class="akc-tw" title="${esc(title)}"><svg class="akc-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="akc-sl" d="M${P.join('L')}" vector-effect="non-scaling-stroke"/><path class="akc-se" d="M${P[P.length-1]}h0" vector-effect="non-scaling-stroke"/></svg></span>`;
}
/* what changed: more is good, unless it is work waiting (desk) */
function aoqDelta(n,since,desk){
  if(!n)return `<span class="akc-dl">no change ${since}</span>`;
  return `<span class="akc-dl"><span class="${(n>0)!==!!desk?'akc-up':'akc-down'}"><span aria-hidden="true">${n>0?'▲':'▼'}</span><span class="u-sr">${n>0?'up':'down'}</span> ${aoqNum(Math.abs(n))}</span> ${since}</span>`;
}
/* one figure's nights: its line, and the last night against the one a week before (or the oldest there is) */
function aoqOf(days,k,desk){
  const L=(days||[]).filter(x=>x&&x[k]!=null&&/^\d{4}-\d\d-\d\d$/.test(x.d));if(L.length<2)return null;
  const at=x=>Date.parse(x.d),last=L[L.length-1],week=L.find(x=>at(x)===at(last)-AOQ_WEEK*DAY)||L[Math.max(0,L.findIndex(x=>at(x)>at(last)-AOQ_WEEK*DAY))],n=Math.round((at(last)-at(week))/DAY),v=L.map(x=>x[k]);
  return {spark:aoqLine(v,`Counted every night from ${aoqDay(L[0].d)} to ${aoqDay(last.d)}: between ${aoqNum(Math.min(...v))} and ${aoqNum(Math.max(...v))}`),
    d:n>0?aoqDelta(last[k]-week[k],n===AOQ_WEEK?'in a week':n===1?'in a day':`in ${n} days`,desk):''};
}
/* Playing now: a week of hours, and the last whole hour against the same one a week ago */
function aoqLive(r,now){
  if(!r||r.t.length<2)return null;const i=r.t.reduce((k,t,j)=>t+AO_HOUR<=now?j:k,-1),j=i<0?-1:r.t.indexOf(r.t[i]-AOQ_WEEK*DAY);
  return {spark:aoqLine(r.n,`Online at once, hour by hour over the last week: between ${aoqNum(Math.min(...r.n))} and ${aoqNum(Math.max(...r.n))}`),d:j>=0?aoqDelta(Math.round(r.n[i]-r.n[j]),'on last week'):''};
}
/* ── a reported thing, drawn as it was (pick 20) ──
   A ticket keeps what was reported as words (r.x) and where it stood (r.post). A chat line is a bubble again, a board
   message its card, an advertisement its frame in the paper, a letter a sheet, a nation its flag and its words, so what a
   moderator judges looks like what the players saw. The words are the ticket's, every one of them; the flag is the
   nation's as it flies now, read once for a nation this browser does not have. */
const ADR={flag:{},ask:new Set()},ADR_MAX=24;
function admRepFlags(list){
  if(!S.db||typeof S.db.doc!=='function')return;
  const want=[...new Set((list||[]).map(r=>String(r.target||'')).filter(id=>id&&!ADR.ask.has(id)&&!findNation(id)))].slice(0,ADR_MAX);
  if(!want.length)return;want.forEach(id=>ADR.ask.add(id));
  Promise.all(want.map(id=>S.db.doc('nations/'+id).get().then(s=>{const raw=s&&s.exists?s.data():null,n=raw?normalize(raw):null;if(n&&n.flag)ADR.flag[id]=n.flag;}).catch(()=>{})))
    .then(()=>{if(want.some(id=>ADR.flag[id])&&/^(admin|admin-reports)$/.test(S.view))quietRender();});
}
function admRepFlag(id,name){
  const x=findNation(id),f=x&&x.n&&x.n.flag||ADR.flag[id];
  return f?`<span class="adr-fl">${rgcFlagSVG(f,'Flag of '+name)}</span>`:`<span class="adr-fl adr-no" aria-hidden="true">${esc(name.replace(/^the /i,'').slice(0,1).toUpperCase())}</span>`;
}
function admRepDraw(r,name){
  const x=String(r.x||'').slice(0,2500),p=String(r.post||''),who=String(name||r.name||'A nation').slice(0,80),fl=()=>admRepFlag(String(r.target||''),who);
  const kind=r.kind==='letter'?'letter':r.kind!=='post'?'nation':/^rc:/.test(p)?'chat':/^ad:/.test(p)?'ad':/^flk:/.test(p)?'peep':'post';
  if(!x&&kind!=='nation')return '';
  const box=h=>`<blockquote class="adm-quote adr adr-${kind}">${h}</blockquote>`,by=h=>`<span class="adr-by">${fl()}<b>${esc(who)}</b>${h||''}</span>`;
  if(kind==='chat'){
    const m=/^\((a picture|a GIF)\)\s*/.exec(x),t=m?x.slice(m[0].length):x;
    return box(`${fl()}<span class="adr-c"><b>${esc(who)}</b><span class="adr-bub">${m?`<span class="adr-pic">${NAV_SVG('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4.5 17.5 5-4.5 3.5 3 3-2.5 4 3.5"/>')}${m[1]==='a GIF'?'A GIF':'A picture'}</span>`:''}${esc(t)}</span></span>`);
  }
  if(kind==='letter')return box(`<span class="adr-x">${esc(x)}</span><span class="adr-sg">${esc(who)}</span>`);
  if(kind==='ad')return box(`<span class="adr-k">Classified advertisement</span><span class="adr-x">${esc(x)}</span><span class="adr-sg">${esc(who)}</span>`);
  if(kind==='nation')return box(`${fl()}<span class="adr-c"><b class="adr-nm">${esc(who)}</b>${x?x.split(' · ').map((t,i)=>`<span class="${/^Anthem: /.test(t)?'adr-an':i||t.length>90?'adr-x':'adr-mo'}">${esc(t)}</span>`).join(''):'<span class="hint">Its name or its flag was reported.</span>'}</span>`);
  /* a topic on the Community Board has a title, kept before its words; a reply has none */
  const c=/^cb:[^:]*:[^:]+$/.test(p)?/^(.{1,120}?): /.exec(x):null;
  return box(`${by()}${c?`<b class="adr-ti">${esc(c[1])}</b>`:''}<span class="adr-x">${esc(c?x.slice(c[0].length):x)}</span>`);
}

/* ── a page with nothing on it (pick 23) ──
   A page marks the sentence it says when it has nothing to show, <p class="hint" data-none="tray">Nothing is waiting. The
   queues are empty.</p>, and the frame (admShell) draws it: a small picture, the first sentence, the rest below it. A page
   in a file of its own (game/lazy) needs no more than the mark. */
const ADN={
  tray:'<path class="b" d="m30 26-9 21v17a5 5 0 0 0 5 5h68a5 5 0 0 0 5-5V47l-9-21z"/><path class="a" d="M21 47h22l5 9h24l5-9h22v17a5 5 0 0 1-5 5H26a5 5 0 0 1-5-5z"/><path class="s" d="m51 31 6 6 12-13"/>',
  seal:'<path class="b" d="m47 48-8 23 11-4 7 7 7-22zM73 48l8 23-11-4-7 7-7-22z"/><circle class="a" cx="60" cy="34" r="22"/><circle class="l" cx="60" cy="34" r="16"/><path class="s" d="m52 34 6 6 11-12"/>',
  post:'<path class="b" d="M56 52h8v20h-8z"/><path class="a" d="M26 52V32a15 15 0 0 1 15-15h38a15 15 0 0 1 15 15v20z"/><path class="b" d="M26 52V32a15 15 0 0 1 30 0v20z"/><path class="s" d="M80 35V21h11"/><path class="l" d="M34 36h14"/>',
  glass:'<path class="b" d="M52 26h16v14H52z"/><path class="a" d="m33 46 6-25h13v28zM87 46l-6-25H68v28z"/><circle class="a" cx="42" cy="54" r="15"/><circle class="a" cx="78" cy="54" r="15"/><circle class="b" cx="42" cy="54" r="8"/><circle class="b" cx="78" cy="54" r="8"/>',
  book:'<path class="a" d="M60 25c-9-7-22-8-36-5v45c14-3 27-2 36 5 9-7 22-8 36-5V20c-14-3-27-2-36 5z"/><path class="l" d="M60 25v45M32 32c7-1 14 0 20 3M32 42c7-1 14 0 20 3M88 32c-7-1-14 0-20 3M88 42c-7-1-14 0-20 3"/>',
  flag:'<path class="b" d="M28 70a32 6 0 0 1 64 0z"/><path class="l" d="M42 68V13"/><path class="a" d="M42 16c12-6 20 6 40 0v28c-20 6-28-6-40 0z"/>',
  shield:'<path class="a" d="M60 12 88 21v19c0 15-11 26-28 33-17-7-28-18-28-33V21z"/><path class="b" d="M60 21 80 27.5v13c0 10-8 18-20 23.5z"/><path class="s" d="m48 40 8 8 16-17"/>',
  night:'<rect class="a" x="32" y="12" width="56" height="56" rx="4"/><path class="b" d="M71 45a16 16 0 0 1-20-20 17 17 0 1 0 20 20z"/><path class="l" d="M26 70h68"/><path class="s" d="M73 24v7M69.5 27.5h7"/>',
  cal:'<rect class="a" x="30" y="18" width="60" height="54" rx="5"/><path class="b" d="M30 34V23a5 5 0 0 1 5-5h50a5 5 0 0 1 5 5v11z"/><path class="l" d="M44 12v11M76 12v11M42 45h6M57 45h6M72 45h6M42 58h6"/><path class="s" d="m58 59 5 5 10-11"/>',
  lens:'<path class="b" d="m70 49 20 18-6 6-19-19z"/><circle class="a" cx="54" cy="36" r="23"/><path class="s" d="m45 36 6.5 6.5L64 29"/>'
};
function admEmpty(k,words){
  const i=words.search(/\.\s/),a=i<0?words:words.slice(0,i+1),b=i<0?'':words.slice(i+1).trim();
  return `<div class="adl-none"><svg viewBox="16 8 88 68" width="110" height="85" aria-hidden="true" focusable="false">${ADN[k]||ADN.tray}</svg><p><b>${a}</b>${b?` <span class="hint">${b}</span>`:''}</p></div>`;
}
const admNone=body=>String(body).replace(/<p class="hint" data-none="(\w+)">([\s\S]*?)<\/p>/g,(m,k,words)=>admEmpty(k,words));
/*@lazy-end*/
