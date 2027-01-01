/* ───────── The Chancery Club's comfort extras (20 December 2026, the owner's picks 5, 6 and 12) ─────────
   Comfort only, never strength: a member and a player who is not, making the same choices, end with the same nation.
   5  The letter desk: labels of your own (up to eight, beside the five everyone has) and pinned letters (ten in a
      conversation, forty in all). They are kept in the letters' own settings (dmx.cl, dmx.pl), in the half of the
      record only its player reads (src/shim.js OWN_KEYS), so they follow the player to every device.
   6  Letter templates: up to twelve saved letters (dmx.tp), the names in them kept as {THEM} and {ME}.
   12 Your layout: the Overview of your nation in your own order, with sections hidden (n.nvo, saved with the nation),
      and a compact layout on this device (edictum.compact).
   What a member made stays theirs after a membership ends: labels, pins and templates still show and can be used or
   taken away, and the layout stays as it was (Back to the usual Overview always works). Making new ones, or changing
   the layout, waits for the Club. ── */
const CCD_LB_MAX=8,CCD_PIN_PEER=10,CCD_PIN_ALL=40,CCD_TP_MAX=12;
const CCD_COLOURS=['Blue','Orange','Green','Amber','Red','Teal','Purple','Grey'];
const CCD={lbE:false,tp:false};

/* ── what the record keeps (0090 dmxClean): own labels [key 1–8, name, colour], pinned letters {conversation: [the
   letters' times]}, templates [name, subject, text]. Returns the own labels' keys, which a conversation's labels may
   use beside the five ── */
function ccdDmxKeep(x,o,map){
  const seen=new Set(),cl=(Array.isArray(x.cl)?x.cl:[]).filter(l=>Array.isArray(l)&&/^[1-8]$/.test(l[0])&&typeof l[1]==='string'&&l[1].trim()&&!seen.has(l[0])&&!!seen.add(l[0]))
    .slice(0,CCD_LB_MAX).map(l=>[l[0],l[1].trim().slice(0,20),Math.max(0,Math.min(7,Math.floor(Number(l[2])||0)))]);
  if(cl.length)o.cl=cl;
  const pl=map(x.pl,v=>Array.isArray(v));let all=0;
  for(const k of Object.keys(pl)){const a=[...new Set(pl[k].filter(t=>Number.isSafeInteger(t)&&t>0))].slice(-CCD_PIN_PEER).slice(0,Math.max(0,CCD_PIN_ALL-all));all+=a.length;if(a.length)pl[k]=a;else delete pl[k];}
  if(Object.keys(pl).length)o.pl=pl;
  const tp=(Array.isArray(x.tp)?x.tp:[]).filter(t=>Array.isArray(t)&&typeof t[0]==='string'&&t[0].trim()&&typeof t[2]==='string'&&t[2].trim())
    .slice(0,CCD_TP_MAX).map(t=>[t[0].trim().slice(0,40),typeof t[1]==='string'?t[1].slice(0,100):'',t[2].slice(0,DM_MAX)]);
  if(tp.length)o.tp=tp;
  return cl.map(l=>l[0]);
}

