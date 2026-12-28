/* ── the chat's look and feel (2026-12-18: the owner's picks 1, 2, 5, 6, 7, 11, 12, 16, 17, 18 and 19 of 23) ──
   Your own lines stand apart (a tint and an edge in the channel's colour, and a You beside the name); names are plain
   words until pointed at (css); times read "now" and "5 min" within the hour, and a day divider names the weekday within
   the week (rgcDayWords); the notices the chat draws (a new nation, the Games, a premiere, a call for partners, the
   festive season) are one slim row (rgc-cmp), and three or more of a kind in a row fold into one line that opens
   (rgcBunKey, rgcBunHTML, called from rgcPaint); each channel has its colour (data-ch); the Region tab's head shows the
   region's landscape, its banner and its motto (data-motif); a line on its way shows a clock and, back from the server,
   a tick, while a refused one shakes the writing box; new lines slide in; a soft note when a quiet region chat wakes
   (Settings › Sound, off until chosen); and a quiet chat offers a few first lines. Styles in
   css/2026-12-18-chat-look.css. */
const CLK={ani:new Map(),ok:new Map(),seen:new Map(),bun:new Set(),tab:'',vis:false,pendAt:0,chimeAt:0,rh:'',rhAt:0,idm:{k:'',fl:'',mo:''}};
const clFr=()=>{try{return uiLang()==='fr';}catch(e){return false;}};

/* ── your own line: a You after the name (the name stays, so a screenshot still says who wrote it) ──
   and the drawn notices as one slim row */
