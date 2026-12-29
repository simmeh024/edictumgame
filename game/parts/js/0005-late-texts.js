/* ───────── Story text after the first page (start-up ideas 1 and 2, 19 December 2026) ─────────
   The build (scripts/split-content.mjs; docs/game-source.md › Story text after the first page) keeps the edicts' text
   (about 1.1 MB of brotli) and the stories' letters out of what a page loads before play. The regions' and computer
   nations' texts still come first (texts.<hash>.js). This part loads the rest:
   - the edicts' text (group 'main', content.<hash>.js) as soon as the game runs;
   - a story's letters (groups 'ws' Willow Street, 'mc' Mission Control, 'xm' the Christmas letters, 'nu' Nobody United; story-<id>.<hash>.js)
     the first time one of its texts reaches the page.
   Until its file is in, each such text is a placeholder: U+2063, the text's number in eight zero-width digits, U+2063.
   It shows as nothing, and it survives being copied (into an edict made at start-up, a list, the page). When the file
   arrives, every placeholder is swapped for its text: in the places the build lists (__edictumRoots: the catalogues,
   what the start-up copies them into, and S), on the page, and in values held back from storage. Then the page is
   drawn again: at once if a text could not be put in its place, otherwise with whatever draws it next (lteDraw).
   Nothing with a placeholder is ever stored: a save of the nation that would carry one (flushRemote) and a value for
   localStorage or sessionStorage that holds one wait for the text. Text numbers change from build to build, so a stored
   placeholder could come back as another text. In a debug build (--no-minify) there are no placeholders and this part
   does nothing.
   Kept with function properties rather than top-level consts: storage calls reach it while the game is still being
   set up, before a const of this part would exist. */
function lteX(){return typeof __edictumLate==='object'&&__edictumLate?__edictumLate:null;}
function lteS(){return lteS.s||(lteS.s={ld:Object.create(null),bad:Object.create(null),held:new Map(),wait:[],after:[],obs:null,pill:null,said:false,
  rx:/\u2063([\u200B\u200C\u200D\u2060]{8})\u2063/g,audit:null});}
function lteId(d){let i=0;for(const c of d)i=i*4+'\u200B\u200C\u200D\u2060'.indexOf(c);return i;}
function lteGroup(i){const L=lteX();if(!L)return null;for(const g of L.g)if(i>=g[1]&&i<g[2])return g[0];return null;}
/* whether s holds a placeholder */
function lteOn(s){if(typeof s!=='string'||s.indexOf('\u2063')<0)return false;const rx=lteS().rx;rx.lastIndex=0;const r=rx.test(s);rx.lastIndex=0;return r;}
/* the groups whose text s still waits for */
function lteWants(s,out){out=out||new Set();if(!lteOn(s))return out;const L=lteX(),rx=lteS().rx;let m;rx.lastIndex=0;
  while((m=rx.exec(s))){const g=lteGroup(lteId(m[1]));if(g&&!L.done[g])out.add(g);}rx.lastIndex=0;return out;}
/* s with every placeholder whose text is in swapped for it; json: as the inside of a JSON string (a stored value) */
function lteFix(s,json){if(!lteOn(s))return s;const L=lteX();
  return s.replace(lteS().rx,(m,d)=>{const i=lteId(d),g=lteGroup(i);if(!g||!L.done[g])return m;const t=__edictumTexts[i];return typeof t!=='string'?m:json?JSON.stringify(t).slice(1,-1):t;});}
function lteReady(g){const L=lteX();return !L||!L.g.some(x=>x[0]===g)||!!L.done[g];}
/* f() once group g's texts are in: at once if they are (or nothing loads late), else when they arrive, before the page is
   drawn again. For start-up work that reads text rather than copies it (a test of it, a template filled from it): run on
   a placeholder it would give the wrong answer for good */
