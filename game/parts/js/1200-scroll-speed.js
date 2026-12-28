/* ───────── scroll speed (4 Dec 2026): endless animations rest out of sight ─────────
   An animation of a colour, a gradient angle, a shadow, an SVG part, or an SVG's own <animate>, runs on the page's
   thread: the browser works its style out and paints it again every frame, wherever it is on the page. The rank
   borders, the card designs, the shimmering gilt of arms, the loading sheens: each element with an endless animation
   is watched, and more than half a screen out of sight it rests (its endless animations paused, and only those: a
   fade or a slide that ends still ends, and whatever waits for it; or pauseAnimations for an SVG's own clock, where
   every <animate> repeats for ever); back in sight, it goes on where it was. Nothing is written on the element, so a
   page drawn again in place finds no difference there. The Dispatch prints its arms still, as newsprint would: its gilt
   shimmer was most of the page's work when nothing happened. Looked for after each drawing and every 4 s. */
const AOS={io:null,on:new Set(),t:0,mine:new WeakSet()};
function aosOuter(el){let s=el;while(s&&s.ownerSVGElement)s=s.ownerSVGElement;return s||el;}
/* the element's own endless animations, its ::before and ::after included (an SVG: those of its parts) */
function aosAnims(el){
  let all=[];try{all=el.getAnimations({subtree:true});}catch(e){return [];}
  const svg=el.localName==='svg';
  return all.filter(a=>{const fx=a.effect,t=fx&&fx.target;return !!t&&(t===el||svg&&el.contains(t))&&!!fx.getTiming&&fx.getTiming().iterations===Infinity;});
}
function aosSet(el,off){
  el._aosOff=off;
  if(el._aosSmil)try{if(off||el.closest('.dsp'))el.pauseAnimations();else el.unpauseAnimations();}catch(e){}
  if(el._aosCss)for(const a of aosAnims(el)){
    if(off){if(a.playState==='running'){a.pause();AOS.mine.add(a);}}
    else if(AOS.mine.has(a)){AOS.mine.delete(a);a.play();}
  }
}
function aosScan(){
  if(document.hidden||!window.IntersectionObserver)return;
  if(!AOS.io)AOS.io=new IntersectionObserver(es=>{for(const e of es)aosSet(e.target,!e.isIntersecting);},{rootMargin:'50% 0px 50% 0px'});
  for(const el of AOS.on)if(!el.isConnected){AOS.io.unobserve(el);AOS.on.delete(el);}
  /* one watched already: an endless animation it took on while out of sight rests too */
  const add=(el,k)=>{if(!el||!el.isConnected)return;if(el[k]){if(k==='_aosCss'&&el._aosOff)aosSet(el,true);return;}el[k]=1;if(el._aosSmil&&el.closest('.dsp'))try{el.pauseAnimations();}catch(e){}
    if(AOS.on.has(el)){AOS.io.unobserve(el);AOS.io.observe(el);return;}AOS.on.add(el);AOS.io.observe(el);};
  for(const a of document.getAnimations()){const fx=a.effect,t=fx&&fx.target;if(!t||!t.isConnected||!fx.getTiming||fx.getTiming().iterations!==Infinity)continue;add(t instanceof SVGElement?aosOuter(t):t,'_aosCss');}
  for(const m of document.querySelectorAll('animate,animateTransform,animateMotion,set'))if(m.ownerSVGElement&&(m.getAttribute('repeatCount')==='indefinite'||m.getAttribute('repeatDur')==='indefinite'))add(aosOuter(m),'_aosSmil');
}
function aosSoon(){if(AOS.t)return;AOS.t=1;const f=()=>{AOS.t=0;try{aosScan();}catch(e){}};if(window.requestIdleCallback)requestIdleCallback(f,{timeout:1500});else setTimeout(f,200);}
render=(f=>function(){const r=f.apply(this,arguments);aosSoon();return r;})(render);
setInterval(()=>{if(!document.hidden)aosSoon();},4000);

/* ───────── scroll speed (4 Dec 2026): sections laid out ahead, in idle moments ─────────
   A long page's sections more than about half a screen from the window are not laid out (content-visibility,
   2026-11-23), so each was laid out the moment the reader scrolled up to it: 0.4 s in one frame on a phone for a
   section of the Government page. Once the page has settled and the reader is still, the skipped sections within two
   screens below the window are laid out ahead, the nearest first, one an idle moment (an inline content-visibility:
   visible, kept while the page is drawn again in place, rpMarks), and again after each pause in the reading. Those
   further away are left as they were, so a page still opens as fast; none while a page is put back where it was
   (cv-full, cv-still). Inside a section laid out, the parts the browser skips on their own are looked at too: the
   Achievements page's groups (CVA_IN), each some 4,000 to 9,000 px of cards on a phone where their placeholder holds
   900, took 0.5-0.7 s in one frame as they came in, 0.1-0.15 s laid out ahead. */
const CVA={t:0},CVA_IN='.ach-group,.pru-road,.prc-crates';
function cvaSkipped(el){const c=el.firstElementChild;return !!(c&&c.checkVisibility&&!c.checkVisibility({contentVisibilityAuto:true}));}
function cvAheadSoon(d){clearTimeout(CVA.t);CVA.t=setTimeout(()=>{CVA.t=0;scrollQuiet(cvAheadStep);},d);}
function cvAheadStep(){
  if(document.hidden||!window.requestIdleCallback)return;
  requestIdleCallback(dl=>{
    if(scrollBusy()){cvAheadSoon(300);return;}
    if(/\bcv-(full|still)\b/.test(document.documentElement.className)){cvAheadSoon(800);return;}
    const vh=window.innerHeight||0;let w=null;try{w=document.querySelector('#main>.wrap');}catch(e){}if(!w||!vh)return;
    let best=null,bt=Infinity;
    /* true for a part skipped (nothing inside it is looked at: asking where that is would lay it out) */
    const look=el=>{if(el.style.contentVisibility||!cvaSkipped(el))return false;
      const r=el.getBoundingClientRect();if(r.top>=vh&&r.top<=3*vh&&r.top<bt){bt=r.top;best=el;}return true;};
    for(const sec of w.children){
      if(!sec.matches('section.section,.nation-grid,.prp-keep'))continue;
      if(!look(sec))for(const g of sec.querySelectorAll(CVA_IN))look(g);
    }
    if(!best)return;
    if(dl.timeRemaining()<6&&!dl.didTimeout){cvAheadSoon(80);return;}
    best.style.contentVisibility='visible';best._cva=1;cvAheadSoon(60);
  },{timeout:3000});
}
render=(f=>function(){const r=f.apply(this,arguments);cvAheadSoon(900);return r;})(render);
/* the sections' heights for the way back (cvObserve, by the scroll memory): watched after each drawing */
render=(f=>function(){const r=f.apply(this,arguments);try{cvObserve();}catch(e){}return r;})(render);
window.addEventListener('scroll',()=>{if(!CVA.t)cvAheadSoon(250);},{passive:true});

/* the first steps' card (game/edictum.html, "the first steps"), painted after each draw: inside the scroll hold below,
   which must stay the outermost wrapper of render */
render=(f=>function(){const r=f.apply(this,arguments);try{if(typeof ntrPaint==='function')ntrPaint();}catch(e){console.warn('first steps',e);}return r;})(render);
/* ───────── Diplomatic Relations (10 December 2026) ─────────
   "Empires have borders. Diplomacy does not." Alliances of the same type, in any region, keep permanent diplomatic
   relations: one a region for each alliance, its own region included, kept on both sides. A relationship brings a shared
   channel (in the chat's Diplomacy category and on its page), a shared forum, joint pinned messages and joint
   communiques, and a public record on both alliances' pages. Nothing military or economic comes with it.
   Everything is written by the server (functions/diplomacy.js, civic ops fa*; docs/diplomatic-relations.md). This reads
   the public records (faCfg, faRel, faCq, faHist), what the two alliances share (faRel/{rid}/priv, chat, topics, cq)
   and the player's own record for the achievements (faCred), and asks the server for the rest. ── */
/* the server's tables (functions/diplomacy-rules.js; test/fa-client.test.mjs checks that they match) */
const FA_RULES={limits:{intro:600,reason:300,chat:1000,topicTitle:100,topic:5000,reply:3000,cqTitle:120,cq:6000,catName:40,pins:5,cats:12,active:864000000},
  cats:[['gen','General Diplomacy'],['treaty','Treaties and Agreements'],['coop','International Cooperation'],['culture','Cultural Exchange'],['summit','International Summits'],['events','Events and Competitions']],
  templates:['friend','understanding','culture','neutral','summit','joint','protest','science','sport','custom'],
  react:['hear','ha','bravo','shame','fire','love','wow','hmm'],freact:['up','heart','tada','think'],anniv:[7,30,100,180,365],
  ach:{regionsMember:[3,5],regionsRep:[10,15,20],days:[30,100,365],negotiate:5,penChars:40,penPosts:10,penDays:3}};
const FA_FRX={up:['👍','Agreed'],heart:['❤️','Warmly'],tada:['🎉','Splendid'],think:['🤔','Worth thinking about']};
/* the templates: a title and words to begin from, {a} and {b} the two alliances */
const FA_TPL={
  friend:['Declaration of Friendship','The peoples of {a} and {b} declare a lasting friendship. Whatever divides us shall be settled by conversation, and whatever unites us shall be celebrated together.'],
  understanding:['Treaty of Mutual Understanding','{a} and {b} resolve to understand one another: to consult before acting where the other is concerned, to explain before judging, and to keep their channels open in good times and bad.'],
  culture:['Cultural Cooperation Agreement','{a} and {b} agree to share their arts, their festivals and their stories, and to welcome one another’s artists, students and travellers.'],
  neutral:['Declaration of Neutrality','{a} and {b} declare that neither will take sides in the quarrels of the other, and that both will remain friends to all who remain friends to them.'],
  summit:['International Summit Announcement','{a} and {b} announce an international summit. The agenda, the date and the place are set out below, together with whom we invite.'],
  joint:['Joint Declaration','{a} and {b} jointly declare the following.'],
  protest:['Formal Protest','{a} and {b} jointly and formally protest the following, and call on all concerned to reconsider.'],
  science:['Scientific Cooperation Agreement','{a} and {b} agree to share the findings of their scholars, to meet in joint seminars, and to publish what they discover together.'],
  sport:['Sporting Cooperation Agreement','{a} and {b} agree to meet in friendly competition, to honour each other’s champions, and to hold joint games when the season allows.'],
  custom:['Joint Communique','']};
/* why a relationship ended, as its history and page say it */
const FA_ENDS={severed:'Severed',type:'Ended: alliance type incompatibility',disband:'Ended: an alliance was dissolved',merge:'Ended: an alliance merged into another',admin:'Ended by the Edictum team',gone:'Ended: an alliance is gone'};
const FA_ERR={fa_off:1,fa_type:1,fa_self:1,fa_slot_us:1,fa_slot_them:1,fa_region_us:1,fa_region_them:1,fa_inactive_us:1,fa_inactive_them:1,fa_exists:1,fa_pending:1,fa_wait:1,fa_paced:1,fa_open_max:1,fa_ended:1,fa_suspended:1,fa_same_signer:1};
const FA={cfg:{},cfgOff:null,cfgOk:false,rels:new Map(),byAl:new Map(),relOff:new Map(),priv:new Map(),privOff:new Map(),
  aid:'',sub:'overview',rid:'',rsub:'chat',req:null,reqAid:'',reqAt:0,reqBusy:false,dir:null,dirAt:0,dirBusy:false,dirErr:'',
  q:{q:'',reg:'',ty:'same',sort:'name',el:false},hist:new Map(),aud:null,audAid:'',cqs:new Map(),pub:new Map(),ext:new Map(),
  chat:{rid:'',list:[],kept:null,pend:[],unsub:null,err:'',ready:false,fails:0},topics:{rid:'',list:null,unsub:null},tid:'',replies:null,repOff:null,repTid:'',
  drafts:{rid:'',list:[],unsub:null},busy:'',ask:null,f:{},cred:null,credAt:0,draft:{},msg:'',to:'',warnAt:0,mnOn:false,fcat:'',page:''};
const faO=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const faS=(v,m)=>typeof v==='string'?v.slice(0,m):'';
const FA_ID=/^[A-Za-z0-9]{20}$/;
/* the switch: on with no document; an admin closes it, or opens it to staff and testers alone */
function faOpen(){const C=FA.cfg||{},m=['on','staff','off'].includes(C.mode)?C.mode:'on';return m==='on'||m==='staff'&&(!!S.isOwner||!!S.isMod||(Array.isArray(C.tst)&&C.tst.includes(myId())));}
/* the player's alliances that diplomacy works for: those the server keeps */
function faMine(){try{return alMineAll().filter(A=>A&&A.srv);}catch(e){return [];}}
function faCur(){const L=faMine();if(!L.length)return null;return L.find(A=>A.id===FA.aid)||L.find(A=>A.ty===AL.cty)||L[0];}
const faTyOf=A=>A&&A.doc?A.doc.ty:(A&&A.ty)||'def';
/* who speaks for an alliance abroad: its leader and its Diplomatic Officer, and the Second while it acts for a leader away */
function faRep(A,id){if(!A||!A.srv)return false;id=id||myId();const r=alRoleOf(A,id);return r==='ld'||r==='d'||r==='s'&&alActs(A,id);}
const faLead=(A,id)=>{try{return !!A&&A.srv&&alActs(A,id||myId());}catch(e){return false;}};
const faTitle=(ty,k)=>{const T=AL_TITLES[ty]||AL_TITLES.def;return T[k]||'';};
function faOfficer(A){const D=A&&A.doc;if(!D)return '';return Object.keys(D.mem||{}).find(id=>D.mem[id]&&D.mem[id].r==='d')||'';}
function faNorm(id,v){
  const al=Array.isArray(v.al)?v.al.filter(x=>typeof x==='string').slice(0,2):[],n={};
  for(const a of al){const o=faO(faO(v.n)[a]);n[a]={nm:faS(o.nm,40)||'An alliance',tg:typeof o.tg==='string'&&AL_TG_RE.test(o.tg)?o.tg:'',col:safeColor(o.col,'#3A8FD1'),em:alEmOf(faO(o.em)),reg:faS(o.reg,40)};}
  const sg={};for(const [a,s] of Object.entries(faO(v.sg)))sg[a]={u:faS(faO(s).u,128),nm:faS(faO(s).nm,80),r:faS(faO(s).r,4)};
  return {id,al,k:faS(v.k,300),reg:Object.fromEntries(Object.entries(faO(v.reg)).map(([a,r])=>[a,faS(r,40)])),ty:AL_TYPES[v.ty]?v.ty:'def',st:['active','suspended','ended'].includes(v.st)?v.st:'ended',
    t:Number(v.t)||0,rq:faS(v.rq,128),sg,n,pc:Number(v.pc)||0,an:Number(v.an)||0,pv:FA_ID.test(v.pv||'')?v.pv:'',end:Number(v.end)||0,eb:faS(v.eb,128),why:faS(v.why,12),tu:Number(v.tu)||0};
}
const faOther=(R,aid)=>R.al.find(x=>x!==aid)||'';
const faLive=R=>R&&R.st!=='ended';
const faDays=(R,now)=>Math.max(0,Math.floor(((R.st==='ended'?R.end:now||Date.now())-R.t)/DAY));
function faRelsOf(aid){const s=FA.byAl.get(aid);return s?[...s].map(r=>FA.rels.get(r)).filter(Boolean):[];}
const faLiveOf=aid=>faRelsOf(aid).filter(faLive).sort((a,b)=>a.t-b.t);
/* what is new in a relationship's channel: its count of lines (priv mc) past the count last read in this browser */
function faSeenN(rid){try{return Number(localStorage.getItem('edictum.fachat.'+rid))||0;}catch(e){return 0;}}
function faSeenSet(rid,n){try{if(n>faSeenN(rid))localStorage.setItem('edictum.fachat.'+rid,String(n));}catch(e){}}
function faUnread(rid){const P=FA.priv.get(rid);if(!P)return 0;const n=Number(P.mc)||0,s=faSeenN(rid);return s?Math.max(0,n-s):0;}
/* what waits on a representative abroad, for the nav and the tab: requests for relations to answer (for the alliance
   shown, as the server lists them: asked again at most once a minute from here) and joint communiques waiting for the
   approval of an alliance it speaks for (the shared record's aw, kept by the server) */
function faWaitCount(){const o={q:0,cq:0};try{
  const A=faCur();if(A&&faRep(A)){if(Date.now()-(FA.reqTry||0)>60000){FA.reqTry=Date.now();faReqFresh();}if(FA.reqAid===A.id)o.q=(FA.req||[]).filter(r=>r.dir==='in'&&r.st==='open').length;}
  const mine=faMine().filter(B=>faRep(B)).map(B=>B.id);
  if(mine.length)for(const [rid,P] of FA.priv){const R=FA.rels.get(rid);if(!R||!faLive(R))continue;for(const x of P.aw||[])if(mine.includes(x.a)&&R.al.includes(x.a))o.cq++;}
}catch(e){}return o;}
function faUnreadAll(){let k=0;for(const R of FA.rels.values())if(faLive(R)&&R.al.some(a=>faMine().some(A=>A.id===a)))k+=faUnread(R.id);return k;}

/* ── listening: the switch, each of the player's alliances' relationships (public, small), and for each one in force
   its shared record (lines counted, pins, categories); one channel's lines at a time, only while it is shown ── */