const RGC_CMP=new Set(['found','games','prem','jvcall','xmas']);
rgcLine=(f=>function(m,run,by,me){
  const h=f.apply(this,arguments);
  try{
    if(typeof h!=='string'||!h||!m)return h;
    if(m.sys)return RGC_CMP.has(m.sys)?h.replace('class="rgc-l rgc-sys','class="rgc-l rgc-sys rgc-cmp'):h;
    if(!run&&!m.tm&&!!m.a&&m.a===me)return h.replace(/(<b class="rgc-nm[^"]*">[^<]*<\/b>)/,'$1<span class="rgc-you">You</span>');
  }catch(e){}
  return h;
})(rgcLine);

/* ── three or more notices of one kind in a row, folded into one line ──
   A new nation's welcome folds with the others (not the reader's own, whose Say hello waits for it), and so do the
   Games' lines, the Conservatory's premieres and the calls for partners. The folded line names them, offers Welcome all
   where any can still be welcomed, and opens to show each; one a link or the bell points to opens by itself */
const RGC_BUN_MIN=3;
function rgcBunKey(m){
  if(!m||!m.sys)return '';
  if(m.sys==='found')return m.a===myId()?'':'found';
  return m.sys==='games'||m.sys==='prem'||m.sys==='jvcall'?m.sys:'';
}
const RGC_BUN_SVG='<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function rgcAnd(L){
  const fr=clFr(),and=fr?' et ':' and ',more=n=>fr?`${n} autres`:`${n} more`;
  if(L.length>4)return L.slice(0,3).join(', ')+and+more(L.length-3);
  return L.length<2?L.join(''):L.slice(0,-1).join(', ')+and+L[L.length-1];
}
function rgcBunFlag(m,k){
  if(k==='games')return typeof GM_MEDAL_SVG==='string'?`<span class="mflag sm gm-chat-fl gm-chat-ic">${GM_MEDAL_SVG}</span>`:'';
  try{const x=findNation(m.a),nm=rgcName(m);
    if(x&&x.n&&x.n.flag)return `<span class="mflag sm">${rgcFlagSVG(x.n.flag,'')}</span>`;
    const f=typeof rgcFl==='function'?rgcFl(m):'';const w=f?rgwFlag(f,nm):'';
    return `<span class="mflag sm${w?'':' rgc-nofl'}">${w}</span>`;}catch(e){return '<span class="mflag sm rgc-nofl"></span>';}
}
function rgcBunHTML(L){
  if(!Array.isArray(L)||!L.length)return '';
  const all=()=>L.map(o=>o.h).join('');
  if(L.length<RGC_BUN_MIN)return all();
  try{
    const k=L[0].k,key=k+':'+L[0].m.id,n=L.length,last=L[n-1].m,fr=clFr();
    if(RGC.goto&&L.some(o=>o.m.id===RGC.goto))CLK.bun.add(key);
    const open=CLK.bun.has(key),names=[...new Set(L.map(o=>rgcName(o.m)))],nb=rgcAnd(names.map(x=>`<b data-no-tr="">${esc(x)}</b>`));
    const lab={found:fr?'Nouvelles nations':'New nations',games:fr?'Les Jeux':'The Games',prem:fr?'Le Conservatoire · Premières':'The Conservatory · Premieres',jvcall:fr?'Tableau des coentreprises · Partenaires recherchés':'Venture board · Partners wanted'}[k]||'';
    const txt=k==='found'?(fr?`${n} nouvelles nations : ${nb}`:`${n} new nations: ${nb}`)
      :k==='games'?(fr?`${n} lignes des Jeux, repliées`:`${n} lines from the Games, folded`)
      :k==='prem'?(fr?`${n} premières d’hymnes : ${nb}`:`${n} anthem premieres: ${nb}`)
      :(fr?`${n} appels à partenaires : ${nb}`:`${n} calls for partners: ${nb}`);
    const flags=L.slice(k==='games'?-1:-3).map(o=>rgcBunFlag(o.m,k)).join('');
    /* the nations still to be welcomed: their own lines carry a Welcome button */
    const wn=k==='found'?[...new Set(L.filter(o=>/data-rgc="welcome"/.test(o.h)).map(o=>rgcName(o.m)))]:[];
    const wel=wn.length?`<button type="button" class="btn ghost small rgc-wel" data-rgc="welcome-all" data-v="${esc(JSON.stringify(wn))}">${wn.length===n?(fr?'Souhaiter la bienvenue à toutes':'Welcome all'):(fr?`Souhaiter la bienvenue à ${wn.length}`:`Welcome ${wn.length}`)}</button>`:'';
    const tog=`<button type="button" class="linkish small rgc-bunb" data-rgc="bun" data-id="${esc(key)}" data-v="${esc(key)}" aria-expanded="${open}">${open?(fr?'Masquer':'Hide them'):(fr?`Les ${n} une à une`:`Show all ${n}`)}${RGC_BUN_SVG}</button>`;
    const when=`${fmtDate(last.t)}, ${fmtTime(last.t)}`;
    const head=`<li class="rgc-l rgc-sys rgc-cmp rgc-bun rgc-bun-${esc(k)}${open?' open':''}" data-bun="${esc(key)}"><p class="rgc-sh"><span>${esc(lab)}</span><time datetime="${new Date(last.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(last.t))}</time></p>`
      +`<div class="rgc-sw"><span class="rgc-bfl" aria-hidden="true">${flags}</span><p class="rgc-x rgc-sx">${txt}</p></div><div class="rgc-sb">${wel}${tog}</div></li>`;
    return head+(open?L.map(o=>o.h.replace('class="rgc-l rgc-sys','class="rgc-l rgc-sys rgc-bin')).join(''):'');
  }catch(e){return all();}
}
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('#rgc-dock [data-rgc]');if(!el)return;const a=el.dataset.rgc;
  if(a==='bun'){const k=el.dataset.v||'';if(CLK.bun.has(k))CLK.bun.delete(k);else CLK.bun.add(k);rgcPaint();
    const b=document.querySelector(`#rgc-list [data-rgc="bun"][data-v="${CSS.escape(k)}"]`);if(b)b.focus({preventScroll:true});}
  else if(a==='welcome-all'){let wn=[];try{wn=JSON.parse(el.dataset.v||'[]').filter(x=>typeof x==='string'&&x);}catch(err){}if(!wn.length)return;
    /* the nations of the reader's own region are welcomed there, as one Welcome does */
    if(wn.some(nm=>allNations().some(x=>x.n&&x.n.name===nm)))rgcHome();
    RGC.draft=`Welcome to ${rgcIn()}, ${rgcAnd(wn.map(nm=>'@'+nm))}!`;RGC.foot='';RGC.stick=true;rgcSetTab('region');
    const f=document.getElementById('rgc-x');if(f){f.focus();try{f.setSelectionRange(f.value.length,f.value.length);}catch(err){}}}
  else if(a==='starter'){const t=String(el.dataset.v||'');if(!t)return;rgcStarter(t);}
});

/* ── after each drawing: the channel's colour, the head, the times, what slides in, and a quiet chat's first lines ── */
/* (rgcPaint and faRgcPaint call rgcLook once the new lines are in and before anything is measured, so the browser lays
   the drawer out once: 28 Dec 2026) */