function lteAfter(g,f){if(lteReady(g)){f();return;}lteS().after.push([g,f]);}
/* load a group's file: once, again after a failure (3 s, 10 s, 30 s, then every minute) */
function lteLoad(g){
  const L=lteX(),st=lteS();if(!L||L.done[g]||!L.g.some(x=>x[0]===g))return Promise.resolve();if(st.ld[g])return st.ld[g];
  const url=window.__edictum&&window.__edictum.lateUrls&&window.__edictum.lateUrls[g];
  if(!url)return Promise.reject(new Error('no file for '+g));
  const p=new Promise((ok,no)=>{const s=document.createElement('script');s.src=url;s.async=true;
    s.onload=()=>{lteIn();if(L.done[g])ok();else no(new Error('empty'));};
    s.onerror=()=>{s.remove();no(new Error('failed'));};document.head.appendChild(s);});
  st.ld[g]=p;ltePill();
  p.then(()=>{delete st.bad[g];},()=>{const k=st.bad[g]=(st.bad[g]||0)+1;
      if(!st.said&&g==='main'){st.said=true;try{toast('Some of the game’s text has not downloaded yet. Trying again…');}catch(e){}}
      setTimeout(()=>{lteLoad(g).catch(()=>{});},[3e3,1e4,3e4][k-1]||6e4);})
    .finally(()=>{delete st.ld[g];ltePill();});
  return p;
}
/* a file has run (window.__edictum.lt): take its texts and swap them in */
function lteIn(){
  const L=lteX(),E=window.__edictum;if(!L||!E||!Array.isArray(E.lt))return;const got=[];
  for(const x of E.lt.splice(0)){if(!Array.isArray(x))continue;const [k,a,t]=x,g=L.g.find(y=>y[0]===k);
    if(!g||L.done[k]||g[1]!==a||!Array.isArray(t)||t.length!==g[2]-g[1])continue;
    for(let i=0;i<t.length;i++)__edictumTexts[a+i]=t[i];L.done[k]=1;got.push(k);}
  if(got.length)lteArrived(got);
}
function lteArrived(got){
  const st=lteS();
  try{ltePatch();}catch(e){}
  for(const a of st.after.slice())if(lteReady(a[0])){st.after.splice(st.after.indexOf(a),1);try{a[1]();}catch(e){console.error(e);}}
  try{lteDom();}catch(e){}
  for(const [key,h] of [...st.held]){const w=lteWants(h.v);if(w.size)continue;st.held.delete(key);try{h.st.setItem(h.k,h.v);}catch(e){}}
  try{if(S.nation||S.draft)lteDraw();}catch(e){}
  for(const f of st.wait.splice(0))try{f(got);}catch(e){}
  const L=lteX();if(L.g.every(x=>L.done[x[0]])&&st.obs){st.obs.disconnect();st.obs=null;}
  ltePill();
}
/* The page after its texts came in (22 Dec 2026). lteDom has put them in their places, so most pages already read right,
   and drawing the whole page again at that moment, right after its first drawing, was a third of a second on a PC of a
   returning player's start. It is drawn at once only where something is still unfinished: a text with markup in it, which
   lteDom leaves alone, or an edict that says its text is loading; and in another language, whose words are looked up by
   their English, so that a text put in place shows in English until it is drawn. The edicts that came since the player's
   last act join the desk only now (syncInbox waits for their text): they show at once, by the clock's own rule (tick):
   on the Nation page the menu, the bell and the notices are enough, any other page is drawn. What else the texts change (the
   computer nations' laws, worked out only now; a text shown in part) comes with the page's next drawing: the region's
   nations are about to draw it anyway, and if nothing has within LTE_OWE, it is drawn then, in an idle moment. */
const LTE_OWE=3000;
function lteDraw(){
  const b=document.body;
  if(b&&(b.innerHTML.indexOf('\u2063')>=0||document.querySelector('.lz-wait'))||uiLang()!=='en'){render();return;}
  if(S.nation){let ok=false;try{const now=Date.now(),v=syncInbox(S.nation,now);ok=v.inbox.length===S.lastCount||navSoft(v,now);}catch(e){}if(!ok){render();return;}}
  const n0=QUIET.renders;
  setTimeout(()=>{const f=()=>scrollQuiet(()=>{if(QUIET.renders===n0&&(S.nation||S.draft))quietRender();});
    if(window.requestIdleCallback)requestIdleCallback(f,{timeout:2000});else f();},LTE_OWE);
}
/* swap placeholders for their texts in everything the build lists (__edictumRoots), as a walk over arrays, plain
   objects, Maps and Sets; with an audit build's names (LATE_AUDIT=1), how many each held */