function faSync(){
  if(!S.db||OBS||S.mode!=='world'){return;}
  if(!FA.cfgOff)try{FA.cfgOff=S.db.doc('faCfg/main').as('relations.config').onSnapshot(s=>{FA.cfg=s.exists?s.data()||{}:{};FA.cfgOk=true;faRepaint();},()=>{FA.cfgOk=true;});}catch(e){}
  const want=new Set(faMine().map(A=>A.id));
  for(const [aid,off] of FA.relOff)if(!want.has(aid)){try{off();}catch(e){}FA.relOff.delete(aid);FA.byAl.delete(aid);}
  for(const aid of want){if(FA.relOff.has(aid))continue;
    try{FA.relOff.set(aid,S.db.collection('faRel').where('al','array-contains',aid).as('relations.list').onSnapshot(qs=>{
      const ids=new Set();for(const d of qs.docs){try{const R=faNorm(d.id,d.data()||{});FA.rels.set(d.id,R);ids.add(d.id);}catch(e){}}
      FA.byAl.set(aid,ids);faKeptPrune();faPrivSync();faRepaint();try{rgcBadge();}catch(e){}},()=>{}));}catch(e){}}
  faPrivSync();
  if(!FA.cred||Date.now()-FA.credAt>600000)faCredLoad();
}
function faPrivSync(){
  const want=new Set();for(const ids of FA.byAl.values())for(const rid of ids){const R=FA.rels.get(rid);if(R&&faLive(R))want.add(rid);}
  if(FA.rid&&FA.rels.has(FA.rid))want.add(FA.rid);
  for(const [rid,off] of FA.privOff)if(!want.has(rid)){try{off();}catch(e){}FA.privOff.delete(rid);}
  for(const rid of want){if(FA.privOff.has(rid))continue;
    try{FA.privOff.set(rid,S.db.doc('faRel/'+rid+'/priv/s').as('relations.private').onSnapshot(s=>{const v=s.exists?s.data()||{}:{};
      FA.priv.set(rid,{mc:Number(v.mc)||0,lc:Number(v.lc)||0,pin:Array.isArray(v.pin)?v.pin.filter(p=>p&&typeof p.id==='string').slice(0,FA_RULES.limits.pins):[],
        cats:Array.isArray(v.cats)&&v.cats.length?v.cats.filter(c=>c&&typeof c.k==='string').map(c=>[c.k,faS(c.n,40)]):FA_RULES.cats,qx:faS(v.qx,600),why:faS(v.why,300),
        aw:Array.isArray(v.aw)?v.aw.filter(x=>x&&typeof x.a==='string'&&typeof x.c==='string').slice(0,40):[]});
      /* a browser that never read this channel starts from what is there now */
      if(!faSeenN(rid))faSeenSet(rid,Math.max(1,Number(v.mc)||0));
      if(FA.chat.rid===rid&&faChatShown())faSeenSet(rid,Number(v.mc)||0);
      faRepaint();try{rgcBadge();}catch(e){}},()=>{}));}catch(e){}}
}
/* anniversaries and endings the server finds (faTick): asked at most once an hour for each alliance, from any browser
   of its members that opens Foreign Affairs (the server keeps its own hour too) */
function faTickSoon(aid){try{const k='edictum.fatick.'+aid,t=Number(localStorage.getItem(k))||0;if(Date.now()-t<3600000)return;localStorage.setItem(k,String(Date.now()));faCall({op:'faTick',aid}).catch(()=>{});}catch(e){}}
function faCredLoad(){if(!S.db||!S.uid)return;FA.credAt=Date.now();S.db.doc('faCred/'+S.uid).get().then(s=>{FA.cred=s.exists?s.data()||{}:{};},()=>{});}
let faRpT=0;
function faRepaint(){if(faRpT)return;faRpT=setTimeout(()=>{faRpT=0;try{if(S.view==='diplomacy'&&AL.tab==='foreign'||S.view==='alliance'){if(!alTyping()&&!faTyping())quietRender();else faLinesPatch();}}catch(e){}
  try{if(RGC.open&&/^fa-/.test(rgcTab()))rgcPaintFor(rgcTab());else if(RGC.open)rgcTabsPaint();}catch(e){}},120);}
