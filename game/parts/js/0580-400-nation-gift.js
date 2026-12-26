/* ───────── 400-nation gift ─────────
   The 300-nation gift again, for the first four hundred, with four boxes, each opened with a click: M400_N (400) of every
   material (RES, above the storage limit, see xsMax) and M400_AU (2) gold bars (rareAdd); the silver achievement I Was
   Here at 400 (odd-here400); the Quadringenary regalia, four things for Customise that cannot be had any other way (the
   Quadringenti card pattern, the Lapis frame for the flag, the Lapis seal on enacted decisions and the epithet "of the
   Four Hundred"); and an office pack, five pieces for Redecorate (OFC_M4, locked in the editor until this box is open).
   n.m400 keeps the boxes opened as bits (m400Bits: 1 supplies, 2 achievement, 4 regalia, 8 office); closed with a box
   still shut, it comes back on the next visit. Counted like the gifts before it (all nations, and those founded after
   this one), on its own: again every M400_EVERY until the total reaches 400, then once a visit. It waits for the
   pop-ups before it. */
const M400_EVERY=10*60e3,M400_ALL=15;
const M400={tot:null,after:null,f:0,at:0,busy:false,later:false};
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m400)?d.m400&M400_ALL:0;if(v)n.m400=v;else delete n.m400;});
/* one of the first four hundred: settled once a box is open, else by this visit's counts for this nation */
function m400In(n){
  if(m400Bits(n))return true;
  return M400.f>0&&M400.f===Math.floor(+n.founded||0)&&M400.tot!=null&&M400.tot>=M400_N&&M400.after!=null&&M400.tot-M400.after<=M400_N;
}
const m400Due=n=>!!n&&!n.npc&&!!n.name&&+n.founded>0&&m400Bits(n)!==M400_ALL&&m400In(n);
function m400Count(){
  const n=S.nation,f=Math.floor(+(n&&n.founded)||0);
  if(!(f>0)||m400Bits(n)||M400.busy||S.mode!=='world'||!S.db||typeof S.db.count!=='function')return;
  if(M400.f===f&&(M400.after!=null||Date.now()-M400.at<M400_EVERY))return;
  M400.busy=true;M400.at=Date.now();
  Promise.resolve().then(()=>S.db.count('summaries')).then(tot=>{
    if(!(tot>=M400_N)){M400.tot=tot;M400.after=null;M400.f=f;return;}
    return S.db.count('summaries',[['f','>',f]]).then(after=>{M400.tot=tot;M400.after=after;M400.f=f;});
  }).catch(()=>{}).then(()=>{M400.busy=false;});
}
/* the regalia's four unlocks */
const M400_U=['p-quadringenti','f-lapis','s-lapis','t-quadringenti'];
Object.assign(UNLOCKS,{'p-quadringenti':{k:'pattern',n:'Quadringenti',src:'m400'},'f-lapis':{k:'frame',n:'Lapis',src:'m400'},
  's-lapis':{k:'stamp',n:'Lapis seal',src:'m400'},'t-quadringenti':{k:'title',n:'of the Four Hundred',src:'m400'}});
UNLOCK_SOURCES.push({earned:n=>m400Got(n)?M400_U.slice():[],
  how:id=>M400_U.includes(id)?'A gift to the nations that were here when Edictum reached 400 nations.':null});
/* the Quadringenti card pattern: a medal with a double rim and square studs round a Roman CD (four hundred) on the right,
   beside four hundred dots */