function ltePatch(){
  const roots=typeof __edictumRoots==='function'?__edictumRoots():[],names=typeof __edictumRootNames==='function'?__edictumRootNames():null;
  const seen=new Set(),count={};
  roots.forEach((r,i)=>{const n=ltePatchObj(r,seen);if(n&&names)count[names[i]]=n;});
  if(names){lteS().audit=count;try{console.info('late texts: swapped in',JSON.stringify(count));}catch(e){}}
}
function ltePatchObj(root,seen){
  seen=seen||new Set();let n=0;const stack=[];
  const take=v=>{if(v&&typeof v==='object'&&!seen.has(v)){seen.add(v);stack.push(v);}};
  const fix=v=>{if(typeof v!=='string'||v.indexOf('\u2063')<0)return v;const f=lteFix(v);if(f!==v)n++;return f;};
  take(root);
  while(stack.length){const o=stack.pop();
    if(Array.isArray(o)){for(let i=0;i<o.length;i++){const v=o[i];if(typeof v==='string'){const f=fix(v);if(f!==v)try{o[i]=f;}catch(e){}}else take(v);}continue;}
    if(o instanceof Map){for(const [k,v] of [...o]){const k2=fix(k),v2=typeof v==='string'?fix(v):(take(v),v);
      if(k2!==k){o.delete(k);o.set(k2,v2);}else if(v2!==v)o.set(k,v2);take(k);}continue;}
    if(o instanceof Set){for(const v of [...o]){const f=fix(v);if(f!==v){o.delete(v);o.add(f);}else take(v);}continue;}
    const p=Object.getPrototypeOf(o);if(p!==Object.prototype&&p!==null)continue;
    for(const k of Object.keys(o)){const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!('value' in d))continue;const v=d.value;
      if(typeof v==='string'){const f=fix(v);if(f!==v)try{o[k]=f;}catch(e){}}else take(v);}
  }
  return n;
}
/* the page: text and attributes. A text with markup is left to the next drawing of the page (render). */
function lteDom(){
  const b=document.body;if(!b)return;
  const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  for(let x=w.currentNode;x;x=w.nextNode()){
    if(x.nodeType===3){if(x.data.indexOf('\u2063')>=0){const f=lteFix(x.data);if(f!==x.data&&!/<|&[a-z#]/i.test(f))x.data=f;}}
    else if(x.attributes)for(const a of [...x.attributes])if(a.value.indexOf('\u2063')>=0){const f=lteFix(a.value);if(f!==a.value)a.value=f;}
  }
  if(document.title.indexOf('\u2063')>=0)document.title=lteFix(document.title);
}
/* a save of the nation that would carry a placeholder waits for its text (flushRemote), then goes */
function lteHold(n){
  if(!lteX()||!n)return false;let s;try{s=JSON.stringify(n);}catch(e){return false;}
  if(!lteOn(s))return false;ltePatchObj(n);try{s=JSON.stringify(n);}catch(e){return false;}
  const need=lteWants(s);if(!need.size)return false;
  for(const g of need)lteLoad(g).catch(()=>{});
  const st=lteS();if(!st.wait.includes(lteSaveAgain))st.wait.push(lteSaveAgain);return true;
}
function lteSaveAgain(){try{if(S.nation){ltePatchObj(S.nation);queueRemote(true);}}catch(e){}}
/* a story's text reaching the page loads its file (and the edicts' text, should it still be missing) */
function lteWatch(){
  const st=lteS(),L=lteX();if(!L||st.obs||typeof MutationObserver!=='function'||!document.documentElement)return;
  const look=s=>{if(!s||s.indexOf('\u2063')<0||!lteOn(s))return;const w=lteWants(s);if(w.size){for(const g of w)lteLoad(g).catch(()=>{});ltePill();}else lteHeal();};
  st.obs=new MutationObserver(rs=>{for(const r of rs){if(r.type==='characterData')look(r.target.data);else for(const x of r.addedNodes)look(x.nodeType===3?x.data:x.textContent);}});
  st.obs.observe(document.documentElement,{childList:true,subtree:true,characterData:true});
}
/* a placeholder whose text is in reached the page all the same: it came from somewhere the walk had not reached, or
   later (a kept copy, as the computer nations' laws in IndexedDB are: npcKeptTake). Walk again and draw again, at most
   once a second and 20 times a page, so a copy no walk reaches cannot keep the page busy. */
function lteHeal(){
  const st=lteS();if(st.heal||(st.heals|0)>=20)return;
  st.heal=setTimeout(()=>{st.heal=0;st.heals=(st.heals|0)+1;const b=document.body;
    /* an audit build (LATE_AUDIT=1) says which text came from a place the build does not list */
    if(typeof __edictumRootNames==='function')try{const m=b.textContent.match(/\u2063[\u200B\u200C\u200D\u2060]{8}\u2063/);if(m)console.warn('late texts: healed on the page',JSON.stringify(lteFix(m[0]).slice(0,90)));}catch(e){}
    try{ltePatch();}catch(e){}try{lteDom();}catch(e){}
    /* the text is put in place on the page, so nothing is drawn again (a field being typed in keeps its focus); only a
       text the page could not take in place, one with markup in it, has the page drawn again */
    try{if(b&&lteOn(b.innerHTML)&&!lteWants(b.innerHTML).size&&(S.nation||S.draft))render();}catch(e){}},Math.max(0,(st.healAt||0)+1000-performance.now()));
  st.healAt=performance.now()+1000;
}
/* while a file the page is waiting for is on its way, a small note says so */
/* the note shows while the page holds a placeholder whose file is not in: between tries as well as during one */
function ltePill(){
  const st=lteS(),b=document.body,want=b&&lteX()?[...lteWants(b.textContent)]:[];
  const busy=want.some(g=>st.ld[g]),say=busy||!want.length?'Loading text…':'Text not downloaded yet · trying again…';
  if(want.length&&!st.pill){const p=document.createElement('div');p.className='lt-pill';p.setAttribute('role','status');p.setAttribute('aria-live','polite');b.appendChild(p);st.pill=p;}
  if(want.length&&st.pill.dataset.say!==say){st.pill.dataset.say=say;st.pill.innerHTML='<span class="lz-dot" aria-hidden="true"></span> '+say;st.pill.classList.toggle('lt-bad',!busy);}
  else if(!want.length&&st.pill){st.pill.remove();st.pill=null;}
}
/* an open edict whose text is not in yet says so, rather than offering motions with nothing written on them */
issueView=(f=>function(v){
  const is=ISSUE_BY_ID[S.openIssue];
  if(is&&(lteOn(is.q)||lteOn(is.t)||(is.o||[]).some(o=>o&&lteOn(o.t)))&&lteX()){
    const g=[...lteWants([is.q,is.t].concat((is.o||[]).map(o=>o&&o.t)).join(' '))][0];
    if(g){lteLoad(g).catch(()=>{});
      const bad=lteS().bad[g]&&!lteS().ld[g];
      return `<div class="edict-top"><button class="back" data-act="close-issue">← All edicts</button></div>
      <article class="paper edict">${bad?`<div class="lz-wait lz-bad" role="alert"><p>This edict’s text could not be loaded. Check the connection and try again.</p><button type="button" class="btn small" data-act="lt-retry" data-lt="${esc(g)}">Try again</button></div>`:'<div class="lz-wait" role="status" aria-live="polite"><span class="lz-dot" aria-hidden="true"></span> Loading the edict’s text…</div>'}</article>`;}
  }
  return f.apply(this,arguments);
})(issueView);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="lt-retry"]');if(!el)return;const g=el.dataset.lt||'';
  delete lteS().bad[g];lteLoad(g).catch(()=>{});try{render();}catch(e2){}});
/* localStorage and sessionStorage: a value with a placeholder is stored once its text is in (lteArrived), with the text */
(function(){
  const P=typeof Storage==='function'&&Storage.prototype;if(!P||P.setItem.lt)return;
  const set0=P.setItem,rm0=P.removeItem,key=(st,k)=>{let ss=null;try{ss=window.sessionStorage;}catch(e){}return (st===ss?'s:':'l:')+k;};
  P.setItem=function(k,v){
    const s=String(v);
    if(s.indexOf('\u2063')>=0&&lteX()&&lteOn(s)){const f=lteFix(s,/^\s*[[{"]/.test(s)),need=lteWants(f);
      if(need.size){lteS().held.set(key(this,k),{st:this,k,v:f});for(const g of need)lteLoad(g).catch(()=>{});return;}
      lteS().held.delete(key(this,k));return set0.call(this,k,f);}
    if(lteS.s&&lteS.s.held.size)lteS.s.held.delete(key(this,k));
    return set0.call(this,k,v);
  };
  P.setItem.lt=1;
  P.removeItem=function(k){if(lteS.s&&lteS.s.held.size)lteS.s.held.delete(key(this,k));return rm0.call(this,k);};
})();
/* an audit build (LATE_AUDIT=1) lists every top-level binding: a test compares them with the text in before start-up */
if(typeof __edictumRootNames==='function')window.__edictumAudit=()=>({names:__edictumRootNames(),roots:__edictumRoots()});
if(lteX()){
  if(window.__edictum){window.__edictum.ltIn=lteIn;
    /* every text file, for a test that reads text straight from the game (EDICTUM_PROBE) */
    window.__edictum.lateAll=()=>Promise.all(lteX().g.map(x=>lteLoad(x[0])));}
  lteIn();lteWatch();lteLoad('main').catch(()=>{});
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.late=()=>({L:lteX(),st:lteS(),lteOn,lteFix,lteWants,lteLoad,lteReady,lteHold,ltePatchObj});}catch(e){}