function faTyping(){const a=document.activeElement;return !!(a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT'||a.tagName==='SELECT')&&a.closest&&a.closest('.fa'));}
/* the channel whose lines are wanted: the drawer's Diplomacy tab, or the relationship page's Channel */
function faChatWant(){
  try{if(RGC.open&&/^fa-/.test(rgcTab()))return rgcTab().slice(3);}catch(e){}
  if(S.view==='diplomacy'&&AL.tab==='foreign'&&FA.rid&&FA.rsub==='chat')return FA.rid;return '';
}
/* while the reader types, only the channel's lines are drawn anew, so the draft and the caret stay put */
function faLinesPatch(){const ul=document.getElementById('fa-lines'),R=FA.rid&&FA.rels.get(FA.rid),A=faCur();if(!ul||!R||!A||document.hidden)return;const h=faLinesHTML(A,R);if(ul._h!==h){ul.innerHTML=h;ul._h=h;faLinesStick();}}
const faChatShown=()=>!document.hidden&&faChatWant()===FA.chat.rid&&!!FA.chat.rid;
function faLineOf(d,R){
  const v=d.data()||{},al=typeof v.al==='string'?v.al:'',N=R&&R.n[al]||{},reg=R&&R.reg[al]||N.reg||'';
  return {id:d.id,a:String(v.a||''),nm:String(v.nm||'A nation').slice(0,80),x:String(v.x||'').slice(0,1000),t:Number(v.t)||0,
    mn:v.mn&&typeof v.mn==='object'&&!Array.isArray(v.mn)?v.mn:null,rv:v.rv&&typeof v.rv==='object'&&!Array.isArray(v.rv)?v.rv:null,gf:gifOf(v.gf),
    fa:R?R.id:'',fal:al,ro:v.ro==='ld'||v.ro==='d'?v.ro:'',fsys:['on','off','cq','anniv'].includes(v.sys)?v.sys:'',cq:FA_ID.test(v.cq||'')?v.cq:'',
    w:true,ch:'fa',rg:reg,fl:typeof v.fl==='string'&&v.fl.length<=4000?v.fl:'',rk:Number.isInteger(v.rk)&&v.rk>=0?v.rk:-1,rkn:Number.isInteger(v.rkn)&&v.rkn>=0?v.rkn:0,
    al:N.nm?{n:N.nm,t:N.tg||'',c:N.col||'',y:R?R.ty:''}:null,fd:false};
}
function faChatSync(){
  const rid=faChatWant(),C=FA.chat;if(C.rid===rid)return;
  if(C.unsub)try{C.unsub();}catch(e){}
  Object.assign(C,{rid,list:[],kept:null,pend:[],unsub:null,err:'',ready:false,fails:0});
  if(!rid)return;
  /* the lines this browser last heard of it, until the live ones come (2026-12-28-chat-instant.js) */
  rgcKeptShow(C,'fa:'+rid);
  if(S.db)faChatAsk(rid);
}
function faChatAsk(rid){
  const C=FA.chat;
  /* its newest RGC_FIRST lines, then all RGC_SHOW, as every other chat (rgcFeed) */
  try{C.unsub=rgcFeed((n,next,fail)=>S.db.collection('faRel/'+rid+'/chat').orderBy('t','desc').limit(n).as('relations.chat').onSnapshot(next,fail),'fa',(qs,wide)=>{
    if(C.rid!==rid)return;
    const R=FA.rels.get(rid);C.list=qs.docs.map(d=>faLineOf(d,R)).sort((a,b)=>a.t-b.t);C.err='';C.fails=0;
    rgcKept(C,'fa:'+rid,wide,false);C.ready=true;rgcPendSettle(C);
    if(faChatShown()){const P=FA.priv.get(rid);if(P)faSeenSet(rid,P.mc);}
    faChatDraw();try{rgcBadge();}catch(e){}
  },()=>{if(C.rid!==rid)return;C.unsub=null;C.err='The channel could not be loaded.';C.ready=true;faChatDraw();
    setTimeout(()=>{if(C.rid===rid&&!C.unsub&&S.db)faChatAsk(rid);},Math.min(RGC_RETRY,3000*2**C.fails++));});}catch(e){}
}
/* its lines are drawn at once in the drawer; the page, with the rest of it, in a moment (faRepaint) */
function faChatDraw(){try{if(RGC.open&&rgcTab()==='fa-'+FA.chat.rid)rgcPaintFor(rgcTab());}catch(e){}faRepaint();}
/* a relationship's forum: its topics while the Forum is open, one topic's replies while it is read */
function faForumSync(){
  const rid=S.view==='diplomacy'&&AL.tab==='foreign'&&FA.rid&&FA.rsub==='forum'?FA.rid:'',T=FA.topics;
  if(T.rid!==rid){if(T.unsub)try{T.unsub();}catch(e){}Object.assign(T,{rid,list:null,unsub:null});
    if(rid&&S.db)try{T.unsub=S.db.collection('faRel/'+rid+'/topics').orderBy('u','desc').limit(80).as('relations.topics').onSnapshot(qs=>{T.list=qs.docs.map(d=>{const v=d.data()||{};
      return {id:d.id,a:faS(v.a,128),nm:faS(v.nm,80),al:faS(v.al,128),ro:faS(v.ro,2),ti:faS(v.ti,100),x:faS(v.x,5000),c:faS(v.c,12),t:Number(v.t)||0,u:Number(v.u)||0,n:Number(v.n)||0,lr:v.lr&&typeof v.lr==='object'?{nm:faS(v.lr.nm,80),t:Number(v.lr.t)||0}:null,pin:v.pin===true,lk:v.lk===true,rv:faO(v.rv),fw:faO(v.fw)};});faRepaint();},()=>{T.list=[];faRepaint();});}catch(e){}}
  const tid=rid&&FA.tid?FA.tid:'';
  if(FA.repTid!==tid){if(FA.repOff)try{FA.repOff();}catch(e){}FA.repOff=null;FA.repTid=tid;FA.replies=null;
    if(tid&&S.db)try{FA.repOff=S.db.collection('faRel/'+rid+'/topics/'+tid+'/replies').orderBy('t').limit(300).as('relations.replies').onSnapshot(qs=>{FA.replies=qs.docs.map(d=>{const v=d.data()||{};
      return {id:d.id,a:faS(v.a,128),nm:faS(v.nm,80),al:faS(v.al,128),ro:faS(v.ro,2),x:faS(v.x,3000),t:Number(v.t)||0,q:faS(v.q,20),rv:faO(v.rv)};});faRepaint();},()=>{FA.replies=[];faRepaint();});}catch(e){}}
  /* the communiques being drafted between the two */
  const crid=S.view==='diplomacy'&&AL.tab==='foreign'&&FA.rid&&FA.rsub==='cq'?FA.rid:'',Dr=FA.drafts;
  if(Dr.rid!==crid){if(Dr.unsub)try{Dr.unsub();}catch(e){}Object.assign(Dr,{rid:crid,list:[],unsub:null});
    if(crid&&S.db)try{Dr.unsub=S.db.collection('faRel/'+crid+'/cq').orderBy('u','desc').limit(40).as('relations.queue').onSnapshot(qs=>{Dr.list=qs.docs.map(d=>{const v=d.data()||{};
      return {id:d.id,tpl:FA_TPL[v.tpl]?v.tpl:'custom',ti:faS(v.ti,120),x:faS(v.x,6000),st:faS(v.st,12),al:faS(v.al,128),bn:faS(v.bn,80),t:Number(v.t)||0,u:Number(v.u)||0,v:Number(v.v)||1,ap:faO(v.ap),pin:v.pin===true,sup:faS(v.sup,20),rj:v.rj&&typeof v.rj==='object'?{nm:faS(v.rj.nm,80),why:faS(v.rj.why,300)}:null,ebn:faS(v.ebn,80)};});faRepaint();},()=>{});}catch(e){}}
}
/* what is read on demand: the requests (through the server), the directory (the server's, cached a few minutes there),
   the public history, the published communiques and another alliance's record */
async function faCall(d){return alReq(d);}
function faErr(e){const m=(e&&e.message)||'';return (e&&FA_ERR[e.code])||/^fa_/.test((e&&e.code)||'')?m:alErrText(e);}
async function faReqLoad(aid,force){
  if(!aid||FA.reqBusy||!force&&FA.reqAid===aid&&Date.now()-FA.reqAt<60000)return;
  FA.reqBusy=true;try{const r=await faCall({op:'faReqs',aid});FA.req=Array.isArray(r&&r.list)?r.list:[];FA.reqAid=aid;FA.reqAt=Date.now();}catch(e){if(FA.reqAid!==aid)FA.req=[];}finally{FA.reqBusy=false;faRepaint();}
}
async function faDirLoad(force){
  if(FA.dirBusy||!force&&FA.dir&&Date.now()-FA.dirAt<180000)return;
  FA.dirBusy=true;FA.dirErr='';faRepaint();
  try{const r=await faCall({op:'faDir'});FA.dir={list:Array.isArray(r&&r.list)?r.list:[],regs:Array.isArray(r&&r.regs)?r.regs:[]};FA.dirAt=Date.now();}catch(e){FA.dirErr=faErr(e);}finally{FA.dirBusy=false;faRepaint();}
}
function faHistLoad(aid,force){
  if(!S.db||!aid)return;const H=FA.hist.get(aid);if(H&&(H.busy||!force&&Date.now()-H.at<120000))return;
  const o={busy:true,at:Date.now(),list:H?H.list:null};FA.hist.set(aid,o);
  S.db.collection('faHist').where('al','array-contains',aid).orderBy('t','desc').limit(40).get().then(qs=>{o.list=qs.docs.map(d=>{const v=d.data()||{};return {id:d.id,k:faS(v.k,12),t:Number(v.t)||0,x:faS(v.x,120),rid:faS(v.rid,20),cid:faS(v.cid,20),al:Array.isArray(v.al)?v.al:[],n:faO(v.n)};});},()=>{o.list=o.list||[];})
    .then(()=>{o.busy=false;faRepaint();});
}
function faCqLoad(aid,force){
  if(!S.db||!aid)return;const H=FA.cqs.get(aid);if(H&&(H.busy||!force&&Date.now()-H.at<120000))return;
  const o={busy:true,at:Date.now(),list:H?H.list:null};FA.cqs.set(aid,o);
  S.db.collection('faCq').where('al','array-contains',aid).orderBy('t','desc').limit(30).get().then(qs=>{o.list=qs.docs.map(d=>{const v=d.data()||{};
    return {id:d.id,rid:faS(v.rid,20),al:Array.isArray(v.al)?v.al:[],n:faO(v.n),tpl:FA_TPL[v.tpl]?v.tpl:'custom',ti:faS(v.ti,120),x:faS(v.x,6000),t:Number(v.t)||0,sg:Array.isArray(v.sg)?v.sg.map(s=>({aid:faS(faO(s).aid,128),nm:faS(faO(s).nm,80)})):[],sup:faS(v.sup,20),sb:faS(v.sb,20)};});},()=>{o.list=o.list||[];})
    .then(()=>{o.busy=false;faRepaint();});
}
/* an alliance's public diplomatic record (its page): its relationships, as anyone reads them */
function faPubLoad(aid,force){
  if(!S.db||!aid)return;const H=FA.pub.get(aid);if(H&&(H.busy||!force&&Date.now()-H.at<120000))return;
  const o={busy:true,at:Date.now(),list:H?H.list:null};FA.pub.set(aid,o);
  S.db.collection('faRel').where('al','array-contains',aid).get().then(qs=>{o.list=qs.docs.map(d=>faNorm(d.id,d.data()||{}));},()=>{o.list=o.list||[];}).then(()=>{o.busy=false;faRepaint();});
}
/* another region's alliance, for its page: its record and the names of its leader and Diplomatic Officer */
function faExtLoad(aid){
  if(!S.db||!aid||FA.ext.has(aid))return;const o={busy:true,A:null,names:{}};FA.ext.set(aid,o);
  S.db.doc('alliances/'+aid).get().then(async s=>{if(!s.exists){o.A=null;return;}const D=alNorm(s.id,s.data()||{});o.A={id:s.id,name:D.name,doc:D,ty:D.ty,srv:true,ext:true};
    const ids=[D.ld,...Object.keys(D.mem).filter(u=>D.mem[u].r==='d')].filter(Boolean).slice(0,3);
    const got=await Promise.all(ids.map(u=>S.db.doc('summaries/'+u).get().catch(()=>null)));got.forEach((g,i)=>{if(g&&g.exists)o.names[ids[i]]=faS((g.data()||{}).name,80);});},()=>{})
    .then(()=>{o.busy=false;faRepaint();});
}

/* ── drawing: a partner as its banner, name, short code, region and type ── */
function faBan(N,cls){return alBanner({em:N.em||alEmOf({}),col:N.col||'#3A8FD1'},cls||'sm');}
function faWho(N,aid,ty){
  return `<span class="fa-who">${faBan(N)}<span class="fa-who-t"><button type="button" class="linkish fa-nm" data-act="al-page" data-id="${esc(aid)}" data-no-tr="">${esc(N.nm||'An alliance')}</button>${N.tg?alTagHTML(N.nm,N.tg,N.col,ty):''}<span class="fa-reg">${esc(regName(N.reg))}</span></span></span>`;
}
const faAgo=t=>t?rel(t):'';
const faDaysW=d=>d===1?'1 day':fmt0(d)+' days';
/* the Diplomatic Officer's office, by the alliance's type, or as its leader named it */
const faDoTitle=A=>{try{return alTitle(A.doc,'d');}catch(e){return faTitle(faTyOf(A),'d');}};
function faNameOf(id){if(!id)return '';const x=findNation(id);return x?x.n.name:'';}

/* ── the Foreign Affairs tab of the Diplomacy page ── */
const FA_SUBS=[['overview','Overview'],['directory','Directory'],['relations','Relations'],['incoming','Incoming'],['outgoing','Outgoing'],['communiques','Communiques'],['history','History']];
function faTab(now){
  now=now||Date.now();
  if(OBS)return `<div class="empty"><p class="empty-h">Diplomatic relations</p><p>${esc(obsWord())}: nothing can be changed here.</p></div>`;
  if(S.mode!=='world')return `<div class="empty"><p class="empty-h">Diplomatic relations need the online game</p><p>Alliances keep their relations on the server, with alliances of every region.</p></div>`;
  faSync();
  const L=faMine(),A=faCur();
  if(!A)return `<div class="dip-fa"><header class="fa-hero"><p class="eyebrow">Diplomatic relations</p><h2 class="h2">Empires have borders. Diplomacy does not.</h2><p>Alliances keep diplomatic relations with alliances of the same type, in any region: a shared channel, a shared forum and joint communiques, with a public record on both alliances’ pages. Nothing military or economic comes with them.</p></header><div class="empty"><p class="empty-h">Diplomacy is made by alliances</p><p>Found or join an alliance first: its leader and its Diplomatic Officer speak for it abroad.</p><p><button type="button" class="btn" data-act="dp-tab" data-v="alliance">Go to the Alliance tab</button></p></div></div>`;
  FA.aid=A.id;
  if(!faOpen())return `<div class="dip-fa">${faSwitch(L,A)}<div class="empty"><p class="empty-h">The Foreign Office is closed for the moment</p><p>Relationships already made are kept, with their channels and archives. The Edictum team will open it again soon.</p></div></div>`;
  /* drawn in full only while it is the tab shown (the Diplomacy page draws every tab; dpShow draws this one on the way in) */
  if(AL.tab!=='foreign')return '<div class="dip-fa"><p class="hint">Opening Foreign Affairs…</p></div>';
  faReqLoad(A.id);faTickSoon(A.id);
  if(FA.rid&&FA.rels.has(FA.rid)&&FA.rels.get(FA.rid).al.includes(A.id))return `<div class="dip-fa">${faSwitch(L,A)}${faRelPage(A,FA.rels.get(FA.rid),now)}</div>`;
  FA.rid='';
  const sub=FA_SUBS.some(s=>s[0]===FA.sub)?FA.sub:'overview',inc=(FA.req||[]).filter(r=>r.dir==='in'&&r.st==='open').length,out=(FA.req||[]).filter(r=>r.dir==='out'&&r.st==='open').length,live=faLiveOf(A.id).length;
  const n={incoming:inc,outgoing:out,relations:faLiveOf(A.id).reduce((k,R)=>k+faUnread(R.id),0)};
  const nav=`<nav class="fa-nav" aria-label="Foreign Affairs">${FA_SUBS.map(([k,l])=>`<button type="button" class="fa-navb${k===sub?' on':''}" data-act="fa-sub" data-v="${k}" aria-current="${k===sub?'page':'false'}">${l}${n[k]?` <span class="gv-tab-n">${n[k]}</span>`:''}</button>`).join('')}</nav>`;
  const body=sub==='overview'?faOverview(A,now):sub==='directory'?faDirectory(A,now):sub==='relations'?faRelations(A,now):sub==='incoming'?faRequests(A,'in',now):sub==='outgoing'?faRequests(A,'out',now):sub==='communiques'?faCommuniques(A,now):faHistory(A,now);
  return `<div class="dip-fa">${faSwitch(L,A)}<header class="fa-head"><div><p class="eyebrow">${alTyMark(A.ty,'',true)}Diplomatic relations of</p><h2 class="h2" data-no-tr="">${esc(A.name)}</h2><p class="hint">${live?`In relations with ${live} ${live===1?'alliance':'alliances'}`:'No diplomatic relations yet'} · ${faRep(A)?'you speak for it abroad':'its '+esc(alTitle(A.doc,'ld'))+' and '+esc(faDoTitle(A))+' speak for it abroad'} · <a href="${esc(wikiSearch('Diplomatic Relations'))}" target="_blank" rel="noopener">How diplomacy works</a></p></div></header>${FA.msg?`<p class="war-msg fa-msg" role="status">${esc(FA.msg)}</p>`:''}${nav}<div class="fa-body">${body}</div></div>`;
}
/* a member of several alliances chooses which one's diplomacy it reads */
function faSwitch(L,A){
  if(L.length<2)return '';
  return `<div class="fa-switch" role="group" aria-label="Which alliance">${L.map(B=>`<button type="button" class="chip fa-sw${B.id===A.id?' on':''}" data-act="fa-al" data-id="${esc(B.id)}" aria-pressed="${B.id===A.id}">${alTyMark(B.ty,'al-tym-s',true)}<span data-no-tr="">${esc(B.name)}</span>${(()=>{const k=faLiveOf(B.id).reduce((s,R)=>s+faUnread(R.id),0);return k?` <span class="gv-tab-n">${k}</span>`:'';})()}</button>`).join('')}</div>`;
}
/* the regions an alliance may still open relations in (the directory's regions, without those it holds) */
function faFreeRegions(A){const used=new Set(Object.keys(A.doc.dp||{}));return FA.dir?FA.dir.regs.filter(r=>!used.has(r)):null;}
function faOverview(A,now){
  faDirLoad();const D=A.doc,live=faLiveOf(A.id),dpo=faOfficer(A),regs=new Set(live.map(R=>R.reg[faOther(R,A.id)]).filter(Boolean)),fr=faFreeRegions(A),free=fr?fr.length:null;
  const oldest=live[0],unread=live.reduce((k,R)=>k+faUnread(R.id),0),inc=(FA.req||[]).filter(r=>r.dir==='in'&&r.st==='open').length,out=(FA.req||[]).filter(r=>r.dir==='out'&&r.st==='open').length;
  faHistLoad(A.id);const H=FA.hist.get(A.id),recent=H&&H.list?H.list.slice(0,5):null;
  const card=(eye,big,hint,act)=>`<div class="dp-card fa-card"><p class="eyebrow">${eye}</p><p class="dp-big">${big}</p>${hint?`<p class="hint">${hint}</p>`:''}${act||''}</div>`;
  const dpoN=dpo?faNameOf(dpo)||'A member':'';
  return `<div class="fa-cards">
    ${card(esc(faDoTitle(A)),dpo?`<span data-no-tr="">${esc(dpoN)}</span>`:'Vacant',dpo?'Your Diplomatic Officer asks for and answers relations, and keeps the shared channels.':`The ${esc(alTitle(D,'ld'))} names one among the members, under Members on the Alliance tab.`)}
    ${card('Active relations',fmt0(live.length),live.length?`${regs.size} ${regs.size===1?'region':'regions'} connected`:'Open the Directory to find a partner.')}
    ${card('Available slots',free===null?'…':fmt0(free),'One relationship a region, your own included.')}
    ${card('Pending requests',`${inc} in · ${out} out`,inc?'Waiting for your answer under Incoming.':'')}
    ${card('Oldest relation',oldest?`<span data-no-tr="">${esc(oldest.n[faOther(oldest,A.id)].nm)}</span>`:'None yet',oldest?`For ${faDaysW(faDays(oldest,now))}, since ${esc(fmtDate(oldest.t))}.`:'')}
    ${card('Unread messages',fmt0(unread),unread?'In your shared channels.':'You are up to date.')}
  </div>
  ${live.length?`<section class="dip-sec"><h3 class="h3">Your partners</h3><ul class="fa-rlist">${live.slice(0,6).map(R=>faRelRow(A,R,now)).join('')}</ul></section>`:''}
  <section class="dip-sec"><h3 class="h3">Recent activity</h3>${recent===null?'<p class="hint">Reading the history…</p>':recent.length?`<ul class="fa-tl">${recent.map(h=>faHistLine(h,A.id)).join('')}</ul>`:'<p class="hint">Nothing has happened in your alliance’s diplomacy yet.</p>'}</section>
  <p class="hint fa-note">Diplomatic relations are words between friends: they bring no military access, no resources, no bonuses and no shared treasury, and they change no pact or rivalry.</p>`;
}
function faRelRow(A,R,now){
  const o=faOther(R,A.id),N=R.n[o]||{},u=faUnread(R.id);
  return `<li class="fa-row${R.st==='suspended'?' sus':''}">${faWho(N,o,R.ty)}<span class="fa-row-m">${R.st==='suspended'?'<span class="chip warn">Suspended</span>':`Since ${esc(fmtDate(R.t))} · ${faDaysW(faDays(R,now))}`}${R.pc?` · ${R.pc} ${R.pc===1?'communique':'communiques'}`:''}</span><span class="fa-row-a">${u?`<span class="gv-tab-n" aria-label="${u} new">${u}</span>`:''}<button type="button" class="btn ghost sm" data-act="fa-open" data-id="${esc(R.id)}">Open</button></span></li>`;
}
function faRelations(A,now){
  const live=faLiveOf(A.id),old=faRelsOf(A.id).filter(R=>R.st==='ended').sort((a,b)=>b.end-a.end);
  return `<section class="dip-sec"><h3 class="h3">Active relations</h3>${live.length?`<ul class="fa-rlist">${live.map(R=>faRelRow(A,R,now)).join('')}</ul>`:`<div class="empty"><p class="empty-h">No diplomatic relations yet</p><p>Every great friendship begins with a letter. Find an alliance of your type in the Directory.</p><p><button type="button" class="btn ghost" data-act="fa-sub" data-v="directory">Open the Directory</button></p></div>`}</section>
  ${old.length?`<details class="fa-arch"><summary>Archives: ${old.length} ended ${old.length===1?'relationship':'relationships'}</summary><ul class="fa-rlist">${old.map(R=>{const o=faOther(R,A.id);return `<li class="fa-row ended">${faWho(R.n[o]||{},o,R.ty)}<span class="fa-row-m">${esc(FA_ENDS[R.why]||'Ended')} ${esc(fmtDate(R.end))} · lasted ${faDaysW(faDays(R))}</span><span class="fa-row-a"><button type="button" class="btn ghost sm" data-act="fa-open" data-id="${esc(R.id)}">Read the archive</button></span></li>`;}).join('')}</ul></details>`:''}`;
}
/* the directory: every alliance of every eligible region, the player's own type first */
function faDirectory(A,now){
  faDirLoad();const Q=FA.q,me=A.id,rep=faRep(A),ty=faTyOf(A);
  if(!FA.dir)return FA.dirErr?`<p class="war-msg" role="alert">${esc(FA.dirErr)}</p><p><button type="button" class="btn ghost" data-act="fa-dir-again">Try again</button></p>`:'<p class="hint">Opening the directory of the world’s alliances…</p>';
  const mine=A.doc.dp||{},q=Q.q.trim().toLowerCase();
  let L=FA.dir.list.filter(r=>r.id!==me);
  if(Q.ty==='same')L=L.filter(r=>r.ty===ty);else if(AL_TYPES[Q.ty])L=L.filter(r=>r.ty===Q.ty);
  if(Q.reg)L=L.filter(r=>r.reg===Q.reg);
  if(q)L=L.filter(r=>(r.nm+' '+(r.tg||'')+' '+(r.ldn||'')+' '+regName(r.reg)).toLowerCase().includes(q));
  const why=r=>faWhyNot(A,r,now);
  if(Q.el)L=L.filter(r=>!why(r));
  const cmp={name:(a,b)=>a.nm.localeCompare(b.nm),members:(a,b)=>b.m-a.m||a.nm.localeCompare(b.nm),region:(a,b)=>regName(a.reg).localeCompare(regName(b.reg))||a.nm.localeCompare(b.nm),level:(a,b)=>b.xp-a.xp,relations:(a,b)=>Object.keys(b.dp||{}).length-Object.keys(a.dp||{}).length}[Q.sort]||((a,b)=>a.nm.localeCompare(b.nm));
  L.sort(cmp);const shown=L.slice(0,150);
  const regs=[...new Set(FA.dir.list.map(r=>r.reg))].sort((a,b)=>regName(a).localeCompare(regName(b)));
  const opt=(v,l,cur)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
  const rows=shown.map(r=>{const w=why(r),open=FA.to===r.id,has=Object.values(r.dp||{}).length,pend=(FA.req||[]).some(x=>x.st==='open'&&x.o&&x.o.id===r.id);
    const R=[...FA.rels.values()].find(x=>faLive(x)&&x.al.includes(me)&&x.al.includes(r.id));
    const act=R?`<button type="button" class="btn ghost sm" data-act="fa-open" data-id="${esc(R.id)}">Open relations</button>`:pend?'<span class="chip">Request pending</span>':w?`<span class="fa-why">${esc(w)}</span>`:rep?`<button type="button" class="btn sm" data-act="fa-ask" data-id="${esc(r.id)}" aria-expanded="${open}">Request relations…</button>`:'<span class="hint">Eligible</span>';
    return `<li class="fa-dr${w&&!R?' no':''}"><div class="fa-dr-h">${faWho({nm:r.nm,tg:r.tg,col:r.col,em:alEmOf(faO(r.em)),reg:r.reg},r.id,r.ty)}<span class="chip al-ty al-ty-${esc(r.ty)}">${alTyMark(r.ty,'al-tym-s',true)}${esc(AL_TY_UI[r.ty].n)}</span></div>
      <dl class="fa-dl"><div><dt>Members</dt><dd>${fmt0(r.m)}</dd></div><div><dt>${esc(faTitle(r.ty,'ld'))}</dt><dd data-no-tr="">${esc(r.ldn||'Unknown')}</dd></div><div><dt>${esc(faTitle(r.ty,'d'))}</dt><dd data-no-tr="">${esc(r.dpon||'Vacant')}</dd></div><div><dt>Relations</dt><dd>${has?`${has} ${has===1?'region':'regions'}`:'None yet'}</dd></div></dl>
      <div class="fa-dr-a">${act}</div>${open&&!w&&!R?faAskForm(A,r):''}</li>`;}).join('');
  return `<div class="fa-dir-f" role="search"><label class="sr" for="fa-q">Search alliances</label><input class="input" id="fa-q" type="search" maxlength="60" placeholder="Search by name, code, leader or region" value="${esc(Q.q)}" data-fa-q="q" autocomplete="off">
    <label class="sr" for="fa-reg">Region</label><select class="input" id="fa-reg" data-fa-q="reg">${opt('','Every region',Q.reg)}${regs.map(r=>opt(r,regName(r),Q.reg)).join('')}</select>
    <label class="sr" for="fa-ty">Type</label><select class="input" id="fa-ty" data-fa-q="ty">${opt('same','Your type: '+AL_TY_UI[ty].p,Q.ty)}${opt('all','Every type',Q.ty)}${AL_TY_KEYS.filter(k=>k!==ty).map(k=>opt(k,cap1(AL_TY_UI[k].p),Q.ty)).join('')}</select>
    <label class="sr" for="fa-sort">Sort by</label><select class="input" id="fa-sort" data-fa-q="sort">${opt('name','Sort by name',Q.sort)}${opt('members','Most members',Q.sort)}${opt('region','By region',Q.sort)}${opt('level','Most renown',Q.sort)}${opt('relations','Most relations',Q.sort)}</select>
    <label class="fa-chk"><input type="checkbox" data-fa-q="el"${Q.el?' checked':''}> Eligible only</label></div>
    <p class="hint">${L.length===1?'1 alliance':fmt0(L.length)+' alliances'}${L.length>shown.length?`, the first ${shown.length} shown`:''}. Your alliance holds relations in ${Object.keys(mine).length} of ${FA.dir.regs.length} regions. Only alliances of the same type establish relations.${FA.dirBusy?' Refreshing…':''}</p>
    ${shown.length?`<ul class="fa-dir">${rows}</ul>`:`<div class="empty"><p class="empty-h">No alliance matches</p><p>${Q.ty==='same'?'Try every region, or clear the search.':'Diplomatic relations cannot be established between alliances of different types.'}</p></div>`}`;
}
/* why the player's alliance A cannot open relations with directory row r ('' when it can), in the server's words */
function faWhyNot(A,r,now){
  const D=A.doc;
  if(r.ty!==D.ty)return 'Diplomatic relations cannot be established between alliances of different types.';
  if(!r.el)return 'Its region does not take part in diplomatic relations at the moment.';
  if(!r.act)return 'It has been quiet too long to answer the Foreign Office.';
  if((D.dp||{})[r.reg])return 'Your alliance already maintains diplomatic relations in this region.';
  if((r.dp||{})[A.doc.reg])return `It already maintains diplomatic relations in ${regName(A.doc.reg)}.`;
  return '';
}
function faAskForm(A,r){
  return `<form class="fa-ask" id="fa-ask-form" data-id="${esc(r.id)}" novalidate><label class="cz-flab" for="fa-ask-x">A few words to its ${esc(faTitle(r.ty,'ld'))} (optional)</label><textarea class="input" id="fa-ask-x" rows="3" maxlength="${FA_RULES.limits.intro}" data-fa-f="intro" placeholder="Greetings from ${esc(regName(A.doc.reg))}…">${esc(FA.f.intro||'')}</textarea>
    <p class="hint">Its leader and Diplomatic Officer are told, and an official letter goes to them. A request reserves nothing: if a slot is taken before they answer, the request waits.</p>
    <div class="row"><button class="btn" type="submit"${FA.busy?' disabled':''}>Send the request</button><button type="button" class="btn ghost" data-act="fa-ask" data-id="">Cancel</button></div></form>`;
}
function faRequests(A,dir,now){
  faReqLoad(A.id);const rep=faRep(A);
  if(!FA.req||FA.reqAid!==A.id)return '<p class="hint">Reading the requests…</p>';
  const L=FA.req.filter(r=>r.dir===dir),open=L.filter(r=>r.st==='open'),done=L.filter(r=>r.st!=='open');
  const st={accepted:'Accepted',declined:'Declined',cancelled:'Withdrawn',void:'No longer possible'};
  const row=r=>{const o=r.o||{},N={nm:o.nm||'An alliance',tg:o.tg||'',col:o.col||'#3A8FD1',em:alEmOf(faO(o.em)),reg:o.reg||''};
    const acts=r.st!=='open'?`<span class="chip">${esc(st[r.st]||r.st)}</span>`:dir==='in'?(rep?`<button type="button" class="btn sm" data-act="fa-yes" data-id="${esc(r.id)}"${FA.busy?' disabled':''}>Accept</button><button type="button" class="btn ghost sm" data-act="fa-no" data-id="${esc(r.id)}"${FA.busy?' disabled':''}>Decline</button>`:'<span class="hint">For your leader or Diplomatic Officer to answer</span>')
      :(rep?`<button type="button" class="btn ghost sm" data-act="fa-cancel" data-id="${esc(r.id)}"${FA.busy?' disabled':''}>Withdraw</button>`:'<span class="chip">Waiting</span>');
    return `<li class="fa-rq${r.st==='open'?'':' done'}"><div class="fa-dr-h">${o.gone?'<b>An alliance that is gone</b>':faWho(N,o.id,o.ty)}<span class="hint">${dir==='in'?'Asked':'Sent'} ${esc(faAgo(r.t))}${r.nm?` by <span data-no-tr="">${esc(r.nm)}</span>`:''}</span></div>
      ${o.gone?'':`<dl class="fa-dl"><div><dt>Type</dt><dd>${esc(AL_TY_UI[o.ty]?AL_TY_UI[o.ty].n:'')}</dd></div><div><dt>Members</dt><dd>${fmt0(o.m||0)}</dd></div><div><dt>${esc(faTitle(o.ty,'ld'))}</dt><dd data-no-tr="">${esc(o.ldn||'Unknown')}</dd></div><div><dt>${esc(faTitle(o.ty,'d'))}</dt><dd data-no-tr="">${esc(o.dpon||'Vacant')}</dd></div></dl>`}
      ${r.x?`<blockquote class="fa-bq" data-no-tr="">${esc(r.x)}</blockquote>`:''}<div class="fa-dr-a">${acts}${o.gone?'':`<button type="button" class="linkish small" data-act="al-page" data-id="${esc(o.id)}">View its page</button>`}</div></li>`;};
  const none=dir==='in'?'No requests are waiting. When another alliance extends its hand, it appears here.':'Your alliance has no request waiting for an answer.';
  return `<section class="dip-sec"><h3 class="h3">${dir==='in'?'Incoming requests':'Outgoing requests'}</h3>${open.length?`<ul class="fa-rlist">${open.map(row).join('')}</ul>`:`<p class="hint">${none}</p>`}</section>${done.length?`<details class="fa-arch"><summary>Answered in the last 30 days: ${done.length}</summary><ul class="fa-rlist">${done.map(row).join('')}</ul></details>`:''}`;
}
function faCqCard(c,aid,open){
  const o=c.al.find(x=>x!==aid)||'',N=faO(c.n[o]),M=faO(c.n[aid]);
  return `<li class="fa-cq${open?' open':''}"><article><header><p class="eyebrow">${esc(FA_TPL[c.tpl][0])} · ${esc(fmtDate(c.t))}${c.sb?' · superseded':''}</p><h4 class="fa-cq-ti" data-no-tr="">${esc(c.ti)}</h4><p class="hint">Between <span data-no-tr="">${esc(M.nm||'')}</span> and <span data-no-tr="">${esc(N.nm||'')}</span>. Signed by <span data-no-tr="">${esc(c.sg.map(s=>s.nm).join(' and '))}</span>.</p></header>
    <details${open?' open':''}><summary>Read the communique</summary><div class="fa-cq-x" data-no-tr="">${esc(c.x).replace(/\n/g,'<br>')}</div></details></article></li>`;
}
function faCommuniques(A,now){
  faCqLoad(A.id);const H=FA.cqs.get(A.id);
  const drafts=faLiveOf(A.id).length?`<p class="hint">Communiques are drafted together on a relationship’s page, under Communiques, and published once both alliances approve the same words.</p>`:'';
  if(!H||H.list===null)return '<p class="hint">Reading the communiques…</p>';
  return `<section class="dip-sec"><h3 class="h3">Joint communiques</h3>${drafts}${H.list.length?`<ul class="fa-cqs">${H.list.map(c=>faCqCard(c,A.id,false)).join('')}</ul>`:'<p class="hint">No joint communique has been published yet. They are roleplay: words the two alliances stand behind, which change nothing else in the game.</p>'}</section>`;
}
function faHistLine(h,aid){
  const names=Object.entries(h.n).filter(([a])=>a!==aid).map(([,n])=>n),o=names[0]||'an alliance',when=`<time datetime="${new Date(h.t).toISOString()}">${esc(fmtDate(h.t))}</time>`;
  const txt=h.k==='on'?`Established diplomatic relations with ${esc(o)}.`:h.k==='off'?`Diplomatic relations with ${esc(o)} ended${h.x==='severed'?': severed':h.x==='type'?': alliance type incompatibility':h.x==='disband'?': an alliance was dissolved':h.x==='merge'?': an alliance merged':h.x==='admin'?' by the Edictum team':''}.`
    :h.k==='cq'?`Published a joint communique with ${esc(o)}: “${esc(h.x)}”.`:h.k==='anniv'?`${esc(faAnnivWords(+h.x))} of diplomatic relations with ${esc(o)}.`:h.k==='officer'?`Appointed <span data-no-tr="">${esc(h.x)}</span> as Diplomatic Officer.`:h.k==='sus'?`Relations with ${esc(o)} were suspended by the Edictum team.`:h.k==='res'?`Relations with ${esc(o)} were restored.`:'';
  return txt?`<li class="fa-tl-${esc(h.k)}">${when}<span data-no-tr="">${txt}</span></li>`:'';
}
const faAnnivWords=d=>d===7?'One week':d===30?'Thirty days':d===100?'One hundred days':d===180?'Half a year':d===365?'A full year':d>365?`${Math.round(d/365)} years`:`${d} days`;
function faHistory(A,now){
  faHistLoad(A.id);const H=FA.hist.get(A.id),rep=faRep(A)||alRoleOf(A,myId())==='s';
  const pub=!H||H.list===null?'<p class="hint">Reading the history…</p>':H.list.length?`<ul class="fa-tl">${H.list.map(h=>faHistLine(h,A.id)).join('')}</ul>`:'<p class="hint">The history begins with the first relationship.</p>';
  const aud=FA.aud&&FA.audAid===A.id?FA.aud:null;
  const AW={req:'asked for relations',cancel:'withdrew a request',decline:'declined a request',accept:'accepted a request',end:'ended relations',pin:'pinned a message',unpin:'unpinned a message',del:'deleted a line in the shared channel',staffdel:'(the Edictum team) removed a post','cq:draft':'drafted a communique','cq:edit':'changed a communique','cq:submit':'submitted a communique','cq:approve':'approved a communique','cq:reject':'rejected a communique','cq:withdraw':'withdrew a communique','cq:publish':'published a communique'};
  return `<section class="dip-sec"><h3 class="h3">Diplomatic history</h3><p class="hint">Public: anyone reads it on the alliance’s page.</p>${pub}</section>
    ${rep?`<section class="dip-sec"><h3 class="h3">Private audit log</h3><p class="hint">Who did what for your alliance, read only by its ${esc(alTitle(A.doc,'ld'))}, ${esc(faDoTitle(A))} and ${esc(alTitle(A.doc,'s'))}.</p>${aud?aud.length?`<ul class="fa-tl fa-aud">${aud.map(e=>`<li><time>${esc(fmtDate(e.t))} ${esc(fmtTime(e.t))}</time><span><b data-no-tr="">${esc(e.bn||'Someone')}</b> ${esc(AW[e.k]||(/^forum:/.test(e.k)?'moderated the forum ('+e.k.slice(6)+')':/^cats:/.test(e.k)?'changed the forum’s categories':/^admin:/.test(e.k)?'(the Edictum team) '+e.k.slice(6):e.k))}</span></li>`).join('')}</ul>`:'<p class="hint">Nothing yet.</p>':`<button type="button" class="btn ghost sm" data-act="fa-audit"${FA.busy?' disabled':''}>Read the audit log</button>`}</section>`:''}`;
}

/* ── a relationship's page: the channel, the forum, the communiques, the pins and its record ── */
const FA_RSUBS=[['chat','Channel'],['forum','Forum'],['cq','Communiques'],['pins','Pinned'],['about','About']];
function faRelPage(A,R,now){
  const o=faOther(R,A.id),N=R.n[o]||{},M=R.n[A.id]||{},sub=FA_RSUBS.some(s=>s[0]===FA.rsub)?FA.rsub:'chat',P=FA.priv.get(R.id);
  faChatSync();faForumSync();
  const ended=R.st==='ended',sus=R.st==='suspended';
  const nav=`<nav class="fa-nav" aria-label="This relationship">${FA_RSUBS.map(([k,l])=>`<button type="button" class="fa-navb${k===sub?' on':''}" data-act="fa-rsub" data-v="${k}" aria-current="${k===sub?'page':'false'}">${l}${k==='chat'&&faUnread(R.id)?` <span class="gv-tab-n">${faUnread(R.id)}</span>`:k==='pins'&&P&&P.pin.length?` <span class="fa-cnt">${P.pin.length}</span>`:''}</button>`).join('')}</nav>`;
  const body=sub==='chat'?faChatPane(A,R):sub==='forum'?faForumPane(A,R,now):sub==='cq'?faCqPane(A,R,now):sub==='pins'?faPinsPane(A,R):faAboutPane(A,R,now);
  return `<p class="fa-back"><button type="button" class="linkish" data-act="fa-back">‹ All relations of <span data-no-tr="">${esc(A.name)}</span></button></p>
    <header class="fa-rel-h"><div class="fa-pair">${faBan(M,'md')}<span class="fa-amp" aria-hidden="true">&amp;</span>${faBan(N,'md')}</div><div><p class="eyebrow">${alTyMark(R.ty,'',true)}Diplomatic relations · ${esc(AL_TY_UI[R.ty].p)}</p><h2 class="h2"><span data-no-tr="">${esc(M.nm||A.name)}</span> &amp; <button type="button" class="linkish" data-act="al-page" data-id="${esc(o)}" data-no-tr="">${esc(N.nm||'')}</button></h2>
      <p class="hint">${M.reg===N.reg?`Both of ${esc(regName(M.reg))}`:`${esc(regName(M.reg))} and ${esc(regName(N.reg))}`} · ${ended?`${esc(FA_ENDS[R.why]||'Ended')} ${esc(fmtDate(R.end))}, after ${faDaysW(faDays(R))}`:`since ${esc(fmtDate(R.t))}, ${faDaysW(faDays(R,now))}`}</p></div></header>
    ${ended?'<p class="info fa-ro">These relations have ended. The archives stay open to the members of both alliances, read-only.</p>':sus?'<p class="info fa-ro">The Edictum team has suspended these relations for the moment: the archives can be read, and nothing new is written until they are restored.</p>':''}
    ${FA.msg?`<p class="war-msg fa-msg" role="status">${esc(FA.msg)}</p>`:''}${nav}<div class="fa-body">${body}</div>`;
}
/* who wrote a line or post: name, flag (from the line), the alliance it speaks for and its office */
function faRoMark(ro,ty){if(!ro)return '';const t=ro==='d'?faTitle(ty,'d'):faTitle(ty,'ld');return `<span class="fa-ro-m" title="${esc(t)}: speaks for the alliance"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M8 1.5 10 6l4.6.4-3.5 3 1.1 4.6L8 11.6 3.8 14l1.1-4.6-3.5-3L6 6z" fill="currentColor"/></svg><span class="u-sr">${esc(t)}</span></span>`;}
function faAuthor(R,a,nm,al,ro){const N=R.n[al]||{},me=a===myId();return `<span class="fa-au"><b data-no-tr="">${esc(me?nm+' (you)':nm)}</b>${N.nm?alTagHTML(N.nm,N.tg,N.col,R.ty):''}${faRoMark(ro,R.ty)}<span class="fa-reg">${esc(regName(R.reg[al]||N.reg))}</span></span>`;}
function faLinesHTML(A,R){
  const C=FA.chat,me=myId(),rep=faRep(A),open=faLive(R)&&R.st==='active',P=FA.priv.get(R.id)||{pin:[]},pinned=new Set(P.pin.map(p=>p.id));
  if(C.rid!==R.id||!C.ready&&!C.list.length&&!C.pend.length)return '<li class="hint">Opening the channel…</li>';
  if(C.err&&!C.list.length)return `<li class="war-msg">${esc(C.err)}</li>`;
  const vis=C.list.filter(m=>m.a===me||!dmBlocked(m.a));
  if(!vis.length&&!C.pend.length)return '<li class="hint">No messages yet. Diplomacy begins with a greeting.</li>';
  return vis.map(m=>{
    if(m.fsys)return `<li class="fa-ln sys">${faSysText(m,R)}<time>${esc(fmtDate(m.t))}</time></li>`;
    const mine=m.a===me,rx=FA_RULES.react.map(k=>{const us=Object.entries(m.rv||{}).filter(([,v])=>v===k).map(([u])=>u);const R2=RGC_RX.find(x=>x[0]===k);return us.length?`<button type="button" class="rgc-rx${us.includes(me)?' on':''}" data-act="fa-rx" data-id="${esc(m.id)}" data-k="${k}" aria-pressed="${us.includes(me)}" title="${esc(R2[2])}"${open?'':' disabled'}><span aria-hidden="true">${R2[1]}</span><span class="sr">${esc(R2[2])},</span> ${us.length}</button>`:'';}).join('');
    return `<li class="fa-ln${mine?' me':''}${pinned.has(m.id)?' pinned':''}" data-id="${esc(m.id)}"><p class="fa-lh"><span class="mflag sm">${m.fl?rgwFlag(m.fl,m.nm):''}</span>${faAuthor(R,m.a,m.nm,m.fal,m.ro)}<time datetime="${new Date(m.t).toISOString()}" title="${esc(fmtDate(m.t)+', '+fmtTime(m.t))}">${esc(fmtTime(m.t))}</time></p>
      <div class="fa-lx">${rgcBody(m,m.nm)}</div><div class="fa-la">${rx?`<span class="rgc-rxs">${rx}</span>`:''}${open?`<span class="fa-la-b">${FA_RULES.react.slice(0,4).map(k=>{const R2=RGC_RX.find(x=>x[0]===k);return `<button type="button" class="fa-rxb" data-act="fa-rx" data-id="${esc(m.id)}" data-k="${k}" aria-label="${esc(R2[2])}" title="${esc(R2[2])}">${R2[1]}</button>`;}).join('')}${rep?`<button type="button" class="linkish small" data-act="fa-pin" data-id="${esc(m.id)}" data-on="${pinned.has(m.id)?'0':'1'}">${pinned.has(m.id)?'Unpin':'Pin'}</button>`:''}${mine||rep?`<button type="button" class="linkish small" data-act="fa-del" data-id="${esc(m.id)}">Delete</button>`:''}${mine?'':`<button type="button" class="linkish small" data-act="fa-report" data-id="${esc(m.id)}">Report</button>`}</span>`:''}</div></li>`;}).join('')+(open?faPendHTML(C):'');
}
function faChatPane(A,R){
  const open=faLive(R)&&R.st==='active';
  const form=!open?''
    :`<form class="fa-wf" id="fa-chat-form" novalidate><label class="sr" for="fa-chat-x">Write to both alliances</label><textarea class="input" id="fa-chat-x" rows="2" maxlength="${FA_RULES.limits.chat}" data-fa-f="chat" placeholder="Write to both alliances…">${esc(FA.f.chat||'')}</textarea><div class="row"><button class="btn" type="submit"${FA.busy==='post'?' disabled':''}>Send</button><button type="button" class="btn ghost sm" data-act="fa-chat-drawer" data-id="${esc(R.id)}">Open in the chat</button></div></form>`;
  return `<p class="hint">Only the members of both alliances read this channel. Be the kind of neighbour you would like to have.</p><ul class="fa-lines" id="fa-lines" aria-live="polite">${faLinesHTML(A,R)}</ul>${form}`;
}
/* the channel on the page keeps to its newest line unless the reader scrolled up */
function faLinesStick(){const ul=document.getElementById('fa-lines');if(ul&&FA.stick!==false)ul.scrollTop=ul.scrollHeight;}
document.addEventListener('scroll',e=>{const ul=e.target;if(ul&&ul.id==='fa-lines')FA.stick=ul.scrollHeight-ul.scrollTop-ul.clientHeight<40;},true);
function faSysText(m,R){
  if(m.fsys==='cq')return `<span class="fa-sys">📜 ${esc(m.x)}</span>${m.cq?` <button type="button" class="linkish small" data-act="fa-rsub" data-v="cq">Read it</button>`:''}`;
  if(m.fsys==='anniv')return `<span class="fa-sys">🕊 ${esc(m.x)}</span>`;
  return `<span class="fa-sys">${m.fsys==='on'?'🤝':'📁'} ${esc(m.x)}</span>`;
}
function faCatsOf(rid){const P=FA.priv.get(rid);return P&&P.cats&&P.cats.length?P.cats:FA_RULES.cats;}
function faForumPane(A,R,now){
  const T=FA.topics,cats=faCatsOf(R.id),open=R.st==='active',rep=faRep(A),me=myId();
  if(FA.tid)return faTopicPane(A,R,cats);
  if(T.list===null)return '<p class="hint">Opening the forum…</p>';
  const cat=cats.some(c=>c[0]===FA.fcat)?FA.fcat:'',L=T.list.filter(t=>!cat||t.c===cat).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||b.u-a.u);
  const count=k=>T.list.filter(t=>t.c===k).length;
  const form=FA.f.newTopic?`<form class="fa-wf" id="fa-topic-form" novalidate><div class="field"><label class="cz-flab" for="fa-t-c">Category</label><select class="input" id="fa-t-c" data-fa-f="tc">${cats.map(([k,l])=>`<option value="${esc(k)}"${(FA.f.tc||cat||'gen')===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
    <div class="field"><label class="cz-flab" for="fa-t-ti">Title</label><input class="input" id="fa-t-ti" maxlength="${FA_RULES.limits.topicTitle}" data-fa-f="tti" value="${esc(FA.f.tti||'')}" autocomplete="off"></div>
    <div class="field"><label class="cz-flab" for="fa-t-x">Your post</label><textarea class="input" id="fa-t-x" rows="5" maxlength="${FA_RULES.limits.topic}" data-fa-f="tx">${esc(FA.f.tx||'')}</textarea></div>
    <div class="row"><button class="btn" type="submit"${FA.busy?' disabled':''}>Post the topic</button><button type="button" class="btn ghost" data-act="fa-topic-new" data-v="0">Cancel</button></div></form>`:'';
  return `<div class="fa-cats" role="group" aria-label="Categories"><button type="button" class="chip${!cat?' on':''}" data-act="fa-fcat" data-v="" aria-pressed="${!cat}">All <span class="fa-cnt">${T.list.length}</span></button>${cats.map(([k,l])=>`<button type="button" class="chip${cat===k?' on':''}" data-act="fa-fcat" data-v="${esc(k)}" aria-pressed="${cat===k}">${esc(l)} <span class="fa-cnt">${count(k)}</span></button>`).join('')}</div>
    ${open&&!FA.f.newTopic?`<p class="row"><button type="button" class="btn" data-act="fa-topic-new" data-v="1">New topic</button>${rep?`<button type="button" class="btn ghost sm" data-act="fa-cats-edit">Categories…</button>`:''}</p>`:''}${form}${rep&&FA.f.catEdit?faCatsEdit(R,cats,T.list):''}
    ${L.length?`<ul class="fa-topics">${L.map(t=>`<li class="fa-tp${t.pin?' pin':''}"><button type="button" class="fa-tp-b" data-act="fa-topic" data-id="${esc(t.id)}"><span class="fa-tp-ti" data-no-tr="">${t.pin?'📌 ':''}${t.lk?'🔒 ':''}${esc(t.ti)}</span><span class="hint">${esc((cats.find(c=>c[0]===t.c)||['',''])[1])} · by <span data-no-tr="">${esc(t.nm)}</span> · ${t.n} ${t.n===1?'reply':'replies'} · ${esc(faAgo(t.u))}</span></button></li>`).join('')}</ul>`
      :`<div class="empty"><p class="empty-h">No topics yet</p><p>Treaties, summits and friendly rivalries all start somewhere. Begin a topic for both alliances.</p></div>`}
    <p class="hint">The forum is private to the members of both alliances. It never appears on the public Community Board.</p>`;
}
function faCatsEdit(R,cats,list){
  return `<div class="fa-catx"><h4 class="h4">Categories</h4><ul>${cats.map(([k,l])=>`<li><span data-no-tr="">${esc(l)}</span> <span class="hint">${list.filter(t=>t.c===k).length} topics</span> <button type="button" class="linkish small" data-act="fa-cat-rm" data-id="${esc(k)}">Remove</button></li>`).join('')}</ul>
    <form id="fa-cat-form" class="row" novalidate><label class="sr" for="fa-cat-n">A new category</label><input class="input" id="fa-cat-n" maxlength="${FA_RULES.limits.catName}" data-fa-f="catn" value="${esc(FA.f.catn||'')}" placeholder="A new category"><button class="btn ghost sm" type="submit">Add</button><button type="button" class="btn ghost sm" data-act="fa-cats-edit">Done</button></form></div>`;
}
function faTopicPane(A,R,cats){
  const T=(FA.topics.list||[]).find(t=>t.id===FA.tid),me=myId(),rep=faRep(A),open=R.st==='active';
  if(!T)return `<p><button type="button" class="linkish" data-act="fa-topic" data-id="">‹ The forum</button></p><p class="hint">${FA.topics.list===null?'Opening the topic…':'That topic is no longer on the board.'}</p>`;
  const fr=(it,rid)=>`<span class="fa-frx">${FA_RULES.freact.map(k=>{const us=Object.entries(it.rv||{}).filter(([,v])=>v===k).map(([u])=>u);return `<button type="button" class="fa-frb${us.includes(me)?' on':''}" data-act="fa-frx" data-id="${esc(rid||'')}" data-k="${k}" aria-pressed="${us.includes(me)}" title="${esc(FA_FRX[k][1])}"${open?'':' disabled'}><span aria-hidden="true">${FA_FRX[k][0]}</span>${us.length?` ${us.length}`:''}<span class="u-sr">${esc(FA_FRX[k][1])}</span></button>`;}).join('')}</span>`;
  const post=(it,isTopic)=>`<article class="fa-post"><header class="fa-lh">${faAuthor(R,it.a,it.nm,it.al,it.ro)}<time>${esc(fmtDate(it.t))} ${esc(fmtTime(it.t))}</time></header>${it.q?(()=>{const q=(FA.replies||[]).find(x=>x.id===it.q);return q?`<blockquote class="fa-bq"><b data-no-tr="">${esc(q.nm)}</b>: <span data-no-tr="">${esc(q.x.slice(0,200))}</span></blockquote>`:'';})():''}<div class="fa-px" data-no-tr="">${esc(it.x).replace(/\n/g,'<br>')}</div>
    <footer class="fa-pa">${fr(it,isTopic?'':it.id)}${open&&!isTopic?`<button type="button" class="linkish small" data-act="fa-quote" data-id="${esc(it.id)}">Quote</button>`:''}${(it.a===me&&(!isTopic||!T.n))||rep?`<button type="button" class="linkish small" data-act="${isTopic?'fa-tdel':'fa-rdel'}" data-id="${esc(it.id)}">Delete</button>`:''}${it.a===me?'':`<button type="button" class="linkish small" data-act="fa-preport" data-id="${esc(isTopic?'':it.id)}">Report</button>`}</footer></article>`;
  const follow=T.fw&&T.fw[me]===1;
  const modBar=rep&&open?`<div class="fa-mod row"><button type="button" class="btn ghost sm" data-act="fa-tmod" data-v="${T.pin?'unpin':'pin'}">${T.pin?'Unpin':'Pin'}</button><button type="button" class="btn ghost sm" data-act="fa-tmod" data-v="${T.lk?'unlock':'lock'}">${T.lk?'Unlock':'Lock'}</button><label class="sr" for="fa-t-mv">Move to</label><select class="input sm" id="fa-t-mv" data-act-change="fa-tmove">${cats.map(([k,l])=>`<option value="${esc(k)}"${k===T.c?' selected':''}>${esc(l)}</option>`).join('')}</select></div>`:'';
  const q=FA.f.rq?(FA.replies||[]).find(x=>x.id===FA.f.rq):null;
  return `<p><button type="button" class="linkish" data-act="fa-topic" data-id="">‹ The forum</button></p><header class="fa-tph"><p class="eyebrow">${esc((cats.find(c=>c[0]===T.c)||['',''])[1])}${T.pin?' · pinned':''}${T.lk?' · locked':''}</p><h3 class="h3" data-no-tr="">${esc(T.ti)}</h3><p class="row"><button type="button" class="btn ghost sm" data-act="fa-follow" data-v="${follow?'0':'1'}" aria-pressed="${follow}">${follow?'Following':'Follow'}</button></p></header>${modBar}
    ${post(T,true)}${FA.replies===null?'<p class="hint">Reading the replies…</p>':FA.replies.map(r=>post(r,false)).join('')}
    ${open&&(!T.lk||rep)?`<form class="fa-wf" id="fa-reply-form" novalidate>${q?`<p class="hint">Quoting <b data-no-tr="">${esc(q.nm)}</b> <button type="button" class="linkish small" data-act="fa-quote" data-id="">Remove</button></p>`:''}<label class="sr" for="fa-r-x">Your reply</label><textarea class="input" id="fa-r-x" rows="4" maxlength="${FA_RULES.limits.reply}" data-fa-f="rx" placeholder="Your reply…">${esc(FA.f.rx||'')}</textarea><div class="row"><button class="btn" type="submit"${FA.busy?' disabled':''}>Reply</button></div></form>`:T.lk?'<p class="hint">This topic is locked.</p>':''}`;
}
function faCqPane(A,R,now){
  const Dr=FA.drafts,open=R.st==='active',rep=faRep(A),me=A.id;
  faCqLoad(A.id);const pub=(FA.cqs.get(A.id)||{}).list||[],mine=pub.filter(c=>c.rid===R.id);
  const SW={draft:'Draft',await:'Awaiting approval',approved:'Approved by both',published:'Published',rejected:'Rejected',withdrawn:'Withdrawn',archived:'Archived'};
  const o=faOther(R,me),names={[me]:(R.n[me]||{}).nm||A.name,[o]:(R.n[o]||{}).nm||''};
  const draftRow=c=>{const ours=c.al===me,apA=c.ap[me]&&c.ap[me].v===c.v,apB=c.ap[o]&&c.ap[o].v===c.v,editing=FA.f.cqEdit===c.id;
    let acts='';
    if(rep&&open&&['draft','await','approved'].includes(c.st)){
      if(c.st==='draft'&&ours)acts+=`<button type="button" class="btn sm" data-act="fa-cq" data-v="submit" data-id="${esc(c.id)}">Submit for approval</button>`;
      if(c.st!=='draft'&&!apA)acts+=`<button type="button" class="btn sm" data-act="fa-cq" data-v="approve" data-id="${esc(c.id)}" data-ver="${c.v}">Approve these words</button>`;
      if(c.st==='approved')acts+=`<button type="button" class="btn sm" data-act="fa-cq" data-v="publish" data-id="${esc(c.id)}">Publish</button>`;
      if(ours||c.st!=='draft')acts+=`<button type="button" class="btn ghost sm" data-act="fa-cq-edit" data-id="${esc(c.id)}">Edit</button>`;
      if(!ours&&c.st!=='draft')acts+=`<button type="button" class="btn ghost sm" data-act="fa-cq" data-v="reject" data-id="${esc(c.id)}">Reject</button>`;
      if(ours)acts+=`<button type="button" class="btn ghost sm" data-act="fa-cq" data-v="withdraw" data-id="${esc(c.id)}">Withdraw</button>`;}
    return `<li class="fa-cq fa-cqd st-${esc(c.st)}"><header><p class="eyebrow">${esc(FA_TPL[c.tpl][0])} · ${esc(SW[c.st]||c.st)} · version ${c.v}</p><h4 class="fa-cq-ti" data-no-tr="">${esc(c.ti)}</h4><p class="hint">Drafted by <span data-no-tr="">${esc(c.bn)}</span> for <span data-no-tr="">${esc(names[c.al]||'')}</span>${c.ebn?`, last changed by <span data-no-tr="">${esc(c.ebn)}</span>`:''}. ${['await','approved'].includes(c.st)?`<span class="${apA?'ok':''}">${apA?'✓':'○'} <span data-no-tr="">${esc(names[me])}</span></span> <span class="${apB?'ok':''}">${apB?'✓':'○'} <span data-no-tr="">${esc(names[o])}</span></span>`:''}${c.rj?` Rejected by <span data-no-tr="">${esc(c.rj.nm)}</span>${c.rj.why?`: “<span data-no-tr="">${esc(c.rj.why)}</span>”`:''}.`:''}</p></header>
      ${editing?faCqForm(A,R,c):`<details><summary>Read the words</summary><div class="fa-cq-x" data-no-tr="">${esc(c.x).replace(/\n/g,'<br>')}</div></details>${acts?`<div class="row fa-cq-a">${acts}</div>`:''}`}</li>`;};
  const live=Dr.list.filter(c=>['draft','await','approved'].includes(c.st)),closed=Dr.list.filter(c=>!['draft','await','approved','published'].includes(c.st));
  return `<p class="hint">A joint communique is published once both alliances approve the very same words, and then appears on both alliances’ pages for good. It is roleplay: it changes nothing else in the game. Any change to the words asks for both approvals again.</p>
    ${rep&&open?(FA.f.cqEdit==='new'?faCqForm(A,R,null):'<p><button type="button" class="btn" data-act="fa-cq-edit" data-id="new">Draft a communique</button></p>'):''}
    <section class="dip-sec"><h3 class="h3">Being drafted</h3>${live.length?`<ul class="fa-cqs">${live.map(draftRow).join('')}</ul>`:'<p class="hint">Nothing is being drafted.</p>'}</section>
    <section class="dip-sec"><h3 class="h3">Published</h3>${mine.length?`<ul class="fa-cqs">${mine.map(c=>faCqCard(c,me,false)).join('')}</ul>`:'<p class="hint">Nothing published yet.</p>'}</section>
    ${closed.length?`<details class="fa-arch"><summary>Withdrawn, rejected and archived: ${closed.length}</summary><ul class="fa-cqs">${closed.map(draftRow).join('')}</ul></details>`:''}`;
}
function faCqForm(A,R,c){
  const f=FA.f,o=faOther(R,A.id),tpl=c?c.tpl:(f.cqTpl||'friend'),pubs=((FA.cqs.get(A.id)||{}).list||[]).filter(x=>x.rid===R.id&&!x.sb);
  const fill=s=>s.replace(/\{a\}/g,(R.n[A.id]||{}).nm||A.name).replace(/\{b\}/g,(R.n[o]||{}).nm||'');
  const ti=f.cqTi!==undefined?f.cqTi:c?c.ti:fill(FA_TPL[tpl][0]),x=f.cqX!==undefined?f.cqX:c?c.x:fill(FA_TPL[tpl][1]);
  return `<form class="fa-wf fa-cqf" id="fa-cq-form" data-id="${esc(c?c.id:'')}" novalidate>
    ${c?'':`<div class="field"><label class="cz-flab" for="fa-cq-tpl">Template</label><select class="input" id="fa-cq-tpl" data-fa-f="cqTpl">${FA_RULES.templates.map(k=>`<option value="${k}"${k===tpl?' selected':''}>${esc(FA_TPL[k][0])}</option>`).join('')}</select></div>`}
    <div class="field"><label class="cz-flab" for="fa-cq-ti">Title</label><input class="input" id="fa-cq-ti" maxlength="${FA_RULES.limits.cqTitle}" data-fa-f="cqTi" value="${esc(ti)}" autocomplete="off"></div>
    <div class="field"><label class="cz-flab" for="fa-cq-x">The words</label><textarea class="input" id="fa-cq-x" rows="7" maxlength="${FA_RULES.limits.cq}" data-fa-f="cqX">${esc(x)}</textarea></div>
    ${!c&&pubs.length?`<div class="field"><label class="cz-flab" for="fa-cq-sup">Supersedes (optional)</label><select class="input" id="fa-cq-sup" data-fa-f="cqSup"><option value="">Nothing</option>${pubs.map(p=>`<option value="${esc(p.id)}"${f.cqSup===p.id?' selected':''}>${esc(p.ti)}</option>`).join('')}</select></div>`:''}
    <label class="fa-chk"><input type="checkbox" data-fa-f="cqPin"${(f.cqPin!==undefined?f.cqPin:c?c.pin:true)?' checked':''}> Pin it in the shared channel when it is published</label>
    <div class="row"><button class="btn" type="submit"${FA.busy?' disabled':''}>${c?'Save the words':'Save the draft'}</button><button type="button" class="btn ghost" data-act="fa-cq-edit" data-id="">Cancel</button></div></form>`;
}
function faPinsPane(A,R){
  const P=FA.priv.get(R.id),rep=faRep(A)&&R.st==='active';
  if(!P)return '<p class="hint">Reading the pinned messages…</p>';
  return `<p class="hint">Either alliance’s leader or Diplomatic Officer pins a message here for both, ${FA_RULES.limits.pins} at most.</p>${P.pin.length?`<ul class="fa-pins">${P.pin.map(p=>`<li class="fa-pin"><blockquote class="fa-bq" data-no-tr="">${esc(p.x||'')}</blockquote><p class="hint">Written by <span data-no-tr="">${esc(p.nm||'')}</span> of <span data-no-tr="">${esc((R.n[p.al]||{}).nm||'')}</span>, ${esc(fmtDate(p.mt))}. Pinned by <span data-no-tr="">${esc(p.bn||'')}</span> of <span data-no-tr="">${esc((R.n[p.bal]||{}).nm||'')}</span>, ${esc(fmtDate(p.at))}.</p>${rep?`<button type="button" class="linkish small" data-act="fa-pin" data-id="${esc(p.id)}" data-on="0">Unpin</button>`:''}</li>`).join('')}</ul>`:'<p class="hint">Nothing is pinned. A line’s Pin button in the channel puts it here.</p>'}`;
}
function faAboutPane(A,R,now){
  const P=FA.priv.get(R.id)||{},o=faOther(R,A.id),lead=faLead(A),sg=Object.entries(R.sg),ended=R.st==='ended';
  const next=FA_RULES.anniv.find(d=>d>faDays(R,now))||(Math.floor(faDays(R,now)/365)+1)*365;
  const ask=FA.ask&&FA.ask.k==='sever'&&FA.ask.rid===R.id;
  return `<dl class="mp-dl fa-about"><div><dt>Established</dt><dd>${esc(fmtDate(R.t))}, at the request of <span data-no-tr="">${esc((R.n[R.rq]||{}).nm||'')}</span></dd></div>
    <div><dt>Signed by</dt><dd>${sg.map(([a,s])=>`<span data-no-tr="">${esc(s.nm)}</span> for <span data-no-tr="">${esc((R.n[a]||{}).nm||'')}</span>`).join(' and ')}</dd></div>
    ${P.qx?`<div><dt>The request said</dt><dd><blockquote class="fa-bq" data-no-tr="">${esc(P.qx)}</blockquote></dd></div>`:''}
    <div><dt>${ended?'Lasted':'Standing'}</dt><dd>${faDaysW(faDays(R,now))}${!ended?` · the next anniversary is day ${next}`:''}</dd></div>
    <div><dt>Joint communiques</dt><dd>${R.pc||'None yet'}</dd></div>
    ${R.pv?`<div><dt>Before this</dt><dd>These alliances kept relations before. <button type="button" class="linkish" data-act="fa-open" data-id="${esc(R.pv)}">Read the earlier archive</button></dd></div>`:''}
    ${ended?`<div><dt>Ended</dt><dd>${esc(FA_ENDS[R.why]||'Ended')}, ${esc(fmtDate(R.end))}${P.why?`: “<span data-no-tr="">${esc(P.why)}</span>”`:''}</dd></div>`:''}</dl>
    ${!ended&&lead?ask?`<div class="fa-sever" role="group" aria-labelledby="fa-sv-h"><h4 class="h4" id="fa-sv-h">Sever diplomatic relations with <span data-no-tr="">${esc((R.n[o]||{}).nm||'')}</span>?</h4><p>The relationship ends at once for both alliances. Its channel, forum and communiques stay readable as archives, and nothing new can be written. Both regional slots are freed. Relations can be established again later, as a new relationship.</p><label class="cz-flab" for="fa-sv-x">A reason, for both alliances’ members (optional)</label><textarea class="input" id="fa-sv-x" rows="2" maxlength="${FA_RULES.limits.reason}" data-fa-f="why">${esc(FA.f.why||'')}</textarea><div class="row"><button type="button" class="btn danger" data-act="fa-sever" data-id="${esc(R.id)}"${FA.busy?' disabled':''}>Sever relations</button><button type="button" class="btn ghost" data-act="fa-sever-ask" data-id="">Keep them</button></div></div>`
      :`<p><button type="button" class="btn ghost" data-act="fa-sever-ask" data-id="${esc(R.id)}">Sever relations…</button></p><p class="hint">Only the ${esc(alTitle(A.doc,'ld'))} severs relations (or the ${esc(alTitle(A.doc,'s'))} for a leader away). The other alliance is told.</p>`
      :!ended?`<p class="hint">Only the ${esc(alTitle(A.doc,'ld'))} severs diplomatic relations.</p>`:''}`;
}

/* ── the actions ── */
async function faDo(op,d,ok,busy){
  if(OBS){toast(obsWord()+': nothing can be changed.');return null;}
  if(FA.busy)return null;FA.busy=busy||op;FA.msg='';faRepaint();
  try{const r=(await faCall({op,...d}))||{};if(ok)ok(r);return r;}
  catch(e){FA.msg=faErr(e);toast(FA.msg);return null;}
  finally{FA.busy='';faRepaint();}
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="fa-"]');if(!el||el.closest('#rgc-dock'))return;
  const a=el.dataset.act,id=el.dataset.id||'',A=faCur();
  if(a==='fa-sub'){FA.sub=el.dataset.v;FA.rid='';FA.msg='';FA.to='';if(FA.sub==='history'||FA.sub==='overview')faHistLoad(A&&A.id,true);if(FA.sub==='incoming'||FA.sub==='outgoing')faReqLoad(A&&A.id,true);render();return;}
  if(a==='fa-al'){FA.aid=id;FA.rid='';FA.msg='';FA.req=null;FA.reqAid='';render();return;}
  if(a==='fa-open'){if(!FA.rels.has(id)){S.db&&S.db.doc('faRel/'+id).get().then(s=>{if(s.exists){FA.rels.set(id,faNorm(id,s.data()||{}));FA.rid=id;render();}},()=>{});}FA.rid=id;FA.rsub='chat';FA.tid='';FA.msg='';FA.stick=true;AL.tab='foreign';if(S.view!=='diplomacy')go('diplomacy');else render();window.scrollTo(0,0);return;}
  if(a==='fa-back'){FA.rid='';FA.tid='';FA.msg='';faChatSync();faForumSync();render();return;}
  if(a==='fa-rsub'){FA.rsub=el.dataset.v;FA.tid='';FA.msg='';FA.stick=true;render();return;}
  if(a==='fa-dir-again'){faDirLoad(true);return;}
  if(a==='fa-ask'){FA.to=FA.to===id?'':id;FA.f.intro='';render();if(FA.to){const t=document.getElementById('fa-ask-x');if(t)t.focus();}return;}
  if(!A)return;
  if(a==='fa-yes'||a==='fa-no'){faDo('faAnswer',{aid:A.id,q:id,yes:a==='fa-yes'},r=>{faReqLoad(A.id,true);faHistLoad(A.id,true);FA.dirAt=0;if(r.rid){toast('Diplomatic relations are established.');FA.rid=r.rid;FA.rsub='chat';}else toast('The request is declined.');});return;}
  if(a==='fa-cancel'){faDo('faCancel',{aid:A.id,q:id},()=>{faReqLoad(A.id,true);toast('The request is withdrawn.');});return;}
  if(a==='fa-audit'){faDo('faAudit',{aid:A.id},r=>{FA.aud=Array.isArray(r.list)?r.list:[];FA.audAid=A.id;});return;}
  const R=FA.rid&&FA.rels.get(FA.rid);
  if(a==='fa-chat-drawer'){faDrawerOpen(id);return;}
  if(!R)return;
  if(a==='fa-rx'){faDo('faReact',{rid:R.id,id,k:el.dataset.k},()=>achPend('rx'),'rx');return;}
  if(a==='fa-pin'){faDo('faPin',{rid:R.id,id,on:el.dataset.on==='1'},()=>toast(el.dataset.on==='1'?'Pinned for both alliances.':'Unpinned.'));return;}
  if(a==='fa-del'){faDo('faDel',{rid:R.id,id},()=>toast('The message was deleted.'));return;}
  if(a==='fa-report'){const m=FA.chat.list.find(x=>x.id===id);if(m)faReport(m,'fa:'+R.id+':'+m.id,'chat');return;}
  if(a==='fa-fcat'){FA.fcat=el.dataset.v||'';render();return;}
  if(a==='fa-topic-new'){FA.f.newTopic=el.dataset.v==='1';render();if(FA.f.newTopic){const t=document.getElementById('fa-t-ti');if(t)t.focus();}return;}
  if(a==='fa-topic'){FA.tid=id;FA.f.rq='';FA.f.rx='';faForumSync();render();window.scrollTo(0,0);return;}
  if(a==='fa-cats-edit'){FA.f.catEdit=!FA.f.catEdit;render();return;}
  if(a==='fa-cat-rm'){faDo('faCats',{rid:R.id,act:'remove',c:id},()=>toast('The category is removed.'));return;}
  if(a==='fa-quote'){FA.f.rq=id;render();const t=document.getElementById('fa-r-x');if(t)t.focus();return;}
  if(a==='fa-follow'){faDo('faFollow',{rid:R.id,tid:FA.tid,on:el.dataset.v==='1'},()=>toast(el.dataset.v==='1'?'You follow the topic: replies come to your bell.':'You no longer follow the topic.'));return;}
  if(a==='fa-frx'){faDo('faFReact',{rid:R.id,tid:FA.tid,...(id?{id}:{}),k:el.dataset.k},()=>achPend('rx'),'rx');return;}
  if(a==='fa-tmod'){faDo('faMod',{rid:R.id,tid:FA.tid,act:el.dataset.v});return;}
  if(a==='fa-tdel'){if(!confirm('Delete this topic and every reply in it?'))return;faDo('faMod',{rid:R.id,tid:FA.tid,act:'del'},()=>{FA.tid='';toast('The topic is deleted.');});return;}
  if(a==='fa-rdel'){faDo('faMod',{rid:R.id,tid:FA.tid,id,act:'delr'},()=>toast('The reply is deleted.'));return;}
  if(a==='fa-preport'){const T=(FA.topics.list||[]).find(t=>t.id===FA.tid);if(!T)return;const p=id?(FA.replies||[]).find(x=>x.id===id):T;if(p)faReport(p,id?'far:'+R.id+':'+T.id+':'+id:'fat:'+R.id+':'+T.id,'post');return;}
  if(a==='fa-cq-edit'){FA.f.cqEdit=id;delete FA.f.cqTi;delete FA.f.cqX;delete FA.f.cqPin;delete FA.f.cqSup;render();return;}
  if(a==='fa-cq'){const v=el.dataset.v,d={rid:R.id,cid:id,act:v};
    if(v==='approve')d.v=Number(el.dataset.ver)||0;
    if(v==='reject'){const w=prompt('Why do you reject it? (optional, both alliances read it)')||'';d.why=w.slice(0,FA_RULES.limits.reason);}
    if(v==='withdraw'&&!confirm('Withdraw this communique?'))return;
    faDo('faCq',d,r=>{if(r.published){faCqLoad(A.id,true);faHistLoad(A.id,true);toast('The joint communique is published on both alliances’ pages.');}else toast(v==='submit'?'Submitted: the other alliance is asked to approve it.':v==='approve'?(r.approved?'Approved by both: either side may publish it now.':'Your approval is given.'):v==='reject'?'Rejected.':'Withdrawn.');});return;}
  if(a==='fa-sever-ask'){FA.ask=id?{k:'sever',rid:id}:null;FA.f.why='';render();return;}
  if(a==='fa-sever'){faDo('faSever',{aid:A.id,rid:id,why:(FA.f.why||'').trim()},()=>{FA.ask=null;FA.f.why='';faHistLoad(A.id,true);FA.dirAt=0;toast('Diplomatic relations are severed. The archives remain.');});return;}
});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset)return;
  if(el.dataset.actChange==='fa-tmove'){const R=FA.rels.get(FA.rid);if(R)faDo('faMod',{rid:R.id,tid:FA.tid,act:'move',c:el.value},()=>toast('The topic is moved.'));return;}
  const q=el.dataset.faQ;if(q){FA.q[q]=el.type==='checkbox'?el.checked:el.value;render();return;}
  const f=el.dataset.faF;if(f){FA.f[f]=el.type==='checkbox'?el.checked:el.value;if(f==='cqTpl'){delete FA.f.cqTi;delete FA.f.cqX;render();}else if(f==='tc')render();}});
document.addEventListener('input',e=>{const el=e.target;if(!el||!el.dataset)return;
  if(el.dataset.faQ==='q'){FA.q.q=el.value;clearTimeout(FA.qt);FA.qt=setTimeout(()=>{const p=el.selectionStart;render();const t=document.getElementById('fa-q');if(t){t.focus();try{t.setSelectionRange(p,p);}catch(err){}}},250);return;}
  const f=el.dataset.faF;if(f&&el.type!=='checkbox')FA.f[f]=el.value;});
document.addEventListener('submit',e=>{const id=e.target&&e.target.id;if(!id||!/^fa-/.test(id))return;e.preventDefault();
  const A=faCur(),R=FA.rid&&FA.rels.get(FA.rid);if(!A)return;
  if(id==='fa-ask-form'){const to=e.target.dataset.id;faDo('faReq',{aid:A.id,to,x:(FA.f.intro||'').trim()},r=>{FA.to='';FA.f.intro='';faReqLoad(A.id,true);if(r.rid){toast('They had asked you already: diplomatic relations are established.');FA.rid=r.rid;}else{toast('Your request is sent. Its leader and Diplomatic Officer are told.');}});return;}
  if(!R)return;
  if(id==='fa-chat-form'){const x=(FA.f.chat||'').trim();if(!x)return;faPageSend(R.id,x);return;}
  if(id==='fa-topic-form'){const ti=(FA.f.tti||'').trim(),x=(FA.f.tx||'').trim(),c=FA.f.tc||FA.fcat||'gen';if(ti.length<3){toast('Give the topic a title of at least three characters.');return;}if(!x){toast('Write something first.');return;}
    faDo('faTopic',{rid:R.id,c,ti,x},r=>{FA.f.newTopic=false;FA.f.tti='';FA.f.tx='';if(r.tid)FA.tid=r.tid;toast('Your topic is posted.');});return;}
  if(id==='fa-reply-form'){const x=(FA.f.rx||'').trim();if(!x)return;faDo('faReply',{rid:R.id,tid:FA.tid,x,...(FA.f.rq?{q:FA.f.rq}:{}),mn:faMnIds(x)},()=>{FA.f.rx='';FA.f.rq='';});return;}
  if(id==='fa-cat-form'){const nm=(FA.f.catn||'').trim();if(nm.length<3){toast('Name the category.');return;}faDo('faCats',{rid:R.id,act:'add',nm},()=>{FA.f.catn='';toast('The category is added.');});return;}
  if(id==='fa-cq-form'){const cid=e.target.dataset.id,f=FA.f,ti=(document.getElementById('fa-cq-ti')||{}).value||'',x=(document.getElementById('fa-cq-x')||{}).value||'',pin=!!(e.target.querySelector('[data-fa-f="cqPin"]')||{}).checked;
    const d=cid?{rid:R.id,cid,act:'edit',tpl:(FA.drafts.list.find(c=>c.id===cid)||{}).tpl||'custom',ti:ti.trim(),x:x.trim(),pin}:{rid:R.id,act:'draft',tpl:f.cqTpl||'friend',ti:ti.trim(),x:x.trim(),pin,...(f.cqSup?{sup:f.cqSup}:{})};
    faDo('faCq',d,()=>{FA.f.cqEdit='';delete FA.f.cqTi;delete FA.f.cqX;delete FA.f.cqPin;delete FA.f.cqSup;toast(cid?'The words are saved. Approvals given before are asked for again.':'The draft is saved. Submit it when it is ready.');});return;}
});
/* @mentions: the members of both alliances who are named after an @ (those this page knows, and those who wrote) */
function faMnPool(){
  const me=myId(),out=new Map(),R=FA.rels.get(FA.chat.rid||FA.rid);
  for(const A of faMine())if(R&&R.al.includes(A.id))for(const id of Object.keys(A.doc.mem||{})){if(id===me)continue;const x=findNation(id);if(x)out.set(id,{id,nm:x.n.name,fl:x.n.flag});}
  for(const m of FA.chat.list)if(m.a!==me&&!m.fsys&&!out.has(m.a))out.set(m.a,{id:m.a,nm:m.nm,fl:m.fl?rgwFlagOf(m.fl):null});
  return [...out.values()];
}
function faMnIds(x){const low=x.toLowerCase(),out=[];for(const n of faMnPool().sort((a,b)=>b.nm.length-a.nm.length)){const at='@'+n.nm.toLowerCase();let i=low.indexOf(at);while(i>=0){const nx=low.charAt(i+at.length);if(!nx||!/[\p{L}\p{N}]/u.test(nx)){out.push(n.id);break;}i=low.indexOf(at,i+1);}if(out.length>=5)break;}return out;}
function faReport(m,post,kind){
  Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('report'):null).then(r=>{
    if(r&&typeof r.open==='function')r.open({kind,target:m.a,post,reg:REG.id,name:m.nm,x:m.gf?('(a GIF) '+(m.x||'')).trim():String(m.x||'').slice(0,600)});else toast('Reporting needs a connection to the server.');
  },()=>toast('Reporting needs a connection to the server.'));
}

/* ── the Diplomacy page: a Foreign Affairs tab after Alliance, and incoming requests among what waits ── */
DP_TABS.splice(DP_TABS.findIndex(t=>t[0]==='alliance')+1,0,['foreign','Foreign Affairs']);
/* the tab's figure: requests to answer and communiques to approve (faWaitCount), and lines not yet read */
DP_BADGES.push(()=>{const w=faWaitCount();return {foreign:w.q+w.cq+faUnreadAll()};});
dpView=(f=>function(now){
  const h=f.apply(this,arguments);now=now||Date.now();let pane='',k=0;
  try{faReqFresh();pane=faTab(now);}catch(e){pane=`<div class="empty"><p class="empty-h">This part could not be drawn</p><p>${esc(e.message)}</p></div>`;}
  return h.replace(/<\/div>\s*$/,`<section class="dp-pane" id="dp-p-foreign" role="tabpanel" aria-labelledby="dp-tab-foreign" data-dp="foreign">${pane}</section></div>`);
})(dpView);
dpWaiting=(f=>function(now){const items=f.apply(this,arguments);try{const A=faCur();if(A&&faRep(A)&&FA.reqAid===A.id){const n=(FA.req||[]).filter(r=>r.dir==='in'&&r.st==='open').length;
  if(n)items.push({k:'fa',h:`<span>${n===1?'An alliance asks':n+' alliances ask'} for diplomatic relations with <span data-no-tr="">${esc(A.name)}</span>.</span>`,b:`<button type="button" class="btn sm" data-act="fa-goto" data-v="incoming">Answer</button>`});}}catch(e){}
  /* joint communiques waiting for the approval of an alliance you speak for: the first one's relationship opens on them */
  try{const c=faWaitCount().cq;if(c){const mine=faMine().filter(B=>faRep(B)).map(B=>B.id);let rid='';for(const [r,P] of FA.priv){const R=FA.rels.get(r);if(R&&faLive(R)&&(P.aw||[]).some(x=>mine.includes(x.a)&&R.al.includes(x.a))){rid=r;break;}}
    items.push({k:'facq',h:`<span>${c===1?'A joint communique waits':c+' joint communiques wait'} for your alliance’s approval.</span>`,b:rid?`<button type="button" class="btn sm" data-act="fa-goto-cq" data-id="${esc(rid)}">Read it</button>`:''});}}catch(e){}
  return items;})(dpWaiting);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="fa-goto-cq"]');if(!el)return;FA.rid=el.dataset.id||'';FA.rsub='cq';FA.tid='';FA.msg='';FA.stick=true;AL.tab='foreign';if(S.view!=='diplomacy')go('diplomacy');else render();});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="fa-goto"]');if(!el)return;FA.sub=el.dataset.v||'overview';FA.rid='';AL.tab='foreign';if(S.view!=='diplomacy')go('diplomacy');else render();});
/* turning to the tab draws it (it was a placeholder while hidden), and leaving it lets its channel go */
dpShow=(f=>function(t){const was=AL.tab,r=f.apply(this,arguments);try{if(t==='foreign'&&was!=='foreign')render();else if(was==='foreign'&&t!=='foreign'){faChatSync();faForumSync();}}catch(e){}return r;})(dpShow);
/* a request that reached the bell since the requests were last read is read again when the Diplomacy page is drawn */
function faReqFresh(){try{const A=faCur();if(!A||!faRep(A))return;const t=(CB.mnAll||[]).filter(m=>m.k==='fa'&&m.aid===A.id&&['req','cancel'].includes(m.e)).reduce((k,m)=>Math.max(k,m.t),0);if(t>FA.reqAt||FA.reqAid!==A.id)faReqLoad(A.id,FA.reqAid===A.id);}catch(e){}}

/* ── an alliance's page: its diplomatic relations, communiques and history, as anyone reads them; another region's
   alliance, opened from a relationship, has a page drawn from its public record ── */
function faPubHTML(A){
  const aid=A.id;faPubLoad(aid);faCqLoad(aid);faHistLoad(aid);
  const P=FA.pub.get(aid),C=FA.cqs.get(aid),H=FA.hist.get(aid),now=Date.now();
  if(!P||P.list===null)return `<section class="dip-sec fa-pub"><h2 class="h2">Diplomatic relations</h2><p class="hint">Reading…</p></section>`;
  const live=P.list.filter(faLive).sort((a,b)=>a.t-b.t),regs=new Set(live.map(R=>R.reg[faOther(R,aid)]));
  const mine=faCur(),can=mine&&mine.id!==aid&&faRep(mine)&&faTyOf(mine)===(A.doc?A.doc.ty:A.ty);
  return `<section class="dip-sec fa-pub"><h2 class="h2">Diplomatic relations</h2><p class="fa-sum">${live.length?`Maintains diplomatic relations with ${live.length} ${live.length===1?'alliance':'alliances'} across ${regs.size} ${regs.size===1?'region':'regions'}.`:'No diplomatic relations yet.'}</p>
    ${live.length?`<ul class="fa-rlist">${live.map(R=>{const o=faOther(R,aid);return `<li class="fa-row">${faWho(R.n[o]||{},o,R.ty)}<span class="fa-row-m">Since ${esc(fmtDate(R.t))} · ${faDaysW(faDays(R,now))}</span></li>`;}).join('')}</ul>`:''}
    ${can?`<p><button type="button" class="btn ghost sm" data-act="fa-pub-ask" data-id="${esc(aid)}">Request relations from your Foreign Affairs tab</button></p>`:''}
    ${C&&C.list&&C.list.length?`<h3 class="h3">Joint communiques</h3><ul class="fa-cqs">${C.list.slice(0,8).map(c=>faCqCard(c,aid,false)).join('')}</ul>`:''}
    ${H&&H.list&&H.list.length?`<details class="fa-arch"><summary>Diplomatic history</summary><ul class="fa-tl">${H.list.slice(0,20).map(h=>faHistLine(h,aid)).join('')}</ul></details>`:''}</section>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="fa-pub-ask"]');if(!el)return;FA.sub='directory';FA.rid='';FA.q.q='';FA.to=el.dataset.id;AL.tab='foreign';
  const x=FA.dir&&FA.dir.list.find(r=>r.id===el.dataset.id);if(x){FA.q.q=x.nm;FA.q.reg=x.reg;}go('diplomacy');});
