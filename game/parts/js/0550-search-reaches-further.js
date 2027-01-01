/* ───────── search reaches further (UX polish, 2026-11-12) ─────────
   Beside pages, settings, nations and cities, search finds the edicts waiting on the desk, buildings (shown in a city's
   Build tab, or in How to play when no city can build one yet), achievements (a secret one only once earned), the
   sections of How to play, a few things to do, and the list of keys. Each kind is capped, so a short word does not
   bury the pages under two hundred achievements. */
const QJ_DO=[
  {v:'do:city',l:'Found a city',words:'new city settle town',view:'cities',target:'#cx-new',setup:()=>{S.cxSel='new';S.cityOpen=null;S.cxTab='b';}},
  {v:'do:claim',l:'Claim land',words:'land credits hex hexes expand grow territory border',view:'map',target:'[data-map="main"]'},
  {v:'do:letter',l:'Write a letter',words:'message mail letter write diplomacy',view:'messages',target:'#dm-to',setup:()=>{dmSetPeer(null);S.dmPk=false;}},
  {v:'do:post',l:'Post on the Community Board',words:'board forum post message region',view:'community',target:'#rmb-text'},
  {v:'do:away',l:'Go on holiday',words:'holiday away vacation pause break',view:'settings',target:'#away-box'},
  {v:'do:invite',l:'Invite a friend',words:'recruit invite friend referral link share qr card',view:'region',target:'#rc-panel'},
  {v:'do:acct',l:'Keep your nation on every device',words:'sign in account google discord email login save device',view:'settings',target:'#set-acct'},
  {v:'do:keys',l:'Keyboard keys',words:'keys keyboard shortcuts hotkeys',fn:()=>keysOpen()}
];
/* the guide's titles, once its file is in (search opening fetches it, then lists again) */
function qjHelpSecs(){return helpReady(navQjList)?helpSecList():[];}
const qjMoreBase=navQjItems;
navQjItems=function(query){
  const out=qjMoreBase(query),q=query.trim(),n=S.nation;if(n)helpReady(navQjList);if(!q||!n)return out;
  let i=out.reduce((m,x)=>Math.max(m,x.i||0),0)+1000;
  const take=(list,max)=>{list.sort((a,b)=>a.s-b.s);for(const x of list.slice(0,max))out.push({...x,i:i++});};
  const of=(v,l,g,words)=>{const s=uxScore(q,l,words);return s>=0?{v,l,g,s}:null;};
  take(QJ_DO.map(x=>of(x.v,x.l,'Things to do',x.words)).filter(Boolean),4);
  try{const v=syncInbox(n,Date.now());take(v.inbox.map(x=>of('edict:'+x.id+'|'+x.at,fill(ISSUE_BY_ID[x.id].t,n,x),'Edicts on your desk','edict '+(edictTopic(ISSUE_BY_ID[x.id])[1]||''))).filter(Boolean),5);}catch(e){}
  if(q.length>=2){
    take(Object.entries(BUILDINGS).filter(([,B])=>B&&B.n).map(([k,B])=>of('bld:'+k,B.n,'Buildings',q.length>=4?B.d:'')).filter(Boolean),6);
    take(qjHelpSecs().map(([k,t])=>of('help:'+k,t,'How to play','help guide rules')).filter(Boolean),5);
    const got=n.ach||{};take(ACH.filter(a=>achOn(a)&&(!a.sec&&!a.old||got[a.id])).map(a=>of('ach:'+a.id,a.n,'Achievements',q.length>=4?a.d:'')).filter(Boolean),6);
  }
  const seen=new Set();return out.sort((a,b)=>a.s-b.s||a.i-b.i).filter(x=>!seen.has(x.v)&&seen.add(x.v)).slice(0,60);
};
function qjBuilding(k){
  const n=S.nation,mine=cityState(territory()).all.filter(c=>c.fid===myId()&&c.active).sort((a,b)=>(b.cap?1:0)-(a.cap?1:0));
  const ct=mine.find(c=>BLD_CATS.some(([cat])=>bldCatKeys(cat,n,c).includes(k)));
  if(!ct){uxOpen('help',null,'#hh-cities');return;}
  uxOpen('cities',()=>{S.cxSel=ct.id;S.cityOpen=ct.id;S.cxCat='all';S.cxAfford=false;S.cityMsg='';},'#bk-'+k);
}
const qjMoreGoBase=navQjGo;
navQjGo=function(v){
  const m=/^(edict|bld|ach|help|do):(.+)$/.exec(v||'');if(!m)return qjMoreGoBase(v);
  navQjClose(false);const [,kind,id]=m;
  if(kind==='edict'){const [eid,at]=id.split('|');go('issues');edictOpen(eid,at);return;}
  if(kind==='bld'){qjBuilding(id);return;}
  if(kind==='ach'){uxOpen('achievements',()=>{S.achFor=null;S.achCat='all';S.achF='all';},'#ach-'+id);return;}
  if(kind==='help'){uxOpen('help',null,'#hh-'+id);return;}
  const x=QJ_DO.find(x=>x.v===v);if(!x)return;if(x.fn){x.fn();return;}uxOpen(x.view,x.setup,x.target);
};

/* ───────── Statistics: sixteen tabs in five groups (UX polish, 2026-11-12) ─────────
   The groups make the first row; the open group's tabs the second (a group of one has none). Every tab button stays
   in the page, hidden outside its group, so a link to any tab still works. The tab last opened on your own figures
   is where the page opens next time, on this device. */
const ST_GROUPS=[['sum','Summary',['overview','factbook','timeline','trends']],['ppl','People',['people','population','migration','society','culture']],['eco','Economy',['economy','budget','forecast']],['state','State',['government','military','environment']],['bureau','The Bureau ★',['bureau']]];
const STG={last:{}},ST_KEY='edictum.statsTab';
function stGroups(){
  const have=new Map(STAT_TABS.map(t=>[t[0],t])),used=new Set();
  const gs=ST_GROUPS.map(([k,l,ks])=>({k,l,tabs:ks.filter(x=>have.has(x)).map(x=>(used.add(x),have.get(x)))})).filter(g=>g.tabs.length);
  const rest=STAT_TABS.filter(t=>!used.has(t[0]));if(rest.length)gs.push({k:'more',l:'More',tabs:rest});
  return gs;
}
function stTabLast(){let k='';try{k=localStorage.getItem(ST_KEY)||'';}catch(e){}return STAT_TABS.some(t=>t[0]===k)?k:'overview';}
function stTabKeep(k){const g=stGroups().find(g=>g.tabs.some(t=>t[0]===k));if(g)STG.last[g.k]=k;if(S.statsFor&&S.statsFor!==myId())return;try{localStorage.setItem(ST_KEY,k);}catch(e){}}
function stTabsHTML(tab,cls){
  const gs=stGroups(),cur=gs.find(g=>g.tabs.some(t=>t[0]===tab))||gs[0],dot='<span class="cls-dot" aria-hidden="true"></span><span class="cz-sr"> (classified)</span>';
  return `<div class="stabs st-groups" role="tablist" aria-label="Statistics">${gs.map(g=>`<button role="tab" class="stab${g===cur?' on':''}" aria-selected="${g===cur}" data-act="st-grp" data-g="${g.k}">${esc(g.l)}${g.tabs.some(t=>cls(t[0]))?dot:''}</button>`).join('')}</div>
    <div class="stabs st-tabs${cur.tabs.length<2?' st-one':''}" role="tablist" aria-label="${esc(cur.l)}">${gs.map(g=>g.tabs.map(([k,l])=>`<button role="tab" class="stab${k===tab?' on':''}" aria-selected="${k===tab}" data-act="st-tab" data-k="${k}"${g===cur?'':' hidden'}>${l}${cls(k)?dot:''}</button>`).join('')).join('')}</div>`;
}

/* ───────── the phone's All pages sheet (UX polish, 2026-11-12) ─────────
   On top: a box that opens search (search itself lives in its own dialog, so typing never fights a redraw of the
   sheet), and the three pages opened last on this device (one row of the sheet), the open page left out. */
const NAV_REC_KEY='edictum.navRecent';let navRecAt='';
function navRecent(){try{const a=JSON.parse(localStorage.getItem(NAV_REC_KEY)||'[]');return Array.isArray(a)?a.filter(v=>typeof v==='string'&&v.length<24).slice(0,8):[];}catch(e){return [];}}
function navRecNote(){
  if(!S.nation||OBS)return;const v=navCur();if(!v||v===navRecAt)return;navRecAt=v;
  if(!navShown().some(g=>g.items.some(x=>x[0]===v)))return;
  const a=[v].concat(navRecent().filter(x=>x!==v)).slice(0,8);try{localStorage.setItem(NAV_REC_KEY,JSON.stringify(a));}catch(e){}
}
function navSheetTop(b,cur){
  const lab={};for(const g of navShown())for(const [v,l] of g.items)lab[v]=l;
  const rec=navRecent().filter(v=>v!==cur&&lab[v]).slice(0,3);
  return `<button type="button" class="more-search" data-act="more-search">${NAV_SVG('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',18)}<span>Search pages, cities, nations…</span></button>${
    rec.length?`<section class="more-grp more-rec" aria-labelledby="mh-rec"><h3 class="more-gh" id="mh-rec">Opened lately</h3><div class="more-g">${rec.map(v=>navBtn(v,lab[v],b,cur,'more-b','mr-')).join('')}</div></section>`:''}`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="more-search"]');if(!el)return;navMore(false);navQjOpen();});

/* ───────── tab rows that scroll sideways (UX polish, 2026-11-12) ─────────
   A row of tabs too wide for the screen scrolls; the edge where more tabs wait now fades (on either side), and after
   a redraw the open tab is scrolled into view instead of the row starting over at its first tab. */
const SX_SEL='[role="tablist"],.cx-list';
function sxMark(el){const m=el.scrollWidth-el.clientWidth;el.classList.toggle('sx-l',m>2&&el.scrollLeft>2);el.classList.toggle('sx-r',m>2&&el.scrollLeft<m-2);}
function sxAll(){
  for(const el of document.querySelectorAll(SX_SEL)){
    if(el.scrollWidth-el.clientWidth<=2){el.classList.remove('sx-l','sx-r');continue;}
    if(!el.dataset.sx){el.dataset.sx='1';const on=el.querySelector('[aria-selected="true"]:not([hidden]),[aria-current="page"],[aria-current="true"],.on:not([hidden])');
      if(on){const r=el.getBoundingClientRect(),o=on.getBoundingClientRect();if(o.left<r.left+8)el.scrollLeft+=o.left-r.left-28;else if(o.right>r.right-8)el.scrollLeft+=o.right-r.right+28;}}
    sxMark(el);
  }
}
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.matches&&t.matches(SX_SEL))sxMark(t);},{capture:true,passive:true});
window.addEventListener('resize',()=>{try{sxAll();}catch(e){}},{passive:true});

/* ───────── page introductions fold once known (UX polish, 2026-11-12) ─────────
   The paragraph under a page's title explains the page. Once a page has been opened on five visits at least an hour
   apart (on this device), its introduction folds to one line with "More" after it. "More" opens it again and keeps
   it open for that page; "Less" folds it back. */
const VH_KEY='edictum.vhSeen',VH_GAP=3600e3,VH_AFTER=5;let vhAt='';
function vhData(){try{const d=JSON.parse(localStorage.getItem(VH_KEY)||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{};}catch(e){return {};}}
function vhSave(d){try{localStorage.setItem(VH_KEY,JSON.stringify(d));}catch(e){}}
function vhNote(){
  if(!S.nation||OBS)return;const k=S.view;if(!k||k===vhAt)return;vhAt=k;
  const d=vhData(),x=d[k]&&typeof d[k]==='object'?d[k]:{n:0,t:0},now=Date.now();
  if(now-(+x.t||0)<VH_GAP)return;x.n=Math.min(99,(+x.n||0)+1);x.t=now;d[k]=x;vhSave(d);
}
function vhApply(){
  const h=document.querySelector('#main header.vh');if(!h)return;
  const x=vhData()[S.view],p=h.querySelector('h1~p:not(.eyebrow)');if(!p||!x||!(x.n>=VH_AFTER))return;
  const folded=!x.o;h.classList.toggle('vh-fold',folded);
  const long=h.querySelectorAll('h1~p:not(.eyebrow)').length>1||(folded?p.scrollHeight>p.clientHeight+2:true);
  if(!long){h.classList.remove('vh-fold');return;}
  if(!h.querySelector('.vh-more')){const b=document.createElement('button');b.type='button';b.className='linkish small vh-more';b.dataset.act='vh-more';b.setAttribute('aria-expanded',String(!folded));b.textContent=folded?'More':'Less';p.after(b);}
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="vh-more"]');if(!el)return;
  const d=vhData(),x=d[S.view];if(!x)return;x.o=x.o?0:1;d[S.view]=x;vhSave(d);el.remove();vhApply();const b=document.querySelector('#main .vh-more');if(b)b.focus({preventScroll:true});});

/* ───────── one picker for a new letter (UX polish, 2026-11-12) ─────────
   "New letter to" is one box. Type a name, or open it to see the nations written to lately, then the player nations
   (those online first) and the computer-run ones, each with its flag. ↑ ↓ and Enter choose, Esc closes. Its state is
   in S (dmQ the text, dmPk open, dmPkI the highlighted row), so a redraw leaves it as it was. An empty thread pane
   suggests a few nations to write to. */
function dmOthers(){return allNations().filter(y=>!y.me).sort((a,b)=>(a.npc?1:0)-(b.npc?1:0)||a.n.name.localeCompare(b.n.name));}
function dmLastTimes(now){const last={};for(const [peer,a] of dmThreads(now))last[peer]=a.reduce((m,x)=>Math.max(m,x.t||0),0);return last;}
/* nations of other regions, by the first letters of their name (summaries/, public): asked for once the typing pauses, from
   two letters on, as typed and in the usual capitals. An answer is kept for ten minutes, and a longer word than one whose
   answer was whole is answered from it, without asking again */