/* ── 5: labels of your own, beside the five ── */
const ccdLabels=()=>{const c=dmx(S.nation).cl;return Array.isArray(c)?c:[];};
function dmAllLabels(){return DM_LABELS.concat(ccdLabels().map(l=>[l[0],l[1]]));}
function dmLbOk(k){return typeof k==='string'&&k.length===1&&dmAllLabels().some(l=>l[0]===k);}
function dmLbCls(k){const o=ccdLabels().find(l=>l[0]===k);return o?'dm-lc dm-lc-'+o[2]:'dm-lb-'+k;}
/* beside the label chips: the conversations with pinned letters, and the way to make labels */
function ccdLbTools(th){
  const n=[...th.keys()].filter(id=>ccdPins(id).length).length,own=ccdLabels().length;
  return `${n||S.dmP?`<button type="button" class="chip-btn ccd-pinf${S.dmP?' on':''}" data-act="ccd-pinf" aria-pressed="${!!S.dmP}">📌 Pinned letters<span class="dm-lbn">${n}</span></button>`:''}`
    +`${shopMember()||own?`<button type="button" class="linkish small ccd-lbe-b" data-act="ccd-lbe" aria-expanded="${CCD.lbE}">${own?'Your labels':'+ Labels of your own'}</button>`:''}`;
}
function ccdLbPanel(){
  if(!CCD.lbE)return '';const L=ccdLabels(),mem=shopMember(),dis=mem?'':' disabled';
  const col=(k,c,nm)=>`<select class="input ccd-lbc" data-k="${k}" aria-label="Colour of the label ${esc(nm)}"${dis}>${CCD_COLOURS.map((w,i)=>`<option value="${i}"${i===c?' selected':''}>${w}</option>`).join('')}</select>`;
  return `<div class="ccd-lbp" role="group" aria-label="Your labels"><p class="hint">Labels of your own, beside the five, for you alone: up to ${CCD_LB_MAX}. Put them on a conversation from its Options.</p>`
    +(L.length?`<ul class="ccd-lbl">${L.map(([k,nm,c])=>`<li><i class="dm-dot dm-lc dm-lc-${c}" aria-hidden="true"></i><input class="input ccd-lbn" data-k="${k}" maxlength="20" value="${esc(nm)}" aria-label="Name of the label ${esc(nm)}" autocomplete="off"${dis}>${col(k,c,nm)}<button type="button" class="linkish small" data-act="ccd-lb-del" data-k="${k}" aria-label="Remove the label ${esc(nm)}">Remove</button></li>`).join('')}</ul>`:'')
    +(mem?(L.length<CCD_LB_MAX?`<form class="ccd-lb-add" id="ccd-lb-add"><input class="input" id="ccd-lb-new" maxlength="20" placeholder="A new label" aria-label="Name of a new label" autocomplete="off"><button type="submit" class="btn ghost small">Add</button></form>`:'')
      :`<p class="hint">Making and renaming labels is part of the Chancery Club; these stay yours to use or remove. <button type="button" class="linkish small" data-act="cr4-go-club">See the Chancery Club</button></p>`)+`</div>`;
}
function ccdLbAdd(name){
  const nm=String(name||'').trim().slice(0,20),L=ccdLabels();
  if(!shopMember()){toast('Making labels is part of the Chancery Club.');return;}
  if(!nm){toast('Give the label a name.');return;}
  if(dmAllLabels().some(l=>l[1].toLowerCase()===nm.toLowerCase())){toast(`There is a label called ${nm} already.`);return;}
  if(L.length>=CCD_LB_MAX){toast(`Up to ${CCD_LB_MAX} labels of your own. Remove one first.`);return;}
  const k='12345678'.split('').find(c=>!L.some(l=>l[0]===c));
  dmSet(x=>{x.cl=(Array.isArray(x.cl)?x.cl:[]).concat([[k,nm,L.length%CCD_COLOURS.length]]);});cr4Perk('letters');
  setTimeout(()=>{const i=document.getElementById('ccd-lb-new');if(i)i.focus();},0);
}
function ccdLbEdit(k,f){if(!shopMember()){toast('Changing labels is part of the Chancery Club.');render();return;}dmSet(x=>{x.cl=(Array.isArray(x.cl)?x.cl:[]).map(l=>l[0]===k?f(l.slice()):l);});}
function ccdLbDel(k){
  dmSet(x=>{x.cl=(Array.isArray(x.cl)?x.cl:[]).filter(l=>l[0]!==k);if(x.lb)for(const p of Object.keys(x.lb))x.lb[p]=String(x.lb[p]).replace(k,'');});
  if(S.dmL===k){S.dmL='';render();}
}