function faExtPage(aid){
  faSync();faExtLoad(aid);const E=FA.ext.get(aid);
  if(!E||E.busy)return `<header class="vh"><p class="eyebrow">Alliance</p><h1>Opening…</h1></header>`;
  if(!E.A)return `<header class="vh"><p class="eyebrow">Alliance</p><h1>Not found</h1><p>This alliance no longer exists.</p></header><p><button type="button" class="btn ghost" data-act="go" data-v="diplomacy">Back to Diplomacy</button></p>`;
  const A=E.A,D=A.doc,U=AL_TY_UI[D.ty]||AL_TY_UI.def,dpo=Object.keys(D.mem).find(u=>D.mem[u].r==='d');
  return `<div class="alp al-th al-th-${esc(D.ty)} fa-ext"><header class="vh"><p class="eyebrow"><button type="button" class="linkish" data-act="go" data-v="diplomacy">Diplomacy</button> · ${esc(U.n)} of ${esc(regName(D.reg))}</p><h1>${alTyMark(D.ty)} <span data-no-tr="">${esc(A.name)}</span></h1></header>
    <div class="al-head" style="${alVars(D)}"><span class="al-livery" aria-hidden="true"></span>${alBanner(D,'lg')}<div class="al-head-t">${D.mo?`<p class="al-motto" data-no-tr="">“${esc(D.mo)}”</p>`:''}<p class="al-facts">${D.tg?alTagHTML(A.name,D.tg,D.col,D.ty):''}<span class="chip al-ty al-ty-${esc(D.ty)}">${alTyMark(D.ty,'al-tym-s',true)}${esc(U.n)}</span><span>${esc(regName(D.reg))}</span><span>${Object.keys(D.mem).length} ${Object.keys(D.mem).length===1?'member':'members'}</span><span>${esc(faTitle(D.ty,'ld'))}: <span data-no-tr="">${esc(E.names[D.ld]||'Unknown')}</span></span><span>${esc(faTitle(D.ty,'d'))}: <span data-no-tr="">${esc(dpo?E.names[dpo]||'A member':'Vacant')}</span></span><span>Founded ${esc(fmtDate(D.t))}</span></p></div></div>
    <p class="hint">An alliance of another region: its own page, with its members, lives in ${esc(regName(D.reg))}.</p>${faPubHTML(A)}</div>`;
}
alPageView=(f=>function(now){
  const A=politics().al.get(AL.view);
  if(!A||!A.srv){try{if(S.mode==='world'&&AL.view&&/^[\w-]{1,128}$/.test(AL.view))return faExtPage(AL.view);}catch(e){}return f.apply(this,arguments);}
  const h=f.apply(this,arguments);let s='';try{s=faPubHTML(A);}catch(e){s='';}
  return s?h.replace('<section class="dip-sec"><h2 class="h2">History</h2>',s+'<section class="dip-sec"><h2 class="h2">History</h2>'):h;
})(alPageView);
/* the charter: a new type ends every diplomatic relationship, since a partner is always of the old type */
alCharterHTML=(f=>function(A){
  const h=f.apply(this,arguments);try{const f2=alDraft(A),D=A.doc,live=faLiveOf(A.id);
    if(f2&&f2.ty!==D.ty&&live.length)return h.replace('<div class="row"><button class="btn" type="submit"',`<p class="war-msg fa-tywarn" role="alert">A ${esc(AL_TY_UI[f2.ty].n.toLowerCase())} keeps no relations with ${esc(AL_TY_UI[D.ty].p)}: the change would end ${live.length===1?'the diplomatic relationship':'all '+live.length+' diplomatic relationships'} with <span data-no-tr="">${esc(live.map(R=>(R.n[faOther(R,A.id)]||{}).nm).join(', '))}</span>, for the reason “Alliance type incompatibility”. Their archives stay readable.</p><div class="row"><button class="btn" type="submit"`);
  }catch(e){}return h;})(alCharterHTML);