rgcOpen=(f=>function(on){const r=f.apply(this,arguments);try{if(!RGC.open)CLK.vis=false;}catch(e){}return r;})(rgcOpen);
function rgcLook(){
  const d=RGC.dock;if(!d||d.hidden)return;
  const tab=rgcTab(),ch=rgcIsAl(tab)?'ally':tab;
  if(d.dataset.ch!==ch)d.dataset.ch=ch;
  if(ch==='ally'){const A=rgcAllyOn(),[c,i]=rgcInkFor(safeColor(A&&((A.doc&&A.doc.col)||A.col),'#3A8FD1'));
    if(d.style.getPropertyValue('--rgc-al')!==c){d.style.setProperty('--rgc-al',c);d.style.setProperty('--rgc-ali',i);}}
  rgcLookHead(tab);
  const list=d.querySelector('#rgc-list');if(!list)return;
  rgcLookTimes(list);rgcLookAnim(list,tab);rgcLookQuiet(list,tab);
}
/* an alliance's colour on Send: white words on a dark colour, dark words on a light one, and a colour in between made a
   little darker until white words read on it (4.5 to 1) */
function rgcLum(hex){const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2];}
function rgcInkFor(hex){
  try{let c=String(hex);if(!/^#[0-9a-fA-F]{6}$/.test(c))return ['#3A8FD1','#ffffff'];
    if(rgcLum(c)>=.235)return [c.toUpperCase(),'#14201f'];
    for(let i=0;i<12&&rgcLum(c)>.18;i++)c='#'+[1,3,5].map(j=>Math.round(parseInt(c.slice(j,j+2),16)*.9).toString(16).padStart(2,'0')).join('');
    return [c.toUpperCase(),'#ffffff'];}catch(e){return ['#3A8FD1','#ffffff'];}
}

/* ── the head: the region's landscape, banner and motto; the globe, the tricolour, the alliance's banner ──
   The landscape is read from the region's own geography: sand where it is dry, peaks where it is high, islands where it
   is scattered, woods where it is green, and rolling hills elsewhere */
function rgcMotif(R){
  const g=R&&R.geo||{},n=(v,d)=>Number.isFinite(+v)?+v:d;
  if(n(g.wet,0)<=-.35)return 'dunes';
  if(n(g.relief,0)>=.85)return 'peaks';
  if(n(g.isles,0)>=.6)return 'isles';
  if(n(g.forest,0)>=.6)return 'forest';
  if(n(g.isles,0)>=.4)return 'isles';
  return 'hills';
}
/* the region's banner and motto, as its Assembly voted them (asmIdent), read again at most once a minute */
function rgcIdent(){
  const now=Date.now(),k=(REG&&REG.id)+':'+Math.floor(now/60000)+':'+((typeof ASM_IDENT==='object'&&ASM_IDENT&&ASM_IDENT.at)||0);
  if(CLK.idm.k===k)return CLK.idm;
  let fl='',mo='';try{const I=asmIdent(now);if(I.fl&&I.fl.flag)fl=flagSVG(I.fl.flag,'');if(I.mo&&I.mo.x)mo=String(I.mo.x);}catch(e){}
  CLK.idm={k,fl,mo};return CLK.idm;
}
function rgcLookHead(tab){
  const d=RGC.dock,ht=d.querySelector('.rgc-ht');if(!ht)return;
  let motif='',fl='',mo='';
  if(tab==='region'){const R=REG_BY_ID[RGC.reg||REG.id];motif=R?rgcMotif(R):'';
    if(!rgcAway()&&!OBS&&S.mode==='world'){const I=rgcIdent();if(I.fl)fl=`<span class="mflag">${I.fl}</span>`;mo=I.mo;}}
  else if(tab==='world')motif='globe';
  else if(tab==='fr')motif='tricolour';
  else if(rgcIsAl(tab)){motif='band';try{const A=rgcAllyOn();if(A&&A.doc)fl=alBanner(A.doc,'');}catch(e){}}
  if((d.dataset.motif||'')!==motif){if(motif)d.dataset.motif=motif;else delete d.dataset.motif;}
  let b=ht.querySelector(':scope>.rgc-hfl');
  if(!fl){if(b)b.remove();ht.classList.remove('has-fl');}
  else{if(!b){b=document.createElement('span');b.className='rgc-hfl';b.setAttribute('aria-hidden','true');ht.prepend(b);}if(b._h!==fl){b._h=fl;b.innerHTML=fl;}ht.classList.add('has-fl');}
  let p=ht.querySelector(':scope>.rgc-motto');
  if(!mo){if(p)p.remove();}
  else{if(!p){p=document.createElement('p');p.className='rgc-motto';p.setAttribute('data-no-tr','');ht.appendChild(p);}const t=`“${mo}”`;if(p.textContent!==t)p.textContent=t;}
}

/* ── times: "now" and "5 min" within the hour, the clock time after; the full date and time stay in the tooltip ── */
function rgcRelT(t,now){const s=now-t;if(!(s>=0)||s>=3600000)return '';if(s<60000)return clFr()?'à l’instant':'now';return Math.floor(s/60000)+' min';}
function rgcLookTimes(root){
  const now=Date.now();
  for(const el of root.querySelectorAll('time[datetime]:not(.rgc-rt)')){
    const t=Date.parse(el.getAttribute('datetime'));if(!Number.isFinite(t))continue;
    if(el.dataset.abs==null){el.dataset.abs=el.textContent;if(!el.title)el.title=el.textContent;}
    const v=rgcRelT(t,now)||el.dataset.abs;if(el.textContent!==v)el.textContent=v;
  }
}
setInterval(()=>{try{if(RGC.open&&RGC.dock&&!RGC.dock.hidden&&!document.hidden){const l=RGC.dock.querySelector('#rgc-list');if(l)rgcLookTimes(l);}}catch(e){}},30000);

/* ── new lines slide in; your line, back from the server, shows a tick ──
   A line slides in when it was not in the list the last time this channel was drawn: never at the first look at a
   channel, a switch of tab or the drawer opening. The list is drawn anew at every change, so each mark is kept by time
   and drawn on with what is left of its animation (--rgc-age, --rgc-ok) */
function rgcLookAnim(list,tab){
  const now=performance.now(),key=tab+'|'+(tab==='region'?RGC.reg:'');let seen=CLK.seen.get(key);if(!seen){seen=new Set();CLK.seen.set(key,seen);}
  /* the lines a channel shows when it first loads are there already, not new */
  const fresh=!CLK.vis||CLK.tab!==key||!seen.size;CLK.vis=true;CLK.tab=key;
  const lis=list.querySelectorAll('.rgc-l[data-id],.rgc-l[data-bun],.rgc-l[data-pend]'),ids=[];
  for(const li of lis){
    const id=li.dataset.id?'i:'+li.dataset.id:li.dataset.bun?'b:'+li.dataset.bun:'p:'+li.dataset.pend;ids.push(id);
    /* the drawer opened on lines it still holds (rgcListPut): what slid in then does not slide again */
    if(fresh)li.classList.remove('rgc-in','rgc-sent');
    if(!seen.has(id)){seen.add(id);
      if(!fresh){const mine=li.classList.contains('me')&&!li.classList.contains('pend')&&!li.classList.contains('rgc-sys');
        /* your own line back from the server takes the place of the one on its way: a tick, not a second slide */
        if(mine&&CLK.pendAt&&now-CLK.pendAt<25000)CLK.ok.set(id,now);else CLK.ani.set(id,now);}}
    const a=CLK.ani.get(id);if(a!=null){const age=now-a;if(age<300){li.classList.add('rgc-in');li.style.setProperty('--rgc-age',Math.round(-age)+'ms');}else CLK.ani.delete(id);}
    const o=CLK.ok.get(id);if(o!=null){const age=now-o;if(age<1700){li.classList.add('rgc-sent');li.style.setProperty('--rgc-ok',Math.round(-age)+'ms');}else CLK.ok.delete(id);}
  }
  if(seen.size>800){CLK.seen.set(key,new Set(ids));}
}

/* ── a line refused: the writing box shakes and its edge turns red, the reason under it as before ── */
function rgcShake(id){
  const f=document.getElementById(id);if(!f)return;
  f.classList.remove('rgc-shake');void f.offsetWidth;f.classList.add('rgc-shake','rgc-bad');
  f.addEventListener('animationend',()=>f.classList.remove('rgc-shake'),{once:true});
  clearTimeout(f._bad);f._bad=setTimeout(()=>f.classList.remove('rgc-bad'),2600);
}
rgcSend=(f=>async function(){
  const ta=document.getElementById('rgc-x'),had=!!(ta&&ta.value.trim())||!!RGC.pic||!!RGC.gfOut,s0=RGC.sil,g0=RGC.gw;
  /* an earlier refusal's words are cleared first, so only this send's refusal shakes the box (rgcSend clears them too) */
  if(had){CLK.pendAt=performance.now();RGC.msg='';}
  const r=await f.apply(this,arguments);
  try{if(had&&(RGC.msg||RGC.sil!==s0||RGC.gw!==g0))rgcShake('rgc-form');}catch(e){}
  return r;
})(rgcSend);
rgcAllySend=(f=>async function(){
  const ta=document.getElementById('rgc-ax'),had=!!(ta&&ta.value.trim())||!!RGC.gfOut;
  if(had){CLK.pendAt=performance.now();RGC.amsg='';}
  const r=await f.apply(this,arguments);
  try{if(had&&RGC.amsg)rgcShake('rgc-aform');}catch(e){}
  return r;
})(rgcAllySend);
document.addEventListener('input',e=>{const t=e.target;if(!t||(t.id!=='rgc-x'&&t.id!=='rgc-ax'))return;const f=t.closest('.rgc-f');if(f)f.classList.remove('rgc-bad');});

/* ── a quiet chat: how long it has been quiet, and a few first lines to start with (they go into the writing box, to be
   changed or sent). Shown when the channel's newest line is three hours old or more, or it has none; not where the
   player cannot write, and not in the staff's own channels ── */
const RGC_QUIET=3*3600000;
function rgcStarters(tab){
  /* the French and Spanish chats start in their own language, whatever the interface's */
  const fr=tab==='fr'||tab!=='es'&&clFr(),es=!fr&&(tab==='es'||uiLang()==='es');let home='';try{home=fr||es?String(REGION||'').replace(/^The /,''):rgcHomeIn();}catch(e){}
  if(tab==='region')return fr?['👋 Bonjour, voisins !','Quelqu’un veut échanger ?','Que construisez-vous cette semaine ?']:es?['👋 ¡Hola, vecinos!','¿Alguien quiere comerciar?','¿Qué están construyendo esta semana?']:['👋 Hello, neighbours!','Anyone up for a trade?','What is everyone building this week?'];
  if(tab==='world'||tab==='fr'||tab==='es')return fr?[`👋 Bonjour depuis ${home} !`,'Quoi de neuf dans votre région ?','Des alliances cherchent des membres ?']:es?[`👋 ¡Hola desde ${home}!`,'¿Qué hay de nuevo en tu región?','¿Alguna alianza busca miembros?']:[`👋 Hello from ${home}!`,'What is new in your region?','Any alliances looking for members?'];
  if(rgcIsAl(tab))return fr?['👋 Bonjour, alliés !','Quel est notre plan cette semaine ?','Quelqu’un a besoin d’aide ?']:es?['👋 ¡Hola, aliados!','¿Cuál es nuestro plan esta semana?','¿Alguien necesita ayuda?']:['👋 Hello, allies!','What is our plan this week?','Does anyone need a hand?'];
  return [];
}
function rgcLookQuiet(list,tab){
  /* the lines may have been left as they were (rgcPaintFor): the panel drawn after them goes, and comes again if due */
  const was=list.querySelector(':scope>.rgc-quiet[role="note"]');if(was)was.remove();
  if(tab==='haps'||OBS||PV||!S.nation)return;
  const L=rgcStarters(tab);if(!L.length)return;
  let lines,ready,pend=0;
  if(rgcIsAl(tab)){if(tab!=='ally')return;const C=AL.chat,A=rgcAllyOn();ready=!!C&&!!A&&C.aid===A.id&&!!C.ready&&!C.err;lines=ready?rgcAllyLines():[];pend=ready?C.pend.length:0;}
  else{if(rgcWrite())return;const C=rgcCh();ready=!!C.ready&&!C.err;lines=(C.list||[]).filter(m=>!m.sys&&!m.tm);pend=C.pend.length;}
  if(!ready||pend)return;
  const now=Date.now(),last=lines.length?lines[lines.length-1].t:0,gap=last?now-last:Infinity;if(gap<RGC_QUIET)return;
  const fr=tab==='fr'||tab!=='es'&&clFr(),chips=`<div class="rgc-chips" data-no-tr="">${L.map(t=>`<button type="button" class="rgc-chip" data-rgc="starter" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
  const empty=list.querySelector('.rgc-empty:not(.err)');
  if(empty){if(!empty.querySelector('.rgc-chips')){empty.classList.add('rgc-quiet');empty.insertAdjacentHTML('beforeend',chips);}return;}
  /* only notices so far (a new nation's welcome): nobody has written yet */
  const hrs=Math.floor(gap/3600000),days=Math.floor(gap/86400000);
  const es=!fr&&(tab==='es'||uiLang()==='es'),how=fr?(days>=2?`${days} jours`:`${hrs} heures`):es?(days>=2?`${days} días`:`${hrs} horas`):(days>=2?`${days} days`:`${hrs} hours`);
  const say=!last?(fr?'Personne n’a encore écrit ici.':es?'Nadie ha escrito aquí todavía.':'Nobody has written here yet.'):fr?`C’est calme ici depuis ${how}.`:es?`Todo tranquilo aquí desde hace ${how}.`:`It has been quiet here for ${how}.`;
  const li=document.createElement('li');li.className='rgc-quiet';li.setAttribute('role','note');
  li.innerHTML=`<p data-no-tr=""><b>${say}</b> ${fr?'Lancez la conversation :':es?'Empieza la conversación:':'Start the talk:'}</p>${chips}`;
  list.appendChild(li);
}
function rgcStarter(t){
  const tab=rgcTab();
  if(rgcIsAl(tab)){const A=rgcAllyOn();if(!A)return;RGC.adraft[A.id]=t;RGC.foot='';rgcFoot();const f=document.getElementById('rgc-ax');if(f){f.value=t;rgcGrow(f);f.focus();try{f.setSelectionRange(t.length,t.length);}catch(e){}}return;}
  const C=rgcCh();C.draft=t;RGC.foot='';rgcFoot();
  const f=document.getElementById('rgc-x');if(f){f.value=t;rgcGrow(f);f.focus();try{f.setSelectionRange(t.length,t.length);}catch(e){}}
}

/* ── Settings › Sound: a soft note when a quiet region chat wakes (a line from another nation after ten minutes or more
   with none), off until chosen; at most once a minute, and not at the first lines the chat brings when it connects. The
   mention's chime is its own (0930) ── */
const RGC_WAKE=10*60000;
{let k={};try{k=(JSON.parse(localStorage.getItem('edictum.sfx.p')||'{}')||{}).k||{};}catch(e){}SND.k.chat=k.chat===1;}
SND_OF.chat='chat';
SND_KINDS.push(['chat','A quiet chat wakes up','A soft note when another nation writes in your region’s chat after it has been quiet for ten minutes or more.']);
sfx=(f=>function(kind,ms){
  if(kind!=='chat')return f.apply(this,arguments);
  const c=SND.k.chat?sfxCtx():null;if(!c)return;
  try{const t=c.currentTime+Math.max(0,ms||0)/1000+.01,out=c.createGain();out.gain.value=.22*SND.v/100;out.connect(c.destination);
    const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(587,t);o.frequency.exponentialRampToValueAtTime(784,t+.14);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.8,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(g);g.connect(out);o.start(t);o.stop(t+.55);}catch(e){}
})(sfx);
rgcNamed=(f=>function(fresh,w){
  const t0=RGC.toastAt,r=f.apply(this,arguments);
  /* the chat's first answers on connecting (the first lines, then the older ones: rgcHear) bring no note */
  try{if(!w){const at=performance.now(),first=CLK.rh!==RGC.reg;if(first){CLK.rh=RGC.reg;CLK.rhAt=at;}else if(at-CLK.rhAt>5000&&RGC.toastAt===t0&&!rgcAway())rgcWake(fresh);}}catch(e){}
  return r;
})(rgcNamed);
function rgcWake(fresh){
  if(!SND.k.chat||OBS||!S.nation||!Array.isArray(fresh)||!fresh.length)return;
  const now=Date.now(),me=myId(),L=fresh.filter(m=>!m.sys&&!m.tm&&m.a!==me);if(!L.length)return;
  const f0=L[0];if(now-f0.t>90000||now-CLK.chimeAt<60000)return;
  const before=RGC.list.filter(m=>!m.sys&&!m.tm&&m.t<f0.t),prev=before.length?before[before.length-1]:null;
  if(prev&&f0.t-prev.t<RGC_WAKE)return;
  CLK.chimeAt=now;sfx('chat',0);
}

for(const [k,v] of Object.entries({'You':'Vous','A quiet chat wakes up':'Une discussion calme se réveille','A soft note when another nation writes in your region’s chat after it has been quiet for ten minutes or more.':'Une note douce quand une autre nation écrit dans la discussion de votre région après dix minutes de calme ou plus.','Sending…':'Envoi…'}))if(!(k in FR_UI))FR_UI[k]=v;