/* ── 5: pinned letters, by the letter's time in its conversation ── */
const ccdPins=peer=>{const p=(dmx(S.nation).pl||{})[peer];return Array.isArray(p)?p:[];};
const ccdPinned=(peer,m)=>!!peer&&!!m&&ccdPins(peer).includes(m.t);
const ccdPinCount=()=>Object.values(dmx(S.nation).pl||{}).reduce((s,a)=>s+(Array.isArray(a)?a.length:0),0);
function ccdPinTool(peer,m){
  if(!peer||!m||!Number.isSafeInteger(m.t)||m.q||isOffice(peer))return '';
  const on=ccdPinned(peer,m);if(!on&&!shopMember())return '';
  return `<button type="button" class="linkish small ccd-pin-b" data-act="ccd-pin" data-t="${m.t}" aria-pressed="${on}">${on?'Unpin':'Pin'}</button>`;
}
function ccdPinStrip(peer,all){
  const P=ccdPins(peer);if(!P.length)return '';
  const by=new Map((all||[]).map(m=>[m.t,m]));
  return `<div class="ccd-pins"><p class="ccd-pins-h">📌 Pinned in this conversation</p><ul>${P.slice().sort((a,b)=>a-b).map(t=>{const m=by.get(t),x=m?dmPlain(m.x||m.sub||'').replace(/\s+/g,' ').slice(0,90):'';
    return `<li><button type="button" class="linkish small" data-act="ccd-pin-go" data-t="${t}"><span class="ccd-pin-d">${esc(fmtDate(t))}</span> ${m?`${esc(m.mine?'You':nameOf(m.from))}: ${esc(x||'an image')}`:'an earlier letter'}</button></li>`;}).join('')}</ul></div>`;
}
function ccdPin(t){
  const peer=S.msgPeer;if(!peer||!Number.isSafeInteger(t))return;
  /* the last pin gone: the Pinned letters filter would show nothing, so it lets go too */
  if(ccdPins(peer).includes(t)){if(ccdPinCount()<=1)S.dmP=false;dmSet(x=>{const m=x.pl||{};m[peer]=(m[peer]||[]).filter(v=>v!==t);x.pl=m;});return;}
  if(!shopMember()){toast('Pinning letters is part of the Chancery Club.');return;}
  if(ccdPins(peer).length>=CCD_PIN_PEER){toast(`Up to ${CCD_PIN_PEER} letters can be pinned in a conversation. Unpin one first.`);return;}
  if(ccdPinCount()>=CCD_PIN_ALL){toast(`Up to ${CCD_PIN_ALL} pinned letters in all. Unpin one first.`);return;}
  dmSet(x=>{const m=x.pl||{};m[peer]=(m[peer]||[]).concat(t);x.pl=m;});cr4Perk('letters');
}
function ccdPinGo(t){
  const b=document.querySelector(`.bub[data-t="${t}"]`);
  if(!b){toast('That letter is further back: press Show earlier letters at the top of the conversation.');return;}
  b.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  b.classList.add('ccd-flash');setTimeout(()=>b.classList.remove('ccd-flash'),1600);
}