/* ── the alliance's news: what its diplomacy did (functions/diplomacy.js writes these to both alliances' logs) ── */
Object.assign(AL_LOG,{
  faon:e=>`Diplomatic relations were established with ${esc(e.b||'an alliance')}${e.a?`, signed by ${esc(nameOf(e.a))}`:''}.`,
  faoff:e=>`Diplomatic relations with ${esc(e.b||'an alliance')} ended${e.y==='severed'?`: ${e.a?esc(nameOf(e.a))+' severed them':'severed'}`:e.y==='type'?': alliance type incompatibility':e.y==='disband'?': the alliance was dissolved':e.y==='merge'?': the alliance merged into another':e.y==='admin'?', by the Edictum team':''}.`,
  facq:e=>`A joint communique with ${esc(e.b||'an alliance')} was published: “${esc(e.y||'')}”.`,
  fasus:e=>`The Edictum team suspended diplomatic relations with ${esc(e.b||'an alliance')}.`,
  fares:e=>`Diplomatic relations with ${esc(e.b||'an alliance')} were restored.`,
  faanniv:e=>`${esc(faAnnivWords(+e.y||0))} of diplomatic relations with ${esc(e.b||'an alliance')}.`});

/* ── the bell: what reached the representatives (requests, answers, communiques), mentions and followed topics, and
   what every member hears through the alliance's news (relations established or ended, communiques, anniversaries),
   once for a player in both alliances ── */