function m400PatBody(seed){
  const q=v=>(+v).toFixed(1),r=rng(seed||17),cx=835,cy=160;
  let o=`<circle cx="${cx}" cy="${cy}" r="130"/><circle cx="${cx}" cy="${cy}" r="124" stroke-opacity=".6"/><circle cx="${cx}" cy="${cy}" r="92"/><circle cx="${cx}" cy="${cy}" r="86" stroke-opacity=".6"/>`;
  /* forty square studs between the rims, turned to face the middle */
  for(let i=0;i<40;i++){const a=i*Math.PI/20,x=cx+108*Math.cos(a),y=cy+108*Math.sin(a);
    o+=`<rect x="${q(x-4)}" y="${q(y-4)}" width="8" height="8" transform="rotate(${q(a*180/Math.PI+45)} ${q(x)} ${q(y)})" stroke-width="${i%2?1:1.6}"/>`;}
  /* CD: a Roman C and D with serifs, side by side */
  const Ro=30,Ri=21.5,A=0.72,ca=Math.cos(A),sa=Math.sin(A),x0=cx-24,P=(rr,a)=>q(x0+rr*Math.cos(a))+','+q(cy+rr*Math.sin(a)),xo=x0+Ro*ca,xi=x0+Ri*ca;
  o+=`<path d="M${P(Ro,-A)}A${Ro},${Ro} 0 1 0 ${P(Ro,A)}L${P(Ri,A)}A${Ri},${Ri} 0 1 1 ${P(Ri,-A)}Z" stroke-width="1.4"/>`;
  for(const sg of [-1,1])o+=`<path d="M${q(xo)},${q(cy+sg*(Ro*sa+5))}V${q(cy+sg*Ri*sa)}H${q(xi)}" stroke-width="1.4"/>`;
  const dx=cx+10;
  o+=`<path d="M${dx},${cy-30}H${dx+14}A30,30 0 0 1 ${dx+14},${cy+30}H${dx}V${cy+25}H${dx+5}V${cy-25}H${dx}Z M${dx+12},${cy-22.5}H${dx+14}A22.5,22.5 0 0 1 ${dx+14},${cy+22.5}H${dx+12}Z" stroke-width="1.4" fill-rule="evenodd"/>`;
  /* four hundred dots, twenty-five by sixteen */
  for(let i=0;i<16;i++)for(let j=0;j<25;j++)o+=`<circle cx="${405+j*11}" cy="${77.5+i*11}" r="1.8" fill="currentColor" stroke="none"/>`;
  /* and small four-pointed stars further off */
  for(let i=0;i<14;i++){const x=26+r()*330,y=24+r()*272,s=3+r()*5;
    o+=`<path d="M${q(x)},${q(y-s)}L${q(x+s*.25)},${q(y-s*.25)}L${q(x+s)},${q(y)}L${q(x+s*.25)},${q(y+s*.25)}L${q(x)},${q(y+s)}L${q(x-s*.25)},${q(y+s*.25)}L${q(x-s)},${q(y)}L${q(x-s*.25)},${q(y-s*.25)}Z" fill="currentColor" fill-opacity=".5"/>`;}
  return o;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-quadringenti')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${m400PatBody(seed)}</g></svg>`;
})(czPatSVG);
/* the Lapis frame: lapis blue flecked with gold, a silver beaded rule, and a silver plaque with CD under the flag */
CZ_FR['f-lapis']=[18,18,264,34];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-lapis')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(2),Rr=(x,y,w,h,sw,a)=>`<rect x="${x}" y="${y}" width="${q(w)}" height="${q(h)}" fill="none" stroke-width="${sw}"${a}/>`,py=H-21;
  let bd='';for(const [x,y] of czPerim(9,9,282,H-18,Math.round((282+H-18)*2/9)))bd+=`<circle cx="${q(x)}" cy="${q(y)}" r="1.9" fill="#eef2f5" stroke="#2b3a52" stroke-width=".5"/>`;
  let fl='';const rr=rng(400);for(let i=0;i<70;i++){const x=4+rr()*292,y=4+rr()*(H-8);if(x>14&&x<286&&y>14&&y<H-38)continue;fl+=`<circle cx="${q(x)}" cy="${q(y)}" r="${q(.4+rr()*.7)}" fill="#e2c46a" fill-opacity=".85"/>`;}
  return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#143a72"/><stop offset=".3" stop-color="#2a5ea8"/><stop offset=".55" stop-color="#173f7a"/><stop offset=".8" stop-color="#2f66b0"/><stop offset="1" stop-color="#112f5e"/></linearGradient></defs><rect width="300" height="${q(H)}" fill="url(#${id})"/>${fl}`
    +Rr(1,1,298,H-2,1.2,' stroke="#cdd5dd" stroke-opacity=".8"')+Rr(3.5,3.5,293,H-7,.7,' stroke="#0b1f40" stroke-opacity=".7"')+Rr(16.5,16.5,267,179,1.4,' stroke="#d6dde4" stroke-opacity=".85"')+bd
    +`<rect x="124" y="${q(py-8)}" width="52" height="16" rx="3" fill="#e6ecf2" stroke="#2b3a52" stroke-width=".9"/><text x="150" y="${q(py+4.3)}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="12" letter-spacing="3" fill="#1f3a66">CD</text>`,''];
})(czFrameArt);
/* the Lapis seal: a lapis medal with a silver rim, the nation's name round a Roman CD */
czStampArt=(f=>function(s,n){
  if(s!=='s-lapis')return f.apply(this,arguments);
  const id='czs'+(++czSeq),nm=String((n&&n.name)||''),ring=('One of the four hundred · '+theName(n||{pretitle:'Republic',name:nm})+' · ').toUpperCase(),fs=Math.max(4.2,Math.min(7,250/(ring.length*.74))).toFixed(2);
  let bd='';for(let i=0;i<40;i++){const a=i*Math.PI/20;bd+=`<rect x="${(60+51*Math.cos(a)-1.6).toFixed(2)}" y="${(60+51*Math.sin(a)-1.6).toFixed(2)}" width="3.2" height="3.2" transform="rotate(${(a*180/Math.PI+45).toFixed(1)} ${(60+51*Math.cos(a)).toFixed(2)} ${(60+51*Math.sin(a)).toFixed(2)})" fill="#e6ecf2" stroke="#1b2f52" stroke-width=".4"/>`;}
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="${id}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#5a8ad0"/><stop offset=".5" stop-color="#24569c"/><stop offset="1" stop-color="#0f2a55"/></radialGradient><path id="${id}p" d="M60,60m-41,0a41,41 0 1,1 82,0a41,41 0 1,1 -82,0"/></defs>
<circle cx="60" cy="60" r="57" fill="url(#${id})" stroke="#c9d2db" stroke-width="2"/>${bd}<circle cx="60" cy="60" r="34" fill="none" stroke="#c9d2db" stroke-width=".9"/>
<text class="cz-st-ring" font-size="${fs}" fill="#e6ecf2"><textPath href="#${id}p">${esc(ring)}</textPath></text><text x="60" y="70" text-anchor="middle" class="cz-st-roman" font-size="27" fill="#eef2f6" letter-spacing="1">CD</text><path d="${czEll(42,30,15,6.5,-32)}" fill="#fff" fill-opacity=".22"/></svg>`;
})(czStampArt);
/* the pop-up */
const M400_BOX={1:['supplies','Supplies'],2:['the silver achievement','I Was Here at 400'],4:['the Quadringenary regalia','Quadringenary regalia'],8:['the office pack','Office pack']};
function m400Close(){const o=document.getElementById('m400');if(o)o.remove();}
function m400Say(){
  const b=m400Bits(S.nation),left=[1,2,4,8].filter(k=>!(b&k)).length,say=document.getElementById('m400-say'),ok=document.getElementById('m400-ok'),go=document.getElementById('m400-go'),of=document.getElementById('m400-of'),lt=document.getElementById('m400-later');
  if(say)say.textContent=!left?'All four gifts are yours.':left===4?'Click a box to open it.':left===1?'One more box to open.':`${left} more boxes to open.`;
  if(ok)ok.hidden=!!left;if(go)go.hidden=!(b&4);if(of)of.hidden=!(b&8)||!(S.nation&&S.nation.ofc&&OFC_ROOMS[S.nation.ofc.r]);if(lt)lt.hidden=!left;
}
function m400Show(){
  if(document.getElementById('m400'))return;const n=S.nation,b=m400Bits(n);
  const seed=hash(String(n.seed||n.name||'m400')),ks=[1,2,4,8];
  const box=k=>`<button type="button" class="m50-box m400-b${k}" id="m400-box${k}" aria-label="Open the ${['first','second','third','fourth'][ks.indexOf(k)]} gift: ${M400_BOX[k][0]}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>`;
  const li=(pic,nm,what)=>`<li><span class="m200-pic" aria-hidden="true">${pic}</span><span><b>${nm}</b><small>${what}</small></span></li>`;
  let fl='';try{fl=czFramed('f-lapis',flagSVG(n.flag,''));}catch(e){}
  const reg=[
    li(`<span class="cz-pt m200-pt">${czPatSVG('p-quadringenti',seed,1)}</span>`,'Quadringenti','Card pattern'),
    li(`<span class="m200-fr">${fl}</span>`,'Lapis','Frame for your flag'),
    li(`<span class="m200-st">${czStampArt('s-lapis',n)}</span>`,'Lapis seal','Stamp on enacted decisions'),
    li('<span class="m200-ep m400-ep">CD</span>','of the Four Hundred',`Epithet: ${esc(n.name)} of the Four Hundred`)].join('');
  const ofc=Object.keys(OFC_M4).map(k=>li(`<img class="m400-ofp" src="${OFC_DIR}th_p_${k}.webp?v=${OFC_DV}" alt="" loading="lazy" decoding="async">`,esc(OFC_M4[k][0]),'For Redecorate')).join('');
  const sup=RES.map(r=>`<li>${resIco(r)}<span>+${M400_N} ${esc(resName(r))}</span></li>`).join('')+`<li>${resIco('gold')}<span>+${M400_AU} ${esc(resName('gold'))} ${M400_AU===1?RARE_INFO.gold.one:RARE_INFO.gold.many}</span></li>`;
  const gift=(k,inner,sub)=>`<div class="m100-gift${b&k?' open':''}" id="m400-g${k}">${box(k)}<p class="m100-n">${M400_BOX[k][1]}</p>${sub?`<p class="m200-sub">${sub}</p>`:''}<div class="m100-got">${inner}</div></div>`;
  const o=document.createElement('div');o.id='m400';o.className='m50-bg m100-bg';
  o.innerHTML=`<div class="m50 m100 m200 m400" role="dialog" aria-modal="true" aria-labelledby="m400-h" aria-describedby="m400-d"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="m400-h">400 nations milestone reached!</h2><p id="m400-d">Edictum has 400 nations, and ${esc(n.name)} is one of them. Four gifts to celebrate: open them all.</p>
  <div class="m100-boxes m400-boxes">
    ${gift(1,`<p class="m100-big"><b>+${M400_N}</b> of every material</p><ul class="m100-list">${sup}</ul>`,`and ${M400_AU} gold bars`)}
    ${gift(2,`<p class="m200-ach m400-ach got">${achMedal('s')}<span><b>I Was Here at 400</b><small>Silver achievement, earned</small></span></p>`,'A silver achievement')}
    ${gift(4,`<ul class="m100-list m100-reg m200-reg">${reg}</ul>`,'4 new things for Customise')}
    ${gift(8,`<ul class="m100-list m100-reg m200-reg m400-ofc">${ofc}</ul>`,'5 new pieces for your office')}
  </div>
  <p class="hint m100-say" id="m400-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="m400-ok" hidden>Collect</button><button type="button" class="linkish small" id="m400-go" hidden>Try the regalia on in Customise</button><button type="button" class="linkish small" id="m400-of" hidden>Place the pieces in your office</button></div>
  <button type="button" class="linkish small m50-later" id="m400-later">Later</button></div>`;
  document.body.appendChild(o);m400Say();
  const first=document.querySelector('#m400 .m100-gift:not(.open) .m50-box')||document.getElementById('m400-ok');if(first)first.focus();
}
function m400Open(k){
  const n=S.nation,b=m400Bits(n);if(!m400Due(n)||![1,2,4,8].includes(k)||(b&k))return;
  const m=clone(n),now=Date.now();
  if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M400_N;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;rareAdd(m,'gold',M400_AU);}
  m.m400=b|k;
  commit(m);
  const g=document.getElementById('m400-g'+k);if(!g)return;g.classList.add('open');m400Say();
  const box=g.querySelector('.m50-box'),fr=document.querySelector('#m400 .m50');
  if(box&&fr){const x=box.offsetLeft+box.offsetWidth/2,y=box.offsetTop+box.offsetHeight/2,pal={1:['#E2B13C','#5C3D26','#23804A','#C0282D','#8A5F36'],2:['#C9D2DB','#F4F7FA','#8F9BA8','#5A6672','#E6ECF2'],4:['#1F4F93','#C9D2DB','#4F7FC4','#E6ECF2','#0F2A55'],8:['#7A4A2A','#D9B13C','#1F4F93','#F4EFE4','#3E2414']}[k];
    for(let i=0;i<24;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*260-130)}px;--y:${Math.round(-70-Math.random()*160)}px;--r:${Math.round(Math.random()*720)}deg;background:${pal[i%5]}`;fr.appendChild(c);}}
  setTimeout(()=>{const nx=document.querySelector('#m400 .m100-gift:not(.open) .m50-box')||document.getElementById('m400-ok');if(nx&&!nx.hidden)nx.focus();},700);
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#m400-box1,#m400-box2,#m400-box4,#m400-box8,#m400-ok,#m400-go,#m400-of,#m400-later');if(!t)return;
  if(t.id.startsWith('m400-box')){m400Open(+t.id.slice(8));return;}
  if(t.id==='m400-later')M400.later=true;
  m400Close();if(t.id==='m400-go')go('customise');else if(t.id==='m400-of'){OFE.tab='more';ofeOpen('');}else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('m400'))return;if(m400Bits(S.nation)!==M400_ALL)M400.later=true;m400Close();quietRender();});
/* after the 50-player and the 100-, 200- and 300-nation gifts and any other open dialog */
setInterval(()=>{try{const n=S.nation;
  if(M400.later||!n||n.npc||navigator.webdriver&&!window.EDICTUM_M400||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  m400Count();
  if(!m400Due(n)||document.getElementById('m400')||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m100Busy())return;
  m400Show();}catch(e){}},2000);

/* ───────── 8.3 billion citizens gift ─────────
   The people of every player nation added up (the summaries' pop, in millions) were 5.15 billion on 6 December 2026.
   When they pass 8.3 billion (CZ83_P), about as many people as live on Earth, the server marks it once
   (functions/citizens.js: home/citizens m83 {at, p}) and writes one line in every region's chat (sys 'mile', k 'cz83',
   id CZ83_ID), which the chat draws as a system line with a button to the gift. The gift is one box: the obsidian
   achievement 8.3 Billion, I Was Here (odd-cz83) and the Multitudo card pattern (p-multitudo), kept as n.cz83 1.
   Who may open it (cz83Can): a nation founded before the milestone, whenever it comes back, and any nation within
   CZ83_OPEN of it (the line's life in the chat, RC_KEEP). A region's chat shows only its last RGC_SHOW lines, so for a
   nation that may still open the gift the line stays in its region's list (cz83ChatMix) until it does.
   home/citizens (one public document) is read once a visit while the gift is unopened, and again hourly in a tab left
   open; a game open when the line arrives learns it from the chat. Either way a toast offers the gift once a visit. */
const CZ83_OPEN=30*864e5,CZ83_ID='milestoneCitizens83b',CZ83_TXT='The game just surpassed 8.3 billion simulated citizens gamewide!';
const CZ83={at:0,p:0,tried:0,ok:false,busy:false,told:false};
const CZ83_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="12" cy="12" r="8.5" stroke-width="1.7"/><ellipse cx="12" cy="12" rx="3.8" ry="8.5" stroke-width="1.3"/><path d="M3.5 12h17M5.2 7.6h13.6M5.2 16.4h13.6" stroke-width="1.1"/></g></svg>';
NORM_HOOKS.push((n,d)=>{if(d&&d.cz83===1)n.cz83=1;else delete n.cz83;});
/* may this nation open the gift: the milestone is known (at: when it was passed), and the nation was founded before it,
   or it is still within CZ83_OPEN of it */
function cz83Can(n,now,at){
  const t=at||CZ83.at;
  return !!n&&!n.npc&&!!n.name&&+n.founded>0&&t>0&&(+n.founded<=t||now<t+CZ83_OPEN);
}
const cz83Due=(n,now)=>!cz83Got(n)&&cz83Can(n,now||Date.now());
/* the milestone from home/citizens: once a visit, again an hour later in a tab left open, five minutes after a failure */
function cz83Read(){
  const n=S.nation,now=Date.now();
  if(CZ83.busy||CZ83.at>0||!n||n.npc||cz83Got(n)||S.mode!=='world'||!S.db||typeof S.db.doc!=='function')return;
  if(now-CZ83.tried<(CZ83.ok?3600e3:5*60e3))return;
  CZ83.busy=true;CZ83.tried=now;
  Promise.resolve().then(()=>S.db.doc('home/citizens').get()).then(s=>{const d=s&&s.exists?s.data()||{}:{},m=d.m83;CZ83.ok=true;
    CZ83.p=Number(d.p)||0;if(m&&Number(m.at)>0)CZ83.at=Number(m.at);
  }).catch(()=>{}).then(()=>{CZ83.busy=false;});
}
/* the gift on offer, once a visit */
function cz83Tell(){
  const n=S.nation;if(CZ83.told||OBS||PV||!cz83Due(n))return;CZ83.told=true;
  toast({m:'The nations of Edictum have passed 8.3 billion simulated citizens. A free gift is waiting for you.',act:{a:'cz83-gift',l:'Open the gift'},k:'cast'});
}
/* the line from the chat: its time is the milestone's, and a line just arrived offers the gift */
rgcCastNote=(f=>function(fresh){
  try{const m=RGC.list.find(x=>x&&x.sys==='mile'&&x.mk!=='n1000');if(m&&!(CZ83.at>0))CZ83.at=m.t;
    if(Array.isArray(fresh)&&fresh.some(x=>x&&x.sys==='mile'&&x.mk!=='n1000'))cz83Tell();}catch(e){}
  return f.apply(this,arguments);})(rgcCastNote);
/* a nation that may still open the gift keeps the line in its region's chat, where it was written, whatever came after */
function cz83ChatMix(list){
  try{const n=S.nation;
    if(!Array.isArray(list)||OBS||PV||!(CZ83.at>0)||!cz83Due(n)||list.some(m=>m&&m.id===CZ83_ID))return list;
    const m={id:CZ83_ID,a:'milestone',nm:'Edictum',x:CZ83_TXT,t:CZ83.at,st:'admin',tm:true,sys:'mile',mix:true},out=list.slice(),i=out.findIndex(x=>x&&x.t>m.t);
    out.splice(i<0?out.length:i,0,m);return out;}catch(e){return list;}
}
gmChatMix=(f=>function(list){return cz83ChatMix(f.apply(this,arguments));})(gmChatMix);
/* the line's words, and the button while the gift is there to open */
function cz83ChatHtml(m){
  const n=S.nation,got=cz83Got(n),can=!OBS&&!PV&&!got&&cz83Can(n,Date.now(),CZ83.at||m.t);
  return esc(CZ83_TXT)+(can?` <button type="button" class="btn small cz83-go" data-act="cz83-gift">Get a free gift here</button>`:got?` <span class="chip cz83-chip">Gift opened</span>`:'');
}
/* the Multitudo card pattern: a globe on the right inside a sunflower of 830 dots, one for every ten million citizens,
   and the crowd thinning out to the left. The dots are round ends of lines with no length, which grow and shrink with
   the card (vector-effect none: every other line of a pattern keeps its width on the screen, .czp *) */
const CZ83_U=['p-multitudo'];
UNLOCKS['p-multitudo']={k:'pattern',n:'Multitudo',src:'cz83'};
UNLOCK_SOURCES.push({earned:n=>cz83Got(n)?CZ83_U.slice():[],
  how:id=>CZ83_U.includes(id)?'A gift to the nations that were in Edictum when its citizens passed 8.3 billion.':null});
let cz83Dots='';
function cz83PatBody(seed){
  const q=v=>(+v).toFixed(1),cx=835,cy=160;
  if(!cz83Dots){const r0=60,r1=150,G=Math.PI*(3-Math.sqrt(5));let d='';
    for(let i=0;i<830;i++){const r=Math.sqrt(r0*r0+(r1*r1-r0*r0)*(i+.5)/830),a=i*G;d+=`M${q(cx+r*Math.cos(a))} ${q(cy+r*Math.sin(a))}h0`;}
    cz83Dots=d;}
  let o=`<path d="${cz83Dots}" stroke-width="4.4" stroke-linecap="round" style="vector-effect:none"/>`;
  /* the globe: its rim, two meridians, the equator and two parallels */
  o+=`<circle cx="${cx}" cy="${cy}" r="46" stroke-width="2"/><ellipse cx="${cx}" cy="${cy}" rx="20" ry="46" stroke-width="1.3"/><ellipse cx="${cx}" cy="${cy}" rx="36" ry="46" stroke-opacity=".6"/>`
    +`<path d="M${cx-46},${cy}H${cx+46}M${cx-41},${cy-21}H${cx+41}M${cx-41},${cy+21}H${cx+41}" stroke-width="1.2"/>`;
  /* the crowd thinning out to the left: fewer and fainter dots the further they are */
  const r=rng(seed||83);let c='';
  for(let i=0;i<160;i++){const u=r(),x=670-Math.pow(u,1.8)*640,y=14+r()*292;c+=`M${q(x)} ${q(y)}h0`;}
  o+=`<path d="${c}" stroke-width="3.6" stroke-linecap="round" stroke-opacity=".5" style="vector-effect:none"/>`;
  return o;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-multitudo')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${cz83PatBody(seed)}</g></svg>`;
})(czPatSVG);
/* the pop-up, from the chat's button or the toast's */
function cz83Close(){const o=document.getElementById('cz83');if(o)o.remove();}
function cz83Say(){
  const got=cz83Got(S.nation),say=document.getElementById('cz83-say'),ok=document.getElementById('cz83-ok'),go=document.getElementById('cz83-go'),lt=document.getElementById('cz83-later');
  if(say)say.textContent=got?'The gift is yours.':'Click the box to open it.';
  if(ok)ok.hidden=!got;if(go)go.hidden=!got;if(lt)lt.hidden=got;
}
function cz83Show(){
  const n=S.nation;if(document.getElementById('cz83')||!n||n.npc||OBS||PV)return;
  const got=cz83Got(n);
  if(!got&&!cz83Can(n,Date.now())){toast('This gift went to the nations in Edictum when it passed 8.3 billion citizens, and its time is over.');return;}
  const seed=hash(String(n.seed||n.name||'cz83'));
  const li=(pic,nm,what)=>`<li><span class="m200-pic" aria-hidden="true">${pic}</span><span><b>${nm}</b><small>${what}</small></span></li>`;
  const o=document.createElement('div');o.id='cz83';o.className='m50-bg m100-bg';
  o.innerHTML=`<div class="m50 m100 cz83" role="dialog" aria-modal="true" aria-labelledby="cz83-h" aria-describedby="cz83-d"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="cz83-h">8.3 billion citizens!</h2><p id="cz83-d">The nations of Edictum now count more than 8.3 billion simulated citizens between them, about as many people as live on Earth. ${esc(n.name)} was here for it.</p>
  <div class="m100-gift cz83-gift${got?' open':''}" id="cz83-g"><button type="button" class="m50-box cz83-b" id="cz83-box" aria-label="Open the gift: an obsidian achievement and a card pattern"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>
    <p class="m100-in">Inside: an obsidian achievement and a card pattern found nowhere else</p>
    <div class="m100-got"><ul class="m100-list m100-reg m200-reg">${li(achMedal('o'),'8.3 Billion, I Was Here','Obsidian achievement')}${li(`<span class="cz-pt m200-pt">${czPatSVG('p-multitudo',seed,1)}</span>`,'Multitudo','Card pattern')}</ul></div></div>
  <p class="hint m100-say" id="cz83-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="cz83-ok" hidden>Collect</button><button type="button" class="linkish small" id="cz83-go" hidden>Wear the pattern in Customise</button></div>
  <button type="button" class="linkish small m50-later" id="cz83-later">Later</button></div>`;
  document.body.appendChild(o);cz83Say();
  const first=document.querySelector('#cz83 .m100-gift:not(.open) .m50-box')||document.getElementById('cz83-ok');if(first)first.focus();
}
function cz83Open(){
  const n=S.nation;if(!cz83Due(n))return;
  const m=clone(n);m.cz83=1;commit(m);
  const g=document.getElementById('cz83-g');if(!g)return;g.classList.add('open');cz83Say();
  const box=g.querySelector('.m50-box'),fr=document.querySelector('#cz83 .m50');
  if(box&&fr){const x=box.offsetLeft+box.offsetWidth/2,y=box.offsetTop+box.offsetHeight/2;
    for(let i=0;i<28;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*280-140)}px;--y:${Math.round(-70-Math.random()*170)}px;--r:${Math.round(Math.random()*720)}deg;background:${['#0b0a10','#6d4cc2','#b57bff','#efe8ff','#34303d'][i%5]}`;fr.appendChild(c);}}
  setTimeout(()=>{const ok=document.getElementById('cz83-ok');if(ok&&!ok.hidden)ok.focus();},700);
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-act="cz83-gift"],#cz83-box,#cz83-ok,#cz83-go,#cz83-later');if(!t)return;
  if(t.dataset.act==='cz83-gift'){cz83Show();return;}
  if(t.id==='cz83-box'){cz83Open();return;}
  cz83Close();
  if(t.id==='cz83-go'){if(typeof CZ==='object'&&CZ)CZ.sec='b';go('customise');}else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('cz83'))return;cz83Close();quietRender();});
/* the milestone read, and the gift offered once it is known */
setInterval(()=>{try{const n=S.nation;
  if(!n||n.npc||navigator.webdriver&&!window.EDICTUM_CZ83||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length)||cz83Got(n))return;
  cz83Read();
  if(cz83Due(n)&&!document.querySelector('[aria-modal="true"]'))cz83Tell();}catch(e){}},2000);

/* ───────── Community Board ─────────
   Under Other: a board for every region, where any Registered Nation opens topics and replies, wherever it lives.
   The player's own region is shown first, highlighted and open; the others are collapsed to a line with their
   counts (cb/<region>, one small listener on the collection) until the player opens them. Everything is written by
   functions/board.js through civic() (ops cbTopic, cbReply, cbEdit, cbDelete, cbMod): a topic is
   cb/<region>/posts/<id> {a, nm, rg, fl?, fd?, st?, ti, x, tg, t, la, rc, pn?, lk?, hd?, ed?}, a reply
   cb/<region>/posts/<id>/posts/<id>. Beside every post: the author's flag, name, whether they are online
   (presence/<uid>, which every open game refreshes every few minutes) and a Founder or Edictum staff badge.
   Staff see their controls inside the board: pin, lock, hide (what it said goes to cbHidden/, for admins only),
   delete, move to another region, and the player's admin record. */
const CB_TAGS=[['general','General'],['trade','Trade'],['diplomacy','Diplomacy'],['war','War'],['help','Help'],['offtopic','Off-topic'],['assembly','Assembly']],CB_TAG=Object.fromEntries(CB_TAGS);
/* General discussion (functions/board.js CB_GENERAL, 2026-11-29): one board that is no region's, open to every
   nation, for whatever belongs to all of Edictum. It sits under the player's own region and opens once for every
   player (edictum.cbGen marks that it did), then stays as they leave it. */
const CB_GEN={id:'general',name:'General discussion'};
const CB_ID=/^[A-Za-z0-9]{20}$/,CB_PAGE=30,CB_TEXT=4000,CB_TITLE=120,CB_BEAT=4*60e3,CB_ONLINE=10*60e3,LS_CB='edictum.cbOpen';
const CB={meta:{},metaOn:false,open:null,lists:{},topic:null,reps:null,form:false,f:{reg:'',ti:'',x:'',tg:'general'},rx:'',busy:'',ask:null,edit:null,pres:{},presAsk:{},hidden:{},moveTo:'',pend:null,
  watch:null,users:new Map(),rxp:{},rxPick:'',rq:null,pv:{},tc:new Map(),sum:new Map(),fwBusy:false,fwAll:false};
try{const o=JSON.parse(localStorage.getItem(LS_CB)||'null');if(Array.isArray(o))CB.open=new Set(o.filter(r=>REG_BY_ID[r]||r==='chancery'||r===CB_GEN.id));
  if(!localStorage.getItem('edictum.cbGen')){if(CB.open)CB.open.add(CB_GEN.id);localStorage.setItem('edictum.cbGen','1');if(CB.open)localStorage.setItem(LS_CB,JSON.stringify([...CB.open]));}}catch(e){}
function cbKeepOpen(){try{localStorage.setItem(LS_CB,JSON.stringify([...cbOpenSet()]));}catch(e){}}
/* which boards are open: the player's own region and General discussion until they close them */
function cbOpenSet(){if(!CB.open)CB.open=new Set((REG&&REG.id?[REG.id]:[]).concat(CB_GEN.id));return CB.open;}
function cbStaff(){return !!S.isOwner||!!NW.mod;}
function cbMs(v){return typeof v==='number'?v:v&&typeof v.toMillis==='function'?v.toMillis():Number(v)||0;}
function cbPost(id,d){
  if(!d||typeof d.a!=='string')return null;
  return {id,a:d.a,nm:String(d.nm||'A nation').slice(0,80),rg:String(d.rg||''),fl:typeof d.fl==='string'?d.fl:'',fd:d.fd===true,st:d.st==='admin'||d.st==='mod'?d.st:'',
    of:d.of===true,as:d.as===true,rl:String(d.rl||'').slice(0,60),ti:String(d.ti||'').slice(0,CB_TITLE),x:String(d.x||'').slice(0,CB_TEXT),tg:CB_TAG[d.tg]?d.tg:'general',t:cbMs(d.t),la:cbMs(d.la)||cbMs(d.t),rc:Number(d.rc)||0,
    pn:d.pn===true,lk:d.lk===true,hd:d.hd===true,ed:cbMs(d.ed),mn:d.mn&&typeof d.mn==='object'?Object.fromEntries(Object.entries(d.mn).filter(([u,v])=>typeof v==='string').slice(0,5).map(([u,v])=>[u,v.slice(0,80)])):{},
    /* the post it quotes (a reply's), and the reactions {uid: kind} of the known kinds */
    am:typeof d.am==='string'&&d.am.length<=4000?d.am:'',pc:d.pc&&typeof d.pc==='object'&&Number.isInteger(d.pc.w)&&Number.isInteger(d.pc.h)&&d.pc.w>0&&d.pc.h>0?{w:Math.min(d.pc.w,1000),h:Math.min(d.pc.h,1000),k:String(d.pc.k||'')}:null,
    q:typeof d.q==='string'&&CB_ID.test(d.q)?d.q:'',qs:Array.isArray(d.qs)?d.qs.slice(0,5).filter(o=>o&&CB_ID.test(o.i)).map(o=>({i:o.i,x:typeof o.x==='string'?o.x.slice(0,300):''})):[],
    /* topic pages (2026-12-14-board-topics.js): edits counted, by whom and why; a moderator's note; the summary; New here */
    en:Number(d.en)||0,eb:typeof d.eb==='string'?d.eb.slice(0,80):'',er:typeof d.er==='string'?d.er.slice(0,80):'',mo:d.mo&&typeof d.mo.x==='string'?d.mo.x.slice(0,200):'',sm:d.sm===true,nh:cbMs(d.nh),lr:typeof d.lr==='string'?d.lr.slice(0,80):'',rv:d.rv&&typeof d.rv==='object'?Object.fromEntries(Object.entries(d.rv).filter(([u,v])=>/^[\w-]{1,128}$/.test(u)&&RMB_RX.some(x=>x[0]===v)).slice(0,500)):{}};
}
const cbDay=()=>new Date().toISOString().slice(0,10);
/* the counts for every board */
function cbListen(){
  if(CB.metaOn||!S.db)return;CB.metaOn=true;cbMetaCached();
  try{S.db.collection('cb').as('board.counts').onSnapshot(qs=>{const m={};for(const d of qs.docs)m[d.id]=d.data()||{};CB.meta=m;if(!qs.fromCache)cbMetaKeep();if(S.view==='community'||S.view==='admin-board')quietRender();},()=>{CB.metaOn=false;});}catch(e){CB.metaOn=false;}
}
/* one region's topics, newest activity first, with its pinned ones whatever their age */
function cbLoad(reg){
  if(CB.lists[reg]||!S.db)return;
  const L=CB.lists[reg]={list:null,pins:[],err:'',off:[],n:CB_PAGE,more:false};
  const up=()=>{if(S.view==='community'||S.view==='region')quietRender();};
  L.reload=()=>{L.off.forEach(f=>{try{f();}catch(e){}});L.off=[
    S.db.collection('cb/'+reg+'/posts').orderBy('la','desc').limit(L.n).as('board.topics').onSnapshot(qs=>{L.list=qs.docs.map(d=>cbPost(d.id,d.data())).filter(Boolean);L.more=qs.size>=L.n;up();},()=>{L.err='The board could not be loaded.';up();}),
    S.db.collection('cb/'+reg+'/posts').where('pn','==',true).as('board.pins').onSnapshot(qs=>{L.pins=qs.docs.map(d=>cbPost(d.id,d.data())).filter(Boolean);up();},()=>{})];};
  L.reload();
}
function cbDrop(reg){const L=CB.lists[reg];if(!L)return;L.off.forEach(f=>{try{f();}catch(e){}});delete CB.lists[reg];}
/* a topic on its own page, with its replies */
function cbOpenTopic(reg,id){
  cbCloseTopic();if(!S.db||!cbBoardOk(reg)||!CB_ID.test(id))return;
  const seen=cbSeenAll()[id],w=CB.watch&&CB.watch.get(id);
  const T=CB.topic={reg,id,p:null,err:'',off:[],since:Math.max(seen?Number(seen[1])||0:0,w?w.s||0:0),jumped:false},R=CB.reps={list:null,err:''};
  CB.rq=null;CB.rxPick='';CB.rx=cbDraftReply(id);
  const up=()=>{if(S.view==='community'||S.view==='colloquium')quietRender();};
  T.off=[S.db.doc('cb/'+reg+'/posts/'+id).as('board.topic').onSnapshot(s=>{T.p=s.exists?cbPost(id,s.data()):null;T.err=s.exists?'':'This topic is no longer here. It may have been deleted or moved.';if(T.p){cbPresence([T.p]);cbUserWant([T.p.a]);cbMarkRead(T);}up();},()=>{T.err='The topic could not be loaded.';up();}),
    S.db.collection('cb/'+reg+'/posts/'+id+'/posts').orderBy('t','asc').limit(500).as('board.replies').onSnapshot(qs=>{const first=R.list==null;R.list=qs.docs.map(d=>cbPost(d.id,d.data())).filter(Boolean);cbPresence(R.list.slice(-CB_SHOW));cbUserWant(R.list.map(x=>x.a));up();if(first)cbJumpNew(T);},()=>{R.err='The replies could not be loaded.';up();})];
  try{history.replaceState(null,'','#community/'+reg+'/'+id);}catch(e){}
}
function cbCloseTopic(){const T=CB.topic;if(T){clearTimeout(cbDraftT);cbDraftSaveNow();}if(T)T.off.forEach(f=>{try{f&&f();}catch(e){}});CB.topic=null;CB.reps=null;CB.edit=null;CB.ask=null;}
/* who is online: presence/<uid> {t}, asked at most every two minutes for each author on screen */
function cbPresence(list){
  if(!S.db||!list)return;const now=Date.now();
  for(const p of list){const a=p&&!p.of&&!p.as&&p.a;if(!a||now-(CB.presAsk[a]||0)<120e3)continue;CB.presAsk[a]=now;
    S.db.doc('presence/'+a).get().then(s=>{const t=s.exists?Number((s.data()||{}).t)||0:0;if(CB.pres[a]!==t){CB.pres[a]=t;if(S.view==='community')quietRender();}},()=>{});}
}
function cbOnline(a){if(a===S.uid&&S.mode==='world')return true;const t=CB.pres[a];return !!t&&Date.now()-t<CB_ONLINE;}
/* the game says it is open: on arrival and every few minutes while the tab is in view */
let cbBeatAt=0;
function cbBeat(){if(hmQuiet())return;
  if(!S.db||!S.uid||S.mode!=='world'||document.hidden||Date.now()-cbBeatAt<CB_BEAT)return;cbBeatAt=Date.now();
  S.db.doc('presence/'+S.uid).set({t:Date.now()}).catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)cbBeat();});

/* the author column: flag, name, online or not, and the badges; a post signed by the Edictum team has the team's
   initial, the name and role the admin chose and the staff badge instead */
const cbTeamAv=(p,cls)=>`<span class="nw-av${cls?' '+cls:''}" aria-hidden="true">${esc((p.nm||'E').charAt(0).toUpperCase())}</span>`;
function cbAuthor(p){
  /* a debate the Assembly opened for the resolution at the vote (functions/civic.js, debateTopic): signed by its clerk */
  if(p.as)return `<div class="cb-au cb-asm"><span class="nw-av cb-asm-av" aria-hidden="true">⚖</span><b class="cb-au-n">${esc(p.nm)}</b>${p.rl?`<span class="cb-au-r">${esc(p.rl)}</span>`:''}</div>`;
  if(p.of)return `<div class="cb-au cb-team">${cbTeamAv(p)}<b class="cb-au-n">${esc(p.nm)}</b>${STAFF_PILL}${p.rl?`<span class="cb-au-r">${esc(p.rl)}</span>`:''}</div>`;
  const on=cbOnline(p.a),R=REG_BY_ID[p.rg],U=cbUser(p.a),marks=cbAuthorMarks(p,U);
  /* every role the writer holds, highest first, and the name in the highest one's colour (as in the chats) */
  const rl=roleOf(p.a,p.st);
  return `<div class="cb-au">${nwFlag(p.fl,p.nm)}<button type="button" class="cb-au-n cbt-nmb${rl?' rl-'+rl:''}" data-act="cbt-card" data-id="${esc(p.id||'')}" aria-expanded="${!!p.id&&CB.card===p.id}">${esc(p.nm)}</button>${p.ts?'<span class="cbt-ts" title="The topic starter">TS</span>':''}${cbtTitle(U)}${marks?`<span class="cb-au-mk">${marks}</span>`:''}<span class="cb-on${on?' on':''}"><i aria-hidden="true"></i>${on?'Online':'Offline'}</span>${rolePills(p.a,p.st).join('')}${p.fd?`<span class="founder-pill cb-fd" title="Founding Supporter: among the first to help write the world of Edictum">${SHOP_BRASS}Founder</span>`:''}${R?`<span class="cb-au-r">${esc(R.name)}</span>`:''}${U&&U.n>0?`<span class="cb-au-pc">${fmt0(U.n)} ${U.n===1?'post':'posts'}</span>`:''}${U&&U.f?`<span class="cb-au-pc">Since ${new Date(U.f).toLocaleDateString('en-GB',{month:'short',year:'numeric'})}</span>`:''}${p.id&&CB.card===p.id?cbtCard(p,U):''}</div>`;
}
function cbData(reg,t,rid){return `data-reg="${reg}" data-t="${t}"${rid?` data-r="${rid}"`:''}`;}
function cbAsking(t,rid,a){return !!(CB.ask&&CB.ask.t===t&&(CB.ask.r||'')===rid&&(!a||CB.ask.a===a));}
/* staff controls, shown on every post to admins (moderators: lock, hide and delete) */
function cbModBar(reg,p,tid){
  if(!cbStaff())return '';const rid=tid?p.id:'',t=tid||p.id,d=cbData(reg,t,rid),b=(a,l)=>`<button type="button" class="linkish small nw-mod" data-act="cb-mod" data-v="${a}" ${d}>${l}</button>`;
  const bits=[!rid&&S.isOwner?b(p.pn?'unpin':'pin',p.pn?'Unpin':'Pin'):'',!rid?b(p.lk?'unlock':'lock',p.lk?'Unlock':'Lock'):'',b(p.hd?'unhide':'hide',p.hd?'Unhide':'Hide'),
    `<button type="button" class="linkish small nw-mod adm-danger" data-act="cb-del" ${d}>Delete</button>`,!rid&&S.isOwner?`<button type="button" class="linkish small nw-mod" data-act="cb-move" ${d}>Move…</button>`:'',
    S.isOwner&&p.a!==S.uid&&!p.of&&!p.as?`<button type="button" class="linkish small nw-mod" data-act="admin-inspect" data-id="${esc(p.a)}">Inspect player</button>`:'',
    !p.of&&!p.as&&(cbUser(p.a)||{}).sg?b('nosig','Remove signature'):'',`<button type="button" class="linkish small nw-mod" data-act="cbt-note" ${d}>${p.mo?'Change the note':'Add a note'}</button>`].join('');
  let q='';
  if(cbAsking(t,rid,'del'))q=`<div class="adm-ask"><p>Delete this ${rid?'reply':'topic'+(p.rc?` and its ${p.rc} ${p.rc===1?'reply':'replies'}`:'')} by ${esc(p.nm)}? The admin audit log keeps what it said.</p><div class="row"><button type="button" class="btn danger small" data-act="cb-del-yes" ${d}>Yes, delete</button><button type="button" class="btn ghost small" data-act="cb-ask-no">Cancel</button></div></div>`;
  if(cbAsking(t,rid,'note'))q=`<div class="adm-ask"><label class="lbl" for="cbt-mo-x">A moderator’s note, shown under the post (empty takes it away)</label><input class="input" id="cbt-mo-x" maxlength="200" value="${esc(CB.moX!=null?CB.moX:p.mo)}"><div class="row"><button type="button" class="btn small" data-act="cbt-note-yes" ${d}>Save the note</button><button type="button" class="btn ghost small" data-act="cb-ask-no">Cancel</button></div></div>`;
  if(cbAsking(t,rid,'move'))q=`<div class="adm-ask"><label class="lbl" for="cb-move-to">Move this topic to</label><select class="input" id="cb-move-to">${[CB_GEN,CB_HLP,CB_SUG,CB_OFF].concat(regionsByAvail()).filter(R=>R.id!==reg).map(R=>`<option value="${R.id}"${CB.moveTo===R.id?' selected':''}>${esc(R.name)}</option>`).join('')}</select><div class="row"><button type="button" class="btn small" data-act="cb-move-yes" ${d}>Move</button><button type="button" class="btn ghost small" data-act="cb-ask-no">Cancel</button></div></div>`;
  const k=rid||t,hid=p.hd&&S.isOwner?(CB.hidden[k]!==undefined?`<blockquote class="adm-quote cb-was">${CB.hidden[k]?esc(CB.hidden[k]):'Nothing was kept.'}</blockquote>`:`<button type="button" class="linkish small nw-mod" data-act="cb-was" ${d}>Show what it said</button>`):'';
  return `<div class="cb-modbar" role="group" aria-label="Moderation"><span class="cb-modl">Staff</span>${bits}</div>${hid}${q}`;
}
/* the author's own controls, and everyone else's report; any admin edits what the Edictum team signed, and nobody
   reports it */
function cbOwnBar(reg,p,tid){
  const rid=tid?p.id:'',t=tid||p.id,d=cbData(reg,t,rid);
  if(p.hd)return '';
  /* anyone who may reply quotes a post into their reply; the topic's link is for pasting into another post */
  const T=CB.topic,qd=!!(CB.rq&&T&&CB.rq.t===T.id&&CB.rq.q.some(o=>o.i===(rid||t))),q=S.mode==='world'&&T&&T.p&&(!T.p.lk||cbStaff())?`<button type="button" class="linkish small" data-act="cb-quote" ${d} aria-pressed="${qd}"${qd?' title="In your reply below: quote more posts, or write your reply"':''}>${qd?'✓ Quoted':'Quote'}</button>`:'',
    lnk=rid?'':`<button type="button" class="linkish small" data-act="cb-link" ${d}>Copy link</button>`,
    /* Reply: the box, with the author named (a mention) unless it is the team or the Assembly's clerk */
    re=q&&p.a!==S.uid&&!p.as?`<button type="button" class="linkish small" data-act="cb-reply-to"${p.of?'':` data-nm="${esc(p.nm)}" data-u="${esc(p.a)}"`}>Reply</button>`:'';
  if(S.mode!=='world')return lnk?`<div class="cb-acts">${lnk}</div>`:'';
  if(p.of&&p.a!==S.uid)return `<div class="cb-acts">${re}${q}${S.isOwner?`<button type="button" class="linkish small" data-act="cb-edit" ${d}>Edit</button>`:''}${lnk}</div>`;
  /* the Assembly clerk's debate topic: no author to report or answer to; staff keep their controls above */
  if(p.as)return q||lnk?`<div class="cb-acts">${q}${lnk}</div>`:'';
  if(p.a===S.uid){const ask=cbAsking(t,rid,'own')?`<div class="adm-ask"><p>Delete your ${rid?'reply':'topic'}${!rid&&p.rc?` and its ${p.rc} ${p.rc===1?'reply':'replies'}`:''}?</p><div class="row"><button type="button" class="btn danger small" data-act="cb-del-yes" ${d}>Yes, delete</button><button type="button" class="btn ghost small" data-act="cb-ask-no">Cancel</button></div></div>`:'';
    return `<div class="cb-acts">${q}<button type="button" class="linkish small" data-act="cb-edit" ${d}>Edit</button><button type="button" class="linkish small" data-act="cb-own-del" ${d}>Delete</button>${lnk}</div>${ask}`;}
  return `<div class="cb-acts">${re}${q}${lnk}<button type="button" class="linkish small" data-act="cb-rep" ${d}>Report</button></div>`;
}
function cbEditForm(rid){
  return `<form class="rmb-form cb-ef" id="cb-ef">${rid?'':`<label class="lbl" for="cb-e-ti">Title</label><input class="input" id="cb-e-ti" maxlength="${CB_TITLE}" value="${esc(CB.edit.ti)}">`}
    <label class="lbl" for="cb-e-x">${rid?'Your reply':'Your post'}</label>${cbTools('cb-e-x')}<textarea class="input" id="cb-e-x" rows="5" maxlength="${CB_TEXT}"${CB.pv['cb-e-x']?' hidden':''}>${esc(CB.edit.x)}</textarea>${cbPreview('cb-e-x',CB.edit.x)}
    <label class="lbl" for="cb-e-why">Why you changed it (optional, shown under the post)</label><input class="input" id="cb-e-why" maxlength="80" value="${esc(CB.edit.why||'')}">
    ${!rid&&CB.edit.own?`<label class="cbt-chk" for="cb-e-sm"><input type="checkbox" id="cb-e-sm"${CB.edit.sm?' checked':''}> Keep this first post as the topic’s summary, for readers on every page</label>`:''}
    <div class="rmb-bar"><span></span><span class="row"><button type="button" class="btn ghost" data-act="cb-edit-no">Cancel</button><button class="btn" type="submit"${CB.busy?' disabled':''}>${CB.busy==='edit'?'Saving…':'Save'}</button></span></div></form>`;
}
/* one post: the author on the left, the words on the right */
function cbArticle(reg,p,tid){
  const rid=tid?p.id:'',editing=!!(CB.edit&&CB.edit.t===(tid||p.id)&&(CB.edit.r||'')===rid);
  if(!editing&&cbtIgnored(p))return `<article class="cb-post cbt-ign" id="cb-${p.id}"><p class="hint">${p.no?'#'+p.no+' · ':''}A post by ${esc(p.nm)} is hidden because you ignore them. <button type="button" class="linkish small" data-act="cbt-show" data-id="${p.id}">Show it</button></p></article>`;
  const head=tid?'':`<div class="cb-th"><span class="cb-tag t-${p.tg}">${esc(CB_TAG[p.tg])}</span>${p.pn?'<span class="chip cb-pin">Pinned</span>':''}${p.lk?'<span class="chip">Locked</span>':''}${p.nh?'<span class="chip cbt-nh">New here</span>':''}${p.sm?`<span class="chip cbt-smc">Summary${p.ed?', updated '+esc(rel(p.ed)):''}</span>`:''}</div><h2 class="cb-ti">${p.hd?'<i>Hidden by staff</i>':esc(p.ti)}</h2>`;
  const body=p.hd?`<p class="hint">${S.isOwner?'Hidden by staff: other players do not see this.':'This post was hidden by Edictum staff.'}</p>`:editing?cbEditForm(rid):`${tid?cbQuoteBox(p,tid):''}<div class="post-x cb-x">${cbText(p.x,p.mn,p)}</div>${cbPicHTML(p)}`;
  const U=!p.of&&!p.as?cbUser(p.a):null,sig=U&&U.sg&&!p.hd&&!editing?`<p class="cb-sig">${esc(U.sg)}</p>`:'';
  return `<article class="cb-post${p.st?' staff':''}${p.hd?' hd':''}" id="cb-${p.id}">${cbAuthor(p)}<div class="cb-body">${head}<p class="cb-when">${p.no?`<a class="cbt-no" href="#community/${reg}/${tid||p.id}/${p.no}" data-act="cbt-no" title="Copy the link to this post">#${p.no}</a> · `:''}<time datetime="${new Date(p.t||Date.now()).toISOString()}">${esc(rel(p.t))}</time></p>${body}${p.mo&&!p.hd?`<p class="cbt-mo"><b>Moderator note</b> ${esc(p.mo)}</p>`:''}${p.ed&&!p.hd&&!editing?`<p class="cbt-ed">Last edited by ${esc(p.eb||p.nm)}${p.en>1?`, ${p.en} times in total`:''}, ${esc(rel(p.ed))}${p.er?`: ${esc(p.er)}`:''}</p>`:''}${sig}${editing||p.hd?'':cbReacts(reg,p,tid)}${editing?'':cbOwnBar(reg,p,tid)}${cbModBar(reg,p,tid)}</div></article>`;
}
/* a line in a board's list of topics (2026-12-14, Tweakers): the state icon, the kind as a prefix, the title (bold when
   something in it is new), who started it, the time of the last reply (who wrote it, on hover) and the replies */
function cbRow(reg,p,o){
  if(p.hd&&!cbStaff())return '';o=o||{};
  const nw=cbNews(p),un=!!(nw.n||nw.fresh),S1=cbRowState(p,nw),mark=nw.n?`<span class="cb-new-n" title="New replies since you last read it">${nw.n} new</span> `:nw.fresh?'<span class="cb-new-n fresh" title="A topic you have not opened yet">New</span> ':'';
  const pre=p.tg!=='general'?`<span class="cb-tag t-${p.tg}">${esc(CB_TAG[p.tg])}</span> `:'',who=p.rc>0&&p.lr?p.lr:p.nm;
  return `<li class="cb-row cbx-row st-${S1.c}${p.pn?' pin':''}${p.hd?' hd':''}${un?' unread':''}"><span class="cbx-i ${S1.c}" role="img" aria-label="${S1.l}" title="${S1.l}">${CBX_I[S1.k]}</span>
    <span class="cbx-tt"><a class="cb-row-m" href="#community/${reg}/${p.id}" data-act="cb-topic" data-reg="${reg}" data-t="${p.id}" data-ti="${p.hd?'':esc(p.ti)}">${mark}${p.nh?'<span class="cbt-nh">New here</span> ':''}${pre}<span class="cb-row-t">${p.hd?'<i>Hidden by staff</i>':esc(p.ti)}</span></a>${typeof cbPgLinks==='function'?cbPgLinks(reg,p):''}${o.lt?`<span class="cbx-in">in ${esc(cbBoardName(reg))}</span>`:''}</span>
    <span class="cbx-c-st"><span class="u-sr">Started by </span>${esc(p.nm)}${p.st==='admin'?' <span class="cbx-stf">staff</span>':''}</span>
    <span class="cbx-c-lr" title="${esc((p.rc>0?'Last reply by ':'Started by ')+who)}"><span class="u-sr">${p.rc>0?'Last reply by '+esc(who)+', ':'Started '}</span><time datetime="${new Date(p.la||p.t||Date.now()).toISOString()}">${esc(cbClock(p.la||p.t))}</time></span>
    <span class="cbx-c-rc"><span class="cbx-rb${p.rc>=CB_HOT?' hot':''}">${CBX_I.rep}<b>${cbCount(p.rc)}</b></span><span class="u-sr"> ${p.rc===1?'reply':'replies'}</span></span></li>`;
}
function cbForm(){
  if(!CB.form){if(S.mode!=='world')return '';const d=cbDraftGet().f;
    return `<p class="cb-start"><button type="button" class="btn" data-act="cb-new" data-reg="${CB.bd?CB.bd.reg:REG?REG.id:''}">New topic</button>${d?`<span class="cb-draft-l">Unfinished topic${d.ti.trim()?` “${esc(d.ti.trim().slice(0,60))}”`:''}: <button type="button" class="linkish small" data-act="cb-draft-go">Continue writing</button> <button type="button" class="linkish small" data-act="cb-draft-no">Discard</button></span>`:''}</p>`;}
  const hint=accountActionHint('topic');
  if(hint)return `<div class="info">${hint} <button type="button" class="linkish" data-act="cb-new-no">Close</button></div>`;
  const f=CB.f;
  return `<form class="rmb-form cb-nf" id="cb-nf"><h2 class="h3">New topic</h2>
    ${S.isOwner?`<p class="hint">As an admin you can also sign a topic as the Edictum team, or post it on several boards at once, from <button type="button" class="linkish" data-act="go" data-v="admin-board">Community boards in the admin portal</button>.</p>`:''}
    <div class="cb-nf-row"><span><label class="lbl" for="cb-f-reg">Board</label><select class="input" id="cb-f-reg">${cbFormBoards(f.reg)}${regionsByAvail().filter(R=>!regDisabled(R.id)||R.id===f.reg).map(R=>`<option value="${R.id}"${R.id===f.reg?' selected':''}>${esc(R.name)}${REG&&R.id===REG.id?' (your region)':''}</option>`).join('')}</select></span>
    <span><label class="lbl" for="cb-f-tg">Kind</label><select class="input" id="cb-f-tg">${CB_TAGS.map(([k,l])=>`<option value="${k}"${k===f.tg?' selected':''}>${l}</option>`).join('')}</select></span></div>
    <label class="lbl" for="cb-f-ti">Title</label><input class="input" id="cb-f-ti" maxlength="${CB_TITLE}" value="${esc(f.ti)}" placeholder="What is it about?">
    <label class="lbl" for="cb-f-x">Post as ${esc(fullName(S.nation))}</label>${cbTools('cb-f-x')}<textarea class="input" id="cb-f-x" rows="6" maxlength="${CB_TEXT}" placeholder="Say your piece…"${CB.pv['cb-f-x']?' hidden':''}>${esc(f.x)}</textarea>${cbPreview('cb-f-x',f.x)}
    <div class="rmb-bar"><span class="cb-bar-l"><span class="hint" id="cb-f-c">${f.x.length} / ${CB_TEXT}</span>${cbPaceHint('new')}</span><span class="row"><button type="button" class="btn ghost" data-act="cb-new-no">Cancel</button><button class="btn" type="submit"${CB.busy?' disabled':''}>${CB.busy==='new'?'Posting…':'Post topic'}</button></span></div></form>`;
}
function cbTopicView(head){
  const T=CB.topic,p=T.p,reps=CB.reps;
  const back=`<nav class="cbx-trail cb-back" aria-label="Where you are"><a href="#community" data-act="cbx-idx">Community Board</a> › <a href="#community/${T.reg}" data-act="cb-back">${esc(cbBoardName(T.reg))}</a></nav>`;
  if(T.err)return head+back+`<p class="err">${esc(T.err)}</p>`;
  if(!p)return head+back+'<p class="hint">Fetching the topic…</p>';
  if(p.hd&&!cbStaff())return head+back+'<div class="info">This topic was hidden by Edictum staff.</div>';
  const list=reps&&reps.list?reps.list.filter(x=>!x.hd||cbStaff()):null,team=cbReplyAs()==='team',hint=team?'':accountActionHint('topic');
  /* an admin answers as the Edictum team (the signature kept on the admin portal's Community boards page) or as their
     nation: the team by default under a topic the team signed */
  const sg=cbaSign(),as=S.isOwner?`<fieldset class="nwe-as cb-as"><legend class="lbl">Reply as</legend>
      <label class="nwe-opt" for="cb-r-team"><input type="radio" name="cb-r-as" id="cb-r-team" value="team"${team?' checked':''}><span><b>${esc(sg.nm)}</b>${sg.rl?` (${esc(sg.rl)})`:''} ${STAFF_PILL}</span></label>
      ${S.nation&&S.nation.name?`<label class="nwe-opt" for="cb-r-nat"><input type="radio" name="cb-r-as" id="cb-r-nat" value="nation"${team?'':' checked'}><span class="nwe-opt-n">${nwFlag(JSON.stringify(S.nation.flag||{}),S.nation.name)}<b>${esc(fullName(S.nation))}</b></span></label>`:''}</fieldset>`:'';
  const form=p.lk&&!cbStaff()?'<p class="hint">This topic is locked: it takes no more replies.</p>':S.mode!=='world'?'<p class="hint">Reconnect to reply.</p>':`${as}${hint?`<div class="info">${hint}</div>`:
    `<form class="rmb-form cb-rf" id="cb-rf"><label class="lbl" for="cb-r-x">${S.isOwner?'Your reply':'Reply as '+esc(fullName(S.nation))}</label>${cbQuoting(T)}${cbTools('cb-r-x')}<textarea class="input" id="cb-r-x" rows="4" maxlength="${CB_TEXT}" placeholder="Your reply…"${CB.pv['cb-r-x']?' hidden':''}>${esc(CB.rx)}</textarea>${cbPreview('cb-r-x',CB.rx)}<div class="rmb-bar"><span class="cb-bar-l"><span class="hint" id="cb-r-c">${CB.rx.length} / ${CB_TEXT}</span>${cbPaceHint('reply')}</span><button class="btn" type="submit"${CB.busy?' disabled':''}>${CB.busy==='reply'?'Posting…':'Post reply'}</button></div></form>`}`;
  /* the New line: before the first reply by someone else since the player last read the topic */
  const nu=list&&T.since?list.findIndex(x=>x.t>T.since&&x.a!==S.uid):-1;
  /* pages of CB_SHOW replies (2026-12-14-board-topics.js): the post numbers, the topic starter's mark, and the page to
     open on: the first unread reply's, the last for a topic read before, the first for one never opened */
  T.nu=nu;p.no=1;if(list)list.forEach((x,i)=>{x.no=i+2;x.ts=x.a===p.a&&!x.of&&!x.as;});cbtMe();
  const all=!!(CB.all&&CB.all[T.id]),n=list?Math.max(1,Math.ceil(list.length/CB_SHOW)):1;if(list&&T.pg==null)T.pg=cbtStart(T,nu,n);
  const pg=all?1:Math.min(Math.max(1,T.pg||1),n),from=all?0:(pg-1)*CB_SHOW,to=all?1e9:from+CB_SHOW,nav=list&&n>1&&!all?cbtPgNav(pg,n):'',canRe=!(p.lk&&!cbStaff())&&S.mode==='world'&&!hint;
  if(CB.pp&&list)CB.pp=CB.pp.filter(o=>!(o.id&&list.some(x=>x.id===o.id)));
  const pend=(CB.pp||[]).filter(o=>o.tid===T.id&&(all||pg===n)).map(o=>`<article class="cb-post cbt-pend">${cbAuthor({a:S.uid,nm:S.nation?S.nation.name:'',fl:JSON.stringify(S.nation&&S.nation.flag||{})})}<div class="cb-body"><p class="cb-when">Posting…</p><div class="post-x cb-x">${cbText(o.x,{})}</div></div></article>`).join('');
  return head+back+cbJumpBar(T,list,nu)+cbtTools(T)+nav+(pg===1?cbArticle(T.reg,p)+cbFollowBar(T):cbtSumBar(p))+`<h2 class="h3 cb-rh">${p.rc} ${p.rc===1?'reply':'replies'}${nav?` <span class="hint cb-rh-n">· page ${pg} of ${n}</span>`:''}</h2>`+
    (reps&&reps.err?`<p class="err">${esc(reps.err)}</p>`:list==null?'<p class="hint">Loading the replies…</p>':`<div class="cb-reps">${list.map((x,i)=>i<from||i>=to?'':(i===nu?`<div class="cb-newl" id="cb-newl"><span>New since you last read</span></div>`:'')+cbArticle(T.reg,x,p.id)).join('')}</div>${pend?`<div class="cbt-pends" role="status">${pend}</div>`:''}`)+nav.replace('aria-label="Pages','aria-label="More pages')+cbReplyBar(canRe)+form+cbBotNav(T);
}
/* the Chancery board (functions/board.js CB_CHANCERY): for Chancery Club members and Founding Supporters, read and
   written only by them (firestore.rules chanceryMember) and staff */
const CB_CH={id:'chancery',name:'The Chancery'};
function cbChancery(){const d=SHOP.doc||{};return cbStaff()||!!(d.owns&&d.owns.founder)||!!(d.vip&&d.vip.until>Date.now());}
/* a board a player may open or post on: a region's, General discussion, or the Chancery for its members */
function cbBoardOk(reg){return !!REG_BY_ID[reg]||reg===CB_GEN.id||reg===CB_CH.id&&cbChancery();}
function cbView(){
  const head=`<header class="vh"><p class="eyebrow">News and people</p><h1>Community Board</h1><p>Talk trade, treaties and trouble with every nation. General talk first, then the Chancery, then every region, with your own on top.</p></header>`;
  if(!S.db)return head+'<div class="info">The board needs a connection. It appears here when the game is connected.</div>';
  cbListen();
  if(CB.pendIdx){CB.pendIdx=false;if(!CB.pend&&!CB.pendBd){cbCloseTopic();cbBdClose();}}
  if(CB.pendBd){const r=CB.pendBd;CB.pendBd=null;if(!CB.pend)cbBdOpen(r,{reset:true});}
  if(CB.pend){const [g,t]=CB.pend;CB.pend=null;cbOpenTopic(g,t);}
  if(CB.topic)return cbTopicView(head);
  if(CB.bd&&cbBoardOk(CB.bd.reg))return cbBoardPage(head);
  return cbIndex(head);
}
/* ── @mentions: typing @ in a topic or reply offers the nations of the player's region and the authors on the boards
   they have open; the server (functions/board.js mentioned) checks each name and leaves a notice in their bell ── */
function cbMnPool(){const m=new Map(),add=(a,nm)=>{if(a&&nm&&a!==S.uid&&!m.has(a))m.set(a,nm);};
  for(const x of allNations())if(!x.npc&&!x.me&&x.n&&x.n.name)add(x.id,x.n.name);
  for(const [u,v] of CB.mnFar||[])add(u,v.nm);
  const posts=[...Object.values(CB.lists).flatMap(L=>(L.list||[]).concat(L.pins||[])),...(CB.topic&&CB.topic.p?[CB.topic.p]:[]),...(CB.reps&&CB.reps.list||[])];
  for(const p of posts)if(!p.of)add(p.a,p.nm);
  return m;}
function cbMnIds(text){const low=String(text||'').toLowerCase(),out=[],named=new Set();
  for(const [nm,u] of CB.mnPick||[])if(low.includes('@'+nm.toLowerCase())&&out.length<5){out.push(u);named.add(nm.toLowerCase());}
  for(const [u,nm] of cbMnPool())if(!out.includes(u)&&!named.has(nm.toLowerCase()))if(low.includes('@'+nm.toLowerCase())&&out.length<5)out.push(u);
  return out;}
function cbMnQuery(t){const v=t.value.slice(0,t.selectionStart),m=/(?:^|[\s(])@([^@\n]{0,30})$/.exec(v);return m?m[1]:null;}
function cbMnClose(){const b=document.getElementById('cb-mn');if(b)b.remove();const t=CB.mnFor&&document.getElementById(CB.mnFor);if(t)t.removeAttribute('aria-activedescendant');CB.mnFor=null;CB.mnSel=0;}
/* every region: summaries/ (public: name and region of each nation) by name prefix, as typed and with the first
   letter in upper and lower case; a short pause after typing, the newest 8 a query, answers kept for the page */
function cbMnFarReg(u){const v=CB.mnFar&&CB.mnFar.get(u);return v&&v.reg&&(!REG||v.reg!==REG.id)?v.reg:'';}
function cbMnFetch(t,q){
  if(!S.db||!q)return;CB.mnQs=CB.mnQs||new Set();CB.mnFar=CB.mnFar||new Map();
  const forms=[...new Set([q,q[0].toUpperCase()+q.slice(1),q[0].toLowerCase()+q.slice(1),q.toUpperCase()])].filter(f=>!CB.mnQs.has(f));
  if(!forms.length)return;
  clearTimeout(CB.mnTm);CB.mnTm=setTimeout(()=>{
    forms.forEach(f=>CB.mnQs.add(f));
    Promise.all(forms.map(f=>Promise.resolve().then(()=>S.db.collection('summaries').where('name','>=',f).where('name','<',f+'\uf8ff').limit(8).get()).then(qs=>qs.docs,()=>[]))).then(all=>{
      let n=0;for(const d of all.flat()){const x=d.data()||{};if(typeof x.name==='string'&&x.name&&d.id!==S.uid&&!CB.mnFar.has(d.id)){CB.mnFar.set(d.id,{nm:x.name.slice(0,80),reg:String(x.reg||'')});n++;}}
      const el=document.getElementById(CB.mnFor||t.id);if(n&&el&&document.activeElement===el)cbMnSuggest(el,true);});
  },220);}
function cbMnSuggest(t,again){
  const q=cbMnQuery(t);if(q==null){cbMnClose();return;}
  const ql=q.toLowerCase();
  if(!again&&q.trim())cbMnFetch(t,q.trim());
  const hits=[...cbMnPool()].filter(([u,nm])=>nm.toLowerCase().startsWith(ql)||ql.length>1&&nm.toLowerCase().includes(ql))
    .sort((a,b)=>(cbMnFarReg(a[0])?1:0)-(cbMnFarReg(b[0])?1:0)||(b[1].toLowerCase().startsWith(ql)?1:0)-(a[1].toLowerCase().startsWith(ql)?1:0)).slice(0,8);
  if(!hits.length){cbMnClose();return;}
  let b=document.getElementById('cb-mn');if(!b){b=document.createElement('ul');b.id='cb-mn';b.className='cb-mn';b.setAttribute('role','listbox');b.setAttribute('aria-label','Mention a nation');t.insertAdjacentElement('afterend',b);}
  CB.mnFor=t.id;CB.mnSel=Math.min(CB.mnSel||0,hits.length-1);
  b.innerHTML=hits.map(([u,nm],i)=>`<li role="option" id="cb-mn-${i}" aria-selected="${i===CB.mnSel}" data-u="${esc(u)}" data-nm="${esc(nm)}">@${esc(nm)}${cbMnFarReg(u)?`<span class="cb-mn-r"> · ${esc(regName(cbMnFarReg(u)))}</span>`:''}</li>`).join('');
  t.setAttribute('aria-activedescendant','cb-mn-'+CB.mnSel);}
function cbMnPick(t,nm,u){
  if(u){CB.mnPick=CB.mnPick||new Map();CB.mnPick.set(nm,u);}
  const pos=t.selectionStart,v=t.value,start=v.slice(0,pos).lastIndexOf('@');if(start<0)return;
  const ins='@'+nm+' ';t.value=v.slice(0,start)+ins+v.slice(pos);t.selectionStart=t.selectionEnd=start+ins.length;
  cbMnClose();t.dispatchEvent(new Event('input',{bubbles:true}));cbMnClose();t.focus();}
document.addEventListener('keydown',e=>{
  const t=e.target,b=document.getElementById('cb-mn');if(!b||!t||t.id!==CB.mnFor)return;
  const n=b.children.length;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();CB.mnSel=(CB.mnSel+(e.key==='ArrowDown'?1:n-1))%n;cbMnSuggest(t);}
  else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopPropagation();cbMnPick(t,b.children[CB.mnSel].dataset.nm,b.children[CB.mnSel].dataset.u);}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cbMnClose();}
},true);
/* the list is not part of the page drawing, so a redraw (a reply or the topic arriving, an author's presence) drops it
   while render() keeps the box's text and focus (on a new box: the open list's aria-activedescendant makes the patch
   replace it). Enter then broke the line instead of picking the name. Put the list back after every redraw while
   its box still has the focus and an @name is being typed; the focusout below lets a redrawn box keep it. */
render=(f=>function(){const r=f.apply(this,arguments);
  if(CB.mnFor&&!document.getElementById('cb-mn')){const t=document.getElementById(CB.mnFor);if(t&&document.activeElement===t)cbMnSuggest(t,true);else{CB.mnFor=null;CB.mnSel=0;}}
  return r;})(render);
/* a mention in the bell opens its topic: set before the bell's own click handler goes to the board */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-cb]');if(!el)return;
  const m=/^([a-z]{2,40})\/([A-Za-z0-9]{20})$/.exec(el.dataset.cb);if(m){cbOpenSet().add(m[1]);CB.pend=[m[1],m[2]];}},true);
document.addEventListener('mousedown',e=>{const li=e.target.closest&&e.target.closest('#cb-mn li');if(!li)return;e.preventDefault();const t=document.getElementById(CB.mnFor);if(t)cbMnPick(t,li.dataset.nm,li.dataset.u);});
/* leaving the box closes the list; a redraw that swaps in a new box with the same id and focuses it is not leaving */
document.addEventListener('focusout',e=>{const id=e.target&&e.target.id;if(id&&id===CB.mnFor)setTimeout(()=>{const a=document.activeElement;if(!a||a.id!==id)cbMnClose();},0);});
/* the bell: mentions/{uid}/m, the newest 20; those older than 30 days are cleared */
function cbMnListen(){
  if(!S.db||!S.uid||CB.mnUid===S.uid)return;
  if(CB.mnOff)try{CB.mnOff();}catch(e){}
  CB.mnUid=S.uid;CB.mns=[];
  CB.mnOff=S.db.collection('mentions/'+S.uid+'/m').orderBy('t','desc').limit(20).as('notices.mentions').onSnapshot(qs=>{
    const old=Date.now()-30*DAY;
    const all=qs.docs.map(d=>({id:d.id,...d.data()})).filter(m=>typeof m.t==='number'&&(typeof m.reg==='string'||m.k==='allianceChat'||/^fa/.test(m.k||'')));
    /* the board's (a topic) and the region chat's (k chat, a line rc) */
    CB.mns=all.filter(m=>CB_ID.test(m.tid||'')&&!/^fa/.test(m.k||''));CB.mnAll=all;
    for(const d of qs.docs)if(((d.data()||{}).t||0)<old&&d.ref)Promise.resolve().then(()=>d.ref.delete()).catch(()=>{});
    if(typeof fkBellRefresh==='function')fkBellRefresh();},()=>{});}
NOTIF_SOURCES.push((n,now)=>{cbMnListen();
  return (CB.mns||[]).filter(m=>now-m.t<30*DAY).map(m=>({t:m.t,k:'mention',kl:'Mention',go:'community',cb:m.reg+'/'+m.tid,
    txt:`${String(m.nm||'A nation').slice(0,80)} mentioned you ${m.rid?'in a reply to':'in'} “${String(m.ti||'a topic').slice(0,80)}”: ${String(m.x||'').slice(0,120)}`}));});
async function cbCall(data){const api=await window.claude.use('civic');if(!api)throw Object.assign(new Error('Reconnect first.'),{code:'unavailable'});return api.request(data);}
const CB_SAY=['cb_club','cb_closed','registration_required','moderated','banned','region_disabled','nation_required','cb_missing','cb_locked','cb_chancery','cb_paced','cb_pic_day','rc_pic','cb_quote_missing','cb_rx_full','cb_subs_full','resource-exhausted','permission-denied','invalid-argument'];
/* a refusal the server words for the player (functions: refuse, or an HttpsError with details.code) says why; only a
   failure with no reason of its own falls back to "Try again" (2026-11-26: the daily picture limit, cb_pic_day, was
   missing from CB_SAY, so a picture over it only said "could not be saved") */
const cbSays=e=>!!e&&!!e.message&&(CB_SAY.includes(e.code)||!!e.details&&typeof e.details.code==='string'&&e.details.code===e.code);
function cbErr(e,what){toast(cbSays(e)?e.message:`The ${what} could not be saved. Try again in a moment.`);}
async function cbSendTopic(){
  const f=CB.f;if(CB.busy)return;
  if(f.ti.trim().length<3){toast('Give the topic a title of at least three characters.');return;}
  if(CB.pic&&CB.pic['cb-f-x']&&CB.pic['cb-f-x'].busy){toast('The picture is still being prepared.');return;}
  if(!f.x.trim()){toast('Write something first.');return;}
  CB.busy='new';render();
  try{const mn0=cbMnIds(f.ti+' '+f.x),pic=cbPicArg('cb-f-x'),r=await cbCall({op:'cbTopic',reg:f.reg,ti:f.ti.trim(),x:f.x.trim(),tg:f.tg,mn:mn0,...cbRankArg(),...cbArmsArg(f.x),...pic}),reg=f.reg;achPend('cbt');achPend('cbp');if(mn0.length)achPend('mnt');cbPostAch(f.x,reg,!!pic.pic);cbPicDone('cb-f-x');if(!cbStaff())cbPaceNote(true);if(REG&&reg===REG.id)tutMark('b');cbDraftDone('f');CB.f={reg:'',ti:'',x:'',tg:'general'};CB.form=false;CB.pv={};CB.users.delete(S.uid);
    cbOpenSet().add(reg);cbKeepOpen();if(r&&r.id){cbOpenTopic(reg,r.id);window.scrollTo(0,0);}toast('Your topic is posted.');}
  catch(e){cbPaceFrom(e);cbErr(e,'topic');}
  CB.busy='';render();
}
async function cbSendReply(){
  const T=CB.topic,x=CB.rx.trim();if(!T||!x||CB.busy)return;
  if(CB.pic&&CB.pic['cb-r-x']&&CB.pic['cb-r-x'].busy){toast('The picture is still being prepared.');return;}
  const rq=CB.rq&&CB.rq.t===T.id?CB.rq:null,Q=rq?rq.q:[],pic=cbPicArg('cb-r-x'),team=cbReplyAs()==='team',keep=CB.rx;
  /* the reply shows at once, greyed, and the box empties; the server's copy takes its place (or the words come back) */
  const pp={x,tid:T.id,id:''};CB.pp=(CB.pp||[]).concat(pp);T.pg=1e9;CB.busy='reply';CB.rx='';CB.rq=null;CB.pv['cb-r-x']=false;render();
  try{const r=await cbCall({op:'cbReply',reg:T.reg,topic:T.id,x,mn:cbMnIds(x),...(Q.length?{q:Q[0].i,qs:Q}:{}),...(team?{as:'team',...cbaSign()}:{...cbRankArg(),...cbArmsArg(x)}),...pic});achPend('cbp');if(cbMnIds(x).length)achPend('mnt');pp.id=r&&r.id||'';if(!pp.id)CB.pp=CB.pp.filter(o=>o!==pp);if(!team)cbPostAch(x,T.reg,!!pic.pic);cbPicDone('cb-r-x');if(!team&&!cbStaff())cbPaceNote(false);if(!team&&REG&&T.reg===REG.id)tutMark('b');cbDraftDone(T.id);CB.users.delete(S.uid);cbUserWant([S.uid]);}
  catch(e){CB.pp=CB.pp.filter(o=>o!==pp);if(!CB.rx){CB.rx=keep;CB.rq=rq;}cbPaceFrom(e);cbErr(e,'reply');}
  CB.busy='';render();
  const t=document.getElementById('cb-r-x');if(t&&!CB.rx)try{t.focus({preventScroll:true});}catch(e){}
}
async function cbSendEdit(){
  const E=CB.edit;if(!E||CB.busy)return;
  CB.busy='edit';render();
  try{await cbCall({op:'cbEdit',reg:E.reg,topic:E.t,...(E.r?{reply:E.r}:{ti:E.ti.trim()}),x:E.x.trim(),...(E.why&&E.why.trim()?{why:E.why.trim()}:{}),...(!E.r&&E.own?{sm:!!E.sm}:{}),...cbArmsArg(E.x)});CB.edit=null;CB.pv['cb-e-x']=false;toast('Your post is updated.');}
  catch(e){cbErr(e,'change');}
  CB.busy='';render();
}
function cbFind(reg,t,r){
  if(r)return CB.reps&&CB.reps.list?CB.reps.list.find(x=>x.id===r):null;
  if(CB.topic&&CB.topic.id===t&&CB.topic.p)return CB.topic.p;
  const L=CB.lists[reg];return L?(L.list||[]).concat(L.pins||[]).find(x=>x.id===t):null;
}
async function cbModAct(a,reg,t,r){
  if(CB.busy)return;CB.busy='mod';
  try{
    if(a==='del'){await cbCall({op:'cbDelete',reg,topic:t,...(r?{reply:r}:{})});CB.ask=null;toast(r?'The reply is deleted.':'The topic is deleted.');if(!r&&CB.topic&&CB.topic.id===t){cbCloseTopic();try{history.replaceState(null,'','#community');}catch(e){}}}
    else if(a==='move'){const to=CB.moveTo;await cbCall({op:'cbMod',act:'move',reg,topic:t,to});CB.ask=null;toast(`The topic is moved to ${cbRegName(to)}.`);
      cbOpenSet().add(to);cbKeepOpen();if(CB.topic&&CB.topic.id===t)cbOpenTopic(to,t);}
    else{await cbCall({op:'cbMod',act:a,reg,topic:t,...(r?{reply:r}:{})});if(a==='unhide')delete CB.hidden[r||t];
      if(a==='nosig'){const p=cbFind(reg,t,r);if(p){CB.users.delete(p.a);cbUserWant([p.a]);}}
      toast({pin:'Pinned to the top of the board.',unpin:'Unpinned.',lock:'The topic is locked.',unlock:'The topic takes replies again.',hide:'Hidden from players.',unhide:'Shown to players again.',nosig:'The signature is removed.'}[a]||'Done.');}
  }catch(e){toast('That did not work'+(e&&e.message?': '+e.message:'.'));}
  CB.busy='';render();
}
/* ── following topics and what is new ──
   cbWatch/{uid}/t (functions/board.js): the topics the player follows (f 1) or muted (f 0), each with n new replies
   since they last read it. The bell lists the replies (kind cbre, its own switch in Settings › Notifications), the menu
   counts the topics with news, and reading a topic marks its copy read. What the player read on this device is kept as
   well (edictum.cbSeen.<uid>: {b: when it began, m: {tid: [replies, time]}}), so a board marks what is new since, also
   on topics they do not follow: "2 new" on a topic, "New" on one never opened, a line before the first unread reply. */
const CB_SEEN_MAX=600,CB_USER_TTL=5*60e3,CB_SIG=100;
function cbSeenAll(){
  const k='edictum.cbSeen.'+(S.uid||'-');
  if(CB.seenFor!==k){CB.seenFor=k;CB.seen={};CB.seenBase=0;
    try{const o=JSON.parse(localStorage.getItem(k)||'null');if(o&&typeof o==='object'){if(o.m&&typeof o.m==='object'&&!Array.isArray(o.m))CB.seen=o.m;CB.seenBase=Number(o.b)||0;}}catch(e){}
    if(!CB.seenBase){CB.seenBase=Date.now();cbSeenKeep();}}
  return CB.seen;
}
function cbSeenKeep(){
  const m=CB.seen||{},ks=Object.keys(m);
  if(ks.length>CB_SEEN_MAX){ks.sort((a,b)=>((m[a]||[])[1]||0)-((m[b]||[])[1]||0));for(const k of ks.slice(0,ks.length-CB_SEEN_MAX))delete m[k];}
  try{localStorage.setItem(CB.seenFor,JSON.stringify({b:CB.seenBase,m}));}catch(e){}
}
/* what is new on a topic for this player: n replies since they read it (a followed topic: its copy says, on every
   device), or a topic newer than this device's memory that they never opened */
function cbNews(p){
  if(!p||p.hd||!S.uid)return {n:0,fresh:false};
  const w=CB.watch&&CB.watch.get(p.id);if(w&&w.f===1)return {n:w.n,fresh:false};
  const s=cbSeenAll()[p.id];if(s)return {n:Math.max(0,(p.rc||0)-(Number(s[0])||0)),fresh:false};
  return {n:0,fresh:p.a!==S.uid&&(p.t||0)>CB.seenBase};
}
/* the topic open on the page is being read: this device remembers how far, and the player's copy, if it had news, is
   marked read */
function cbMarkRead(T){
  if(!T||!T.p||!S.uid||(S.view!=='community'&&S.view!=='colloquium')||CB.topic!==T)return;
  const m=cbSeenAll(),now=Date.now(),was=m[T.id];
  if(!was||was[0]!==(T.p.rc||0)){m[T.id]=[T.p.rc||0,now];cbSeenKeep();}
  const w=CB.watch&&CB.watch.get(T.id);
  if(w&&w.n>0&&!OBS&&S.db){w.n=0;w.s=now;Promise.resolve().then(()=>S.db.doc('cbWatch/'+S.uid+'/t/'+T.id).merge({n:0,s:now})).catch(()=>{});refreshBell(now);}
}
/* the player's copies of the topics they follow or muted, the 100 most recently active */
function cbWatchListen(){
  if(!S.db||!S.uid||OBS||CB.wUid===S.uid)return;
  if(CB.wOff)try{CB.wOff();}catch(e){}
  CB.wUid=S.uid;CB.watch=new Map();
  CB.wOff=S.db.collection('cbWatch/'+S.uid+'/t').orderBy('t','desc').limit(100).as('notices.watched').onSnapshot(qs=>{
    const before=cbWatchNews();
    CB.watch=new Map(qs.docs.map(d=>{const v=d.data()||{};return [d.id,{id:d.id,reg:String(v.reg||''),ti:String(v.ti||'').slice(0,120),f:v.f===1?1:0,n:Math.max(0,Math.floor(Number(v.n)||0)),
      t:Number(v.t)||0,nt:Number(v.nt)||0,nm:String(v.nm||'').slice(0,80),s:Number(v.s)||0}];}).filter(([id,w])=>CB_ID.test(id)&&/^[a-z]{2,40}$/.test(w.reg)));
    if(CB.topic)cbMarkRead(CB.topic);
    if(typeof fkBellRefresh==='function')fkBellRefresh();
    if(S.view==='community'||cbWatchNews()!==before)quietRender();
  },()=>{CB.wUid=null;});
}
/* followed topics with replies not read yet (not the one open on the page) */
function cbWatchNews(){let k=0;if(CB.watch)for(const w of CB.watch.values())if(w.f===1&&w.n>0&&!(CB.topic&&CB.topic.id===w.id&&S.view==='community'))k++;return k;}
NOTIF_SOURCES.push((n,now)=>{cbWatchListen();
  const out=[];if(!CB.watch)return out;
  for(const w of CB.watch.values()){if(w.f!==1||!w.nm||!w.ti||!w.nt||now-w.nt>30*DAY)continue;
    out.push({t:w.nt,k:'cbre',go:'community',cb:w.reg+'/'+w.id,read:!(w.n>0),
      txt:w.n>1?`${w.n} new replies on “${w.ti.slice(0,80)}”, the latest from ${w.nm}.`:`${w.nm} replied on “${w.ti.slice(0,80)}”.`});}
  return out;});
NOTIF_K.cbre='Community Board';
navBadges=(f=>function(){const b=f.apply(this,arguments),k=cbWatchNews();if(k)(b.community=b.community||[]).push({h:`<span class="badge" aria-hidden="true">${k}</span>`,t:k===1?'new replies on a topic you follow':`new replies on ${k} topics you follow`});return b;})(navBadges);
function cbRegName(reg){return cbBoardName(reg);}
/* under the topic: follow it, or stop (which mutes it) */
function cbFollowBar(T){
  if(!T.p||T.p.hd||!S.uid||S.mode!=='world'||OBS)return '';
  const w=CB.watch&&CB.watch.get(T.id),on=!!(w&&w.f===1),muted=!!(w&&w.f===0);
  return `<div class="cb-fw"><button type="button" class="btn small${on?'':' ghost'} cb-fw-b" data-act="cb-follow" data-reg="${T.reg}" data-t="${T.id}" aria-pressed="${on}"${CB.fwBusy?' disabled':''}>${on?'✓ Following':'Follow'}</button><span class="hint cb-fw-h">${on?'New replies come to your bell. Press again to stop.':muted?'Muted: replies do not come to your bell, not even after you reply. Follow it to hear of them again.':'Follow it to hear of new replies in your bell.'}</span></div>`;
}
async function cbFollowSet(reg,t,on){
  if(CB.fwBusy)return;CB.fwBusy=true;render();
  try{await cbCall({op:'cbFollow',reg,topic:t,on});if(on)achPend('cbf');const now=Date.now(),w=CB.watch&&CB.watch.get(t);
    if(w){w.f=on?1:0;w.n=0;w.s=now;}else if(CB.watch)CB.watch.set(t,{id:t,reg,ti:CB.topic&&CB.topic.id===t&&CB.topic.p?CB.topic.p.ti:'',f:on?1:0,n:0,t:now,nt:0,nm:'',s:now});
    toast(on?'You follow this topic. New replies come to your bell.':'Muted. Replies to this topic no longer come to your bell.');}
  catch(e){cbErr(e,'change');}
  CB.fwBusy=false;render();
}
function cbReadAll(){
  if(!CB.watch||!S.db||OBS)return;const now=Date.now();
  for(const w of CB.watch.values())if(w.f===1&&w.n>0){w.n=0;w.s=now;S.db.doc('cbWatch/'+S.uid+'/t/'+w.id).merge({n:0,s:now}).catch(()=>{});}
  refreshBell(now);render();
}
/* opening a topic with replies the player has not read: to the New line */
function cbJumpNew(T){
  if(!T||T.jumped||CB.topic!==T)return;T.jumped=true;
  setTimeout(()=>{const el=document.getElementById('cb-newl');if(el&&CB.topic===T)try{el.scrollIntoView({block:'center'});}catch(e){}},60);
}

/* ── reactions (civic op cbReact): the region page board's four, one per nation on each post ── */
function cbNameOf(u){
  try{const x=findNation(u);if(x&&x.n&&x.n.name)return x.n.name;}catch(e){}
  const U=cbUser(u);if(U&&U.nm)return String(U.nm);
  const T=CB.topic;for(const p of [T&&T.p,...(CB.reps&&CB.reps.list||[])])if(p&&p.a===u&&p.nm&&!p.of&&!p.as)return p.nm;
  return 'a nation';
}
function cbReacts(reg,p,tid){
  const rid=tid?p.id:'',t=tid||p.id,key=rid||t,rv=p.rv&&typeof p.rv==='object'?p.rv:{},me=S.uid,can=S.mode==='world'&&!!S.nation&&!OBS&&!p.hd,d=cbData(reg,t,rid);
  /* a reaction on its way shows at once; the server's copy takes over once it says the same */
  if(CB.rxp[key]!==undefined&&CB.rxp[key]===(rv[me]||''))delete CB.rxp[key];
  const mine=CB.rxp[key]!==undefined?CB.rxp[key]:(rv[me]||''),who={};
  for(const [u,k] of Object.entries(rv))if(u!==me&&RMB_RX.some(x=>x[0]===k))(who[k]||(who[k]=[])).push(u);
  if(mine)(who[mine]||(who[mine]=[])).unshift(me);
  const open=CB.rxPick===key,shown=RMB_RX.filter(([k])=>(who[k]||[]).length||open);
  const btns=shown.map(([k,e,l])=>{const L=who[k]||[],c=L.length,names=L.slice(0,12).map(u=>u===me?'you':cbNameOf(u)),tip=c?`${l}: ${names.join(', ')}${c>12?` and ${c-12} more`:''}`:l;
    return `<button type="button" class="nw-rx-b${mine===k?' on':''}" data-act="cb-rx" ${d} data-v="${k}" aria-pressed="${mine===k}" title="${esc(tip)}" aria-label="${esc(l)}${c?', '+c:''}"${can?'':' disabled'}><span aria-hidden="true">${e}</span>${c?`<span class="nw-rx-n">${c}</span>`:''}</button>`;}).join('');
  if(!btns&&!can)return '';
  return `<div class="nw-rx rmb-rx cb-rx" role="group" aria-label="Reactions">${btns}${can&&!open?`<button type="button" class="nw-rx-b rmb-rx-add" data-act="cb-rx-pick" ${d} aria-expanded="false" title="Add a reaction" aria-label="Add a reaction"><span aria-hidden="true">☺+</span></button>`:''}</div>`;
}
async function cbReactSend(reg,t,r,k){
  const key=r||t,p=cbFind(reg,t,r);if(!p||OBS||!RMB_RX.some(x=>x[0]===k))return;
  const cur=CB.rxp[key]!==undefined?CB.rxp[key]:((p.rv||{})[S.uid]||'');
  CB.rxp[key]=cur===k?'':k;CB.rxPick='';render();
  const b=document.querySelector(`[data-act="cb-rx"][data-t="${t}"]${r?`[data-r="${r}"]`:':not([data-r])'}[data-v="${k}"]`);if(b)try{b.focus({preventScroll:true});}catch(e){}
  try{await cbCall({op:'cbReact',reg,topic:t,...(r?{reply:r}:{}),e:k});if(cur!==k)achPend('rx');}
  catch(e){delete CB.rxp[key];render();cbErr(e,'reaction');}
}

/* ── quoting (a reply's q: the topic or another reply under it, shown as it reads now) ── */
/* a post's words in one short line, its formatting marks left out */
function cbSnip(x,n){const s=String(x||'').replace(/\*\*/g,'').replace(/(^|\s)[*_]|[*_](?=\s|$)/g,'$1').replace(/^\s*(?:[-•*]|\d{1,3}[.)])\s+/gm,'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1).trimEnd()+'…':s;}
function cbQuoted(T,id){return !T||!id?null:id===T.id?T.p:(CB.reps&&CB.reps.list||[]).find(x=>x.id===id)||null;}
function cbQuoteBox(p,tid){
  return (p.qs&&p.qs.length?p.qs:p.q?[{i:p.q,x:''}]:[]).map(o=>{const src=cbQuoted(CB.topic,o.i);
    if(!src||src.hd)return '<blockquote class="cb-qt gone"><span class="cb-qt-x">A post that is no longer shown.</span></blockquote>';
    return `<blockquote class="cb-qt"><button type="button" class="cb-qt-h linkish" data-act="cb-jump" data-id="${esc(src.id)}">${esc(src.nm)} wrote${src.no?' in #'+src.no:''}</button><span class="cb-qt-x">${esc(o.x||cbSnip(src.x,240))}</span></blockquote>`;}).join('');
}
/* above the reply box: the post being quoted */
function cbQuoting(T){
  return (CB.rq&&CB.rq.t===T.id?CB.rq.q:[]).map(o=>{const q=cbQuoted(T,o.i);if(!q||q.hd)return '';
    return `<div class="cb-rq"><span class="cb-rq-x">Quoting <b>${esc(q.nm)}</b>${q.no?' #'+q.no:''}: “${esc(cbSnip(o.x||q.x,90))}”</span><button type="button" class="linkish small" data-act="cb-rq-no" data-id="${o.i}">Remove</button></div>`;}).join('');
}
function cbCopyLink(reg,t){
  const u=location.origin+location.pathname+'#community/'+reg+'/'+t;
  Promise.resolve().then(()=>navigator.clipboard.writeText(u)).then(()=>toast('The topic’s link is copied. Paste it into a post and it shows as a card.'),()=>toast('The topic’s link: '+u));
}

/* ── formatting: **bold**, *italic* (or _italic_), lists of "- " or "1. " lines; links to the game (edictumgame.com,
   or a #visit/<id> or #community/<region>/<topic> link) become links, a nation's or a topic's as a card. Everything is
   escaped first, so only these few tags are ever made ── */
let CB_LINK_RE=null;
function cbLinkRe(){
  if(!CB_LINK_RE){const h=['edictumgame\\.com'];try{const o=location.host;if(o&&!/edictumgame\.com$/i.test(o))h.push(o.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));}catch(e){}
    CB_LINK_RE=new RegExp('https?:\\/\\/(?:www\\.)?(?:'+h.join('|')+')(?:\\/[^\\s<>"\'`]*)?|#visit\\/[\\w-]{1,128}|#community\\/[a-z]{2,40}\\/[A-Za-z0-9]{20}(?:\\/\\d{1,4})?','gi');}
  return CB_LINK_RE;
}
function cbText(x,mn,p){
  const out=[];let list=null,para=[];
  const fp=()=>{if(para.length){out.push(para.map(l=>cbInline(l,mn)).join('<br>'));para=[];}};
  const fl=()=>{if(list){out.push(`<${list.t} class="cb-ls">${list.i.map(l=>`<li>${cbInline(l,mn)}</li>`).join('')}</${list.t}>`);list=null;}};
  for(const l of String(x||'').split('\n')){const E=p?cbEmbedOf(l):null;if(E){fp();fl();out.push(cbEmbedHTML(E,p));continue;}
    const hd=/^(#{1,2})\s+(\S.*)$/.exec(l);if(hd){fp();fl();out.push(`<p class="cbt-h${hd[1].length}">${cbInline(hd[2],mn)}</p>`);continue;}const m=/^\s*(?:([-*•])|(\d{1,3})[.)])\s+(\S.*)$/.exec(l);
    if(m){fp();const t=m[1]?'ul':'ol';if(!list||list.t!==t){fl();list={t,i:[]};}list.i.push(m[3]);}
    else{fl();para.push(l);}}
  fp();fl();
  return out.join('');
}
function cbInline(raw,mn){
  const re=cbLinkRe();let out='',i=0,m;re.lastIndex=0;
  while((m=re.exec(raw))){let u=m[0];if(/^http/i.test(u))u=u.replace(/[.,;:!?)\]]+$/,'');
    /* [words](link): the link shows as the words (a nation's or a topic's card stays a card) */
    const pre=raw.slice(i,m.index),lt=/\[([^\[\]]{1,80})\]\($/.exec(pre),lk=cbLinkHTML(u);
    if(lt&&raw[m.index+u.length]===')'){out+=cbFmt(pre.slice(0,lt.index),mn)+lk.replace(/^(<a class="cb-link"[^>]*>)[^<]*(<\/a>)$/,(x,a,b)=>a+esc(lt[1])+b);i=m.index+u.length+1;}
    else{out+=cbFmt(pre,mn)+lk;i=m.index+u.length;}re.lastIndex=i;}
  return out+cbFmt(raw.slice(i),mn);
}
function cbFmt(s,mn){
  let h=esc(s);
  for(const [u,nm] of Object.entries(mn||{}).sort((a,b)=>b[1].length-a[1].length)){const k='@'+esc(nm),me=u===S.uid;
    h=h.replace(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),m=>`<b class="cb-at${me?' me':''}">${m}</b>`);}
  return h.replace(/\*\*(?=\S)(.+?)\*\*/g,(m,t)=>/\S$/.test(t)?`<b>${t}</b>`:m)
    .replace(/(^|[^\w*])\*([^\s*](?:[^*]*?[^\s*])?)\*(?![\w*])/g,'$1<i>$2</i>')
    .replace(/(^|[^\w])_([^\s_](?:[^_]*?[^\s_])?)_(?!\w)/g,'$1<i>$2</i>')
    .replace(/~~(?=\S)(.+?)~~/g,'<s>$1</s>').replace(/\|\|(?=\S)(.+?)\|\|/g,'<span class="cbt-sp" tabindex="0" title="A spoiler: point at it or tap it to read">$1</span>');
}
function cbLinkHTML(u){
  const full=/^(https?:\/\/[^\/#\s]+)(\/[^#\s]*)?(?:#(\S*))?$/i.exec(u),hash=full?full[3]||'':u.slice(1);
  const v=/^visit\/([\w-]{1,128})$/.exec(hash),c=/^community\/([a-z]{2,40})\/([A-Za-z0-9]{20})(?:\/\d{1,4})?$/.exec(hash);
  if(v)return cbNationCard(v[1]);
  if(c)return cbTopicCard(c[1],c[2]);
  const shown=u.length>64?u.slice(0,61)+'…':u;
  /* another page of the game opens here; anything else on the site in a new tab */
  if(full&&hash&&/^[\w\/-]{1,80}$/.test(hash)&&(!full[2]||full[2]==='/'))return `<a class="cb-link" href="#${esc(hash)}">${esc(shown)}</a>`;
  return `<a class="cb-link" href="${esc(full?full[1]+(full[2]||'/')+(hash?'#'+hash:''):'#')}" target="_blank" rel="noopener">${esc(shown)}</a>`;
}
function cbNationCard(id){
  let nm='',fl='',rg='';
  try{const x=findNation(id);if(x&&x.n&&x.n.name){nm=x.n.name;fl=nwFlag(JSON.stringify(x.n.flag||{}),nm);rg=x.n.reg||(REG?REG.id:'');}}catch(e){}
  if(!nm){const s=CB.sum.get(id);if(!CB.sum.has(id))cbSumFetch(id);else if(s){nm=s.name;rg=s.reg;}}
  const R=REG_BY_ID[rg];
  return `<a class="cb-card" href="#visit/${esc(id)}" data-act="visit" data-id="${esc(id)}">${fl||'<span class="cb-card-i" aria-hidden="true">⚑</span>'}<span class="cb-card-t"><b>${esc(nm||'A nation')}</b><span class="cb-card-s">${esc(R?'A nation of '+R.name:'Open its nation page')}</span></span></a>`;
}
function cbSumFetch(id){
  if(!S.db||CB.sum.has(id))return;CB.sum.set(id,undefined);
  S.db.doc('summaries/'+id).get().then(s=>{const d=s.exists?s.data()||{}:null;CB.sum.set(id,d&&d.name?{name:String(d.name).slice(0,80),reg:String(d.reg||'')}:null);if(S.view==='community')quietRender();},()=>CB.sum.set(id,null));
}
function cbTopicCard(reg,tid){
  if(!CB.tc.has(tid))cbTcFetch(reg,tid);const c=CB.tc.get(tid);
  const ti=c?c.ti:c===null?'A topic no longer on the board':'A topic on the Community Board';
  return `<a class="cb-card cb-card-tp" href="#community/${reg}/${tid}" data-act="cb-topic" data-reg="${reg}" data-t="${tid}"><span class="cb-card-i" aria-hidden="true">❝</span><span class="cb-card-t"><b>${esc(ti)}</b><span class="cb-card-s">${esc(cbRegName(reg))}${c?` · ${c.rc} ${c.rc===1?'reply':'replies'}`:''}</span></span></a>`;
}
function cbTcFetch(reg,tid){
  if(!S.db||!cbBoardOk(reg)){CB.tc.set(tid,null);return;}CB.tc.set(tid,undefined);
  S.db.doc('cb/'+reg+'/posts/'+tid).get().then(s=>{const d=s.exists?s.data()||{}:null;CB.tc.set(tid,d&&!d.hd&&d.ti?{ti:String(d.ti).slice(0,120),rc:Number(d.rc)||0}:null);if(S.view==='community')quietRender();},()=>CB.tc.set(tid,null));
}
/* above each writing box: bold, italic, the two lists and a preview of the post as it will read */
function cbTools(id){
  const pv=!!CB.pv[id],b=(v,l,h)=>`<button type="button" class="cb-tl" data-act="cb-fmt" data-v="${v}" data-for="${id}" title="${esc(l)}" aria-label="${esc(l)}"${pv?' disabled':''}>${h}</button>`;
  return `<div class="cb-tools" role="toolbar" aria-label="Formatting">${b('b','Bold (Ctrl+B)','<b>B</b>')}${b('i','Italic (Ctrl+I)','<i>I</i>')}${b('s','Strike through','<s>S</s>')}${b('h','Heading','H')}${b('ul','Bulleted list','• List')}${b('ol','Numbered list','1. List')}${b('sp','Spoiler: hidden until read','Spoiler')}${b('lk','A link with words of your own','Link')}<details class="cbt-em"><summary class="cb-tl" title="Emoji" aria-label="Emoji">☺</summary>${[...'👍👎👏🙏😀😂😉😎🤔😮😢😡🎉🥂🏆❤️🤝⚔️🛡️👑🏛️📜⚖️💰🗺️🌾⚓🚀🔥❄️'.matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)].map(([e])=>b('e'+e,e,e)).join('')}</details><button type="button" class="cb-tl cb-tl-pv" data-act="cb-pv" data-for="${id}" aria-pressed="${pv}">${pv?'Back to writing':'Preview'}</button><span class="cb-tl-h">A link to a nation or a topic shows as a card</span></div>${cbToolsPlus(id)}`;
}
function cbPreview(id,x){
  if(!CB.pv[id])return '';
  const mn={};try{const pick=CB.mnPick instanceof Map?[...CB.mnPick.entries()]:[];for(const u of cbMnIds(x)){const e=pick.find(([,v])=>v===u);if(e)mn[u]=e[0];}}catch(e){}
  return `<div class="cb-pv post-x cb-x" id="${id}-pv">${String(x||'').trim()?cbText(x,mn,cbMePost()):'<p class="hint">Nothing to preview yet.</p>'}</div>`;
}
function cbFmtApply(id,v){
  const t=document.getElementById(id);if(!t||t.hidden)return;
  const a=t.selectionStart,b=t.selectionEnd,val=t.value;let nv,s0,s1;
  if(v[0]==='e'){const e=v.slice(1);nv=val.slice(0,a)+e+val.slice(b);s0=s1=a+e.length;}
  else if(v==='lk'){const sel=val.slice(a,b)||'the words',u='https://edictumgame.com/';nv=val.slice(0,a)+'['+sel+']('+u+')'+val.slice(b);s0=a+sel.length+3;s1=s0+u.length;}
  else if(v==='b'||v==='i'||v==='s'||v==='sp'){const m={b:'**',i:'*',s:'~~',sp:'||'}[v],sel=val.slice(a,b)||{b:'bold words',i:'italic words',s:'struck words',sp:'the spoiler'}[v];nv=val.slice(0,a)+m+sel+m+val.slice(b);s0=a+m.length;s1=s0+sel.length;}
  else{const st=val.lastIndexOf('\n',a-1)+1,en=b>a&&val[b-1]==='\n'?b-1:b,lines=val.slice(st,en).split('\n'),
      out=lines.map((l,i)=>(v==='h'?'## ':v==='ul'?'- ':(i+1)+'. ')+l.replace(/^\s*(?:#{1,2}|[-*•]|\d{1,3}[.)])\s+/,'')).join('\n');
    nv=val.slice(0,st)+out+val.slice(en);s0=s1=st+out.length;}
  if(nv.length>CB_TEXT){toast('That would make the post too long.');return;}
  t.value=nv;try{t.focus();t.setSelectionRange(s0,s1);}catch(e){}
  t.dispatchEvent(new Event('input',{bubbles:true}));
}
/* a nation's card in a post opens its page through the game (data-act visit), not by changing the address as well;
   with a modifier key the link opens a new tab as usual */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a.cb-card[data-act="visit"]');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)e.preventDefault();},true);
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!/^cb-[fre]-x$/.test(t.id||'')||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey)return;
  const k=String(e.key||'').toLowerCase();if(k!=='b'&&k!=='i')return;e.preventDefault();cbFmtApply(t.id,k);
});

/* ── the author column: rank, alliance and Club beside the name, the count of posts, and the signature under each post.
   For a nation of the player's own region its record says (as in the region chat); for others, its board profile
   (cbUser/{uid}, functions/board.js), read once every few minutes for each author on the page ── */
function cbUser(u){const e=typeof u==='string'?CB.users.get(u):null;return e&&e.d||null;}
function cbUserWant(list){
  if(!S.db)return;const now=Date.now();
  for(const u of new Set(list||[])){if(typeof u!=='string'||!/^[\w-]{1,128}$/.test(u)||u==='assembly')continue;const e=CB.users.get(u);if(e&&now-e.at<CB_USER_TTL)continue;
    CB.users.set(u,{d:e?e.d:null,at:now});
    S.db.doc('cbUser/'+u).get().then(s=>{const d=s.exists?s.data()||null:null,o=CB.users.get(u),same=JSON.stringify(o&&o.d)===JSON.stringify(d);CB.users.set(u,{d,at:Date.now()});
      if(!same&&(S.view==='community'||S.view==='customise'))quietRender();},()=>{});}
}
function cbRankArg(){try{const i=achRankOf(S.nation).i;return Number.isInteger(i)?{rk:i,rkn:RK_MARK_VER}:{};}catch(e){return {};}}
function cbAuthorMarks(p,U){
  if(!p||p.of||p.as)return '';let h='',x=null;
  try{x=findNation(p.a);if(x&&(x.npc||!x.n))x=null;}catch(e){x=null;}
  try{let i=-1,nm='';if(x){const r=achRankOf(x.n);i=r.i;nm=r.name;}else if(U&&Number.isInteger(U.rk)){i=rkMarkIdx(U.rk,U.rkn);nm=ACH_RANKS[i][1];}
    i=Math.min(ID_BD.length-1,i);if(i>0)h+=`<i class="rgc-rk cb-rk id-rk-${idBdLook(i)}" role="img" aria-label="Rank: ${esc(nm)}" title="Rank: ${esc(nm)}"></i>`;}catch(e){}
  try{let al=null;if(x){const A=alWornOf(x.id);if(A&&!A.npc&&A.name)al={n:A.name,c:safeColor((A.doc&&A.doc.col)||A.col,'#3A8FD1'),t:A.doc&&A.doc.tg,y:A.ty};}else if(U&&U.al&&U.al.n)al={n:String(U.al.n).slice(0,40),c:safeColor(U.al.c,'#3A8FD1'),t:U.al.t,y:U.al.y};
    if(al)h+=alTagHTML(al.n,al.t,al.c,al.y).replace('class="rgc-al ','class="rgc-al cb-al ');}catch(e){}
  const club=U&&U.cl||p.a===S.uid&&!!(SHOP.doc&&SHOP.doc.vip&&SHOP.doc.vip.until>Date.now());
  if(club)h+='<span class="cb-club" title="A member of the Chancery Club">Club</span>';
  return h;
}

document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,3)!=='cb-')return;
  const reg=el.dataset.reg,t=el.dataset.t,r=el.dataset.r||'';
  if(a==='cb-follow'){cbFollowSet(reg,t,el.getAttribute('aria-pressed')!=='true');return;}
  if(a==='cb-read-all'){cbReadAll();return;}
  if(a==='cb-rx-pick'){CB.rxPick=r||t;render();const b=document.querySelector(`[data-act="cb-rx"][data-t="${t}"]${r?`[data-r="${r}"]`:':not([data-r])'}`);if(b)try{b.focus({preventScroll:true});}catch(err){}return;}
  if(a==='cb-rx'){cbReactSend(reg,t,r,el.dataset.v);return;}
  /* Quote: the post joins the reply's quotes (up to five), with the words chosen in it if any; again takes it out */
  if(a==='cb-quote'){if(!CB.topic)return;const id=r||t,Q=CB.rq&&CB.rq.t===CB.topic.id?CB.rq.q:[],k=Q.findIndex(o=>o.i===id);
    if(k<0&&Q.length>=5){toast('Five quotes at most in one reply.');return;}
    CB.rq={t:CB.topic.id,q:k<0?Q.concat({i:id,x:CB.selQ&&CB.selQ.i===id?CB.selQ.x:''}):Q.filter(o=>o.i!==id)};CB.selQ=null;CB.pv['cb-r-x']=false;render();return;}
  if(a==='cb-rq-no'){const id=el.dataset.id;CB.rq=id&&CB.rq?{t:CB.rq.t,q:CB.rq.q.filter(o=>o.i!==id)}:null;render();return;}
  if(a==='cb-jump'){const p=document.getElementById('cb-'+el.dataset.id);if(p){try{p.scrollIntoView({block:'center'});}catch(err){}p.classList.add('cb-flash');setTimeout(()=>p.classList.remove('cb-flash'),1600);}return;}
  if(a==='cb-link'){cbCopyLink(reg,t);return;}
  if(a==='cb-fmt'){cbFmtApply(el.dataset.for,el.dataset.v);return;}
  if(a==='cb-pv'){const id=el.dataset.for;CB.pv[id]=!CB.pv[id];render();const n=document.getElementById(id);if(!CB.pv[id]&&n)try{n.focus({preventScroll:true});}catch(err){}return;}
});