const XNS={memo:new Map(),t:0,busy:'',err:false,max:10};
const xnMay=()=>S.mode==='world'&&!!S.db&&!OBS;
function xnWords(q){const l=q.toLowerCase();return [...new Set([q,l,q.charAt(0).toUpperCase()+q.slice(1),l.replace(/(^|[\s’'-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()),q.toUpperCase()])];}
function xnKnown(q){const k=q.trim().toLowerCase();
  for(let i=k.length;i>=2;i--){const m=XNS.memo.get(k.slice(0,i));if(m&&Date.now()-m.at<6e5&&(i===k.length||m.all))return m.L.filter(x=>x.n.name.toLowerCase().startsWith(k));}return null;}
function xnFetch(q){
  const k=q.toLowerCase();if(!xnMay()||xnKnown(q)||XNS.busy===k)return;XNS.busy=k;XNS.err=false;dmPickPaint();
  return Promise.all(xnWords(q).map(w=>S.db.collection('summaries').where('name','>=',w).where('name','<=',w+'\uf8ff').orderBy('name').limit(XNS.max).get())).then(A=>{
    const m=new Map();for(const qs of A)for(const d of qs.docs){const v=d.data()||{};if(!v.name||d.id===myId()||S.mod&&S.mod[d.id]&&S.mod[d.id].hidden)continue;m.set(d.id,xnKeep(d.id,v));}
    if(XNS.memo.size>60)XNS.memo.clear();XNS.memo.set(k,{at:Date.now(),all:A.every(qs=>qs.docs.length<XNS.max),L:[...m.values()].sort((a,b)=>a.n.name.localeCompare(b.n.name))});
  }).catch(()=>{if(XNS.busy===k)XNS.err=true;}).then(()=>{if(XNS.busy===k)XNS.busy='';dmPickPaint();});
}
function xnAsk(){clearTimeout(XNS.t);const q=(S.dmQ||'').trim();XNS.err=false;if(q.length<2||q.length>60||!xnMay()||xnKnown(q))return;XNS.t=setTimeout(()=>xnFetch(q),350);}
/* the far ones this player writes with, or has just found */
function dmFarList(){const me=myId();return [...XN.values()].filter(x=>x.far&&x.id!==me&&!findNation(x.id)&&!dmBlocked(x.id)).sort((a,b)=>a.n.name.localeCompare(b.n.name));}
function dmPickList(){
  const now=Date.now(),q=(S.dmQ||'').trim().toLowerCase(),last=dmLastTimes(now),ok=dmOthers().filter(y=>!dmBlocked(y.id)).concat(dmFarList().filter(y=>last[y.id]));
  if(q){const sc=y=>{const L=y.n.name.toLowerCase();return L.startsWith(q)?0:L.split(/\s+/).some(w=>w.startsWith(q))?1:L.includes(q)?2:-1;};
    return ok.map(y=>({y,s:sc(y)})).filter(o=>o.s>=0).sort((a,b)=>a.s-b.s||(last[b.y.id]||0)-(last[a.y.id]||0)||a.y.n.name.localeCompare(b.y.n.name)).slice(0,40).map(o=>({y:o.y,g:o.y.far?'In every region':''})).sort((a,b)=>(a.g?1:0)-(b.g?1:0)).concat((q.length>1&&xnKnown(q)||[]).filter(y=>!last[y.id]&&!findNation(y.id)&&!dmBlocked(y.id)).slice(0,25).map(y=>({y,g:'In every region'})));}
  const rec=ok.filter(y=>last[y.id]).sort((a,b)=>last[b.id]-last[a.id]).slice(0,5),rs=new Set(rec.map(y=>y.id));
  const rest=ok.filter(y=>!rs.has(y.id)).sort((a,b)=>(a.npc?1:0)-(b.npc?1:0)||(onlSeen(b,now)?1:0)-(onlSeen(a,now)?1:0)||a.n.name.localeCompare(b.n.name));
  return rec.map(y=>({y,g:'Written to lately'})).concat(rest.map(y=>({y,g:y.npc?'Computer-run nations':'Player nations'})));
}
function dmPickRows(){
  const now=Date.now(),L=dmPickList(),last=dmLastTimes(now);S.dmPkI=Math.max(0,Math.min(S.dmPkI||0,L.length-1));let g='',rows='';
  L.forEach((o,i)=>{const y=o.y;if(o.g&&o.g!==g){g=o.g;rows+=`<li class="dm-pk-h" role="presentation">${esc(g)}</li>`;}
    const meta=y.npc?'Computer-run':isStaff(y.id)?'Edictum staff':y.far?esc(xnRegName(y.id)):last[y.id]?'Last letter '+rel(last[y.id]):'';
    rows+=`<li class="dm-pk-o${i===S.dmPkI?' on':''}" role="option" id="dmpk-${i}" data-act="dm-pk" data-id="${esc(y.id)}" aria-selected="${i===S.dmPkI}"><span class="mflag">${y.far?dmFace(y.id):flagSVG(y.n.flag,'')}</span><span class="dm-pk-n">${esc(y.n.name)}</span>${meta?`<span class="dm-pk-m">${meta}</span>`:''}${y.far?'':onlDot(y,now)}</li>`;});
  /* what the other regions still hold: how to ask, that it is being asked, or that it could not be */
  const q=(S.dmQ||'').trim(),far=!xnMay()?'':XNS.err?'The other regions could not be searched just now.':q.length<2?'Type two letters or more to find a nation in any region.':xnKnown(q)?'':'Searching every region…';
  return {L,far,rows:(rows||(far&&q.length>1?'':'<li class="dm-pk-none" role="presentation">No nation has that name.</li>'))+(far?`<li class="dm-pk-none" role="presentation">${far}</li>`:'')};
}
const dmPickSay=r=>r.L.length?r.L.length+(r.L.length===1?' nation':' nations'):r.far||'No nation has that name';
function dmPickHTML(){
  const open=!!S.dmPk,r=open?dmPickRows():null;
  return `<div class="dm-pk"><label class="lbl" for="dm-to">New letter to</label><input type="text" class="input dm-to" id="dm-to" role="combobox" aria-autocomplete="list" aria-expanded="${open}" aria-controls="dm-pk-l"${open&&r.L.length?` aria-activedescendant="dmpk-${S.dmPkI}"`:''} placeholder="Type a nation’s name…" autocomplete="off" spellcheck="false" value="${esc(S.dmQ||'')}">${open?`<ul class="dm-pk-l" id="dm-pk-l" role="listbox" aria-label="Nations to write to">${r.rows}</ul>`:''}<span class="cz-sr" role="status" aria-live="polite" id="dm-pk-st">${open?(dmPickSay(r)):''}</span></div>`;
}
function dmPickPaint(){
  const box=document.querySelector('.dm-pk'),inp=box&&box.querySelector('#dm-to');if(!inp)return;let ul=box.querySelector('#dm-pk-l');const st=box.querySelector('#dm-pk-st');
  if(!S.dmPk){if(ul)ul.remove();inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');if(st)st.textContent='';return;}
  const r=dmPickRows(),{L,rows}=r;
  if(!ul){ul=document.createElement('ul');ul.className='dm-pk-l';ul.id='dm-pk-l';ul.setAttribute('role','listbox');ul.setAttribute('aria-label','Nations to write to');inp.after(ul);}
  ul.innerHTML=rows;inp.setAttribute('aria-expanded','true');if(L.length)inp.setAttribute('aria-activedescendant','dmpk-'+S.dmPkI);else inp.removeAttribute('aria-activedescendant');
  if(st)st.textContent=dmPickSay(r);
  const a=ul.querySelector('.dm-pk-o.on');if(a&&a.scrollIntoView)a.scrollIntoView({block:'nearest'});
}
function dmPickGo(id){
  if(!id||!dmFind(id))return;S.dmQ='';S.dmPk=false;S.dmPkI=0;
  if(S.view!=='messages'){S.msgPeer=null;go('messages');}
  dmSetPeer(id);render();if(S.msgPeer&&markThreadRead(S.msgPeer))render();const ta=document.getElementById('dm-text');if(ta)ta.focus();
}
document.addEventListener('focusin',e=>{if(e.target.id!=='dm-to'||S.dmPk)return;S.dmPk=true;S.dmPkI=0;dmPickPaint();try{onlRefresh();}catch(x){}});
document.addEventListener('input',e=>{if(e.target.id!=='dm-to')return;S.dmQ=e.target.value;S.dmPk=true;S.dmPkI=0;xnAsk();dmPickPaint();});
document.addEventListener('keydown',e=>{
  if(e.target.id!=='dm-to')return;const n=document.querySelectorAll('#dm-pk-l .dm-pk-o').length;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!S.dmPk){S.dmPk=true;S.dmPkI=0;}else if(n)S.dmPkI=(S.dmPkI+(e.key==='ArrowDown'?1:-1)+n)%n;dmPickPaint();return;}
  if(e.key==='Enter'){e.preventDefault();const o=document.getElementById('dmpk-'+S.dmPkI);if(S.dmPk&&o)dmPickGo(o.dataset.id);return;}
  if(e.key==='Escape'&&S.dmPk){e.preventDefault();e.stopPropagation();S.dmPk=false;dmPickPaint();return;}
  if(e.key==='Tab'&&S.dmPk){S.dmPk=false;dmPickPaint();}
});
document.addEventListener('mousedown',e=>{if(e.target.closest&&e.target.closest('.dm-pk-l'))e.preventDefault();});
document.addEventListener('focusout',e=>{if(e.target.id!=='dm-to')return;setTimeout(()=>{const a=document.activeElement;if(S.dmPk&&!(a&&a.closest&&a.closest('.dm-pk'))){S.dmPk=false;dmPickPaint();}},120);});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="dm-pk"]');if(!el)return;dmPickGo(el.dataset.id);});
function dmSuggestHTML(others){
  if(OBS)return '';const now=Date.now(),last=dmLastTimes(now);
  const pl=others.filter(y=>!y.npc&&!y.far&&!dmBlocked(y.id)&&!last[y.id]).sort((a,b)=>(onlSeen(b,now)?1:0)-(onlSeen(a,now)?1:0)||(b.n.updatedAt||0)-(a.n.updatedAt||0)).slice(0,3);
  const L=pl.concat(others.filter(y=>y.npc&&!last[y.id]).slice(0,Math.max(1,4-pl.length))).slice(0,4);if(!L.length)return '';
  return `<div class="dm-sug"><p class="lbl-h">Nations you could write to</p><ul>${L.map(y=>`<li><button type="button" class="dm-sug-b" data-act="dm-pk" data-id="${esc(y.id)}"><span class="mflag">${flagSVG(y.n.flag,'')}</span><span class="dm-sug-t"><b>${esc(y.n.name)}</b><span>${y.npc?'Computer-run: answers within minutes':onlSeen(y,now)?'Online now':'Player nation'}</span></span></button></li>`).join('')}</ul></div>`;
}

/* after every redraw: the pages opened lately, the visits that fold an introduction, tab rows and introductions */
render=(f=>function(){const r=f.apply(this,arguments);try{navRecNote();vhNote();sxAll();vhApply();edKeysPaint();}catch(e){}return r;})(render);
function pgBasicCurrency(n,c,e){return `<section class="cu-yours paper"><div class="cu-yours-art">${cuNoteSVG(n,c,{cls:'cu-note-md'})}</div><div class="cu-yours-b"><p class="eyebrow">Your currency</p><h2 class="h2">The ${esc(c.nm)} <span class="cu-code">${esc(c.cd)}</span></h2>${e?`<p class="cu-big">1 ${esc(c.cd)} = ${esc(cuFig(e.v,c.nf))} <span class="cu-unit">${esc(cuUnit())}s</span></p>`:'<p>Your first official exchange rate arrives with the next daily publication.</p>'}<p>Trade turns your surplus resources into what your nation needs. Compare exchange rates here, then arrange a deal on Trade.</p><button class="btn ghost" data-act="go" data-v="trade" data-t="floor">Open Trade</button></div></section>`;}
const pgBadgeBase=cuBadge,pgVersusBase=cuVersus,pgStatBase=cuStatRows,pgCensusBase=cuCensus,pgConnectionBase=cuConnections;
cuBadge=function(){return pgAvailable(S.nation,'finance')?pgBadgeBase.apply(this,arguments):'';};
cuVersus=function(){return pgAvailable(S.nation,'finance')?pgVersusBase.apply(this,arguments):'';};
cuStatRows=function(A){return pgStatBase(A).filter(r=>pgAvailable(S.nation,'finance')||r[0]!=='Currency prestige');};
cuCensus=function(me){return pgAvailable(S.nation,'finance')?pgCensusBase(me):'';};
cuConnections=function(){return pgAvailable(S.nation,'finance')?pgConnectionBase.apply(this,arguments):'';};
const pgWhSummaryBase=whSummary;
whSummary=function(n,now){return pgAvailable(n,'warehouse')?pgWhSummaryBase(n,now):'';};
document.addEventListener('click',e=>{if(e.target.closest('[data-act="pg-charter"]'))pgFinishCharter();});
HELP_EXT.push({k:'early-game',t:'Your first days',body:()=>'<p>New nations begin with a short main path: settle the capital, claim land, start a building and answer three edicts, then sign the founding charter. The Nation page suggests at most three things at a time, and Customise, flag layers and the optional tasks are open from the start. An active city and three claimed hexes reveal expansion planning and transport tools. When any resource reaches 280 of the base 400 storage, Warehouses appear in the building catalogue. Currency Prestige and counterfeiting appear after a signed trade or seven days; the normal three-day intelligence rules still apply. Reveals are remembered across devices. Nations founded before this introduction keep their existing tools.</p>'});


/* Account guidance: optional linking after the charter, explanations at locked actions, one Help comparison. */
function accountInfo(){return S.civic&&S.civic.reg===REG.id?S.civic.account:null;}
function accountCompareButton(){return '<button type="button" class="linkish small" data-act="account-compare">Compare account types</button>';}
function accountActionHint(key,assembly=false){
  const labels={comment:'Commenting on the development news',vote:'Assembly voting',proposal:'Submitting Assembly proposals',leadership:'Assembly leadership and endorsements',topic:'Creating community topics',alliance:'Founding an alliance',war:'Offensive wars against players'},a=accountInfo();
  /* outside the Assembly only a war with a player asks for a linked sign-in: a guest does the rest (26 December 2026) */
  if(!S.banned&&S.mode==='world'&&a&&!a.reason&&(assembly?a.kind==='registered'&&a.eligible:a.kind==='registered'||key!=='war'))return '';
  /* a Guest Nation in the Assembly: its seat comes with the Assembly's summons, the chair with a linked sign-in (asjActionHint) */
  if(assembly&&!S.banned&&S.mode==='world'&&a&&a.kind==='guest'&&!a.reason&&typeof asjActionHint==='function')return asjActionHint(key,a);
  let reason='',link=false;
  if(S.banned)reason='Multiplayer actions are unavailable while this account is banned. Contact support for help.';
  else if(S.mode==='local')reason='Reconnect to use '+labels[key].toLowerCase()+'.';
  else if(a&&a.reason==='moderated')reason='Multiplayer actions are unavailable while this nation is under moderation.';
  else if(!a)reason='Checking account eligibility…';
  else if(a.kind==='guest'){reason=labels[key]+' requires a Registered Nation.'+(assembly?' Your nation must also be at least 24 hours old.':'');link=true;}
  else reason=labels[key]+' opens when your nation is 24 hours old.'+(a.readyAt>Date.now()?' '+fmtWait(a.readyAt-Date.now())+' remaining.':'');
  return `<div class="hint account-access" id="account-${key}-requirement" data-account-action="${key}"><p>${esc(reason)}</p><div class="row">${link?'<button type="button" class="linkish small" data-act="acct-open">Link a sign-in</button>':''}${accountCompareButton()}</div></div>`;
}
const accountHintHidden=new Set();
const accountHintKey=n=>'edictum.link-hint.'+String(n.seed);
function accountLinkCard(n){
  const a=accountInfo();if(!n||!pgNew(n)||!tutLcOf(n).includes('charter')||tutHid(n)||S.google||!a||a.kind!=='guest'||accountHintHidden.has(accountHintKey(n)))return '';
  try{if(localStorage.getItem(accountHintKey(n)))return '';}catch(e){}
  return `<section class="paper account-link-card" aria-labelledby="account-link-heading"><p class="eyebrow">Your charter is complete</p><h2 class="h2" id="account-link-heading">Keep your nation on every device</h2><p>Link Google, Discord, Microsoft or an email address to become a Registered Nation and sign in on another browser or device. It also opens the Delegate’s chair, wars on other players and the Chancery Club, and you can chat without the hourly limit. Any nation sits in the Assembly once it answers the summons that follows its sixth edict, and votes from its first day.</p>${!n.glk?`<p class="hint">First sign-in link: +${GL_CREDITS} land credits, +${GL_GIFT.iron} iron, +${GL_GIFT.timber} timber, +${GL_GIFT.goods} goods and +${GL_GIFT.oil} oil.</p>`:''}<div class="row"><button type="button" class="btn" data-act="acct-open">Link a sign-in</button>${accountCompareButton()}<button type="button" class="linkish small" data-act="account-hint-hide">Not now</button></div></section>`;
}
function accountTypesHelp(){
  const rows=[['Found and grow a nation','Yes','Yes'],['Edicts, economy and construction','Yes','Yes'],['Hex claims and discoveries','Yes','Yes'],['Customisation and achievements','Yes','Yes'],['Read Assembly debates','Yes','Yes'],['Assembly voting','After the summons†','After 24 hours'],['Submit Assembly proposals','After the summons†','After 24 hours'],['Endorse Assembly members','After the summons†','After 24 hours'],['Hold Assembly leadership (Delegate, cabinet)','Unavailable','After 24 hours'],['Community boards, news comments and polls','Yes','Yes'],['Write in the region and World chats',RGC_GUEST+' lines an hour','Yes'],['Found, join and run an alliance','Yes*','Yes*'],['Treaties, border agreements, land deals and joint ventures','Yes*','Yes*'],['Nation market and Supply Caches','Yes*','Yes*'],['Declare offensive wars on players','Unavailable','Yes*'],['Upload pictures for your flag','4 a day','12 a day'],['Buy in the Shop','With an email address','Yes'],['Join the Chancery Club','Unavailable','Yes'],['Become a mentor','Unavailable','Yes*'],['Reports and support','Yes','Yes'],['Recover on another device','Recovery code only','Linked sign-in']];
  return `<p>You can start and grow a Guest Nation without linking an account. Link Google, Discord, Microsoft or an email address whenever you are ready to become a Registered Nation.</p><div class="tbl-wrap"><table class="tbl account-types-table"><caption>What each account type can do</caption><thead><tr><th scope="col">Feature</th><th scope="col">Guest Nation</th><th scope="col">Registered Nation</th></tr></thead><tbody>${rows.map(([feature,guest,registered])=>`<tr><th scope="row">${feature}</th><td>${guest}</td><td>${registered}</td></tr>`).join('')}</tbody></table></div><p class="hint">* Population milestones, waiting times, treaties and moderation restrictions still apply: Supply Caches, for example, open when a nation is a day old. Guest Nations can fight computer nations and defend themselves under the normal rules. † After its sixth edict, every nation is summoned to the Assembly; a Guest Nation takes its seat by answering the summons, and votes from its first day like any member.</p><h3 class="help-h3">The Assembly’s 24-hour wait</h3><p>The 24 hours are counted from founding your nation. Linking a sign-in does not restart that wait. Voting, proposals and endorsements need a seat (a Registered Nation, or a Guest Nation that has answered the Assembly’s summons) and a nation at least 24 hours old. The Delegate’s chair and the posts of its cabinet need a Registered Nation.</p><h3 class="help-h3">Keeping access to your nation</h3><p>A Guest Nation uses its latest recovery code to recover on another device. Save it outside this browser: a lost code cannot be retrieved. While a Guest session is active, choose Regenerate recovery key in the account panel to replace it. The previous key stops working, and signed-in devices keep their sessions. Without an active session or a working code, access cannot be recovered. After signing out of a Guest Nation, enter its most recently saved recovery code to sign back in. After linking, use your linked sign-in to recover your Registered Nation; the former guest code stops working.</p><h3 class="help-h3">First-link bonus</h3><p>Your first sign-in link awards ${GL_CREDITS} land credits, ${GL_GIFT.iron} iron, ${GL_GIFT.timber} timber and ${GL_GIFT.goods} goods, once per nation.</p>`;
}
HELP_EXT.push({k:'account-types',t:'Account types',top:true,body:n=>accountTypesHelp(n)});
const accountStepsBase=firstStepsCard;
firstStepsCard=n=>welcomeBackCard(n)+accountStepsBase(n)+accountLinkCard(n)+linkNudge(n);
/* After signing in to an account that already holds a nation (src/shim.js leaves edictum.wb in sessionStorage
   before its reload), the overview opens with the flag, the name and what waited while the player was away. */
let wbShow=false;try{if(sessionStorage.getItem('edictum.wb')){wbShow=true;sessionStorage.removeItem('edictum.wb');}}catch(e){}
function welcomeBackCard(n){
  if(!wbShow||!n||n.npc||OBS)return '';
  let ed=0,dm=0,lc=0;try{ed=S.lastCount||0;dm=dmUnread(Date.now())||0;lc=landCredits(n)||0;}catch(e){}
  const bits=[];
  if(ed)bits.push(`<li><b>${ed}</b> ${ed===1?'edict waits':'edicts wait'} on your desk</li>`);
  if(dm)bits.push(`<li><b>${dm}</b> unread ${dm===1?'letter':'letters'}</li>`);
  if(lc)bits.push(`<li><b>${lc}</b> land ${lc===1?'credit':'credits'} to spend</li>`);
  /* the construction queue: finished while away, or still at work */
  try{const now=Date.now(),w=typeof bqWaiting==='function'?bqWaiting(n,now).length:0,e=(Array.isArray(n.bqn)?n.bqn:[]).find(x=>x.k==='e'&&now-x.t<2*DAY);
    if(e&&!w)bits.push(`<li>Every work in the construction queue is done${e.n>1?`: <b>${e.n}</b> finished`:''}</li>`);else if(w)bits.push(`<li><b>${w}</b> ${w===1?'work waits':'works wait'} in the construction queue</li>`);}catch(x){}
  return `<section class="paper wb-card" aria-labelledby="wb-h"><span class="wb-flag">${flagSVG(n.flag,'Your flag')}</span><div class="wb-body"><p class="eyebrow">Welcome back</p><h2 class="h2" id="wb-h">${esc(fullName(n))}</h2>${bits.length?`<p>While you were away:</p><ul class="wb-list">${bits.join('')}</ul>`:'<p>All quiet while you were away: your nation is just as you left it.</p>'}<div class="row">${ed?'<button type="button" class="btn" data-act="wb-go" data-v="issues">Open the desk</button>':''}<button type="button" class="${ed?'linkish small':'btn ghost'}" data-act="wb-hide">${ed?'Later':'Carry on'}</button></div></div></section>`;
}
/* A guest who has ruled on three edicts is reminded, once and briefly, that the nation hangs on this browser.
   The charter's own link card says it first; this one waits until that card is gone. */
const nudgeKey=n=>'edictum.link-nudge.'+String(n.seed);
function linkNudge(n){
  const a=accountInfo();
  if(!n||n.npc||OBS||S.google||!a||a.kind!=='guest'||(n.answered||0)<3||accountHintHidden.has(nudgeKey(n)))return '';
  if(accountLinkCard(n))return '';
  try{if(localStorage.getItem(nudgeKey(n)))return '';}catch(e){return '';}
  return `<div class="hint link-nudge" role="note"><p><b>${esc(n.name)} is tied to this browser.</b> If its data is cleared, a Guest Nation can be lost. Link Google, Discord, Microsoft or an email address to keep it safe and play on any device.</p><div class="row"><button type="button" class="btn small" data-act="acct-open">Keep my nation</button><button type="button" class="linkish small" data-act="link-nudge-hide">Not now</button></div></div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='wb-hide'){wbShow=false;render();}
  else if(a==='wb-go'){wbShow=false;const g=document.createElement('button');g.dataset.act='go';g.dataset.v=b.dataset.v;g.hidden=true;document.body.appendChild(g);g.click();g.remove();}
  else if(a==='link-nudge-hide'&&S.nation){const k=nudgeKey(S.nation);accountHintHidden.add(k);try{localStorage.setItem(k,'1');}catch(err){}render();}
});
const accountCustomiseBase=VIEWS_EXT.customise;
VIEWS_EXT.customise=now=>{const body=accountCustomiseBase(now),card=accountLinkCard(S.nation);return card?body.replace('</header>','</header>'+card):body;};
document.addEventListener('click',e=>{
  const button=e.target.closest&&e.target.closest('[data-act]');if(!button)return;
  if(button.dataset.act==='account-hint-hide'&&S.nation){const key=accountHintKey(S.nation);accountHintHidden.add(key);try{localStorage.setItem(key,'1');}catch(err){}render();}
  if(button.dataset.act==='account-compare'){
    e.preventDefault();if(S.nation)uxOpen('help',null,'#hh-account-types');
    else{S.foundHelp=true;HLP.jump='account-types';supReset();render();}
  }
});

/* ───────── the first land: founding and city credits, the claim ceremony, and claims you can feel ─────────
   A nation is founded with FOUND_CREDITS land credits (n.fdc: nations founded before them get theirs at their
   next save, with a note), and every city it founds beyond the capital earns CITY_CREDITS more. n.ctc keeps the
   most cities ever paid for, so a city abandoned and founded again, or left behind in a move, does not pay
   twice. Both add to landEarned like the tutorial's credits.
   Until a nation holds LC_FIRST claimed hexes, the map opens in claim mode: right after founding or settling,
   and on each visit, the best block beside its border is picked, the claimable hexes pulse, and a card above
   the map counts the credits waiting, with one button to claim. "Not now" puts the card away on this device.
   Each claim of your own pulses the whole border, a counter on the map shows the territory, and in the first
   hours after founding every third claimed hex earns a toast with a little confetti. */
const FOUND_CREDITS=7,CITY_CREDITS=2,LC_FIRST=3,LC_SESSION=3*3600e3,LC_Z=10,LC_COACH_KEY='edictum.lccoach.v1';
const LC={on:false,gone:'',seed:'',seen:-1,upAt:0,upBy:0};
const lcFoundCredits=n=>n&&n.fdc===1?FOUND_CREDITS:0;
const lcCityCredits=n=>n&&Number.isInteger(n.ctc)?n.ctc*CITY_CREDITS:0;
landEarned=(f=>function(n){return f.apply(this,arguments)+lcFoundCredits(n)+lcCityCredits(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+lcFoundCredits(n)+lcCityCredits(n);})(earnedAt);
NORM_HOOKS.push((n,d)=>{if(d&&d.fdc===1)n.fdc=1;if(d&&Number.isInteger(d.ctc)&&d.ctc>0&&d.ctc<MAX_CITIES)n.ctc=d.ctc;});
const lcCities=n=>{const cap=cellOf(n&&n.loc);return n&&Array.isArray(n.cities)?n.cities.filter(c=>c&&c.c!==cap&&!c.cq).length:0;};
COMMIT_HOOKS.push((n,old)=>{
  if(!n||n.npc||!n.name)return;const out=[];
  if(n.fdc!==1){n.fdc=1;if(old&&old.name)out.push(`Every nation is now founded with ${FOUND_CREDITS} land credits, and ${n.name} has its ${FOUND_CREDITS}: spend them on the map.`);}
  const had=Number.isInteger(n.ctc)?n.ctc:0,due=Math.min(MAX_CITIES-1,lcCities(n));
  if(due>had){n.ctc=due;const k=due-had,c=n.cities[n.cities.length-1];
    out.push(old&&old.name&&lcCities(old)>=due?`Every city founded now earns ${CITY_CREDITS} land credits: +${k*CITY_CREDITS} for the ${k===1?'city':k+' cities'} ${n.name} has founded. Spend them on the map.`
      :`Founding ${c&&c.nm?c.nm:'a city'} earned ${k*CITY_CREDITS} land credits. Spend them on the map.`);}
  return out;
});

/* ── the ceremony ── */
const lcHeld=n=>new Set((n&&Array.isArray(n.claims)?n.claims:[]).filter(e=>e&&Number.isInteger(e.c)).map(e=>e.c)).size;
function lcCoachGone(n){const sd=String(n.seed);if(LC.gone===sd)return true;try{const o=JSON.parse(localStorage.getItem(LC_COACH_KEY)||'null');return !!o&&o.s===sd;}catch(e){return false;}}
function lcCeremony(n){
  n=n||S.nation;if(!n||n.npc||S.mode==='readonly'||regBlocked()||cellOf(n.loc)<0||S.mpMode||lcHeld(n)>=LC_FIRST||lcCoachGone(n))return false;
  return landCredits(n)>0;
}
/* the block that takes the most credits, nearest the capital */
function lcBestBlock(T){
  const mi=T.byId[myId()];if(mi===undefined)return null;const cap=T.list[mi].cap,cr=landCredits(S.nation);let best=null;
  for(const b of claimableBlocks(T)){const plan=blockPlan(T,b);if(!plan.length)continue;const k=Math.min(plan.length,cr),d=hexDist(cap,plan[0]);
    if(!best||k>best.k||k===best.k&&d<best.d)best={b,c:plan[0],k,d};}
  return best;
}
/* pick the block; the view moves to it only when asked (founding, settling, a claim, "Show me"), so a map the
   player has panned or zoomed is kept as it was when they come back to it */
function lcPick(force,move){
  if(!lcCeremony()||!force&&(S.mapClaim||S.mapSel!=null||S.mapTarget!=null))return false;
  const x=lcBestBlock(territory());if(!x)return false;
  S.mapClaim={b:x.b,c:x.c};S.mapSel=null;S.mapCell=null;S.mapTarget=null;S.mapSite=null;S.mapInspect=null;
  if(move||!(S.mapViews&&S.mapViews.main))lcFocus(x.c);
  return true;
}
/* close enough that a hex is easy to tap, with the whole starting core still in view */
function lcFocus(c){const v=S.mapViews&&S.mapViews.main;if(v){v.cx=MAP.cx[c];v.cy=MAP.cy[c];v.z=Math.max(v.z,LC_Z);}else centerMain(c,LC_Z);}
function lcCoachHTML(){
  const n=S.nation;LC.on=lcCeremony(n);if(!LC.on)return '';
  const T=territory(),cr=landCredits(n),held=lcHeld(n),cl=S.mapClaim,k=cl?blockPlan(T,cl.b,cl.c).slice(0,cr).length:0;
  const tap=window.matchMedia&&matchMedia('(pointer: coarse)').matches?'Tap':'Click',unlock=pgNew(n)&&!pgAvailable(n,'map');
  const dots=`<span class="lc-dots" aria-hidden="true">${Array.from({length:LC_FIRST},(x,i)=>`<i${i<held?' class="on"':''}></i>`).join('')}</span>`;
  return `<section class="lc-coach" id="lc-coach" aria-labelledby="lc-coach-t"><div class="lc-coach-b"><p class="eyebrow">Land office</p>
    <p class="lc-coach-t" id="lc-coach-t">You have <b>${cr}</b> land ${cr===1?'credit':'credits'} to spend. ${tap} any hex inside the dashed border to claim it.</p>
    <p class="hint">${dots}${held} of ${LC_FIRST} hexes claimed.${unlock?' Three unlock expansion planning and transport on the map.':''}</p></div>
    <div class="lc-coach-a">${k?`<button type="button" class="btn lc-coach-go" data-act="lc-block">Claim the ${k===1?'highlighted hex':k+' highlighted hexes'}</button>`:`<button type="button" class="btn lc-coach-go" data-act="lc-coach-pick">Show me the best land</button>`}<button type="button" class="linkish small" data-act="lc-coach-x">Not now</button></div></section>`;
}
worldMapView=(f=>function(){const h=f.apply(this,arguments),c=lcCoachHTML();return c?h.replace('<div class="map-layout',c+'<div class="map-layout'):h;})(worldMapView);
updateMapPanel=(f=>function(){const r=f.apply(this,arguments),el=document.getElementById('lc-coach');
  if(el){const h=lcCoachHTML(),had=document.activeElement&&el.contains(document.activeElement);if(!h)el.remove();else{el.outerHTML=h;if(had){const b=document.querySelector('#lc-coach .lc-coach-go');if(b)b.focus({preventScroll:true});}}}
  return r;})(updateMapPanel);
go=(f=>function(v){const r=f.apply(this,arguments);if(v==='map'&&lcPick()){updateMapPanel();redrawMaps();}return r;})(go);
found=(f=>function(){const had=S.nation,r=f.apply(this,arguments);if(S.nation&&S.nation!==had&&lcCeremony()){go('map');if(S.mapClaim){lcFocus(S.mapClaim.c);redrawMaps();}}return r;})(found);
settle=(f=>function(){const r=f.apply(this,arguments);if(S.view==='map'&&lcPick(false,true))render();return r;})(settle);
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='lc-coach-pick'){lcPick(true,true);updateMapPanel();redrawMaps();return;}
  if(a==='lc-coach-x'){const sd=String(S.nation.seed);LC.gone=sd;try{localStorage.setItem(LC_COACH_KEY,JSON.stringify({s:sd}));}catch(err){}render();toast('The land card is put away. Claimable land stays highlighted on the map.');}
});
/* the claimable hexes breathe while the card is up */
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{M.cv._lcP=null;if(!LC.on||S.view!=='map'||typeof Path2D!=='function')return;
  const P=new Path2D();let any=false;for(const c of claimCells(M.T).list){hexPath(P,c,HEX_R-0.6);any=true;}
  if(any)M.cv._lcP=P;}});
MFX_LAYERS.push({
  busy:(f,rm)=>!rm&&f.kind==='main'&&LC.on&&S.view==='map'&&!!f.cv._lcP,
  draw:(f,g,t,rm)=>{const P=f.cv._lcP;if(rm||f.kind!=='main'||!LC.on||S.view!=='map'||!P)return;
    g.setTransform(f.dpr*f.s,0,0,f.dpr*f.s,f.dpr*f.ox,f.dpr*f.oy);g.globalAlpha=0.06+0.14*(0.5+0.5*Math.sin(t*2.8));g.fillStyle=f.col.accent;g.fill(P);}
});

/* ── the territory counter on the world map: it swells, with the hexes gained, when the land grows ── */
function lcTerrChip(){
  const n=S.nation;if(!n||cellOf(n.loc)<0)return '';const T=territory(),mi=T.byId[myId()];if(mi===undefined)return '';
  const k=T.count[mi],sd=String(n.seed),now=performance.now();
  if(LC.seed!==sd){LC.seed=sd;LC.seen=k;LC.upAt=0;}else if(k>LC.seen){LC.upBy=k-LC.seen;LC.upAt=now;LC.seen=k;}else if(k<LC.seen)LC.seen=k;
  const up=now-LC.upAt<700;
  return `<p class="map-terr${up?' up':''}">Territory: <b>${k}</b> ${k===1?'hex':'hexes'}${up?`<span class="map-terr-d">+${LC.upBy}</span>`:''}</p>`;
}
mapBox=(f=>function(kind){const h=f.apply(this,arguments);if(kind!=='main')return h;const c=lcTerrChip();return c?h.replace(/<\/div>$/,c+'</div>'):h;})(mapBox);

/* ── every third hex in the first hours: a toast with a little confetti ── */
const LC_CHEERS=[n=>`Your first three hexes! The surveyors of ${n.name} have framed the map.`,()=>'Six hexes claimed. The cartographers have asked for a bigger sheet of paper.',
  ()=>'Nine hexes claimed. There is already a folk song about the far field.',()=>'Twelve hexes claimed. Boundary stones are now ordered by the cartload.',
  ()=>'Fifteen hexes claimed. The Land office has run out of little flags and sent out for more.'];
function lcCheer(n,a,b){
  const k=Math.floor(b/LC_FIRST)*LC_FIRST;if(k<LC_FIRST||k<=a)return '';
  if(a>=LC_FIRST&&!(Date.now()-(+n.founded||0)<LC_SESSION))return '';
  const L=a<LC_FIRST?LC_CHEERS[0]:LC_CHEERS[k/LC_FIRST-1];return L?L(n):`${k} hexes claimed, and the map of ${n.name} keeps growing.`;
}
writeClaims=(f=>function(cells,msg,auto,plan){
  const n0=S.nation,a=lcHeld(n0),r=f.call(this,cells,'',auto,plan);if(!r)return r;
  const cheer=!auto&&S.nation&&S.nation!==n0?lcCheer(S.nation,a,lcHeld(S.nation)):'';
  /* a claim the player made can be undone from its notice (pkmUndoFor, 24 December 2026) */
  const undo=!auto&&msg?pkmUndoFor(n0,plan):null;
  if(cheer)toast({m:(msg?msg+' ':'')+cheer,cf:1,...undo});else if(msg)toast(undo?{m:msg,...undo}:msg);
  if(S.view==='map'&&lcPick(false,true)){updateMapPanel();redrawMaps();}
  return r;
})(writeClaims);

/* ───────── the daily desk, the presence streak, and a quick first building ─────────
   Every day (the player's own calendar day) the edicts page sets three tasks, drawn from the ones the nation
   can do: answer edicts, visit another nation, send expeditions, vote in the Assembly, build roads, claim
   hexes, write a letter, propose a trade, start a building, start an upgrade at the outfitters, or start a
   building (or a building's upgrade) that opens a block there, send a party to a fleeting find, upgrade a
   building, dig up a survey cache or send out a field dig. A task marked rare is drawn only as the rare one (a lost
   place, a new city); one marked legend only as the week's legendary task (below). The draw comes from the nation's seed and the
   date, and is written into the record at the first save of the day (n.dd), so every device shows the same
   three. Each done task brings DD_GIFT of two resources; clearing all three brings a land credit (n.ddc counts
   them, and they add to landEarned like the tutorial's). Progress is counted save by save from the tallies
   (tallyScan runs first) and from what the save adds; a visit or a vote leaves no trace in the record, so
   it marks itself (n._ddm, read and dropped at once).
   In a nation's first week (DD_WEEK from founding) a cleared desk pays a second land credit, counted in n.ddw.
   Presence (n.stk): a day counts when an edict is answered or a hex claimed. The first three such days unlock
   a stamp in indigo ink, a cartouche for the motto and a pennant over the capital; a missed day only pauses
   the count.
   A quick first building (n.ffb): once a nation has settled and built nothing (claimed land or not), it is offered a Farm,
   Sawmill or Market Hall in its capital that takes FFB_MS instead of hours. On completion its first cart
   (FFB_GIFT of what it makes) arrives, and the card counts the stock up while the player watches. */
const DD_GIFT=3,ddGift=r=>DD_GIFT+(r==='iron'||r==='goods'?2:0),DD_CLEAR={iron:8,goods:8},RANK_GIFT={iron:15,goods:15},DD_RES=['timber','oil','iron','goods'],DD_KEY_RX=/^\d{4}-\d{2}-\d{2}$/,STK_UNLOCKS=['s-indigo','m-cartouche','pn-pennant'],STK_MAX=1e5;
/* rewards that grow with the nation (desk round two, 2026-11-23, the owner: "rewards that grow with the nation"): a task pays
   a quarter of a day's income of each of its two resources, the clear desk a quarter of a day's of its own, the rare task
   half a day's of each, and never less than the fixed amounts they paid before. The income is the nation's net a day
   (stockRates), read from the record the economy knows (S.nation), since the record a save is making is a fresh copy. */
const DD_SHARE={t:.25,c:.25,r:.5};
function ddRates(n){try{const m=S.nation,o=stockRates(m&&n&&m.name===n.name?m:n);return o&&typeof o==='object'?o:{};}catch(e){return {};}}
const ddAmt=(n,r,base,share,rt)=>Math.max(base,Math.round(num0((typeof rt==='function'?rt():rt||ddRates(n))[r])*share));
/* in the order the rest of the game lists resources (RES: food, timber, iron, oil, goods; the owner, 26 Nov 2026) */
const ddGiftTxt=(a,and)=>a.slice().sort((x,y)=>RES.indexOf(x[0])-RES.indexOf(y[0])).map(([r,v])=>`+${v} ${resName(r)}`).join(and?' and ':', ');
/* the first week's desks: a second credit each, at most one a calendar day (eight days can touch a week) */
const DD_WEEK=7*864e5,DD_WEEK_MAX=8;
const ddWeek=(n,now)=>{const f=+(n&&n.founded)||0;return f>0&&now>=f&&now-f<DD_WEEK;};
const ddwOf=n=>n&&Number.isInteger(n.ddw)&&n.ddw>0?Math.min(n.ddw,DD_WEEK_MAX):0;
const FFB_MS=2*60000,FFB_GIFT=12,FFB_KEYS=['farm','sawmill','market'],FFB_OUT={farm:'food',sawmill:'timber',market:'goods'};
/* quick early buildings (2026-11-16, the owner: "Second building to build should take 5 min as well", then "Set the
   first at 2 min, 3rd at 8 min"): the quick first building takes FFB_MS, and the next ones a nation starts, of any
   kind but a wonder and in any city, take QB_MS (the second 5 minutes, the third 8) instead of hours; queued, they take
   it once their turn comes. n.qb counts those used, so each comes once. qbMs: the time for the building a nation would
   start now, or 0 for the usual hours; qbNth its place (2 for the second). */
const QB_MS=[5*60000,8*60000],QB_ORD=['second','third'];
function qbMs(n,key){
  if(!n||n.npc||(key&&BUILDINGS[key]&&BUILDINGS[key].w))return 0;
  let k=0;for(const c of n.cities||[])k+=(c.b||[]).length;
  return k>=1&&k<=QB_MS.length&&(Number.isInteger(n.qb)?n.qb:0)<k&&tallyOf(n,'build')<=k?QB_MS[k-1]:0;
}
const qbNth=n=>{let k=0;for(const c of n.cities||[])k+=(c.b||[]).length;return k+1;};
const ddOthers=()=>{try{return allNations().some(x=>!x.me);}catch(e){return false;}};
/* the browser tests turn the desk off (test/lib.mjs) unless a suite asks for it, so its gifts never move the stock
   a test is counting on whatever three tasks the date happens to draw */
const ddOn=()=>!window.EDICTUM_NO_DESK;
/* key: {t: title for a target, go: [view, button], r: [lowest, highest target], ok: whether the nation can do it today,
   rare: drawn only as the rare task, legend: only as the legendary one} */
const DD_TASKS={
  iss:{t:k=>k===1?'Answer an edict':`Answer ${k} edicts`,go:null,r:[3,5],ok:()=>true},
  visit:{t:()=>'Visit another nation’s page',go:['region','Open the Region'],r:[1,1],ok:ddOthers},
  /* an expedition, or a party to a fleeting find, counts (the owner, 2026-11-23: "send 2 expeditions or fleeting finds") */
  exp:{t:k=>k===1?'Send an expedition or a fleeting find':`Send ${k} expeditions or fleeting finds`,go:['explore','Open expeditions'],r:[1,2],ok:n=>cellOf(n.loc)>=0},
  vote:{t:()=>'Vote in the Assembly',go:['assembly','Open the Assembly'],r:[1,1],ok:n=>ddCanVote(n)},
  road:{t:k=>k===1?'Build a road':`Build ${k} roads`,go:['map','Open Transport'],r:[1,2],ok:n=>pgAvailable(n,'map')&&cityList(n).length>=2&&(n.infra||[]).length<=MP_NET_MAX-2},
  claim:{t:k=>k===1?'Claim a hex':`Claim ${k} hexes`,go:['map','Open the map'],r:[1,2],ok:n=>landCredits(n)>=2},
  dm:{t:k=>k>1?`Write ${k} letters to other nations`:'Write to another nation',go:['messages','Open Messages'],r:[1,1],ok:ddOthers},
  deal:{t:k=>k>1?`Propose ${k} trades`:'Propose a trade',go:['trade','Open Trade'],r:[1,1],ok:n=>cellOf(n.loc)>=0},
  build:{t:k=>k>1?`Start ${k} buildings`:'Start a building',go:['cities','Open Cities'],r:[1,1],ok:n=>cellOf(n.loc)>=0},
  /* the outfitters (the Expeditions page): an upgrade into the workshop; a building, or a building's upgrade, of a kind
     that opens a block there; and, as the rare task only, an expedition to a lost place the old maps show */
  xu:{t:k=>k>1?`Start ${k} upgrades at the outfitters`:'Start an upgrade at the outfitters',go:['explore','Open the outfitters'],r:[1,1],ok:n=>cellOf(n.loc)>=0&&xuDeskOk(n)},
  xpb:{t:k=>k>1?`Start ${k} buildings or upgrades that help your explorers`:'Start a building or upgrade that helps your explorers',go:['cities','Open Cities'],r:[1,1],ok:n=>cellOf(n.loc)>=0&&xuNeeds(n).length>0},
  lost:{t:k=>k>1?`Send ${k} expeditions to lost places`:'Send an expedition to a lost place',go:['explore','Open expeditions'],r:[1,1],rare:1,ok:n=>cellOf(n.loc)>=0&&xuLostOk(n)},
  fleet:{t:k=>k>1?`Send ${k} parties to fleeting finds`:'Send a party to a fleeting find',go:['explore','Open fleeting finds'],r:[1,1],ok:n=>cellOf(n.loc)>=0&&ddFleetOk(n)},
  ugb:{t:k=>k>1?`Upgrade ${k} buildings in your cities`:'Upgrade a building in one of your cities',go:['cities','Open Cities'],r:[1,1],ok:n=>cellOf(n.loc)>=0&&ddUpOk(n)},
  svc:{t:k=>k>1?`Dig up ${k} survey caches`:'Dig up a survey cache',go:['map','Open the map'],r:[1,2],ok:n=>cellOf(n.loc)>=0&&ddSvcLeft(n)>0},
  dig:{t:k=>k>1?`Send out ${k} field digs`:'Send out a field dig from the Museum',go:['museum','Open the digs'],r:[1,1],ok:n=>cellOf(n.loc)>=0&&ddDigOk(n)},
  city:{t:k=>k>1?`Found ${k} cities`:'Found a new city',go:['cities','Open Cities'],r:[1,1],rare:1,ok:n=>cellOf(n.loc)>=0&&ddCityOk(n)},
  desk:{t:k=>`Clear your daily desk on ${k} days`,go:null,r:[5,5],legend:1,ok:()=>true},
  first:{t:k=>k>1?`Discover ${k} sites first`:'Discover a site first',go:['explore','Open expeditions'],r:[2,2],legend:1,ok:n=>cellOf(n.loc)>=0&&ddRumourOk(n)},
  cov:{t:k=>k===1?'Run a covert operation':`Run ${k} covert operations`,go:['intel','Open Intelligence'],r:[1,1],ok:n=>cvDeskOk(n)},
  spy:{t:k=>k===1?'Send a spy on a military mission':`Send spies on ${k} military missions`,go:['intel','Open Intelligence'],r:[1,2],ok:n=>ibMilOk(n)},
  gint:{t:()=>'Gather intelligence on a nation',go:['intel','Open Intelligence'],r:[1,1],ok:n=>cvDeskOk(n)},
  bu:{t:()=>'Start an upgrade at the bureau',go:['intel','Open the bureau'],r:[1,1],ok:n=>buDeskOk(n)},
  covc:{t:k=>`Pull off ${k} covert operations without being exposed`,go:['intel','Open Intelligence'],r:[5,6],legend:1,ok:n=>cvDeskOk(n)},
  /* desk round two (2026-11-23): the newer parts of the game. What leaves no trace in the record (a land deal proposed,
     a trade offer posted, a motion, a line in the alliance's chat) is counted in a tally of its own by ddPing. */
  /* any technology counts: one bought outright (Tiers I to IV) as well as a study begun (from Tier V), and it says so
     (VIT-MTXRX: "Start a study" could not be done before Tier V, by its words) */
  rs:{t:k=>k>1?`Research or study ${k} technologies`:'Research a technology or start a study',go:['research','Open the Research Lab'],r:[1,1],ok:n=>ddRsOk(n)},
  gtr:{t:k=>k>1?`Train ${k} times for the Meridian Games`:'Train for the Meridian Games',go:['games','Open the Games'],r:[1,1],ok:n=>ddTrainOk(n)},
  ld:{t:k=>k>1?`Propose ${k} land deals`:'Propose a land deal to a neighbour',go:['diplomacy','Open land deals'],r:[1,1],ok:n=>ddLandOk(n)},
  tb:{t:k=>k>1?`Post ${k} trade offers on the Community Board`:'Post a trade offer on the Community Board',go:['community','Open the Board'],r:[1,1],ok:()=>ddCivic()},
  mk:{t:()=>'Commend or condemn a nation in the Assembly',go:['assembly','Open the Assembly'],r:[1,1],ok:n=>ddMkOk(n)},
  alc:{t:k=>k>1?`Write ${k} messages in your alliance’s chat`:'Write in your alliance’s chat',go:['diplomacy','Open alliance chat'],r:[1,2],ok:()=>ddAlcOk()},
  mcl:{t:()=>'Answer the letter from Mission Control',go:['issues','Open the letter'],r:[1,1],ok:n=>ddMclOk(n)},
  std:{t:k=>k>1?`Save designs in ${k} of the Studios`:'Save a design in one of the Studios',go:['customise','Open the Studios'],r:[1,1],ok:n=>ddStdOk(n)}
};
/* whether each of them can be done today */
function ddCivic(){try{return S.mode==='world'&&!!S.db&&civicRegistered();}catch(e){return false;}}
/* the laboratory is open and has a technology the nation can begin or buy now, as the menu's badge counts it */
function ddRsOk(n){try{return rsOn(n)&&nvxRsOpen(n,Date.now());}catch(e){return false;}}
function ddTrainOk(n){try{const now=Date.now(),e=edOf(now),cur=entryOf(n,e);if(e<0||cur&&cur.bo&&!gmIsHost(gamesHost(e),myId()))return false;const u=gmTrUsed(cur&&cur.tr);return u<TRAIN_MAX&&edEvents(e).some(ev=>!lacking(gmTrCost(ev,u),stockNow(n,now)).length);}catch(e){return false;}}
function ddLandOk(n){try{return ddCivic()&&cellOf(n.loc)>=0&&jvNeighbours(territory()).some(x=>!x.npc&&!x.hid);}catch(e){return false;}}
function ddMkOk(n){try{const now=Date.now();if(!ddCivic()||!asmMemberAt(n,now))return false;const m=asmQueue(asmState(now)).mine,a=asmA(n)||{};return !(m&&['queue','vote','moot'].includes(m.status))&&!(a.pw&&now-a.pw<ASM_REDRAFT);}catch(e){return false;}}
function ddAlcOk(){try{return ddCivic()&&!!alChatA();}catch(e){return false;}}
function ddMclOk(n){try{return (n.inbox||[]).some(x=>mcK(x.id)>=0);}catch(e){return false;}}
function ddStdOk(n){try{return pgAvailable(n,'charter');}catch(e){return false;}}
/* ── 15: something new each week. Whether a nation has ever used a part of the game (a kind with no check here is never
   offered as new). Once a week (wkKey) a task is drawn, by the seed and the week, among the kinds the nation can do but
   has never done, and stays the week; done, it pays DD_NEW_GIFT of every resource and DD_NEW_CR land credits. n.ddn
   {w, k ('' when there was nothing new to offer), c, p}; n.ddnc counts them. */
const DD_NEW_GIFT=25,DD_NEW_CR=2;
const DD_EVER={
  exp:n=>!!n.exp||!!n.exp2||!!n.exp3||(n.disc||[]).length>0||tallyOf(n,'exp')>0,
  road:n=>(n.infra||[]).some(r=>r&&r.k==='road'),
  claim:n=>tallyOf(n,'claim')>0||(n.claims||[]).length>0,
  dm:n=>tallyOf(n,'dm')>0||(n.dm||[]).some(m=>m&&!m.i),
  deal:n=>tallyOf(n,'deal')+tallyOf(n,'dealok')>0||(n.deals||[]).length>0,
  vote:n=>tallyOf(n,'asm:vote')>0,
  xu:n=>!!n.xuw||Object.keys(n.xu||{}).length>0||!!n.xul,
  ugb:n=>{try{return bldUgEver(n,1);}catch(e){return true;}},
  svc:n=>tallyOf(n,'svc')>0,
  dig:n=>(n.dig||[]).length>0||(n.digF||[]).length>0,
  cov:n=>tallyOf(n,'cov')>0||(n.cov||[]).length>0,
  spy:n=>tallyOf(n,'spy')>0||(n.intel||[]).length>0,
  gint:n=>tallyOf(n,'cov:g')>0,
  bu:n=>!!n.buw||Object.keys(n.bu||{}).length>0||!!n.bul,
  rs:n=>{try{const p=rsOf(n);return !!p&&(rsCount(rsBitsOf(p))>0||(p.q||[]).length>0);}catch(e){return true;}},
  gtr:n=>{try{return ((n.games&&n.games.en)||[]).some(q=>q&&gmTrUsed(q.tr)>0);}catch(e){return true;}},
  ld:n=>['ldoff','ldswap','ldsell','ldgift','ldbuy','ldwin','ldauc'].some(k=>tallyOf(n,k)>0),
  tb:n=>tallyOf(n,'cbof')>0,
  mk:n=>tallyOf(n,'asm:mk')+tallyOf(n,'asm:prs')+tallyOf(n,'asm:reb')>0,
  alc:n=>tallyOf(n,'alch')>0,
  std:n=>tallyOf(n,'log:flag')>0||(n.fgH||[]).length>0||!!n.scr||!!(n.cz&&n.cz.a)||!!n.cur||!!n.anth||(n.anthD||[]).length>0||!!n.aln||tallyOf(n,'ppcd')>0
    ||!!(n.rpt&&(n.rpt.l||n.rpt.i||n.rpt.r||n.rpt.k))||!!n.cpt||!!n.cdc||!!(n.pp&&n.pp.ds)
};
function ddNewRoll(n,W){
  const r=rng(hash(String(n.seed)+':new:'+W)),ks=Object.keys(DD_EVER).filter(k=>{try{return !!DD_TASKS[k]&&!DD_EVER[k](n)&&!!DD_TASKS[k].ok(n);}catch(e){return false;}});
  return ks.length?ks[Math.floor(r()*ks.length)]:'';
}
const ddncOf=n=>n&&Number.isInteger(n.ddnc)&&n.ddnc>0?Math.min(n.ddnc,STK_MAX):0;
function ddCanVote(n){
  try{const now=Date.now(),st=asmState(now);if(!st||!st.cur||!asmMemberAt(n,now))return false;const mine=st.V&&st.V.rows.find(r=>r.me);return !(mine&&(mine.v>0||mine.v<0));}catch(e){return false;}
}
function ddDay(t){const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function ddNextDay(t){const d=new Date(t);d.setHours(24,0,0,0);return d.getTime();}
/* The desk's day (and the presence streak's) only moves on: a save from a device whose date is behind another's (a time
   zone further west) keeps the desk of the later date, instead of replacing it with a fresh one. Two devices in different
   time zones once took turns starting the desk again, wiping its progress and paying its rewards twice. */
const ddLater=(day,than)=>!than||day>than;
/* when the next desk comes: this device's next midnight, or, while it is behind the desk's date, the midnight after it */
function ddNextAt(now,D){const day=ddDay(now);if(!D||!D.d||!(D.d>day))return ddNextDay(now);const [y,m,d]=D.d.split('-').map(Number);return new Date(y,m-1,d+1).getTime();}
/* the day's three tasks: [key, target, resource, resource] */
/* a target no bigger than the day allows: edicts by the nation's pace, survey caches by what is left to dig */
function ddCap(n,k,v){if(k==='iss')v=Math.min(v,Math.max(1,Math.floor(1440/(n.freq||FREQ_DEF))));if(k==='svc')v=Math.min(v,Math.max(1,ddSvcLeft(n)));return v;}
/* one swap a day (desk round two): an unfinished task of the three can be traded, once a day, for another the nation can do,
   drawn from the seed and the day among those not on the desk; it keeps the row's two resources and its count starts
   again. n.dd.s is the row swapped. */
function ddSwapPick(n,D){
  const r=rng(hash(String(n.seed)+':swap:'+D.d)),have=new Set(D.q.map(q=>q[0]).concat(D.r?[D.r.k]:[]));
  const pool=Object.keys(DD_TASKS).filter(k=>{try{const T=DD_TASKS[k];return !have.has(k)&&!T.rare&&!T.legend&&!T.wk&&!!T.ok(n);}catch(e){return false;}});
  if(!pool.length)return null;const k=pool[Math.floor(r()*pool.length)],[lo,hi]=DD_TASKS[k].r;return [k,ddCap(n,k,lo+Math.floor(r()*(hi-lo+1)))];
}
const ddSwapOk=(D,i)=>!!D&&!Number.isInteger(D.s)&&!D.w&&!!D.q[i]&&!D.p[i];
function ddRoll(n,day){
  const r=rng(hash(String(n.seed)+':desk:'+day)),pick=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const pool=pick(Object.keys(DD_TASKS)).filter(k=>{try{return !DD_TASKS[k].rare&&!DD_TASKS[k].legend&&!!DD_TASKS[k].ok(n);}catch(e){return false;}});
  return pool.slice(0,3).map(k=>{const [lo,hi]=DD_TASKS[k].r;let v=ddCap(n,k,lo+Math.floor(r()*(hi-lo+1)));const [a,b]=pick(DD_RES);return [k,v,a,b];});
}
/* the rare task: one more each day, a little harder than the three, paid in DD_RARE_GIFT and DD_RARE_CR land credits
   (counted in n.ddr, which adds to landEarned like n.ddc). It is drawn from a separate pool, avoiding the three's tasks
   where it can, and kept in n.dd.r {k, g, c, p}. */
const DD_RARE_GIFT={food:30,timber:20,iron:5,oil:10,goods:15},DD_RARE_CR=3,DD_RARE_MAX=STK_MAX;
const ddRareGift=(n,rt)=>Object.keys(DD_RARE_GIFT).map(r=>[r,ddAmt(n,r,DD_RARE_GIFT[r],DD_SHARE.r,rt)]);
/* a task's reward is fixed when it goes on the desk (the owner, 26 Nov 2026: a rare task showed +481 iron and paid +495,
   because the card and the payout each worked the share of a day's income out from the income of their own moment).
   ddFix writes it into the record at the save that puts the task there: a row's two amounts after its resources
   (q [k, goal, ra, rb, va, vb]), the rare task's in R.a (DD_RARE_GIFT's order). The card shows and the save pays those.
   A desk not yet saved today shows the figure of the moment, from the same record the save reads (S.nation), and that
   save fixes it; a row already done on a desk from before this has none, and the card keeps the live figure for it. */
const DD_FIX_MAX=STK_MAX,ddFixOk=(a,len)=>Array.isArray(a)&&a.length===len&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=DD_FIX_MAX);
const ddRowGift=(n,q,rt)=>{const [,,ra,rb]=q,f=ddFixOk(q.slice(4,6),2);return [[ra,f?q[4]:ddAmt(n,ra,ddGift(ra),DD_SHARE.t,rt)],[rb,f?q[5]:ddAmt(n,rb,ddGift(rb),DD_SHARE.t,rt)]];};
const ddRareOf=(n,R,rt)=>{const K=Object.keys(DD_RARE_GIFT);return R&&ddFixOk(R.a,K.length)?K.map((r,i)=>[r,R.a[i]]):ddRareGift(n,rt);};
function ddFix(n,D,rt){
  const cap=v=>Math.min(DD_FIX_MAX,v);
  D.q.forEach((q,i)=>{if(D.p[i]||ddFixOk(q.slice(4,6),2))return;const g=ddRowGift(n,q.slice(0,4),rt);q.length=4;q.push(cap(g[0][1]),cap(g[1][1]));});
  const R=D.r;if(R&&!R.p&&!ddFixOk(R.a,Object.keys(DD_RARE_GIFT).length))R.a=ddRareGift(n,rt).map(x=>cap(x[1]));
}
const DD_RARE={iss:[6,8],claim:[3,4],exp:[2,3],road:[2,3],build:[2,2],dm:[2,3],deal:[2,2],xu:[2,2],xpb:[2,2],lost:[1,1],fleet:[2,3],ugb:[2,2],svc:[2,2],city:[1,1]};
/* the legendary task: once a calendar week (Monday to Sunday, by the player's own clock), at a moment fixed by the
   nation's seed and the week, a much bigger task appears on the desk, and stays seven days. Done in time, it pays
   DD_LEG_CR land credits and DD_LEG_GIFT of every resource, even above the storage limit. Until it appears, and once
   its seven days are up, there is nothing to see. One at a time: a week's task that falls while the last one is still
   open waits until that one is done or gone. None in a nation's first week, which has its doubled desks. n.ddl {w: week, k, g, c, p, a: appeared, e: ends, d: done}; n.ddlc
   counts those done (they add to landEarned like the desk's own credits). */
const DD_LEG_CR=15,DD_LEG_GIFT=300,DD_LEG_MS=7*864e5,DD_LEG_MAX=STK_MAX;
const DD_LEG={iss:[30,40],claim:[12,16],exp:[6,8],deal:[5,6],dm:[6,8],build:[5,6],road:[4,6],xu:[4,5],xpb:[3,4],fleet:[6,8],ugb:[4,5],svc:[8,10],desk:[5,5],first:[2,2],spy:[10,12],covc:[5,6]};
const ddlcOf=n=>n&&Number.isInteger(n.ddlc)&&n.ddlc>0?Math.min(n.ddlc,DD_LEG_MAX):0;
/* stock above the storage limit that a reward gave (the legendary task's, the fiftieth player's gift, the 100-nation supplies) stays: n.xs, the
   most any resource is over, kept while one is over and shrinking as it is used. Income adds nothing to a resource
   that is over (whAccrue) until some is used or a Warehouse raises the limit; the load check allows it (auditNation).
   Never more than those rewards can have given. */
function xsMax(n){return DD_LEG_GIFT*ddlcOf(n)+(n&&n.m50===1&&typeof M50_N==='number'?M50_N:0)+(typeof m100Bits==='function'&&m100Bits(n)&1?M100_N:0)+(typeof m200Bits==='function'&&m200Bits(n)&1?M200_N:0)+(typeof m300Bits==='function'&&m300Bits(n)&1?M300_N:0)+(typeof m400Bits==='function'&&m400Bits(n)&1?M400_N:0)+(typeof m500Bits==='function'&&m500Bits(n)&1?M500_N:0)+(typeof m750Bits==='function'&&m750Bits(n)&1?M750_N:0)+(typeof m1000Bits==='function'&&m1000Bits(n)&1?M1000_N:0);}
const xsOf=n=>n&&Number.isFinite(n.xs)&&n.xs>0?Math.min(n.xs,xsMax(n)):0;
function xsOver(n,st,now){const cap=stockCap(n,now);let x=0;for(const r of RES)x=Math.max(x,num0(st[r])-cap);return Math.ceil(x);}
function xsMark(n,st,now){const x=xsOver(n,st,now);if(x>0)n.xs=Math.max(Number.isFinite(n.xs)?n.xs:0,x);}
/* the week a moment falls in: its Monday, as a day key and as the time at its midnight */
function ddWeekOf(t){const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return {k:ddDay(d.getTime()),t:d.getTime()};}
/* when the week's legendary task appears */
function ddLegAt(n,W){return W.t+Math.floor(rng(hash(String(n.seed)+':legend:'+W.k))()*DD_LEG_MS);}
function ddLegRoll(n,W,a){
  /* a road task only with room for all its roads (as the rare one) */
  const r=rng(hash(String(n.seed)+':legendk:'+W.k)),ok=k=>{try{if(k==='claim')return landCredits(n)>=4;if(k==='road'&&(n.infra||[]).length>MP_NET_MAX-DD_LEG.road[1])return false;return !!DD_TASKS[k].ok(n);}catch(e){return false;}};
  const keys=Object.keys(DD_LEG).filter(ok);if(!keys.length)return null;const k=keys[Math.floor(r()*keys.length)],[lo,hi]=DD_LEG[k];let g=lo+Math.floor(r()*(hi-lo+1));
  if(k==='iss')g=Math.min(g,Math.max(3,Math.floor(7*1440/(n.freq||FREQ_DEF)*0.6)));
  return {w:W.k,k,g,c:0,p:0,a,e:a+DD_LEG_MS};
}
/* the legendary task to show at a moment: appeared and not yet over, or null */
function ddLegOn(n,now){const L=n&&n.ddl;return L&&now>=L.a&&now<=L.e?L:null;}
const ddrOf=n=>n&&Number.isInteger(n.ddr)&&n.ddr>0?Math.min(n.ddr,DD_RARE_MAX):0;
function ddRare(n,day,q){
  /* a road task only with room in the network for all its roads (Zatra, 4 Dec 2026: three roads drawn at 118 of 120) */
  const r=rng(hash(String(n.seed)+':rare:'+day)),ok=k=>{try{if(k==='claim')return landCredits(n)>=DD_RARE.claim[0];if(k==='road'&&(n.infra||[]).length>MP_NET_MAX-DD_RARE.road[1])return false;return !!DD_TASKS[k].ok(n);}catch(e){return false;}};
  const keys=Object.keys(DD_RARE).filter(ok),taken=new Set((q||[]).map(x=>x[0])),fresh=keys.filter(k=>!taken.has(k)),pool=fresh.length?fresh:keys;
  if(!pool.length)return null;const k=pool[Math.floor(r()*pool.length)],[lo,hi]=DD_RARE[k];let g=lo+Math.floor(r()*(hi-lo+1));
  if(k==='iss')g=Math.min(g,Math.max(2,Math.floor(2880/(n.freq||FREQ_DEF))));
  return {k,g,c:0,p:0};
}
const ddFresh=(n,day,salt)=>{const k=day+(salt||''),q=ddRoll(n,k),r=ddRare(n,k,q);return {d:day,q,c:[0,0,0],p:[0,0,0],...(r?{r}:{})};};
/* the weekly reset: once every seven days a cleared desk can be swapped for a fresh one, an extra day of tasks and credits (n.ddx = when it was last used) */
const DDX_GAP=7*864e5,ddxAt=n=>n&&Number.isFinite(n.ddx)&&n.ddx>0?n.ddx:0,ddxReady=(n,now)=>now-ddxAt(n)>=DDX_GAP;
/* how far one save moved a task on. Starting a building or an upgrade counts once work on it begins, and counts back off
   if it is called off before it is finished (the owner, 24 Nov 2026: a building started and then cancelled still
   counted on the desk). A building waiting in a city's queue counts when its turn comes, at the first save after that:
   taken out of the queue it returns every material, so it could otherwise be ordered and cancelled for nothing.
   o: {now, since}: the save's moment, and when the count being moved began (the desk's day, the legendary task's
   appearance, the week), so that only work started since then counts back off. For those kinds (DD_BACK) the result
   can be below zero; ddStep and its callers keep every count at zero or more. */
const DD_BACK=new Set(['build','xpb','ugb','xu','bu']);
/* the moment a record stood at: its last save, never later than this one */
const ddAt=(m,now)=>m&&Number.isFinite(m.updatedAt)&&m.updatedAt>0?Math.min(m.updatedAt,now):now;
/* work on a building has begun by a moment (a queued one starts later) */
const ddBegun=(b,at)=>!!b&&!(Number.isFinite(b.s)&&b.s>at);
/* a record's buildings whose work had begun by a moment, by city and kind */
function ddBlds(m,at){const o=new Map();for(const c of (m&&m.cities)||[])for(const b of c.b||[])if(ddBegun(b,at))o.set(c.id+'|'+b.k,b);return o;}
/* work called off since `since`: buildings begun and not finished that are gone while their city stays, and (up)
   upgrades not finished that are gone from a building still standing (wh: a Warehouse's levels too) */
function ddGone(n,old,now,since,f,up,wh){
  const cs=new Map((n.cities||[]).map(c=>[c.id,c])),at=ddAt(old,now),off=(a,x)=>!!a&&Number.isFinite(a.s)&&a.s>=since&&a.d>now&&!(x&&x.s===a.s);let m=0;
  for(const c of old.cities||[]){const nc=cs.get(c.id);if(!nc)continue;
    for(const o of c.b||[]){if(f&&!f(o))continue;const b=(nc.b||[]).find(x=>x.k===o.k);
      if(!up){if(!b&&ddBegun(o,at)&&off({s:Number.isFinite(o.s)?o.s:0,d:o.d},null))m++;continue;}
      if(!b)continue;if(off(cxBldExtras(o).uu,cxBldExtras(b).uu))m++;else if(wh&&off(whExtras(o).wu,whExtras(b).wu))m++;}}
  return m;
}
/* a job at the outfitters or the bureau (n.xuw, n.buw): 1 started, -1 called off, 0 neither */
function ddJob(a,b,now,since){return (a&&Number.isFinite(a.s)&&!(b&&b.s===a.s)?1:0)-(b&&Number.isFinite(b.s)&&b.s>=since&&b.d>now&&!(a&&a.s===b.s)?1:0);}
function ddDelta(n,old,k,o){
  const now=o&&Number.isFinite(o.now)?o.now:Date.now(),since=o&&Number.isFinite(o.since)?o.since:0;
  const tl=key=>tallyOf(n,key)-tallyOf(old,key),flNew=()=>{const had=new Set((old.fl||[]).map(e=>e&&e.k+'|'+e.s));return (n.fl||[]).filter(e=>e&&!had.has(e.k+'|'+e.s)).length;};
  if(k==='iss'||k==='claim'||k==='dm')return tl(k);
  if(k==='deal')return tl('deal')+tl('dealok');
  if(k==='exp')return ['exp','exp2','exp3'].filter(f=>n[f]&&n[f].t0&&!(old[f]&&old[f].t0===n[f].t0)).length+flNew();
  if(k==='road'){const had=new Set((old.infra||[]).map(r=>r&&r.id));return (n.infra||[]).filter(r=>r&&r.k==='road'&&!had.has(r.id)).length;}
  if(k==='build'){const had=ddBlds(old,ddAt(old,now));let m=0;for(const id of ddBlds(n,now).keys())if(!had.has(id))m++;return m-ddGone(n,old,now,since);}
  if(k==='xu')return ddJob(n.xuw,old.xuw,now,since);
  if(k==='xpb'){const B=xuByB(),was=ddBlds(old,ddAt(old,now)),hb=b=>!!B[b.k];let m=0;
    for(const [id,b] of ddBlds(n,now)){if(!B[b.k])continue;const o=was.get(id);if(!o){m++;continue;}
      const u=cxBldExtras(b).uu,ou=cxBldExtras(o).uu,w=whExtras(b).wu,ow=whExtras(o).wu;
      if(u&&Number.isFinite(u.s)&&!(ou&&ou.s===u.s))m++;else if(w&&Number.isFinite(w.s)&&!(ow&&ow.s===w.s))m++;}
    return m-ddGone(n,old,now,since,hb)-ddGone(n,old,now,since,hb,true,true);}
  if(k==='lost')return ['exp','exp2','exp3'].filter(f=>n[f]&&n[f].t0&&!(old[f]&&old[f].t0===n[f].t0)&&SITES[n[f].s]&&SITES[n[f].s].lost).length;
  if(k==='fleet')return flNew();
  if(k==='ugb'){const was=new Map();for(const c of old.cities||[])for(const b of c.b||[])was.set(c.id+'|'+b.k,b);let m=0;
    for(const c of n.cities||[])for(const b of c.b||[]){const o=was.get(c.id+'|'+b.k);if(!o)continue;const u=cxBldExtras(b).uu,ou=cxBldExtras(o).uu;if(u&&Number.isFinite(u.s)&&!(ou&&ou.s===u.s))m++;}return m-ddGone(n,old,now,since,null,true);}
  if(k==='svc'){const a=n.svc,b=old.svc;if(!a||!Array.isArray(a.c))return 0;const same=!!b&&b.d===a.d&&Array.isArray(b.c);return a.c.filter((x,i)=>x&&x[3]===1&&!(same&&b.c[i]&&b.c[i][3]===1)).length;}
  if(k==='dig'){const had=new Set((old.dig||[]).map(d=>d&&d.s+'|'+d.t0));return (n.dig||[]).filter(d=>d&&!had.has(d.s+'|'+d.t0)).length;}
  if(k==='city')return tl('cities');
  if(k==='desk')return Math.max(0,(Number.isInteger(n.ddc)?n.ddc:0)-(Number.isInteger(old.ddc)?old.ddc:0));
  if(k==='first')return tl('first');
  if(k==='cov')return tl('cov');
  if(k==='spy')return tl('spy');
  if(k==='gint')return tl('cov:g');
  if(k==='bu')return ddJob(n.buw,old.buw,now,since);
  if(k==='covc')return tl('cov:clean');
  if(k==='rs'){try{const P=rsOf(n),O=rsOf(old);if(!P)return 0;const oq=(O&&O.q)||[],had=new Set(oq.map(e=>e[0]+'|'+e[1])),wasQ=new Set(oq.map(e=>e[0]));let m=(P.q||[]).filter(e=>!had.has(e[0]+'|'+e[1])).length;
    const b0=rsBitsOf(O),b1=rsBitsOf(P);for(let i=0;i<RS_N;i++)if(rsHas(b1,i)&&!rsHas(b0,i)&&!wasQ.has(i))m++;return m;}catch(e){return 0;}}
  if(k==='gtr'){try{const e=edOf(Date.now()),a=entryOf(n,e),b=entryOf(old,e);return Math.max(0,gmTrUsed(a&&a.tr)-gmTrUsed(b&&b.tr));}catch(e){return 0;}}
  if(k==='ld')return tl('ldoff');
  if(k==='tb')return tl('cbof');
  if(k==='mk')return tl('asm:mk');
  if(k==='alc')return tl('alch');
  if(k==='mcl'){try{const a=mcOf(n),b=mcOf(old);return a?a.c.slice(b?b.c.length:0).filter(r=>r.o>=0).length:0;}catch(e){return 0;}}
  /* every Studio in the list, so that one added later counts from its first day (VIT-9N5OM: the airline's did not), and the
     two pages with a card beside them */
  if(k==='std')return STU_ALL.map(x=>x[0]).concat(STU_PAGES).filter(x=>{try{return stuSaved(x,n,old);}catch(e){return false;}}).length;
  return 0;
}
/* a task's move for one save, from the same nation's last record (base): below zero only for work called off (DD_BACK) */
const ddStep=(n,base,k,now,since)=>{if(!base)return 0;const v=ddDelta(n,base,k,{now,since});return DD_BACK.has(k)?v:Math.max(0,v);};
/* a count moved by dv, kept between zero and its goal */
const ddMove=(c,dv,g)=>Math.max(0,Math.min(g,(c||0)+dv));
/* A catch-up for the desks of 23 and 24 Nov 2026: the expedition task began counting fleeting finds on 23 Nov at 15:57Z
   (and only once a tab ran that build), so a party sent before then moved the fleeting-finds task on and not the
   expedition task. On those desks the expedition task is brought up to the fleeting-finds task's count (the parties it
   counted are expeditions-or-fleeting-finds too). dv: the parties this save adds. The legendary task is left alone: it
   counts from when it appeared. This can go once those desks are over. */
const DD_FL_CATCH='2026-11-24';
function ddFleetFloor(D,dv){
  if(!D||typeof D.d!=='string'||D.d>DD_FL_CATCH)return 0;let m=0;
  D.q.forEach(([k,g],i)=>{if(k==='fleet')m=Math.max(m,D.p[i]?(D.c[i]||0):Math.min(g,(D.c[i]||0)+dv));});
  const R=D.r;if(R&&R.k==='fleet')m=Math.max(m,R.p?(R.c||0):Math.min(R.g,(R.c||0)+dv));
  return m;
}
const stkDays=n=>n&&n.stk&&Number.isInteger(n.stk.n)?n.stk.n:0;
/* the allowance follows the stock down, and goes when nothing is over the limit */
COMMIT_HOOKS.push((n,old,now)=>{if(!n||!n.xs)return [];const a=Math.min(xsOf(n),xsOver(n,stockNow(n,now),now));if(a>0)n.xs=a;else delete n.xs;return [];});
/* the kinds of task a nation has ever finished on its desk (n.ddk), for Jack of All Trades */
function ddKind(n,k){if(!DD_TASKS[k])return;const a=Array.isArray(n.ddk)?n.ddk:[];if(!a.includes(k))n.ddk=a.concat(k).slice(0,40);}
landEarned=(f=>function(n){return f.apply(this,arguments)+(n&&Number.isInteger(n.ddc)?n.ddc:0)+ddwOf(n)+DD_RARE_CR*ddrOf(n)+DD_LEG_CR*ddlcOf(n)+ddMoreCr(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+(n&&Number.isInteger(n.ddc)?n.ddc:0)+ddwOf(n)+DD_RARE_CR*ddrOf(n)+DD_LEG_CR*ddlcOf(n)+ddMoreCr(n);})(earnedAt);
/* desk round two's land credits: the weekly goals paid (and, below, presence milestones and new things tried) */
function ddMoreCr(n){let v=0;try{v+=WK_CR*(wgaOf(n)+wgrOf(n))+stkCr(n)+DD_NEW_CR*ddncOf(n);}catch(e){}return v;}
UNLOCK_SOURCES.push({earned:n=>STK_UNLOCKS.slice(0,Math.min(STK_UNLOCKS.length,stkDays(n))),
  how:id=>{const i=STK_UNLOCKS.indexOf(id);return i<0?null:`Day ${i+1} of presence: answer an edict or claim a hex on ${i?i+1+' different days':'any day'}.`;}});
const STK_NOTES=['the Enacted stamp in indigo ink is yours, under Decrees in Customise','a cartouche for your motto is yours, under Banner in Customise','a pennant over your capital on the map is yours, under Banner in Customise'],
  STK_NEXT=['the indigo stamp','a cartouche for your motto','a pennant over your capital'];
/* presence milestones past the first three days (desk round two; the owner: "also compounding land credits and unique
   designs"): at 7, 14, 30, 60 and 100 days of presence a nation gains land credits that double each time (1, 2, 4, 8 and
   16: 31 in all) and a design no other way gives: a wax seal, a motto frame, a decree stamp, a letter paper and a beacon
   over its capital. They follow the presence count (n.stk.n), so they need no record of their own, and a nation already
   past one has it at once. The designs are drawn near the end of the script ("presence milestone designs"). */
const STK_MILES=[{d:7,cr:1,u:'ls-vigil',w:'the Vigil wax seal for your letters, under Stationery in Customise'},
  {d:14,cr:2,u:'m-fortnight',w:'the Fortnight corners for your motto, under Banner in Customise'},
  {d:30,cr:4,u:'s-present',w:'the Present and Correct stamp, under Decrees in Customise'},
  {d:60,cr:8,u:'lp-almanac',w:'Almanac paper for your letters, under Stationery in Customise'},
  {d:100,cr:16,u:'pn-beacon',w:'the Hundred-Day Beacon over your capital, under Banner in Customise'}];
const stkCr=n=>{const d=stkDays(n);let v=0;for(const M of STK_MILES)if(d>=M.d)v+=M.cr;return v;};
const stkNextMile=n=>STK_MILES.find(M=>stkDays(n)<M.d)||null;
Object.assign(UNLOCKS,{'ls-vigil':{k:'seal',n:'Vigil wax',src:'streak'},'m-fortnight':{k:'motto',n:'Fortnight corners',src:'streak'},
  's-present':{k:'stamp',n:'Present and Correct',src:'streak'},'lp-almanac':{k:'paper',n:'Almanac',src:'streak'},'pn-beacon':{k:'pin',n:'Hundred-Day Beacon',src:'streak'}});
UNLOCK_SOURCES.push({earned:n=>STK_MILES.filter(M=>stkDays(n)>=M.d).map(M=>M.u),
  how:id=>{const M=STK_MILES.find(x=>x.u===id);return M?`Day ${M.d} of presence: answer an edict or claim a hex on ${M.d} different days. It brings +${M.cr} land credit${M.cr>1?'s':''} too.`:null;}});
const FFB={anim:null};
/* what the desk just paid, for the card to count up (desk round two): {k: rows done ('q0'..'q2', 'w' the clear desk,
   'r' rare, 'l' legendary), d: the desk's day, from/to: the stock either side, at, t: when the count began} */
const DDJ={a:null};
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return;const mark=n._ddm;delete n._ddm;const out=[],day=ddDay(now);
  /* the same nation's last record, with its tallies: only then are the differences real */
  const base=old&&old.name===n.name&&old.tly&&typeof old.tly==='object'?old:null;
  let G0=null,rt0=null;const just=[],RT=()=>rt0||(rt0=ddRates(n)),snap=()=>{if(!G0)G0=roundStock(stockNow(n,now));};
  const gift=(r,v)=>{snap();const st=stockNow(n,now);st[r]=stockLimit(n,r,num0(st[r])+v,st[r]);n.stock=roundStock(st);n.stockAt=now;};
  if(ddOn()){if(!n.dd||ddLater(day,n.dd.d)){n.dd=ddFresh(n,day);n.dd.t=now;}
  const D=n.dd;if(!D.r){const r0=ddRare(n,D.d,D.q);if(r0)D.r=r0;}ddFix(n,D,RT);const t0=new Date(now).setHours(0,0,0,0),flF=ddFleetFloor(D,ddStep(n,base,'fleet',now,t0));D.q.forEach(([k,goal,ra,rb],i)=>{
    if(D.p[i])return;let dv=k==='visit'||k==='vote'?(mark===k?1:0):ddStep(n,base,k,now,t0);
    if(k==='exp'&&flF>(D.c[i]||0)+dv)dv=flF-(D.c[i]||0);
    if(dv)D.c[i]=ddMove(D.c[i],dv,goal);
    if(D.c[i]>=goal){D.p[i]=1;ddKind(n,k);try{gbBump(n,'ddt',1,now);}catch(e){}const g=ddRowGift(n,D.q[i],RT);for(const [r,v] of g)gift(r,v);just.push('q'+i);out.push(`Desk task done: ${DD_TASKS[k].t(goal)}. ${ddGiftTxt(g,1)}.`);}
  });
  if(D.p.every(Boolean)&&!D.w){D.w=1;n.ddc=(Number.isInteger(n.ddc)?n.ddc:0)+1;const g=Object.keys(DD_CLEAR).map(r=>[r,ddAmt(n,r,DD_CLEAR[r],DD_SHARE.c,RT)]);for(const [r,v] of g)gift(r,v);just.push('w');out.push(`A clear desk: ${ddGiftTxt(g,1)}.`);
    if(ddWeek(n,now)){n.ddw=Math.min(DD_WEEK_MAX,ddwOf(n)+1);out.push('Today’s desk is clear: +2 land credits in your first week, to spend on the map.');}
    else out.push('Today’s desk is clear: +1 land credit to spend on the map.');}
  const R=D.r;if(R&&!R.p){let dv=ddStep(n,base,R.k,now,t0);if(R.k==='exp'&&flF>(R.c||0)+dv)dv=flF-(R.c||0);if(dv)R.c=ddMove(R.c,dv,R.g);
    if(R.c>=R.g){R.p=1;n.ddr=ddrOf(n)+1;ddKind(n,R.k);const g=ddRareOf(n,R,RT);for(const [r,v] of g)gift(r,v);try{gbBump(n,'ddr',1,now);}catch(e){}just.push('r');
      out.push(`Rare task done: ${DD_TASKS[R.k].t(R.g)}. ${ddGiftTxt(g)} and +${DD_RARE_CR} land credits.`);}}
  /* the legendary task: it appears when its moment comes (late, after the last one, if that one was still open), and
     counts from then on */
  {const W=ddWeekOf(now);let L=n.ddl;const open=L&&!L.p&&now<=L.e;
    const grown=+(n.founded||0)>0&&now-n.founded>=DD_WEEK;
    if(grown&&!open&&(!L||L.w!==W.k)){const a=Math.max(ddLegAt(n,W),L&&!L.p&&L.w!==W.k?Math.min(L.e,W.t+DD_LEG_MS):0);
      if(now>=a&&now<W.t+DD_LEG_MS){const nl=ddLegRoll(n,W,a);if(nl){n.ddl=L=nl;out.push(`A legendary task is on your desk: ${DD_TASKS[nl.k].t(nl.g)}. You have seven days, for +${DD_LEG_CR} land credits and ${DD_LEG_GIFT} of every resource.`);}}}
    if(L&&!L.p&&now>=L.a&&now<=L.e&&base){const dv=ddStep(n,base,L.k,now,L.a);if(dv)L.c=ddMove(L.c,dv,L.g);
      if(L.c>=L.g){L.p=1;L.d=now;n.ddlc=ddlcOf(n)+1;ddKind(n,L.k);snap();just.push('l');const st=stockNow(n,now);for(const r of RES)st[r]=num0(st[r])+DD_LEG_GIFT;xsMark(n,st,now);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;try{gbBump(n,'ddl',1,now);}catch(e){}
        out.push(`Legendary task done: ${DD_TASKS[L.k].t(L.g)}. +${DD_LEG_GIFT} of every resource and +${DD_LEG_CR} land credits.${xsOf(n)?' Some of it is over your storage: those resources earn nothing more until you use some, or a Warehouse makes room.':''}`);}}}}
  /* the browser tests' desk switch (EDICTUM_NO_DESK) holds this one back too: drawn by the seed, it paid 25 of every
     resource whenever a suite happened to do the week's new kind, and threw the suite's counts out */
  if(ddOn()){const W=wkKey(now);let N=n.ddn;if(base&&(!N||N.w!==W))N=n.ddn={w:W,k:ddNewRoll(n,W),c:0,p:0};
    if(N&&N.w===W&&N.k&&DD_TASKS[N.k]&&!N.p&&base){const dv=N.k==='visit'||N.k==='vote'?(mark===N.k?1:0):Math.max(0,ddStep(n,base,N.k,now));
      if(dv){N.c=1;N.p=1;n.ddnc=ddncOf(n)+1;ddKind(n,N.k);snap();const st=stockNow(n,now);for(const r of RES)st[r]=stockLimit(n,r,num0(st[r])+DD_NEW_GIFT,st[r]);n.stock=roundStock(st);n.stockAt=now;just.push('n');
        out.push(`Something new, done: ${DD_TASKS[N.k].t(1)}. +${DD_NEW_GIFT} of every resource and +${DD_NEW_CR} land credits.`);}}}
  if(just.length)DDJ.a={k:just,d:n.dd&&n.dd.d,from:G0||{},to:roundStock(n.stock||{}),at:now,t:0};
  if(base&&(!n.stk||ddLater(day,n.stk.d))&&(ddDelta(n,base,'iss')>0||ddDelta(n,base,'claim')>0)){
    const k=Math.min(STK_MAX,stkDays(n)+1);n.stk={n:k,d:day};if(k<=STK_NOTES.length)out.push(`Day ${k} of your presence: ${STK_NOTES[k-1]}.`);
    const M=STK_MILES.find(x=>x.d===k);if(M)out.push(`Day ${k} of your presence: +${M.cr} land credit${M.cr>1?'s':''} and ${M.w}.`);}
  /* the quick first building: its first cart, once, if it still stands */
  const F=n.ffb;
  if(F&&!F.p&&now>=F.d){F.p=1;
    if((n.cities||[]).some(c=>c.id===F.c&&(c.b||[]).some(b=>b.k===F.k&&b.d<=now))){const r=FFB_OUT[F.k],from=num0(stockNow(n,now)[r]);gift(r,FFB_GIFT);
      FFB.anim={k:F.k,r,from:Math.floor(from),to:Math.floor(num0(n.stock[r])),t:0};out.push(`The ${BUILDINGS[F.k].n} ${F.k==='farm'?'are':'is'} working: the first cart brings ${FFB_GIFT} ${resName(r)}.`);}}
  return out;
});
NORM_HOOKS.push((n,d)=>{
  const D=d&&d.dd,okQ=q=>Array.isArray(q)&&czHas(DD_TASKS,q[0])&&Number.isInteger(q[1])&&q[1]>=1&&q[1]<=10&&DD_RES.includes(q[2])&&DD_RES.includes(q[3])&&q[2]!==q[3];
  if(D&&typeof D.d==='string'&&DD_KEY_RX.test(D.d)&&Array.isArray(D.q)&&D.q.length>=1&&D.q.length<=3&&D.q.every(okQ)){
    const L=D.q.length,ar=(a,f)=>Array.from({length:L},(x,i)=>f(Array.isArray(a)?a[i]:0));
    n.dd={d:D.d,q:D.q.map(q=>ddFixOk(q.slice(4,6),2)?q.slice(0,6):q.slice(0,4)),c:ar(D.c,v=>Number.isInteger(v)&&v>0?Math.min(v,10):0),p:ar(D.p,v=>v===1?1:0)};if(D.w===1)n.dd.w=1;
    if(Number.isInteger(D.s)&&D.s>=0&&D.s<L)n.dd.s=D.s;if(Number.isFinite(D.t)&&D.t>0)n.dd.t=D.t;
    const R=D.r;if(R&&czHas(DD_RARE,R.k)&&Number.isInteger(R.g)&&R.g>=1&&R.g<=10){n.dd.r={k:R.k,g:R.g,c:Number.isInteger(R.c)&&R.c>0?Math.min(R.c,R.g):0,p:R.p===1?1:0};if(ddFixOk(R.a,Object.keys(DD_RARE_GIFT).length))n.dd.r.a=R.a.slice();}}
  else delete n.dd;
  if(d&&Number.isInteger(d.ddc)&&d.ddc>0&&d.ddc<=STK_MAX)n.ddc=d.ddc;else delete n.ddc;
  if(d&&Number.isInteger(d.ddw)&&d.ddw>0&&d.ddw<=DD_WEEK_MAX)n.ddw=d.ddw;else delete n.ddw;
  if(d&&Number.isInteger(d.ddr)&&d.ddr>0&&d.ddr<=DD_RARE_MAX)n.ddr=d.ddr;else delete n.ddr;
  if(d&&Number.isInteger(d.ddsw)&&d.ddsw>0&&d.ddsw<=STK_MAX)n.ddsw=d.ddsw;else delete n.ddsw;
  if(d&&Number.isInteger(d.ddnc)&&d.ddnc>0&&d.ddnc<=STK_MAX)n.ddnc=d.ddnc;else delete n.ddnc;
  {const N=d&&d.ddn;if(N&&typeof N.w==='string'&&DD_KEY_RX.test(N.w)&&typeof N.k==='string'&&(N.k===''||czHas(DD_TASKS,N.k)))n.ddn={w:N.w,k:N.k,c:N.c===1?1:0,p:N.p===1?1:0};else delete n.ddn;}
  if(d&&Number.isInteger(d.ddlc)&&d.ddlc>0&&d.ddlc<=DD_LEG_MAX)n.ddlc=d.ddlc;else delete n.ddlc;
  {const v=d&&Number.isFinite(d.xs)&&d.xs>0?Math.min(Math.ceil(d.xs),xsMax(d)):0;if(v>0)n.xs=v;else delete n.xs;}
  {const L=d&&d.ddl;if(L&&typeof L.w==='string'&&DD_KEY_RX.test(L.w)&&czHas(DD_LEG,L.k)&&Number.isInteger(L.g)&&L.g>=1&&L.g<=100&&Number.isFinite(L.a)&&Number.isFinite(L.e)&&L.e>L.a&&L.e-L.a<=DD_LEG_MS){
    n.ddl={w:L.w,k:L.k,g:L.g,c:Number.isInteger(L.c)&&L.c>0?Math.min(L.c,L.g):0,p:L.p===1?1:0,a:L.a,e:L.e};if(Number.isFinite(L.d))n.ddl.d=L.d;}else delete n.ddl;}
  if(d&&Array.isArray(d.ddk)){const v=[...new Set(d.ddk.filter(k=>typeof k==='string'&&czHas(DD_TASKS,k)))].slice(0,40);if(v.length)n.ddk=v;else delete n.ddk;}else delete n.ddk;
  if(d&&Number.isFinite(d.ddx)&&d.ddx>0&&d.ddx<=Date.now()+864e5)n.ddx=d.ddx;else delete n.ddx;
  const K=d&&d.stk;if(K&&Number.isInteger(K.n)&&K.n>0&&K.n<=STK_MAX&&typeof K.d==='string'&&DD_KEY_RX.test(K.d))n.stk={n:K.n,d:K.d};else delete n.stk;
  if(d&&Number.isInteger(d.qb)&&d.qb>0&&d.qb<=QB_MS.length)n.qb=d.qb;else delete n.qb;
  const F=d&&d.ffb;if(F&&FFB_KEYS.includes(F.k)&&typeof F.c==='string'&&F.c.length>0&&F.c.length<=40&&Number.isFinite(F.s)&&Number.isFinite(F.d)&&F.d>=F.s){n.ffb={k:F.k,c:F.c,s:F.s,d:F.d};if(F.p===1)n.ffb.p=1;}else delete n.ffb;
});

/* a new desk in the bell, once, at the moment it was drawn (desk round two) */
NOTIF_SOURCES.push((n,now)=>{if(!n||n.npc||!ddOn())return [];const D=n.dd;if(!D||ddLater(ddDay(now),D.d)||!Number.isFinite(D.t)||D.w)return [];
  const ts=D.q.map(q=>DD_TASKS[q[0]]?DD_TASKS[q[0]].t(q[1]):'').filter(Boolean);if(!ts.length)return [];
  return [{t:D.t,k:'desk',kl:'Today’s desk',txt:`A new desk: ${ts.join('; ')}. Clear all three for a land credit.`,go:'issues',dl:'sel:issues:#dd-h'}];});
NOTIF_SOURCES.push((n,now)=>{const L=ddLegOn(n,now);if(!L||L.p||n.npc)return [];return [{t:L.a,k:'desk',kl:'Today’s desk',txt:`A legendary task is on your desk: ${DD_TASKS[L.k].t(L.g)}. ${fmtWait(L.e-now)} left, for +${DD_LEG_CR} land credits and ${DD_LEG_GIFT} of every resource.`,go:'issues',dl:'sel:issues:#dd-wh'}];});
/* ── weekly goals: the alliance's and the region's (desk round two) ──
   Each nation counts what it did this week in its own record, n.wkc {w, iss, exp, claim, build, deal}, from the same
   differences the desk reads (ddDelta); w is the week's key, the day of its start by weekStart (Monday 08:00 UTC), the
   same for every player wherever they are. The record's shared half reaches every game in the region, so each game sums
   the members' counts for an alliance's goal and the region's players' counts for the region's: no server work. A
   nation's counts are its own word, so each is held to what a week can hold (wkMax) before it is added up.
   The week's goal is a kind and a target fixed by the alliance (or region) and the week, the target growing with the
   number of members. Once it is reached, each member that added to it is paid at its next save, once a week for each
   alliance and once for the region: WK_GIFT of every resource and WK_CR land credits. n.wgd {w, a: alliance ids paid,
   r: 1 once the region's is paid} keeps what was paid this week; n.wga and n.wgr count the goals paid (they add to
   landEarned). */
const WK_PER={iss:25,exp:3,claim:3,build:2,deal:2},WK_REG={iss:20,exp:2,claim:3,build:2},WK_KINDS=Object.keys(WK_PER);
const WK_GIFT=20,WK_CR=2,WK_CNT=5000,WK_PAID_MAX=STK_MAX;
const WK_T={iss:g=>`answer ${g.toLocaleString('en-US')} edicts`,exp:g=>`send ${g.toLocaleString('en-US')} expeditions or parties to fleeting finds`,claim:g=>`claim ${g.toLocaleString('en-US')} hexes`,build:g=>`start ${g.toLocaleString('en-US')} buildings`,deal:g=>`propose or accept ${g.toLocaleString('en-US')} trades`};
const wkKey=now=>new Date(weekStart(now)).toISOString().slice(0,10);
const wkMax=(n,k)=>k==='iss'?Math.ceil(7*1440/Math.max(5,num0(n&&n.freq)||FREQ_DEF))+10:k==='exp'?60:k==='claim'?150:80;
function wkOf(n,k,W){const c=n&&n.wkc;if(!c||c.w!==W)return 0;const v=c[k];return Number.isInteger(v)&&v>0?Math.min(v,wkMax(n,k)):0;}
const wgaOf=n=>n&&Number.isInteger(n.wga)&&n.wga>0?Math.min(n.wga,WK_PAID_MAX):0,wgrOf=n=>n&&Number.isInteger(n.wgr)&&n.wgr>0?Math.min(n.wgr,WK_PAID_MAX):0;
/* the groups a nation belongs to this week: its alliances (no computer members) and its region, each {id, name, recs},
   with the nation's own record (me) in place of the one the region last saw */
function wkAllies(me){try{const my=myId();return alMineAll().map(A=>({id:A.id,name:A.name,recs:A.members.filter(id=>!NPC_SET.has(id)).map(id=>id===my?me:S.world[id]).filter(Boolean)}));}catch(e){return [];}}
function wkRegion(me){try{return {id:REG.id,name:REG.name,recs:allNations().filter(x=>!x.npc).map(x=>x.me&&me?me:x.n).filter(Boolean)};}catch(e){return null;}}
/* a group's goal this week: {k, g target, c done, mine, done} */
function wkGoal(scope,G,W,me){
  const per=scope==='al'?WK_PER:WK_REG,kinds=Object.keys(per),k=kinds[Math.floor(rng(hash(scope+':'+G.id+':'+W))()*kinds.length)];
  const g=per[k]*Math.max(scope==='al'?3:5,G.recs.length),c=G.recs.reduce((s,d)=>s+wkOf(d,k,W),0);
  return {k,g,c,mine:wkOf(me,k,W),done:c>=g};
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||!ddOn())return;const out=[],W=wkKey(now);
  const base=old&&old.name===n.name&&old.tly&&typeof old.tly==='object'?old:null;
  if(base){let c=null;const w0=weekStart(now);for(const k of WK_KINDS){const dv=ddStep(n,base,k,now,w0);if(!dv)continue;
    const cur=c||(n.wkc&&n.wkc.w===W?n.wkc:null),v=cur&&Number.isInteger(cur[k])?cur[k]:0;if(dv<0&&!v)continue;
    if(!c)c=n.wkc&&n.wkc.w===W?{...n.wkc}:{w:W};c[k]=Math.max(0,Math.min(WK_CNT,v+dv));if(!c[k])delete c[k];}if(c)n.wkc=c;}
  const P=n.wgd&&n.wgd.w===W?{w:W,a:(n.wgd.a||[]).slice(),r:n.wgd.r===1?1:0}:{w:W,a:[],r:0};let paid=false;
  const pay=what=>{const st=stockNow(n,now);for(const r of RES)st[r]=stockLimit(n,r,num0(st[r])+WK_GIFT,st[r]);n.stock=roundStock(st);n.stockAt=now;paid=true;
    out.push(`${what}: +${WK_GIFT} of every resource and +${WK_CR} land credits.`);};
  for(const G of wkAllies(n)){if(P.a.includes(G.id)||P.a.length>=8)continue;const g=wkGoal('al',G,W,n);
    if(g.done&&g.mine>0){P.a.push(G.id);n.wga=wgaOf(n)+1;pay(`${G.name} reached its goal for the week`);}}
  if(!P.r){const R=wkRegion(n);if(R&&R.recs.length>=2){const g=wkGoal('rg',R,W,n);if(g.done&&g.mine>0){P.r=1;n.wgr=wgrOf(n)+1;pay(`${R.name} reached its goal for the week`);}}}
  if(paid)n.wgd=P;
  return out;
});
NORM_HOOKS.push((n,d)=>{
  const c=d&&d.wkc;if(c&&typeof c.w==='string'&&DD_KEY_RX.test(c.w)){const o={w:c.w};for(const k of WK_KINDS)if(Number.isInteger(c[k])&&c[k]>0)o[k]=Math.min(c[k],WK_CNT);n.wkc=o;}else delete n.wkc;
  const P=d&&d.wgd;if(P&&typeof P.w==='string'&&DD_KEY_RX.test(P.w)){const a=Array.isArray(P.a)?[...new Set(P.a.filter(x=>typeof x==='string'&&x.length>0&&x.length<=64))].slice(0,8):[];n.wgd={w:P.w,a,r:P.r===1?1:0};}else delete n.wgd;
  if(d&&Number.isInteger(d.wga)&&d.wga>0&&d.wga<=WK_PAID_MAX)n.wga=d.wga;else delete n.wga;
  if(d&&Number.isInteger(d.wgr)&&d.wgr>0&&d.wgr<=WK_PAID_MAX)n.wgr=d.wgr;else delete n.wgr;
});
/* a building ordered into a city's queue counts for the desk once work on it begins (ddDelta): said when the desk has
   an open task it will count for */
function ddQueueNote(n,key,now){
  try{if(!ddOn()||!n||n.npc)return '';const ks=new Set(['build']);if(xuByB()[key])ks.add('xpb');const D=n.dd,open=[];
    if(D&&D.d===ddDay(now)&&Array.isArray(D.q)){D.q.forEach(([k],i)=>{if(!(D.p&&D.p[i])&&ks.has(k))open.push(k);});if(D.r&&!D.r.p&&ks.has(D.r.k))open.push(D.r.k);}
    const L=ddLegOn(n,now);if(L&&!L.p&&ks.has(L.k))open.push(L.k);
    return open.length?' It counts for your daily desk once work on it begins.':'';}catch(e){return '';}
}
/* ── the desk on the edicts page ── */
/* whether a nation can do one of the desk's tasks today (DD_TASKS ok) */
function ddFleetOk(n){try{const t=flNow();if(flOut(n,t)||flReady(n,t))return false;return flAlive(t).some(s=>{const P=flPlan(n,s,t);return !P.why||/^You need/.test(P.why);});}catch(e){return false;}}
function ddUpOk(n){try{const now=Date.now();return cityList(n).some(c=>(c.b||[]).some(b=>{if(!(b.d<=now)||!cxUpgradable(b.k)||cxUps(b,now)>=5)return false;const u=cxBldExtras(b).uu;return !(u&&u.d>now);}));}catch(e){return false;}}
function ddSvcLeft(n){try{return svcOpen(n,Date.now()).length;}catch(e){return 0;}}
function ddDigOk(n){try{return DIG_SITES.some((x,k)=>{const P=digPlan(n,k);return !P.why||/^You need/.test(P.why);});}catch(e){return false;}}
function ddCityOk(n){try{const T=territory(),i=T.byId[myId()];return i!==undefined&&cityList(n).filter(c=>!c.cq).length<maxCities(T,i)&&citySites(T).length>0;}catch(e){return false;}}
function ddRumourOk(n){try{const T=territory(),mi=T.byId[myId()];if(mi===undefined)return false;const D=flDist(T,mi),rg=expRange(n),R=discoveries();return SITES.some((st,si)=>!R.has(si)&&xpSeen(si,n)&&D[st.c]>=0&&D[st.c]<=rg);}catch(e){return false;}}
function ddMark(k){
  const n=S.nation;if(!n||n.npc||!ddOn()||regBlocked()||S.mode==='readonly')return;
  const day=ddDay(Date.now()),D=n.dd&&!ddLater(day,n.dd.d)?n.dd:null,i=(D?D.q:ddRoll(n,day)).findIndex(q=>q[0]===k);
  const N=n.ddn,wantNew=!!N&&N.k===k&&!N.p&&N.w===wkKey(Date.now());
  if((i<0||D&&D.p[i])&&!wantNew)return;const m=clone(n);m._ddm=k;commit(m);saveSoon();
}
/* what leaves no trace in the record (a land deal proposed, a trade offer posted, a motion, a line in the alliance's
   chat) is counted in a tally (achPend, written with the next save), and saved at once when the desk is waiting for it:
   one of today's three, the rare or legendary task, or the week's new one */
function ddPing(k,key){
  try{if(key)achPend(key);const n=S.nation,now=Date.now();if(!n||n.npc||!ddOn()||regBlocked()||S.mode==='readonly')return;
    const day=ddDay(now),D=n.dd&&!ddLater(day,n.dd.d)?n.dd:null,L=ddLegOn(n,now),N=n.ddn;
    const want=D&&(D.q.some((q,i)=>q[0]===k&&!D.p[i])||D.r&&D.r.k===k&&!D.r.p)||L&&L.k===k&&!L.p||N&&N.k===k&&!N.p&&N.w===wkKey(now);
    if(want){commit(clone(n));saveSoon();}}catch(e){}
}
/* The desk on the Edicts page: one box with two rows, Today’s desk and This week’s desk under it (25 December 2026, the
   owner: daily and weekly in one single bar; it was a bar with the whole card under it, which named every task twice).
   A row that is shut has its tasks with their ticks, each open one a button to where it is done; its heading opens it,
   and shuts the other: then the tasks stand under it with their progress, rewards and buttons. Today: the three, the
   rare task, what the desk pays and the presence line. The week: the legendary task, the new-to-you task, the region's
   goal and the alliances' goals. Desk round two: progress bars; one swap a day; rewards as the nation's income makes
   them; and what a save just paid is shown once, the rows that finished lit up and the stock counting up (DDJ, ddCount).
   S.ddTab is the row the player opened this session ('' = both shut). Whoever leaves a row open finds one open the next
   time (DD_FULL): today's while it has something left, else the week's, else neither. */
const DD_FULL='edictum.edDesk';
function ddFull(){if(S.ddFull==null){let v='';try{v=localStorage.getItem(DD_FULL)||'';}catch(e){}S.ddFull=v==='1';}return S.ddFull;}
function ddCard(now){
  const n=S.nation;if(!n||n.npc||!ddOn())return '';
  const day=ddDay(now),D=n.dd&&!ddLater(day,n.dd.d)?n.dd:ddFresh(n,day),sk=stkDays(n),today=!!(n.stk&&!ddLater(day,n.stk.d)),wk=ddWeek(n,now),rt=()=>rt.v||(rt.v=ddRates(n)),ro=S.mode==='readonly';
  const J=DDJ.a&&DDJ.a.d===D.d&&now-DDJ.a.at<15*60000?DDJ.a:null,jk=k=>J&&!J.t&&J.k.includes(k)?' just':'';
  const bar=(c,g,done)=>done?'':`<span class="bar dd-bar" aria-hidden="true"><i style="width:${Math.round(clamp(c/g,0,1)*100)}%"></i></span>`;
  const go=(k,T,done)=>!done&&T.go?`<button type="button" class="btn ghost small-btn" data-act="dd-go" data-k="${k}">${esc(T.go[1])}</button>`:'';
  const L=ddLegOn(n,now),leg=()=>{if(!L)return '';const T=DD_TASKS[L.k],done=!!L.p,c=Math.min(L.g,L.c||0);
    return `<li class="dd-t dd-leg${done?' done':''}${jk('l')}"><span class="dd-i" aria-hidden="true"></span><span class="dd-x"><b><span class="dd-leg-tag">Legendary</span> ${esc(T.t(L.g))}</b><span class="hint">${done?'<span>Done</span>':`<span>${c} of ${L.g}</span> · <span>Time left:</span> <b data-live="ddnext" data-t="${L.e}">${esc(fmtWait(L.e-now))}</b>`} · <b>+${DD_LEG_GIFT} of every resource, +${DD_LEG_CR} land credits</b></span>${bar(c,L.g,done)}</span>${go(L.k,T,done)}</li>`;};
  const rows=()=>D.q.map((q,i)=>{const [k,goal]=q,T=DD_TASKS[k],done=!!D.p[i],c=Math.min(goal,D.c[i]||0),g=ddRowGift(n,q,rt);
    const sw=!ro&&n.dd===D&&ddSwapOk(D,i)?` · <button type="button" class="linkish small dd-sw" data-act="dd-swap" data-i="${i}" title="Trade this task for another, once a day">Swap</button>`:D.s===i&&!done?' · <span>swapped in today</span>':'';
    return `<li class="dd-t${done?' done':''}${jk('q'+i)}"><span class="dd-i" aria-hidden="true"></span><span class="dd-x"><b>${esc(T.t(goal))}</b><span class="hint">${done?'<span>Done</span>':`<span>${c} of ${goal}</span>`} · <span>${esc(ddGiftTxt(g))}</span>${sw}</span>${bar(c,goal,done)}</span>${go(k,T,done)}</li>`;}).join('');
  const R=D.r||ddRare(n,D.d,D.q),rare=()=>{if(!R)return '';const T=DD_TASKS[R.k],done=!!R.p,c=Math.min(R.g,R.c||0);
    return `<li class="dd-t dd-rare${done?' done':''}${jk('r')}"><span class="dd-i" aria-hidden="true"></span><span class="dd-x"><b><span class="dd-rare-tag">Rare</span> ${esc(T.t(R.g))}</b><span class="hint">${done?'<span>Done</span>':`<span>${c} of ${R.g}</span>`} · <span>${esc(ddGiftTxt(ddRareOf(n,R,rt)))}</span> · <b>+${DD_RARE_CR} land credits</b></span>${bar(c,R.g,done)}</span>${go(R.k,T,done)}</li>`;};
  const N=n.ddn&&n.ddn.w===wkKey(now)&&n.ddn.k&&DD_TASKS[n.ddn.k]?n.ddn:null;
  const newRow=()=>{if(!N)return '';const T=DD_TASKS[N.k];return `<li class="dd-t dd-new${N.p?' done':''}${jk('n')}"><span class="dd-i" aria-hidden="true"></span><span class="dd-x"><b><span class="dd-new-tag">New to you</span> ${esc(T.t(1))}</b><span class="hint"><span>${N.p?'Done this week':'Something you have never done, this week'}</span> · <span>+${DD_NEW_GIFT} of every resource, +${DD_NEW_CR} land credits</span></span></span>${go(N.k,T,N.p)}</li>`;};
  const gain=J?RES.map(r=>[r,Math.floor(num0(J.from[r])),Math.floor(num0(J.to[r]))]).filter(([r,f,t])=>t>f):[];
  const gainP=gain.length?`<p class="dd-gain"><span class="lbl">In store</span>${gain.map(([r,f,t])=>`<span class="dd-g">${esc(cap1(resName(r)))} <b data-dd-from="${f}" data-dd-to="${t}">${J.t?t:f}</b> <i>+${t-f}</i></span>`).join('')}</p>`:'';
  const nextAt=ddNextAt(now,D),again=D.w&&!ro&&ddxReady(n,now),reset=again?'<div class="row dd-x-row"><button type="button" class="btn small-btn" data-act="dd-reset">Weekly reset: three new tasks now</button><span class="hint">Once every seven days: a fresh desk today, with its own land credit.</span></div>':D.w&&!ro?`<p class="hint">Weekly reset ready again in <b>${esc(fmtWait(ddxAt(n)+DDX_GAP-now))}</b>.</p>`:'';
  const W=wkWeek(n,now),dayLeft=D.q.some((q,i)=>!D.p[i])||!!(R&&!R.p),weekLeft=!!(L&&!L.p||N&&!N.p||W.left),fresh=k=>!!J&&!J.t&&J.k.includes(k);
  const tab=S.ddTab!=null?S.ddTab:!ddFull()?'':fresh('w')?'day':fresh('l')||fresh('n')?'week':dayLeft?'day':weekLeft?'week':'';
  /* a shut row: its tasks with their ticks (an open row's details are only worked out when it is open: rewards follow the income) */
  const tick='<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.500 4.500L19 7.500"/></svg>';
  const mini=(w,done,k,x,sr)=>{const T=k&&DD_TASKS[k];return `<li class="dd-s${x?' dd-s-'+x:''}${done?' done':''}"><i aria-hidden="true">${done?tick:''}</i>${sr?`<span class="u-sr"><span>${sr}</span>: </span>`:''}${done?`<span>${w}</span><span class="u-sr">, done</span>`:T&&T.go?`<button type="button" data-act="dd-go" data-k="${k}" title="${esc(T.go[1])}">${w}</button>`:`<span>${w}</span>`}</li>`;};
  const task=(k,g,c,done,x,sr)=>mini(`<span>${esc(DD_TASKS[k].t(g))}</span>${g>1&&!done?` <span class="dd-sc">${Math.min(g,c||0)}/${g}</span>`:''}`,done,k,x,sr);
  const dayS=D.q.map(([k,g],i)=>task(k,g,D.c[i],!!D.p[i])).join('')+(R?task(R.k,R.g,R.c,!!R.p,'rare','Rare'):'');
  const weekS=(L?task(L.k,L.g,L.c,!!L.p,'leg','Legendary'):'')+(N?task(N.k,1,0,!!N.p,'new','New to you'):'')
    +W.sum.map(g=>mini(`${g.n?esc(g.n)+': ':''}<span>${esc(g.t)}</span>${g.of?` <span class="dd-sc">${g.c.toLocaleString('en-US')}/${g.of.toLocaleString('en-US')}</span>`:''}`,g.done,'','wk')).join('');
  const dayP=()=>`<ol class="dd-l dd-l-day">${rows()}${rare()}</ol>
    <p class="dd-f">${D.w?(wk?'Your desk is clear: today’s two land credits are yours.':'Your desk is clear: today’s land credit is yours.'):wk?'Clear all three for <b>+2 land credits</b>, double in your first week.':'Clear all three for <b>+1 land credit</b>.'}</p>
    ${reset}<p class="hint dd-stk">${stkLine(n,sk,today)}</p>`;
  const none='<p class="hint dd-none">Nothing running this week.</p>',weekP=()=>weekS?`<ol class="dd-l dd-l-wk">${leg()}${newRow()}${W.html}</ol>`:none;
  const until=(l,t)=>`<span class="hint dd-until"><span>${l}</span> <b data-live="ddnext" data-t="${t}">${esc(fmtWait(t-now))}</b></span>`,chev='<svg class="dd-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  const row=(k,id,name,sum,mid,end,pane)=>{const on=tab===k;return `<div class="dd-r${on?' on':''}"><h2 id="${id}"><button type="button" class="dd-r-h" data-act="dd-tab" data-t="${k}" aria-expanded="${on}"${on?` aria-controls="dd-p-${k}"`:''}>${chev}${name}</button></h2>${on?mid:sum}<span class="dd-s-end">${end}</span></div>${on?`<div class="dd-pane" id="dd-p-${k}">${pane()}${gainP&&J.k.some(x=>(x==='l'||x==='n')===(k==='week'))?gainP:''}</div>`:''}`;};
  return `<section class="dd" aria-label="Your desk">${row('day','dd-h','Today’s desk',`<ol class="dd-s-l">${dayS}</ol>`,until('New tasks in',nextAt)+(fresh('w')?'<span class="dd-stamp" aria-hidden="true">Cleared</span>':''),
      again&&tab!=='day'?'<button type="button" class="btn ghost small-btn" data-act="dd-reset">Three new tasks</button>':`<span class="dd-s-gift">${D.w?'All done':wk?'+2 land credits':'+1 land credit'}</span>`,dayP)}
    ${row('week','dd-wh','This week’s desk',weekS?`<ol class="dd-s-l">${weekS}</ol>`:none,'',W.due&&!(tab==='week'&&/data-act="wk-collect"/.test(W.html))?'<button type="button" class="btn small-btn" data-act="wk-collect">Collect</button>':until('Time left:',weekStart(now)+7*864e5),weekP)}</section>`;
}
/* the week's goals on the desk, under This week: the region's, then one for each of the nation's alliances. Two
   alliances or more fold into one line (2026-11-23, the owner's pick 7 of the readability ideas), with how many goals
   there are and how many are reached; S.ddAl opens it for the session. {html, left: goals whose share is not yet paid,
   due: shares waiting to be collected, sum: the goals as the shut row has them, {n whose, t what, c of, done}} */
function wkWeek(n,now){
  const out={html:'',left:0,due:0,sum:[]};if(!n||n.npc)return out;const W=wkKey(now),P=n.wgd&&n.wgd.w===W?n.wgd:null,end=weekStart(now)+7*864e5,h=[];
  const R=wkRegion(n);const due=(g,paid)=>g.done&&g.mine>0&&!paid,say=(name,g,paid,t)=>out.sum.push({n:name,t,c:Math.min(g.c,g.g),of:g.done?0:g.g,done:paid});
  if(R&&R.recs.length>=2){const g=wkGoal('rg',R,W,n),paid=!!(P&&P.r),t=`${WK_T[g.k](g.g)} together`;if(!paid)out.left++;if(due(g,paid))out.due++;say(R.name,g,paid,t);h.push(wkRow('Region',R.name,g,paid,t,end,now));}
  const A=wkAllies(n).map(G=>{const g=wkGoal('al',G,W,n),paid=!!(P&&P.a.includes(G.id));return {G,g,paid};});
  const wait=A.filter(x=>due(x.g,x.paid)).length;out.left+=A.filter(x=>!x.paid).length;out.due+=wait;if(S.mode==='readonly')out.due=0;
  const rows=A.map(x=>wkRow('Alliance',x.G.name,x.g,x.paid,`${WK_T[x.g.k](x.g.g)} between you`,end,now));
  if(A.length>=2){const open=!!S.ddAl,reached=A.filter(x=>x.g.done).length,all=A.every(x=>x.paid);
    const f=A.reduce((s,x)=>s+clamp(x.g.c/x.g.g,0,1),0)/A.length;
    h.push(`<li class="dd-t dd-wk dd-wk-sum${all?' done':''}"><span class="dd-i" aria-hidden="true"></span><span class="dd-x"><b><span class="dd-wk-tag">Alliances · this week</span> <span>${A.length} alliance goals · ${reached} reached</span></b><span class="hint">${wait?`<span>${wait===1?'1 share waiting for you':wait+' shares waiting for you'}</span> · `:''}<span>+${WK_GIFT} of every resource, +${WK_CR} land credits for each goal reached</span></span>${all?'':`<span class="bar dd-bar" aria-hidden="true"><i style="width:${Math.round(f*100)}%"></i></span>`}</span><button type="button" class="btn ghost small-btn" id="dd-al" data-act="dd-al" aria-expanded="${open}" aria-controls="dd-pane">${open?'Hide':'Show'}</button></li>`);
    out.sum.push({n:'',t:`${A.length} alliance goals · ${reached} reached`,c:0,of:0,done:all});if(open)h.push(...rows);}
  else{for(const x of A)say(x.G.name,x.g,x.paid,`${WK_T[x.g.k](x.g.g)} between you`);h.push(...rows);}
  out.html=h.join('');return out;
}
function wkRow(tag,name,g,paid,what,end,now){
  const c=Math.min(g.c,g.g),ro=S.mode==='readonly';
  const st=paid?'<span>Reached, and your share is paid</span>':g.done?(g.mine?'<span>Reached: your share is waiting</span>':'<span>Reached: add one of your own this week to share the reward</span>'):`<span>${c.toLocaleString('en-US')} of ${g.g.toLocaleString('en-US')}</span> · <span>yours: ${g.mine}</span> · <span>Time left:</span> <b data-live="ddnext" data-t="${end}">${esc(fmtWait(end-now))}</b>`;
  const btn=g.done&&g.mine&&!paid&&!ro?'<button type="button" class="btn small-btn" data-act="wk-collect">Collect</button>':'';
  return `<li class="dd-t dd-wk${paid?' done':''}"><span class="dd-i" aria-hidden="true"></span><span class="dd-x"><b><span class="dd-wk-tag">${tag} · this week</span> ${esc(name)}: <span>${esc(what)}</span></b><span class="hint">${st} · <span>+${WK_GIFT} of every resource, +${WK_CR} land credits each</span></span>${g.done?'':`<span class="bar dd-bar" aria-hidden="true"><i style="width:${Math.round(clamp(c/g.g,0,1)*100)}%"></i></span>`}</span>${btn}</li>`;
}
/* the region's goal on the region page: how far it is, and who has added most */
function wkRegionCard(all,now){
  const me=S.nation,R=wkRegion(me);if(!R||R.recs.length<2)return '';
  const W=wkKey(now),g=wkGoal('rg',R,W,me),end=weekStart(now)+7*864e5,c=Math.min(g.c,g.g);
  const top=all.filter(x=>!x.npc).map(x=>[x,wkOf(x.me&&me?me:x.n,g.k,W)]).filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,5);
  return `<section class="rgn-card wk-card" aria-labelledby="wk-rg-h"><p class="eyebrow">This week’s goal</p><h2 class="h3" id="wk-rg-h">${esc(cap1(WK_T[g.k](g.g)))} together</h2>
    <span class="bar wk-bar" aria-hidden="true"><i style="width:${Math.round(clamp(c/g.g,0,1)*100)}%"></i></span>
    <p class="hint"><b>${g.done?'Reached.':`${c.toLocaleString('en-US')} of ${g.g.toLocaleString('en-US')}`}</b> · <span>Time left:</span> <b>${esc(fmtWait(end-now))}</b></p>
    <p class="hint"><span>Every nation that adds to it gets +${WK_GIFT} of every resource and +${WK_CR} land credits once it is reached.</span>${me&&!me.npc?` <span>Yours so far: ${g.mine}.</span>`:''}</p>
    ${top.length?`<ol class="wk-top">${top.map(([x,v])=>`<li><span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span>${nationLink(x.id,x.n.name,x.me)}<span class="wk-v">${v}</span></li>`).join('')}</ol>`:'<p class="hint">Nobody has added to it yet this week.</p>'}
  </section>`;
}
/* the presence line under the desk */
function stkLine(n,sk,today){
  const steps=STK_UNLOCKS.map((x,i)=>i+1).concat(STK_MILES.map(M=>M.d)),M=stkNextMile(n);
  const dots=`<span class="lc-dots" aria-hidden="true">${steps.map(d=>`<i${d<=sk?' class="on"':''}></i>`).join('')}</span>`;
  const nx=sk<STK_UNLOCKS.length?`next: ${STK_NEXT[sk]}`:M?`next: day ${M.d}, +${M.cr} land credit${M.cr>1?'s':''} and ${UNLOCKS[M.u].n}`:'every presence reward earned';
  return `${dots}<span>${sk?`Presence: day ${sk}`:'Presence: not started'}</span> · <span>${esc(nx)}</span> · <span>${today?'Today counts.':'Answer an edict or claim a hex today to count it.'}</span> <span>A missed day only pauses it.</span>`;
}
/* the stock a save just paid counts up while the player watches, once; the lit rows go when they leave the page */
function ddCount(){
  const A=DDJ.a;if(!A||A.t)return;const els=[...document.querySelectorAll('.dd-gain b[data-dd-to]')];if(!els.length)return;A.t=performance.now()||1;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){for(const el of els)el.textContent=el.dataset.ddTo;return;}
  const step=t=>{const u=Math.min(1,(t-A.t)/1800),e=1-Math.pow(1-u,3);let on=false;
    for(const el of els){if(!el.isConnected)continue;on=true;const f=+el.dataset.ddFrom,to=+el.dataset.ddTo;el.textContent=Math.round(f+(to-f)*e);}
    if(u<1&&on)requestAnimationFrame(step);};
  requestAnimationFrame(step);
}
go=(f=>function(v){if(DDJ.a&&DDJ.a.t)DDJ.a=null;return f.apply(this,arguments);})(go);
/* the desk's tasks left today, as a second, outlined number on the Edicts menu item (desk round two) */
function ddLeft(n,now){try{if(!n||n.npc||!ddOn()||regBlocked())return 0;const day=ddDay(now),D=n.dd&&!ddLater(day,n.dd.d)?n.dd:null;if(!D)return 3;return D.w?0:D.q.filter((q,i)=>!D.p[i]).length;}catch(e){return 0;}}
navBadges=(f=>function(){const b=f.apply(this,arguments),k=ddLeft(S.nation,Date.now());if(k)(b.issues=b.issues||[]).push({h:`<span class="badge badge-dd" aria-hidden="true">${k}</span>`,t:k===1?'1 desk task left today':k+' desk tasks left today'});return b;})(navBadges);
navSigOf=(f=>function(){return f.apply(this,arguments)+'|dd'+ddLeft(S.nation,Date.now());})(navSigOf);
issuesView=(f=>function(v,now){const h=f.apply(this,arguments),c=ddCard(now||Date.now());return c?h.replace('</header>',()=>'</header>'+c):h;})(issuesView);
asmVote=(f=>function(){const r=f.apply(this,arguments);Promise.resolve(r).then(ok=>{if(ok)ddMark('vote');},()=>{});return r;})(asmVote);
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='dd-go'){const T=DD_TASKS[el.dataset.k];if(!T||!T.go)return;if(el.dataset.k==='xu'){S.xuOpen=true;S.xpTab='next';}if(el.dataset.k==='lost'){S.xpF='lost';S.xpTab='next';}if(el.dataset.k==='fleet'){S.xpF='fl';S.xpTab='next';}if(el.dataset.k==='dig'){S.museumFor=null;S.muHall='digs';S.colDetail=null;S.muRen=false;}
    try{const k=el.dataset.k;if(k==='rs')RSU.tab='tree';if(k==='ld')AL.tab='land';if(k==='alc'){AL.tab='alliance';AL.sub='channel';}
      if(k==='tb'){CB.form=true;CB.f={reg:REG.id,ti:'',x:'[offer: 10 goods for 10 iron]',tg:'trade'};}
      if(k==='mk'){ASMX.tab='prop';S.asmDraft={cat:'commend',g:0,ti:'',tx:''};}
      if(k==='mcl'){const x=(S.nation.inbox||[]).find(e=>mcK(e.id)>=0);if(x){edictOpen(x.id,x.at);return;}}
      if(k==='std')requestAnimationFrame(()=>requestAnimationFrame(()=>{const x=document.getElementById('cz-studios');if(x)x.scrollIntoView({block:'start'});}));}catch(e){}if(T.go[0]==='intel'){S.ibTab='ops';if(el.dataset.k==='gint')S.cvK='g';if(el.dataset.k==='spy')S.cvK='w';if(el.dataset.k==='bu')S.ibBuOpen=true;}go(T.go[0]);
    if(el.dataset.k==='xu')requestAnimationFrame(()=>{const x=document.getElementById('xu');if(x){x.open=true;x.scrollIntoView({block:'start'});}});if(el.dataset.k==='road'&&pgAvailable(S.nation,'map')){S.mpMode='transport';render();}return;}
  /* a row of the desk opens, or shuts again; the heading stays where it was on the screen, whatever closed above it */
  if(a==='dd-tab'){const t=el.dataset.t==='week'?'week':'day',shut=el.getAttribute('aria-expanded')==='true',at=el.getBoundingClientRect().top,own=!!el.closest('.dd'),head=()=>document.querySelector(`.dd-r-h[data-t="${t}"]`);
    S.ddTab=shut?'':t;S.ddFull=!shut;try{if(shut)localStorage.removeItem(DD_FULL);else localStorage.setItem(DD_FULL,'1');}catch(x){}render();
    const b=head();if(b&&own)window.scrollBy({top:b.getBoundingClientRect().top-at,behavior:'instant'});requestAnimationFrame(()=>{const b=head();if(b)b.focus({preventScroll:true});});return;}
  if(a==='dd-al'){S.ddAl=el.getAttribute('aria-expanded')!=='true';render();requestAnimationFrame(()=>{const b=document.querySelector('[data-act="dd-al"]');if(b)b.focus({preventScroll:true});});return;}
  if(a==='dd-swap'){const n=S.nation,now=Date.now(),i=+el.dataset.i;if(n.npc||!ddOn()||regBlocked()||S.mode==='readonly')return;
    const day=ddDay(now);if(!n.dd||ddLater(day,n.dd.d)||!ddSwapOk(n.dd,i))return;const nk=ddSwapPick(n,n.dd);if(!nk){toast('There is no other task to swap in today.');return;}
    const m=clone(n),q=m.dd.q[i];m.dd.q[i]=[nk[0],nk[1],...q.slice(2)];m.dd.c[i]=0;m.dd.s=i;m.ddsw=Math.min(STK_MAX,(Number.isInteger(m.ddsw)?m.ddsw:0)+1);commit(m);saveSoon();render();toast(`Swapped in: ${DD_TASKS[nk[0]].t(nk[1])}.`);
    requestAnimationFrame(()=>{const h=document.getElementById('dd-h');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}});return;}
  if(a==='wk-collect'){const n=S.nation;if(n.npc||!ddOn()||regBlocked()||S.mode==='readonly')return;commit(clone(n));saveSoon();render();return;}
  if(a==='dd-reset'){const n=S.nation,now=Date.now();if(n.npc||!ddOn()||regBlocked()||S.mode==='readonly'||!ddxReady(n,now))return;
    const day=ddDay(now);if(!n.dd||ddLater(day,n.dd.d)||!n.dd.w)return;
    const m=clone(n);m.ddx=now;m.dd=ddFresh(m,day,':x'+now);m.dd.t=now;commit(m);saveSoon();render();toast('Weekly reset: three new tasks on your desk.');return;}
  if(a==='ffb-start'){ffbStart(el.dataset.k);return;}
  if(a==='ffb-x'){FFB.anim=null;render();return;}
});

/* ── presence rewards: the indigo stamp, the motto cartouche and the pennant over the capital ── */
uxUnlockInfo=(f=>function(id){return UNLOCKS[id]&&UNLOCKS[id].src==='streak'?{label:'View your presence',view:'issues',target:'.dd'}:f.apply(this,arguments);})(uxUnlockInfo);
czStampArt=(f=>function(s){return s==='s-indigo'?'<span class="cz-enx cz-enx-ind">Enacted</span>':f.apply(this,arguments);})(czStampArt);
czStampArt=(f=>function(s){return s==='s-present'?'<span class="cz-enx cz-enx-pres">Present<span>and correct</span></span>':f.apply(this,arguments);})(czStampArt);
hero=(f=>function(n){const h=f.apply(this,arguments);let m='';try{m=cz(n).m;}catch(e){}return m?h.replace('<p class="hero-motto">',`<p class="hero-motto mf-${m.slice(2)}">`):h;})(hero);
function pnSVG(id,n){
  const col=nationColor(n),pen=id==='pn-pennant'?`<path d="M45,46V16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M45,16L66,22L45,28Z" fill="${col}" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><circle cx="45" cy="16" r="2" fill="currentColor"/>`:'';
  return `<svg class="cz-pn" viewBox="0 0 80 60" aria-hidden="true"><path d="M14,40L28,32L44,36L62,30L70,42L54,52L30,54Z" fill="${col}" fill-opacity=".35" stroke="${col}" stroke-width="1.5"/><circle cx="40" cy="46" r="6" fill="var(--sheet)"/><circle cx="40" cy="46" r="4.2" fill="currentColor"/>${pen}</svg>`;
}
/* on top of the city drawings, lower right of the capital, and moved down clear of any name label */
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];g.lineCap='round';g.lineJoin='round';
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-pennant')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const pole=new Path2D(),flag=new Path2D();pole.moveTo(bx,by);pole.lineTo(bx,top);flag.moveTo(bx,top);flag.lineTo(bx+17*u,top+5*u);flag.lineTo(bx,top+10*u);flag.closePath();
    /* a paper halo first, so the pennant reads on land of its own colour */
    g.strokeStyle=M.col.sheet;g.lineWidth=4.5;g.stroke(pole);g.stroke(flag);
    g.strokeStyle=M.col.ink;g.lineWidth=1.7;g.stroke(pole);g.fillStyle=x.col;g.fill(flag);g.lineWidth=1.2;g.stroke(flag);
    g.beginPath();g.arc(bx,top,1.9*u,0,Math.PI*2);g.fillStyle=M.col.ink;g.fill();});
}});

/* ── the quick first building ── */
function ffbOffer(n){
  if(!n||n.npc||n.ffb||cellOf(n.loc)<0||tallyOf(n,'build')>0||(n.cities||[]).some(c=>(c.b||[]).length))return null;
  let ct=null;try{const cap=cellOf(n.loc);ct=myCityStates().mine.find(c=>c.c===cap);}catch(e){}if(!ct)return null;
  const st=stockNow(n,Date.now()),opts=FFB_KEYS.map(k=>({k,r:FFB_OUT[k],why:(buildProblem(n,ct,k,st)||{}).t||''}));
  /* what can be built first, a farm or sawmill before the Market Hall (its stock is what the player watches grow),
     then whatever the nation has least of */
  opts.sort((a,b)=>(!!a.why-!!b.why)||((a.k==='market')-(b.k==='market'))||(num0(st[a.r])-num0(st[b.r])));
  return opts.some(x=>!x.why)?{ct,opts}:null;
}
function ffbStart(key){
  const n0=S.nation,o=ffbOffer(n0),opt=o&&o.opts.find(x=>x.k===key);
  if(!opt||opt.why){toast(opt&&opt.why?opt.why:'The quick first building is no longer on offer.');render();return;}
  const now=Date.now(),st=stockNow(n0,now),m=ensureCities(clone(n0)),c=m.cities.find(x=>x.id===o.ct.id);if(!c)return;
  const cost=bCost(n0,key);for(const r of RES)st[r]-=cost[r]||0;m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;
  c.b.push({k:key,s:now,d:now+regMs(FFB_MS),p:cost});m.ffb={k:key,c:c.id,s:now,d:now+regMs(FFB_MS)};
  commit(m);saveSoon();render();toast(`Builders are on site: the ${BUILDINGS[key].n} in ${cityLabel(m,c)} will be ready in ${fmtDur(FFB_MS)}.`);
}
function ffbCard(){
  const n=S.nation;if(!n||n.npc)return '';const now=Date.now(),F=n.ffb,city=id=>{const c=(n.cities||[]).find(x=>x.id===id);return c?cityLabel(n,c):n.capital;};
  if(F&&!F.p&&F.d>now){const B=BUILDINGS[F.k];
    return `<section class="ffb is-on" aria-labelledby="ffb-h"><div class="ffb-b"><p class="eyebrow">Your first building</p><h2 class="ffb-t" id="ffb-h">The ${esc(B.n)} going up in ${esc(city(F.c))}</h2>
      <span class="bar ffb-bar" aria-hidden="true"><i data-live="ffbbar" data-s="${F.s}" data-d="${F.d}" style="width:${clamp((now-F.s)/(F.d-F.s)*100,0,100).toFixed(1)}%"></i></span>
      <p class="hint">Ready in <b data-live="ffb" data-d="${F.d}">${esc(fmtDur(F.d-now))}</b>. Its first cart brings ${FFB_GIFT} ${esc(resName(FFB_OUT[F.k]))}.</p></div></section>`;}
  const A=FFB.anim;
  if(A&&F&&F.p&&A.k===F.k){const B=BUILDINGS[A.k];
    return `<section class="ffb is-done" aria-labelledby="ffb-h"><div class="ffb-b"><p class="eyebrow">Your first building</p><h2 class="ffb-t" id="ffb-h">The ${esc(B.n)} ${A.k==='farm'?'are':'is'} working</h2>
      <p class="ffb-stock"><span class="lbl">${esc(cap1(resName(A.r)))} in store</span> <b class="ffb-n" data-ffb-to="${A.to}">${A.t?A.to:A.from}</b> <span class="ffb-plus">+${A.to-A.from}</span></p></div><button type="button" class="linkish small" data-act="ffb-x">Close</button></section>`;}
  const o=ffbOffer(n);if(!o)return '';const best=o.opts[0],B=BUILDINGS[best.k],alt=o.opts.slice(1).filter(x=>!x.why);
  return `<section class="ffb" aria-labelledby="ffb-h"><div class="ffb-b"><p class="eyebrow">Your first building</p><h2 class="ffb-t" id="ffb-h">A quick start in ${esc(n.capital)}</h2>
    <p>Builders can put up your first building in <b>${esc(fmtDur(FFB_MS))}</b> instead of hours. <b>${esc(B.n)}</b>: ${esc(B.d)} It costs ${esc(costText(bCost(n,best.k)))}.</p></div>
    <div class="ffb-a"><button type="button" class="btn ffb-go" data-act="ffb-start" data-k="${best.k}">Build the ${esc(B.n)} · ${esc(fmtDur(FFB_MS))}</button>${alt.length?`<span class="hint">Or ${alt.map(x=>`<button type="button" class="linkish small" data-act="ffb-start" data-k="${x.k}">the ${esc(BUILDINGS[x.k].n)}</button>`).join(' or ')}</span>`:''}</div></section>`;
}
worldMapView=(f=>function(){const h=f.apply(this,arguments),c=ffbCard();return c?h.replace('<div class="map-layout',c+'<div class="map-layout'):h;})(worldMapView);
citiesView=(f=>function(){const h=f.apply(this,arguments),c=ffbCard();return c?h.replace('</header>','</header>'+c):h;})(citiesView);
/* the stock counts up while the player watches; the finished card goes when they leave the page */
function ffbCount(){
  const A=FFB.anim,el=document.querySelector('.ffb-n');if(!A||!el||A.t)return;A.t=performance.now();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=A.to;return;}
  const step=t=>{if(!el.isConnected)return;const u=Math.min(1,(t-A.t)/2600),e=1-Math.pow(1-u,3);el.textContent=Math.round(A.from+(A.to-A.from)*e);if(u<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);
}
go=(f=>function(v){if(FFB.anim&&FFB.anim.t)FFB.anim=null;return f.apply(this,arguments);})(go);
render=(f=>function(){const r=f.apply(this,arguments);try{if(S.view==='visit'&&S.visit&&S.visit!==myId())ddMark('visit');ffbCount();ddCount();}catch(e){}return r;})(render);
/* a second-by-second clock for the build and the desk. A finished build saves at once; a new day's tasks are
   saved when the desk is on screen (any other save draws them too), so the three shown are the three kept */
setInterval(()=>{
  const n=S.nation;if(!n||document.hidden)return;const now=Date.now();
  document.querySelectorAll('[data-live="ffb"]').forEach(el=>{el.textContent=fmtDur(Math.max(0,+el.dataset.d-now));});
  document.querySelectorAll('[data-live="ffbbar"]').forEach(el=>{const a=+el.dataset.s,b=+el.dataset.d;el.style.width=clamp((now-a)/(b-a)*100,0,100).toFixed(1)+'%';});
  document.querySelectorAll('[data-live="ddnext"]').forEach(el=>{el.textContent=fmtWait(Math.max(0,+el.dataset.t-now));});
  if(n.npc||regBlocked()||S.mode==='readonly')return;
  if(n.ffb&&!n.ffb.p&&now>=n.ffb.d||n.name&&S.view==='issues'&&document.querySelector('.dd')&&(!n.dd||ddLater(ddDay(now),n.dd.d))){commit(clone(n));render();}
},1000);