/* keyed by the server's event (e), 'req' as ask: a property req is an edict's condition to the build (reqSrc) */
const FA_BELL={ask:m=>`${m.on} has requested diplomatic relations with your alliance${m.x?`: “${m.x}”`:'.'}`,
  accepted:m=>`${m.on} accepted your request. Diplomatic relations are established.`,declined:m=>`${m.on} declined your request for diplomatic relations.`,
  cancel:m=>`${m.on} withdrew its request for diplomatic relations.`,slot:m=>`Your request to ${m.on} waits: one of you already maintains relations in ${regName(m.reg)}.`,
  cqask:m=>`${m.on} asks your alliance to approve the joint communique “${m.ti}”.`,cqno:m=>`${m.on} rejected the joint communique “${m.ti}”.`,cqedit:m=>`${m.nm} changed the words of “${m.ti}”: both approvals are asked for again.`};
NOTIF_SOURCES.push((n,now)=>{const out=[];try{
  for(const m of CB.mnAll||[]){if(now-m.t>30*DAY)continue;
    if(m.k==='fa'&&FA_BELL[m.e==='req'?'ask':m.e])out.push({t:m.t,k:'fa',kl:'Diplomacy',go:'diplomacy',rc:'fap-'+String(m.aid||'')+'/'+String(m.rid||'')+'/'+(m.e==='req'?'incoming':m.e==='slot'||m.e==='declined'||m.e==='cancel'?'outgoing':/^cq/.test(m.e)?'cq':'relations'),txt:FA_BELL[m.e==='req'?'ask':m.e]({...m,on:String(m.on||'An alliance').slice(0,40),x:String(m.x||'').slice(0,120),ti:String(m.ti||'').slice(0,80),nm:String(m.nm||'Someone').slice(0,80)})});
    else if(m.k==='faChat'&&FA_ID.test(m.rid||'')&&FA_ID.test(m.rc||''))out.push({t:m.t,k:'mention',kl:'Mention',go:S.view||'nation',rc:'fa-'+m.rid+'/'+m.rc,txt:`${String(m.nm||'A nation').slice(0,80)} mentioned you in a diplomatic channel: ${String(m.x||'').slice(0,120)}`});
    else if(m.k==='faForum'&&FA_ID.test(m.rid||''))out.push({t:m.t,k:'mention',kl:'Mention',go:'diplomacy',rc:'fap-/'+m.rid+'/forum:'+String(m.tid||''),txt:`${String(m.nm||'A nation').slice(0,80)} mentioned you in “${String(m.ti||'a topic').slice(0,80)}”: ${String(m.x||'').slice(0,120)}`});
    else if(m.k==='faTopic'&&FA_ID.test(m.rid||''))out.push({t:m.t,k:'fa',kl:'Diplomacy',go:'diplomacy',rc:'fap-/'+m.rid+'/forum:'+String(m.tid||''),txt:`${Number(m.n)>1?Number(m.n)+' new replies':'A new reply'} in “${String(m.ti||'a topic').slice(0,80)}”, a topic you follow${m.nm?`, the last by ${String(m.nm).slice(0,80)}`:''}.`});}
  const seen=new Set();
  for(const A of faMine())for(const e of A.doc.log||[]){if(!/^fa(on|off|cq|anniv|sus|res)$/.test(e.k)||now-e.t>14*DAY)continue;const key=e.k+e.x+(e.y||'');if(seen.has(key))continue;seen.add(key);
    let txt='';try{txt=AL_LOG[e.k](e).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");}catch(err){continue;}
    out.push({t:e.t,k:'fa',kl:'Diplomacy',go:'diplomacy',rc:'fap-'+A.id+'/'+(e.k==='faon'||e.k==='faanniv'?e.x:'')+'/'+(e.k==='facq'?'communiques':'relations'),txt:A.name+': '+txt});}
}catch(e){}return out;});
NOTIF_K.fa=NOTIF_K.fa||'Diplomacy';
/* a notice opens where it belongs: a channel's line in the chat, a page of Foreign Affairs */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-rc]');if(!el)return;const rc=el.dataset.rc||'';
  let m=/^fa-([A-Za-z0-9]{20})\/([A-Za-z0-9]{20})$/.exec(rc);if(m){setTimeout(()=>faDrawerOpen(m[1],m[2]),0);return;}
  m=/^fap-([\w-]{0,128})\/([A-Za-z0-9]{20})?\/([\w:]+)$/.exec(rc);if(!m)return;
  const [,aid,rid,where]=m;if(aid&&faMine().some(A=>A.id===aid))FA.aid=aid;AL.tab='foreign';FA.msg='';
  if(rid&&(FA.rels.has(rid)||!aid)){const R=FA.rels.get(rid);if(R){const mine=faMine().find(A=>R.al.includes(A.id));if(mine)FA.aid=mine.id;}FA.rid=rid;const f=/^forum:([A-Za-z0-9]{20})$/.exec(where);FA.rsub=f?'forum':where==='cq'?'cq':'chat';FA.tid=f?f[1]:'';}
  else{FA.rid='';FA.sub=FA_SUBS.some(s=>s[0]===where)?where:where==='cq'?'communiques':'overview';}},true);