/* ── 6: letter templates ── */
const ccdTpls=()=>{const t=dmx(S.nation).tp;return Array.isArray(t)?t:[];};
function ccdTplBtn(peer){
  const T=ccdTpls(),mem=shopMember();if(!peer||(!mem&&!T.length))return '';
  return `<div class="dm-att ccd-tp"><button type="button" class="btn ghost small" data-act="ccd-tp" aria-expanded="${CCD.tp}">Templates${T.length?`<span class="dm-lbn">${T.length}</span>`:''}</button>${CCD.tp?ccdTplPanel(T,mem):''}</div>`;
}
/* no form of its own: the panel sits inside the letter's form, so Enter in its field and its button are handled here */
function ccdTplPanel(T,mem){
  return `<div class="dm-att-p ccd-tp-p">${T.length?`<ul class="ccd-tp-l">${T.map((t,i)=>`<li><button type="button" class="linkish small" data-act="ccd-tp-use" data-i="${i}">${esc(t[0])}</button><button type="button" class="linkish small ccd-tp-x" data-act="ccd-tp-del" data-i="${i}" aria-label="Delete the template ${esc(t[0])}">×</button></li>`).join('')}</ul>`:'<p class="hint">No templates yet.</p>'}`
    +(mem?`<div class="ccd-tp-save"><input class="input" id="ccd-tp-name" maxlength="40" placeholder="Name this letter" aria-label="Name of the template" autocomplete="off"><button type="button" class="btn ghost small" data-act="ccd-tp-save">Save as a template</button></div><p class="hint">Keeps the subject and the letter as written, up to ${CCD_TP_MAX}. The other nation’s name becomes {THEM} and yours {ME}, filled in again wherever you use it.</p>`
      :'<p class="hint">Saving new templates is part of the Chancery Club; these stay yours to use or delete.</p>')+`</div>`;
}
const ccdTplFill=(s,peer)=>String(s||'').replace(/\{THEM\}/g,peer?nameOf(peer):'').replace(/\{ME\}/g,S.nation?S.nation.name:'');
/* the names in a letter saved as a template, the longer first so neither is cut out of the other */
function ccdTplKey(s,peer){
  let o=String(s||'');const N=[[peer&&!dmIsGroup(peer)?nameOf(peer):'','{THEM}'],[S.nation?S.nation.name:'','{ME}']].filter(p=>p[0]&&p[0].length>=3).sort((a,b)=>b[0].length-a[0].length);
  for(const [nm,ph] of N)o=o.split(nm).join(ph);return o;
}
function ccdTplUse(i){
  const t=ccdTpls()[i],peer=S.msgPeer;if(!t||!peer)return;
  const ta=document.getElementById('dm-text'),sb=document.getElementById('dm-subject'),cur=String(ta?ta.value:S.msgDraft||''),x=ccdTplFill(t[2],peer);
  S.msgDraft=(cur.trim()?cur.replace(/\s+$/,'')+'\n\n'+x:x).slice(0,DM_MAX);
  const c=S.dmCompose={...(S.dmCompose||{})},sub=sb?sb.value:c.sub||'';c.sub=t[1]&&!String(sub).trim()?ccdTplFill(t[1],peer).slice(0,100):sub;
  CCD.tp=false;dmDraftKeep();cr4Perk('letters');render();
  const a=document.getElementById('dm-text');if(a){a.focus();a.setSelectionRange(a.value.length,a.value.length);}
}
function ccdTplSave(){
  if(!shopMember()){toast('Saving templates is part of the Chancery Club.');return;}
  const peer=S.msgPeer,ni=document.getElementById('ccd-tp-name'),ta=document.getElementById('dm-text'),sb=document.getElementById('dm-subject');
  const nm=String(ni?ni.value:'').trim().slice(0,40),x=String(ta?ta.value:S.msgDraft||'').trim();
  if(!nm){toast('Give the template a name.');if(ni)ni.focus();return;}
  if(!x){toast('Write the letter first, then save it as a template.');return;}
  const T=ccdTpls(),i=T.findIndex(t=>t[0].toLowerCase()===nm.toLowerCase());
  if(i<0&&T.length>=CCD_TP_MAX){toast(`Up to ${CCD_TP_MAX} templates. Delete one first.`);return;}
  const v=[nm,ccdTplKey(sb?sb.value.trim():'',peer).slice(0,100),ccdTplKey(x,peer).slice(0,DM_MAX)];
  dmSet(d=>{const a=Array.isArray(d.tp)?d.tp.slice():[];if(i>=0)a[i]=v;else a.push(v);d.tp=a;});cr4Perk('letters');
  toast(i>=0?`The template ${nm} is updated.`:`Saved as the template ${nm}.`);
}
function ccdTplDel(i){const t=ccdTpls()[i];if(!t)return;dmSet(d=>{d.tp=(Array.isArray(d.tp)?d.tp:[]).filter((_,j)=>j!==i);});toast(`The template ${t[0]} is deleted.`);}

/* ── 12: the Overview in your own order (0450 nvBody draws it in named blocks; the notices and What's next stay first,
   and a section with no name stays where it is) ── */
const NVO_KEYS=['hero','freedoms','grid','territory','print','news','fading','coming','club'];
/* moved, never hidden: the card holds the nation's own buttons, and the territory the way onto the map for a nation
   not yet placed */