/* ── hooks ── */
EXT_PAGES.push('community');NAV_LABELS.community='Community Board';
(()=>{const g=NAV_GROUPS.find(x=>x.k==='news');if(g&&!g.v.includes('community'))g.v.splice(g.v.indexOf('messages')+1||g.v.length,0,'community');})();
NAV_WORDS.community='community board forum topics discussion talk regions players chat posts replies';
VIEWS_EXT.community=()=>{setTimeout(cbVisited,0);return cbView();};
uxHashView=(f=>function(hash){const m=/^community\/([a-z]{2,40})\/([A-Za-z0-9]{20})$/.exec(hash);if(m){if(!CB.topic||CB.topic.id!==m[2])CB.pend=[m[1],m[2]];return 'community';}return f.apply(this,arguments);})(uxHashView);
connect=(f=>async function(){const r=await f.apply(this,arguments);cbBeat();return r;})(connect);
tick=(f=>function(){cbBeat();return f.apply(this,arguments);})(tick);
go=(f=>function(v){
  if(v!=='community'&&(S.view==='community'||S.view==='region')){for(const k of Object.keys(CB.lists))cbDrop(k);cbCloseTopic();}
  return f.apply(this,arguments);})(go);
document.addEventListener('input',e=>{
  const t=e.target,id=t&&t.id||'';if(id.slice(0,3)!=='cb-')return;
  if(id==='cb-f-ti'){CB.f.ti=t.value.slice(0,CB_TITLE);cbDraftSave();return;}
  if(id==='cb-f-x'||id==='cb-r-x')cbMnSuggest(t);
  if(id==='cb-f-x'){CB.f.x=t.value.slice(0,CB_TEXT);const c=document.getElementById('cb-f-c');if(c)c.textContent=CB.f.x.length+' / '+CB_TEXT;cbDraftSave();return;}
  if(id==='cb-r-x'){CB.rx=t.value.slice(0,CB_TEXT);const c=document.getElementById('cb-r-c');if(c)c.textContent=CB.rx.length+' / '+CB_TEXT;cbDraftSave();return;}
  if(id==='cb-e-ti'&&CB.edit){CB.edit.ti=t.value.slice(0,CB_TITLE);return;}
  if(id==='cb-e-x'&&CB.edit){CB.edit.x=t.value.slice(0,CB_TEXT);return;}
  if(id==='cb-e-why'&&CB.edit){CB.edit.why=t.value.slice(0,80);return;}
  if(id==='cb-e-sm'&&CB.edit){CB.edit.sm=t.checked;return;}
});
document.addEventListener('change',e=>{
  const t=e.target,id=t&&t.id||'';
  if(id==='cb-f-reg'&&cbBoardOk(t.value)){CB.f.reg=t.value;cbDraftSave();return;}
  if(id==='cb-f-tg'&&CB_TAG[t.value]){CB.f.tg=t.value;cbDraftSave();return;}
  if(id==='cb-move-to'&&(REG_BY_ID[t.value]||[CB_GEN.id,CB_HLP.id,CB_SUG.id,CB_OFF.id].includes(t.value))){CB.moveTo=t.value;return;}
});
document.addEventListener('submit',e=>{const id=e.target&&e.target.id;
  if(id==='cb-nf'){e.preventDefault();cbSendTopic();}else if(id==='cb-rf'){e.preventDefault();cbSendReply();}else if(id==='cb-ef'){e.preventDefault();cbSendEdit();}});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,3)!=='cb-')return;
  const reg=el.dataset.reg,t=el.dataset.t,r=el.dataset.r||'';
  if(a==='cb-more'){const L=CB.lists[reg];if(L){L.n+=CB_PAGE;L.reload();}return;}
  if(a==='cb-topic'){e.preventDefault();const ul=el.closest('.cb-rows');CB.seq=ul?[...ul.querySelectorAll('a[data-act="cb-topic"]:not([data-pg])')].map(x=>({reg:x.dataset.reg,id:x.dataset.t,ti:x.dataset.ti||''})):null;
    if(S.view!=='community'){cbOpenSet().add(reg);cbKeepOpen();uxOpen('community',()=>{CB.pend=[reg,t];CB.backY=0;},'.vh');return;}
    CB.backY=window.scrollY;cbOpenTopic(reg,t);render();window.scrollTo(0,0);return;}
  if(a==='cb-back'){e.preventDefault();const T=CB.topic,to=T?T.reg:CB.bd&&CB.bd.reg;cbCloseTopic();
    if(to&&(!CB.bd||CB.bd.reg!==to)&&!CB.ql){cbBdOpen(to,{reset:true});CB.backY=0;}
    try{history.replaceState(null,'',CB.bd?'#community/'+CB.bd.reg:'#community');}catch(err){}render();const y=CB.backY||0;window.scrollTo(0,y);requestAnimationFrame(()=>window.scrollTo(0,y));return;}
  if(a==='cb-new'){const d=cbDraftGet().f;if(d&&!CB.f.ti&&!CB.f.x)CB.f={reg:d.reg,ti:d.ti,x:d.x,tg:d.tg};CB.form=true;CB.f.reg=cbBoardOk(reg)?reg:REG?REG.id:'';cbCloseTopic();try{history.replaceState(null,'',CB.bd?'#community/'+CB.bd.reg:'#community');}catch(err){}
    const fo=()=>{const i=document.getElementById(CB.f.ti?'cb-f-x':'cb-f-ti');if(i)try{i.focus();}catch(err){}};
    if(S.view!=='community'){uxOpen('community',null,'#cb-nf');setTimeout(fo,60);return;}
    render();window.scrollTo(0,0);fo();return;}
  if(a==='cb-new-no'){CB.form=false;render();return;}
  if(a==='cb-ask-no'){CB.ask=null;render();return;}
  if(a==='cb-edit'){const p=cbFind(reg,t,r);if(p){CB.edit={reg,t,r,ti:p.ti,x:p.x,sm:p.sm,own:p.a===S.uid};render();const i=document.getElementById('cb-e-x');if(i)try{i.focus();}catch(err){}}return;}
  if(a==='cb-edit-no'){CB.edit=null;render();return;}
  if(a==='cb-own-del'){CB.ask={a:'own',t,r};render();return;}
  if(a==='cb-del'){CB.ask={a:'del',t,r};render();return;}
  if(a==='cb-del-yes'){cbModAct('del',reg,t,r);return;}
  if(a==='cb-move'){CB.ask={a:'move',t,r:''};CB.moveTo=([CB_GEN].concat(regionsByAvail()).find(R=>R.id!==reg)||{}).id||'';render();return;}
  if(a==='cb-move-yes'){if(CB.moveTo)cbModAct('move',reg,t,'');return;}
  if(a==='cb-mod'){cbModAct(el.dataset.v,reg,t,r);return;}
  if(a==='cb-was'&&S.isOwner){S.db.doc('cbHidden/'+(r||t)).get().then(s=>{const d=s.exists?s.data()||{}:{};CB.hidden[r||t]=[d.ti,d.x].filter(Boolean).join(' — ');render();},()=>toast('It could not be fetched.'));return;}
  if(a==='cb-rep'){const p=cbFind(reg,t,r);if(!p)return;Promise.resolve(window.claude.use('report')).then(R=>{if(R)R.open({kind:'post',target:p.a,post:'cb:'+reg+':'+t+(r?':'+r:''),reg:REG_BY_ID[p.rg]?p.rg:reg,name:p.nm,x:((p.ti?p.ti+': ':'')+p.x).slice(0,600)});else toast('Reporting needs a connection.');});return;}
});