/* ── the official letters: the Foreign Office writes to an alliance's representatives ── */
OFFICES['office-foreign']={name:'The Foreign Office',go:['diplomacy','Open Foreign Affairs'],about:'Writes to an alliance’s leader and Diplomatic Officer when another alliance asks for, answers or withdraws a request for diplomatic relations.',
  seal:dmSeal('#ece6f2','#4a3170','<path d="M12 3.5 4 8h16zM5.5 9.5v7M9.5 9.5v7M14.5 9.5v7M18.5 9.5v7M3.5 19.5h17"/>')};
DM_SOURCES.push(n=>{try{return (CB.mnAll||[]).filter(m=>m.k==='fa'&&['req','accepted','declined'].includes(m.e)).slice(0,12).map(m=>{const on=String(m.on||'An alliance').slice(0,40),by=String(m.nm||'its representative').slice(0,80),A=faMine().find(B=>B.id===m.aid),mine=A?A.name:'your alliance';
  return {peer:'office-foreign',t:m.t,x:m.e==='req'?`To the representatives of ${mine},

${on}, an alliance of ${regName(m.oreg)}, formally requests the establishment of diplomatic relations with ${mine}. The request is signed by ${by}.${m.x?`

It reads: “${String(m.x).slice(0,160)}”`:''}

The request waits under Foreign Affairs › Incoming, on the Diplomacy page, for your leader or your Diplomatic Officer to accept or decline. Accepting opens a shared channel, a shared forum and a page of joint communiques between the two alliances.

The Foreign Office`:m.e==='accepted'?`To the representatives of ${mine},

We have the honour to inform you that ${on} has accepted your request. Diplomatic relations between ${mine} and ${on} are formally established, signed for ${on} by ${by}.

Your shared channel and forum are open under Foreign Affairs, and in the chat’s Diplomacy category.

The Foreign Office`:`To the representatives of ${mine},

${on} has declined your request for diplomatic relations. Your alliance may ask again after a week. Diplomacy, like the weather, changes.

The Foreign Office`};});}catch(e){return [];}});

/* ── the chat: a Diplomacy category, one channel for each relationship in force ── */
RGC_CATS.splice(RGC_CATS.findIndex(c=>c[0]==='haps'),0,['dip','Diplomacy']);
function faDrawerRels(){const mine=faMine(),ids=new Set(mine.map(A=>A.id));return [...FA.rels.values()].filter(R=>faLive(R)&&R.al.some(a=>ids.has(a))).sort((a,b)=>a.t-b.t);}
rgcTabs=(f=>function(){const t=f.apply(this,arguments);try{if(OBS||!faOpen())return t;const mine=new Set(faMine().map(A=>A.id)),many=faMine().length>1,i=t.findIndex(x=>x[0]==='haps');
  const add=faDrawerRels().map(R=>{const me=R.al.find(a=>mine.has(a)),o=faOther(R,me),N=R.n[o]||{};return ['fa-'+R.id,N.nm||'An alliance',N.tg||'','',many?(R.n[me]||{}).nm||'':''];});
  t.splice(i<0?t.length:i,0,...add);}catch(e){}return t;})(rgcTabs);
rgcCatOf=(f=>function(k){return /^fa-/.test(k||'')?'dip':f.apply(this,arguments);})(rgcCatOf);
rgcTabNew=(f=>function(cur){const n=f.apply(this,arguments);try{for(const R of faDrawerRels())n['fa-'+R.id]=cur==='fa-'+R.id?0:faUnread(R.id);}catch(e){}return n;})(rgcTabNew);
rgcCount=(f=>function(){let k=f.apply(this,arguments);try{k+=faUnreadAll();}catch(e){}return k;})(rgcCount);
rgcTabLabel=(f=>function(k,l,tg,ty){if(!/^fa-/.test(k||''))return f.apply(this,arguments);const nm=String(l||'').trim()||'Partner';
  return `<span class="fa-tabk" aria-hidden="true">🕊</span>${[...nm].length<=RGC_AL_MAX?`<span class="rgc-tl" data-no-tr="" title="${esc(nm)} · diplomatic channel">${esc(nm)}</span>`:`<span class="rgc-tl" data-no-tr="" title="${esc(nm)} · diplomatic channel" aria-hidden="true">${esc(alCode(nm,tg)||nm)}</span><span class="u-sr" data-no-tr="">${esc(nm)}</span>`}<span class="u-sr">, diplomatic channel</span>`;})(rgcTabLabel);
rgcSetTab=(f=>function(v){const r=f.apply(this,arguments);try{faChatSync();}catch(e){}return r;})(rgcSetTab);
rgcOpen=(f=>function(){const r=f.apply(this,arguments);try{faChatSync();}catch(e){}return r;})(rgcOpen);
/* a line of a diplomatic channel, drawn as a world chat line is (its writer's flag, region, rank and the alliance it
   speaks for), with the office of a representative, and its own menu */
rgwBadges=(f=>function(m){let h=f.apply(this,arguments);try{if(m&&m.fa&&m.ro)h+=faRoMark(m.ro,m.al&&m.al.y||'def');}catch(e){}return h;})(rgwBadges);
function faMenuItems(m,me){
  const R=FA.rels.get(m.fa),A=R&&faMine().find(B=>R.al.includes(B.id)),rep=!!A&&faRep(A),mine=m.a===me,P=FA.priv.get(m.fa)||{pin:[]},pinned=P.pin.some(p=>p.id===m.id),i=esc(m.id),myRx=m.rv&&m.rv[me]||'',staff=isStaff(m.a);
  return `<div class="rgc-rxp" role="group" aria-label="React">${RGC_RX.slice(0,8).map(([k,e,l])=>`<button type="button" role="menuitem" data-rgc="react" data-id="${i}" data-k="${k}" aria-pressed="${myRx===k}" aria-label="${esc(l)}" title="${esc(l)}">${e}</button>`).join('')}</div>`
    +(rep?`<button type="button" role="menuitem" data-rgc="fa-pin" data-id="${i}" data-on="${pinned?'0':'1'}">${pinned?'Unpin':'Pin for both alliances'}</button>`:'')
    +(!mine?`<button type="button" role="menuitem" data-rgc="report" data-id="${i}">Report to the moderators</button>`:'')
    +(!mine&&!staff&&!dmBlocked(m.a)?`<button type="button" role="menuitem" data-rgc="block-ask" data-id="${i}">Block ${esc(m.nm)}</button>`:'')
    +(mine||rep?`<button type="button" role="menuitem" class="rgc-danger" data-rgc="del-ask" data-id="${i}">${mine?'Delete':'Remove the line'}</button>`:'');
}
function faSysLine(m){return `<li class="rgc-l rgc-sys fa-sysl" data-id="${esc(m.id)}"><p class="rgc-x">${m.fsys==='cq'?'📜':m.fsys==='anniv'?'🕊':m.fsys==='on'?'🤝':'📁'} ${esc(m.x)}</p><time datetime="${new Date(m.t).toISOString()}">${esc(fmtDate(m.t))}</time></li>`;}
rgcLine=(f=>function(m,run,by,me,mod,memo){
  if(!m||!m.fa)return f.apply(this,arguments);
  if(m.fsys)return faSysLine(m);
  const open=RGC.menu===m.id;if(open)RGC.menu='';let h='';
  try{h=f.call(this,m,run,new Map(),me,false,memo);}finally{if(open)RGC.menu=m.id;}
  if(open)h=h.replace(/(class="rgc-more"[^>]*?aria-expanded=")false("[\s\S]*?<\/svg><\/button>)/,(x,p1,p2)=>`${p1}true${p2}<div class="rgc-menu" role="menu">${faMenuItems(m,me)}</div>`);
  return h;})(rgcLine);