const NVO_STAY=['hero','territory'];
const NVO_LBL={hero:'Your nation’s card',freedoms:'Freedoms',grid:'Overview and factbook',territory:'Territory map',print:'Fingerprint',news:'In the news',fading:'Fading bonuses',coming:'Coming up',club:'Chancery Club: first week and Cases'};
function nvoClean(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return null;
  const k=a=>Array.isArray(a)?[...new Set(a.filter(x=>NVO_KEYS.includes(x)))]:[],o=k(v.o),x=k(v.x).filter(x=>!NVO_STAY.includes(x));
  return o.length||x.length?{...(o.length?{o}:{}),...(x.length?{x}:{})}:null;
}
NORM_HOOKS.push((n,d)=>{const v=nvoClean(d&&d.nvo);if(v)n.nvo=v;});
function nvoOrder(n){const o=(n&&n.nvo&&n.nvo.o)||[];return o.concat(NVO_KEYS.filter(k=>!o.includes(k)));}
function nvArrange(B,n){
  const v=n&&n.nvo;if(!v)return B.map(b=>b[1]).join('');
  const ord=nvoOrder(n),hid=new Set(v.x||[]),mov=B.filter(b=>NVO_KEYS.includes(b[0])).sort((a,b)=>ord.indexOf(a[0])-ord.indexOf(b[0]));let j=0;
  return B.map(b=>NVO_KEYS.includes(b[0])?mov[j++]:b).map(b=>hid.has(b[0])?'':b[1]).join('');
}
/* ── 12: a compact layout, on this device ── */
let ccdCmp=null;
function ccdCompactOn(){if(ccdCmp===null){try{ccdCmp=localStorage.getItem('edictum.compact')==='1';}catch(e){ccdCmp=false;}}return ccdCmp;}
function ccdCompactApply(){try{const c=document.documentElement.classList,on=ccdCompactOn();if(c.contains('ccd-compact')!==on)c.toggle('ccd-compact',on);}catch(e){}}
/* set as each page is drawn (shell, which dated parts wrap; render itself is the pass's: test/map-speed.test.mjs) */
shell=(f=>function(){ccdCompactApply();return f.apply(this,arguments);})(shell);
function ccdCompactSet(on){
  if(on&&!shopMember()){toast('The compact layout is part of the Chancery Club.');render();return;}
  ccdCmp=!!on;try{if(on)localStorage.setItem('edictum.compact','1');else localStorage.removeItem('edictum.compact');}catch(e){}
  ccdCompactApply();if(on)cr4Perk('layout');toast(on?'Compact layout on, on this device.':'Compact layout off.');
}
/* Settings › Display. The pictures on edicts are everyone's to put away (edPicShown, 2026-12-31-edict-page.js) */
function ccdLayoutCard(n){
  if(!n)return '';const mem=shopMember(),on=ccdCompactOn(),ord=nvoOrder(n),hid=new Set((n.nvo&&n.nvo.x)||[]),last=ord.length-1,dis=mem?'':' disabled';
  const row=(k,i)=>{const L=esc(NVO_LBL[k]),off=hid.has(k);return `<li class="ccd-nvo-r${off?' off':''}"><span class="ccd-nvo-n">${L}${off?' <span class="hint">hidden</span>':''}</span>`
    +`<button type="button" class="nve-ib" id="ccd-up-${k}" data-act="ccd-nvo-up" data-k="${k}" aria-label="Move ${L} up"${i&&mem?'':' disabled'}>${NAV_ED_UP}</button>`
    +`<button type="button" class="nve-ib" id="ccd-dn-${k}" data-act="ccd-nvo-dn" data-k="${k}" aria-label="Move ${L} down"${i<last&&mem?'':' disabled'}>${NAV_ED_DN}</button>`
    +(NVO_STAY.includes(k)?`<span class="nve-ib nve-lock" role="img" aria-label="${L} always stays on the Overview" title="${L} always stays on the Overview">${NAV_ED_LOCK}</span>`
      :`<button type="button" class="nve-ib nve-eye" id="ccd-eye-${k}" data-act="ccd-nvo-eye" data-k="${k}" aria-pressed="${!off}" aria-label="Show ${L} on the Overview"${dis}>${off?NAV_ED_EYEX:NAV_ED_EYE}</button>`)+`</li>`;};
  return `<section class="sg-card" id="set-layout"><h3 class="sg-ch">Your layout</h3>
    <label class="tog"><input type="checkbox" id="set-edpic"${edPicShown()?' checked':''}> Show pictures on edicts</label>
    <p class="hint">The drawings beside your edicts and stories. Without them the cards take less room, and the drawings are not downloaded. On this device.</p>
    <label class="tog"><input type="checkbox" id="ccd-compact"${on?' checked':''}${mem||on?'':' disabled'}> Compact layout <span class="chip ccd-chip">Chancery Club</span></label>
    <p class="hint">Less room around the sections, cards and letters of every page, so more fits on the screen. On this device.</p>
    <p class="ccd-nvo-h"><b>The Overview of your nation</b> <span class="chip ccd-chip">Chancery Club</span></p>
    <p class="hint">Its sections in your own order, and the ones you never read hidden. Saved with your nation, on every device. The notices and What’s next stay at the top.</p>
    <ol class="ccd-nvo">${ord.map(row).join('')}</ol>
    <div class="row"><button type="button" class="btn ghost small" id="ccd-nvo-reset" data-act="ccd-nvo-reset"${n.nvo?'':' disabled'}>Back to the usual Overview</button></div>
    ${mem?'':`<p class="hint">The compact layout and the order of the Overview are part of the Chancery Club. What you set stays as it is after a membership ends, and the usual Overview is always one press away. <button type="button" class="linkish small" data-act="cr4-go-club">See the Chancery Club</button></p>`}</section>`;
}
function ccdNvo(fn,focus){
  if(!S.nation||OBS)return;if(!shopMember()){toast('Arranging the Overview is part of the Chancery Club.');return;}
  sgApply(n=>{const v={o:nvoOrder(n),x:[...((n.nvo&&n.nvo.x)||[])]};if(fn(v)===false)return;const c=nvoClean(v),usual=!!c&&!c.x&&(c.o||[]).join()===NVO_KEYS.join();if(c&&!usual)n.nvo=c;else delete n.nvo;});
  cr4Perk('layout');
  if(focus){let b=document.getElementById(focus);if(b&&b.disabled){const m=/^ccd-(up|dn)-(.+)$/.exec(focus);if(m)b=document.getElementById(`ccd-${m[1]==='up'?'dn':'up'}-${m[2]}`);}if(b&&!b.disabled)b.focus();}
}
function ccdNvoMove(k,d){ccdNvo(v=>{const i=v.o.indexOf(k),j=i+d;if(i<0||j<0||j>=v.o.length)return false;v.o.splice(i,1);v.o.splice(j,0,k);},`ccd-${d<0?'up':'dn'}-${k}`);}