function faRgcPaint(rid){
  const d=RGC.dock;if(!d||d.hidden)return;
  const tab='fa-'+rid,turned=RGC.lastTab!==tab;RGC.lastTab=tab;
  faChatSync();
  const R=FA.rels.get(rid),mine=R&&faMine().find(A=>R.al.includes(A.id)),o=R&&mine?faOther(R,mine.id):'',N=R&&R.n[o]||{};
  const body=d.querySelector('#rgc-body'),list=d.querySelector('#rgc-list');if(!body||!list)return;
  body.setAttribute('aria-labelledby','rgc-tab-'+tab);
  const me=myId(),memo=new Map(),C=FA.chat.rid===rid?FA.chat:{list:[],pend:[],ready:false,err:''},vis=C.list.filter(m=>m.a===me||!dmBlocked(m.a)),hid=C.list.length-vis.length;
  let h=`<li class="rgc-intro">Only the members of <span data-no-tr="">${esc(mine?mine.name:'your alliance')}</span> and <span data-no-tr="">${esc(N.nm||'its partner')}</span> read this channel.${R&&R.st==='suspended'?' The Edictum team has suspended these relations for the moment.':''}${hid?` <span class="rgc-hid">${hid} ${hid===1?'line from a nation you blocked is':'lines from nations you blocked are'} hidden.</span>`:''}</li>`;
  let prev=null,day='';
  for(const m of vis){const k=rgcDay(m.t);if(k!==day){day=k;h+=`<li class="rgc-day" role="separator"><span>${esc(rgcDayWords(m.t))}</span></li>`;prev=null;}
    h+=rgcLine(m,!!prev&&prev.a===m.a&&!prev.fsys&&!m.fsys&&m.t-prev.t<RGC_RUN,new Map(),me,false,memo);prev=m;}
  for(const p of C.pend)h+=rgcPendHTML(p);
  if(!vis.length&&!C.pend.length)h+=`<li class="rgc-empty">${C.err?esc(C.err):C.ready?'No messages yet. Diplomacy begins with a greeting.':'Opening the channel…'}</li>`;
  /* the lines first, then what is measured (rgcPaint) */
  const y=RGC.stick||turned||RGC.goto?0:body.scrollTop;rgcListPut(list,h,!!RGC.same&&!RGC.goto);list.classList.remove('rgc-old');
  rgcHead();rgcTabsPaint();if(typeof rgcLook==='function')try{rgcLook();}catch(e){}rgcFoot();
  if(RGC.goto){rgcUncut(true);const g=list.querySelector(`.rgc-l[data-id="${CSS.escape(RGC.goto)}"]`);if(g){RGC.stick=false;g.classList.add('flash');g.scrollIntoView({block:'center'});}}
  else if(RGC.stick||turned)stickPin(body);else body.scrollTop=y;
  const j=d.querySelector('.rgc-jump');if(j)j.hidden=RGC.stick;
  if(RGC.menu){const b=list.querySelector('.rgc-menu button'),fe=document.activeElement;if(b&&!(fe&&fe.closest&&fe.closest('.rgc-menu')))b.focus({preventScroll:true});}
  if(C.ready&&!document.hidden){const P=FA.priv.get(rid);if(P)faSeenSet(rid,P.mc);}
}
rgcPaint=(f=>function(){let tab='';try{tab=rgcTab();}catch(e){}if(/^fa-/.test(tab))return faRgcPaint(tab.slice(3));return f.apply(this,arguments);})(rgcPaint);
/* the drawer's head on a diplomatic channel: the two alliances and their regions (rgcHead runs on its own too) */
rgcHead=(f=>function(){let tab='';try{tab=rgcTab();}catch(e){}if(!/^fa-/.test(tab))return f.apply(this,arguments);
  const d=RGC.dock;if(!d||d.hidden)return;const R=FA.rels.get(tab.slice(3)),mine=R&&faMine().find(A=>R.al.includes(A.id)),o=R&&mine?faOther(R,mine.id):'',N=R&&R.n[o]||{};
  const e=d.querySelector('.rgc-ht .eyebrow'),h1=d.querySelector('#rgc-h'),sb=d.querySelector('#rgc-sub');
  if(e)e.textContent='Diplomatic channel';if(h1)h1.textContent=R&&mine?`${mine.name} & ${N.nm||''}`:'Diplomacy';if(sb){const g1=R&&mine?R.reg[mine.id]:'',g2=R&&mine?R.reg[o]||N.reg:'';sb.textContent=!R||!mine?'':g1===g2?regName(g1):`${regName(g1)} · ${regName(g2)}`;}})(rgcHead);
rgcFoot=(f=>function(){
  let tab='';try{tab=rgcTab();}catch(e){}if(!/^fa-/.test(tab))return f.apply(this,arguments);
  const ft=RGC.dock&&RGC.dock.querySelector('#rgc-foot');if(!ft)return;if(RGC.open)try{rgcViewportSoon();}catch(e){}ft.hidden=false;
  const rid=tab.slice(3),R=FA.rels.get(rid),ok=!!R&&R.st==='active',key='fa|'+rid+'|'+ok+'|'+(gifBtnHTML('fa')?'G':'');
  if(RGC.foot!==key){RGC.foot=key;
    ft.innerHTML=!ok?`<p class="rgc-ro">${R&&R.st==='suspended'?'These relations are suspended: nothing new is written for now.':'This channel is closed.'}</p>`:`<ul class="rgc-mn" id="rgc-fmn" role="listbox" aria-label="Nations to mention" hidden></ul><form class="rgc-f" id="rgc-fform" novalidate><label class="sr" for="rgc-fx">Write to both alliances</label><textarea class="input" id="rgc-fx" rows="1" maxlength="${FA_RULES.limits.chat}" placeholder="Write to both alliances…" enterkeyhint="send" autocomplete="off" spellcheck="true" aria-autocomplete="list" aria-controls="rgc-fmn" aria-expanded="false"></textarea>${gifBtnHTML('fa')}${rgcScrBtn('rgc-fx')}<button class="btn" type="submit" id="rgc-fsend">Send</button></form><p class="rgc-msg" id="rgc-fmsg" role="status"></p>`;
    const ta=ft.querySelector('#rgc-fx');if(ta){ta.value=FA.draft[rid]||'';rgcGrow(ta);}}
  const m=ft.querySelector('#rgc-fmsg');if(m){m.textContent=FA.dmsg||'';m.classList.toggle('err',!!FA.dmsg);}
  const b=ft.querySelector('#rgc-fsend');if(b)b.disabled=!!FA.dbusy;
})(rgcFoot);
async function faDrawerSend(){
  const G=RGC.gfOut||null;RGC.gfOut=null;
  const tab=rgcTab(),rid=/^fa-/.test(tab)?tab.slice(3):'',ta=document.getElementById('rgc-fx');if(!rid||!ta||FA.dbusy)return;
  const x=ta.value.trim();if(!x&&!G)return;
  /* the line stands in the channel at once, on its way, and the box is free again; refused, its words come back to it */
  const C=FA.chat,mn=faMnIds(x),p=rgcPendAdd(C,x,G);
  FA.dbusy=true;FA.dmsg='';ta.value='';delete FA.draft[rid];rgcMnShow(ta);rgcGrow(ta);RGC.stick=true;rgcPaint();
  try{const r=await faCall({op:'faPost',rid,x,mn,rk:rgwRank(),...(G?{gf:G}:{})});achPend('rch');rgcPendDone(C,p,r);const P=FA.priv.get(rid);if(P)faSeenSet(rid,P.mc+1);}
  catch(e){rgcPendBack(C,p);FA.dmsg=faErr(e);if(!FA.draft[rid])FA.draft[rid]=x;
    const t=document.getElementById('rgc-fx');if(t&&!t.value&&rgcTab()==='fa-'+rid){t.value=x;rgcGrow(t);}}
  finally{FA.dbusy=false;rgcPaint();if(FA.dmsg)rgcShake('rgc-fform');const t=document.getElementById('rgc-fx');if(t&&RGC.open)t.focus({preventScroll:true});}
}
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='rgc-fform'){e.preventDefault();faDrawerSend();}});
document.addEventListener('input',e=>{const el=e.target;if(!el||el.id!=='rgc-fx')return;const t=rgcTab();if(/^fa-/.test(t))FA.draft[t.slice(3)]=el.value;rgcMnShow(el);rgcGrow(el);if(FA.dmsg){FA.dmsg='';rgcFoot();}});
document.addEventListener('mousedown',e=>{const li=e.target.closest&&e.target.closest('#rgc-fmn li');if(!li)return;e.preventDefault();const ta=document.getElementById('rgc-fx');if(ta)rgcMnPick(ta,Number(li.dataset.k));});
document.addEventListener('focusout',e=>{const ta=e.target;if(ta&&ta.id==='rgc-fx')setTimeout(()=>{if(document.activeElement!==ta)rgcMnShow(ta);},0);});
document.addEventListener('keydown',e=>{const t=e.target;if(!t||t.id!=='rgc-fx')return;
  if(e.key==='Escape'&&GIF.pk&&GIF.pk.to==='fa'&&!RGC.mn&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopPropagation();gifClose(false);return;}
  if(RGC.mn&&!e.isComposing){const M=RGC.mn,n=M.items.length;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();M.sel=(M.sel+(e.key==='ArrowDown'?1:n-1))%n;rgcMnShow(t);return;}
    if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopPropagation();rgcMnPick(t,M.sel);return;}
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();RGC.mn=null;const ul=document.getElementById('rgc-fmn');if(ul){ul.hidden=true;ul.innerHTML='';}t.setAttribute('aria-expanded','false');return;}}
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.stopPropagation();faDrawerSend();}},true);
rgcMnPool=(f=>function(A){if(!A&&FA.mnOn)return faMnPool();return f.apply(this,arguments);})(rgcMnPool);
rgcMnShow=(f=>function(ta){if(ta&&ta.id==='rgc-fx'){FA.mnOn=true;try{return f.apply(this,arguments);}finally{FA.mnOn=false;}}return f.apply(this,arguments);})(rgcMnShow);
rgcMnPick=(f=>function(ta){if(ta&&ta.id==='rgc-fx'){const C=rgcCh(),d0=C.draft;try{return f.apply(this,arguments);}finally{C.draft=d0;const t=rgcTab();if(/^fa-/.test(t))FA.draft[t.slice(3)]=ta.value;}}return f.apply(this,arguments);})(rgcMnPick);
/* GIFs: the search opens above the diplomatic box, and the GIF chosen goes to the channel */
gifForm=(f=>function(to){if(to==='fa'){const ft=RGC.dock&&RGC.dock.querySelector('#rgc-foot');return ft?ft.querySelector('#rgc-fform'):null;}return f.apply(this,arguments);})(gifForm);
gifDraft=(f=>function(to){if(to==='fa'){const t=document.getElementById('rgc-fx');return t?t.value.trim():'';}return f.apply(this,arguments);})(gifDraft);
gifSend=(f=>function(g){const P=GIF.pk;if(P&&P.to==='fa'&&g){if(FA.dbusy){toast('Your last line is still on its way. Choose the GIF again in a moment.');return;}gifClose(false);RGC.gfOut={id:g.id,w:g.w,h:g.h};faDrawerSend();return;}return f.apply(this,arguments);})(gifSend);
document.addEventListener('click',e=>{const el=e.target&&e.target.closest&&e.target.closest('[data-gif="open"][data-for="fa"]');if(!el)return;e.preventDefault();e.stopImmediatePropagation();gifOpen('fa');},true);
/* a line's menu in a diplomatic channel: reactions, pins, reports, blocks and deletions go to the relationship */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('#rgc-dock [data-rgc]');if(!el)return;let tab='';try{tab=rgcTab();}catch(err){}if(!/^fa-/.test(tab))return;
  const a=el.dataset.rgc,id=el.dataset.id||'',rid=tab.slice(3);
  if(!['react','report','block-ask','block','del-ask','del','fa-pin'].includes(a))return;
  const m=FA.chat.list.find(x=>x.id===id);e.preventDefault();e.stopImmediatePropagation();if(!m)return;
  const me=myId();
  if(a==='react'){RGC.menu='';const had=m.rv&&m.rv[me]||'',k=el.dataset.k,rv={...(m.rv||{})};if(had===k)delete rv[me];else rv[me]=k;m.rv=rv;rgcPaint();
    faCall({op:'faReact',rid,id,k}).then(()=>{if(had!==k)achPend('rx');},err=>{const r={...(m.rv||{})};if(had)r[me]=had;else delete r[me];m.rv=r;rgcPaint();toast(faErr(err));});}
  else if(a==='report'){RGC.menu='';rgcPaint();faReport(m,'fa:'+rid+':'+m.id,'chat');}
  else if(a==='block-ask'||a==='del-ask'){RGC.menu='';RGC.ask={k:a==='block-ask'?'block':'del',id};rgcPaint();const b=document.querySelector('#rgc-list .rgc-ask .btn');if(b)b.focus({preventScroll:true});}
  else if(a==='block'){RGC.ask=null;dmBlock(m.a,true);rgcPaint();rgcBadge();}
  else if(a==='del'){RGC.ask=null;rgcPaint();faCall({op:'faDel',rid,id}).then(()=>toast('The message was deleted.'),err=>toast(faErr(err)));}
  else if(a==='fa-pin'){RGC.menu='';rgcPaint();const on=el.dataset.on==='1';faCall({op:'faPin',rid,id,on}).then(()=>toast(on?'Pinned for both alliances.':'Unpinned.'),err=>toast(faErr(err)));}
},true);
/* open a relationship's channel in the drawer, at a line when given */
function faDrawerOpen(rid,line){
  if(!FA.rels.has(rid)||!faLive(FA.rels.get(rid))){FA.rid=rid;FA.rsub='chat';AL.tab='foreign';go('diplomacy');return;}
  RGC.goto=line||'';RGC.tab='fa-'+rid;rgcLS('edictum.rgc.tab',RGC.tab);RGC.menu='';RGC.ask=null;RGC.stick=!line;
  if(!RGC.open)rgcOpen(true,true);else rgcPaint();faChatSync();
  if(line)setTimeout(()=>{if(RGC.goto===line){RGC.goto='';const li=document.querySelector(`#rgc-list .rgc-l[data-id="${CSS.escape(line)}"]`);if(li)li.classList.remove('flash');}},2400);
}
/* listening starts with the alliances (alChatConnect runs on every snapshot of them), and the page keeps the channel and
   forum it shows (and only those) listened to */
alChatConnect=(f=>function(){const r=f.apply(this,arguments);try{faSync();}catch(e){}return r;})(alChatConnect);
render=(f=>function(){const r=f.apply(this,arguments);try{faChatSync();faForumSync();if(S.view==='diplomacy'&&AL.tab==='foreign'&&FA.rid&&FA.rsub==='chat')faLinesStick();}catch(e){}return r;})(render);
/* the office a leader gives: the Diplomatic Officer (functions/alliance-rules.js AL_OFFICES 'd') */
AL_OFFICE_DO.d='Speaks for the alliance abroad: asks for and answers diplomatic relations, keeps the shared channels and drafts joint communiques';

/* ── the achievements: what the server kept for the player (faCred: the pairs it signed for, those across the water,
   those as Diplomatic Officer, the communiques it signed, its forum posts), and the relationships of its alliances.
   A pair counts once, however often it is made again; days count only relationships still in force. ── */
const faCredOf=x=>x&&x.me&&FA.cred?FA.cred:null;
const faArr=(x,k)=>{const C=faCredOf(x);return C&&Array.isArray(C[k])?C[k].length:0;};
const faRegsMember=x=>x&&x.me?Math.max(0,...faMine().map(A=>Object.keys(A.doc.dp||{}).length)):0;
const faRegsRep=x=>x&&x.me?Math.max(0,...faMine().filter(A=>faRep(A)).map(A=>Object.keys(A.doc.dp||{}).length)):0;
const faLongest=x=>x&&x.me?Math.max(0,...faDrawerRels().map(R=>faDays(R))):0;
/* the posts count to 9 until they were written on 3 different days */
const faPen=x=>{const C=faCredOf(x),f=C&&C.f&&typeof C.f==='object'?C.f:null;if(!f)return 0;const n=Number(f.n)||0,days=Array.isArray(f.d)?f.d.length:0;return Math.min(n,days>=FA_RULES.ach.penDays?FA_RULES.ach.penPosts:FA_RULES.ach.penPosts-1);};
achDef('dip','fa-hand','b','A Hand Extended','Sign for your alliance when it establishes diplomatic relations: ask, or accept.',1,x=>faArr(x,'e'),{mp:1,fm:'bool'});
achDef('dip','fa-waters','s','Across the Waters','Establish diplomatic relations with an alliance of another region.',1,x=>faArr(x,'x'),{mp:1,fm:'bool'});
achDef('dip','fa-corps','s','The Diplomatic Corps','Sign for diplomatic relations as your alliance’s Diplomatic Officer.',1,x=>faArr(x,'o'),{mp:1,fm:'bool'});
achDef('dip','fa-beyond','s','Beyond Borders','Belong to an alliance that keeps diplomatic relations in 3 regions.',3,faRegsMember,{mp:1});
achDef('dip','fa-community','g','The International Community','Belong to an alliance that keeps diplomatic relations in 5 regions.',5,faRegsMember,{mp:1});
achDef('dip','fa-pax','s','Pax per Verba','Sign a joint communique that both alliances publish.',1,x=>faArr(x,'p'),{mp:1,fm:'bool'});
achDef('dip','fa-pen','s','The Pen Is Mightier','Write 10 substantial posts in diplomatic forums, on at least 3 different days.',FA_RULES.ach.penPosts,faPen,{mp:1});
achDef('dip','fa-negotiate','g','The Art of Negotiation','Sign for 5 different diplomatic relationships.',FA_RULES.ach.negotiate,x=>faArr(x,'e'),{mp:1});
achDef('dip','fa-30','b','A Friendship That Endures','Belong to an alliance whose diplomatic relations have lasted 30 days.',30,faLongest,{mp:1});
achDef('dip','fa-100','s','A Century of Friendship','Belong to an alliance whose diplomatic relations have lasted 100 days.',100,faLongest,{mp:1});
achDef('dip','fa-365','g','Old Friends Abroad','Belong to an alliance whose diplomatic relations have lasted a full year.',365,faLongest,{mp:1});
achDef('dip','fa-world10','s','The World Is Our Neighbour','Speak for an alliance that keeps diplomatic relations in 10 regions.',10,faRegsRep,{mp:1});
achDef('dip','fa-world15','g','The World at Our Table','Speak for an alliance that keeps diplomatic relations in 15 regions.',15,faRegsRep,{mp:1});
achDef('dip','fa-grand','g','The Grand Diplomat','Speak for an alliance that keeps diplomatic relations in 20 regions.',20,faRegsRep,{mp:1});

/* the interface in French */
for(const [k,v] of Object.entries({'Foreign Affairs':'Affaires étrangères','Diplomatic relations':'Relations diplomatiques','Directory':'Annuaire','Incoming':'Reçues','Outgoing':'Envoyées','Communiques':'Communiqués','Relations':'Relations',
  'Channel':'Canal','Forum':'Forum','Pinned':'Épinglés','About':'À propos','Diplomatic history':'Historique diplomatique','Private audit log':'Journal privé','Joint communiques':'Communiqués conjoints','Active relations':'Relations actives',
  'Available slots':'Places libres','Pending requests':'Demandes en attente','Oldest relation':'Plus ancienne relation','Unread messages':'Messages non lus','Recent activity':'Activité récente','Your partners':'Vos partenaires',
  'Request relations…':'Demander des relations…','Send the request':'Envoyer la demande','Accept':'Accepter','Decline':'Refuser','Withdraw':'Retirer','Open':'Ouvrir','Eligible only':'Éligibles seulement',
  'Diplomatic channel':'Canal diplomatique','Write to both alliances…':'Écrire aux deux alliances…','New topic':'Nouveau sujet','Post the topic':'Publier le sujet','Reply':'Répondre','Follow':'Suivre','Following':'Suivi',
  'Draft a communique':'Rédiger un communiqué','Submit for approval':'Soumettre pour approbation','Approve these words':'Approuver ce texte','Publish':'Publier','Reject':'Rejeter','Sever relations…':'Rompre les relations…','Sever relations':'Rompre les relations','Keep them':'Les garder',
  'Vacant':'Vacant','Diplomacy':'Diplomatie','Being drafted':'En rédaction','Published':'Publiés','Read the communique':'Lire le communiqué','Read the words':'Lire le texte','The Foreign Office':'Le Bureau des affaires étrangères'}))if(!(k in FR_UI))FR_UI[k]=v;