/* ── the page's controls ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="ccd-"]');if(!el)return;const a=el.dataset.act;
  if(a==='ccd-pinf'){S.dmP=!S.dmP;render();}
  else if(a==='ccd-lbe'){CCD.lbE=!CCD.lbE;render();if(CCD.lbE)setTimeout(()=>{const i=document.getElementById('ccd-lb-new');if(i)i.focus();},0);}
  else if(a==='ccd-lb-del')ccdLbDel(el.dataset.k);
  else if(a==='ccd-pin'){e.preventDefault();ccdPin(Number(el.dataset.t));}
  else if(a==='ccd-pin-go')ccdPinGo(Number(el.dataset.t));
  else if(a==='ccd-tp'){e.preventDefault();CCD.tp=!CCD.tp;render();}
  else if(a==='ccd-tp-use'){e.preventDefault();ccdTplUse(Number(el.dataset.i));}
  else if(a==='ccd-tp-del'){e.preventDefault();ccdTplDel(Number(el.dataset.i));}
  else if(a==='ccd-tp-save'){e.preventDefault();ccdTplSave();}
  else if(a==='ccd-nvo-up')ccdNvoMove(el.dataset.k,-1);
  else if(a==='ccd-nvo-dn')ccdNvoMove(el.dataset.k,1);
  else if(a==='ccd-nvo-eye'){const k=el.dataset.k;if(NVO_STAY.includes(k))return;ccdNvo(v=>{v.x=v.x.includes(k)?v.x.filter(x=>x!==k):v.x.concat(k);},'ccd-eye-'+k);}
  else if(a==='ccd-nvo-reset'){if(S.nation&&S.nation.nvo)sgApply(n=>{delete n.nvo;});toast('The Overview is back as usual.');}
});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='ccd-lb-add'){e.preventDefault();const i=document.getElementById('ccd-lb-new');ccdLbAdd(i?i.value:'');}});
/* Enter in the template's name saves it, and never sends the letter around it */
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='ccd-tp-name'){e.preventDefault();e.stopPropagation();ccdTplSave();}},true);
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.classList)return;
  if(t.id==='ccd-compact')ccdCompactSet(t.checked);
  else if(t.classList.contains('ccd-lbn')){const k=t.dataset.k,v=t.value.trim().slice(0,20);if(!v){render();return;}if(dmAllLabels().some(l=>l[0]!==k&&l[1].toLowerCase()===v.toLowerCase())){toast(`There is a label called ${v} already.`);render();return;}ccdLbEdit(k,l=>{l[1]=v;return l;});}
  else if(t.classList.contains('ccd-lbc')){const k=t.dataset.k,c=Number(t.value)|0;ccdLbEdit(k,l=>{l[2]=c;return l;});}
});
/* the browser tests' window (test/shop-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ccd={dmSetPeer,allNations,nvoOrder,ccdCompactOn};}catch(e){}
