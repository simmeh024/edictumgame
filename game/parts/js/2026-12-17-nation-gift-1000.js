/* ───────── 1,000-nation gift ─────────
   The 750-nation gift again, for the first thousand, with three boxes, each opened with a click: M1000_N (400) of every
   material (RES, above the storage limit, see xsMax); M1000_AU (10) gold bars (rareAdd); and the Pearl regalia, pieces
   for the arms, the flag and the map that cannot be had any other way: the Baroque shield (CZ_SH_GIFT, a palace
   cartouche with gilt scrolls), Nacre, a pale tincture that shimmers like mother of pearl (tn-nacre), the Pearl as a
   charge and as a flag emblem (c-pearl, e-pearl: a pearl in its open shell), the Pearl Orchid map colour (M1000_MC,
   ctgMcOk) and the epithet "of the Thousand" (t-mille). The owner asked for it on 17 December 2026, with the shield
   and the tincture chosen from the heraldry sheet. n.m1000 keeps the boxes opened as bits (m1000Bits, in the helpers:
   1 supplies, 2 gold, 4 regalia), public, so others see the regalia; closed with a box still shut, it comes back on
   the next visit. Counted like the gifts before it (all nations, and those founded after this one), on its own: again
   every M1000_EVERY until the total reaches 1,000, then once a visit. It waits for the pop-ups before it. */
/* M1000_AT nations make the milestone */
const M1000_AT=1000,M1000_EVERY=10*60e3,M1000_ALL=7;
const M1000={tot:null,after:null,f:0,at:0,busy:false,later:false};
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m1000)?d.m1000&M1000_ALL:0;if(v)n.m1000=v;else delete n.m1000;});
/* one of the first thousand: settled once a box is open, else by this visit's counts for this nation */
function m1000In(n){
  if(m1000Bits(n))return true;
  return M1000.f>0&&M1000.f===Math.floor(+n.founded||0)&&M1000.tot!=null&&M1000.tot>=M1000_AT&&M1000.after!=null&&M1000.tot-M1000.after<=M1000_AT;
}
const m1000Due=n=>!!n&&!n.npc&&!!n.name&&+n.founded>0&&m1000Bits(n)!==M1000_ALL&&m1000In(n);
function m1000Count(){
  const n=S.nation,f=Math.floor(+(n&&n.founded)||0);
  if(!(f>0)||m1000Bits(n)||M1000.busy||S.mode!=='world'||!S.db||typeof S.db.count!=='function')return;
  /* pacing for the count, not a timer of the game's (test/region-clock.test.mjs) */
  const now=Date.now();if(M1000.f===f&&(M1000.after!=null||now-M1000.at<M1000_EVERY))return;
  M1000.busy=true;M1000.at=now;
  Promise.resolve().then(()=>S.db.count('summaries')).then(tot=>{
    if(!(tot>=M1000_AT)){M1000.tot=tot;M1000.after=null;M1000.f=f;return;}
    return S.db.count('summaries',[['f','>',f]]).then(after=>{M1000.tot=tot;M1000.after=after;M1000.f=f;});
  }).catch(()=>{}).then(()=>{M1000.busy=false;});
}
/* the regalia's unlocks (the shield and the map colour are not unlocks: czShGot and ctgMcOk read n.m1000 themselves) */
const M1000_U=['tn-nacre','c-pearl','e-pearl','t-mille'];
Object.assign(UNLOCKS,{'tn-nacre':{k:'tinct',n:'Nacre',src:'m1000'},'c-pearl':{k:'charge',n:'Pearl',src:'m1000'},'e-pearl':{k:'emblem',n:'Pearl',src:'m1000'},
  't-mille':{k:'title',n:'of the Thousand',src:'m1000'}});
EMBLEMS['e-pearl']='Pearl';if(!CZ_EMBS.includes('e-pearl'))CZ_EMBS.push('e-pearl');CZ_CHB.pearl='a pearl in its shell';
UNLOCK_SOURCES.push({earned:n=>m1000Got(n)?M1000_U.slice():[],
  how:id=>M1000_U.includes(id)?'A gift to the nations that were here when Edictum reached 1,000 nations.':null});
/* the Pearl: an open shell, its back valve raised behind and its front valve before, with the pearl sitting between
   them, a glint on it. Each part keeps its own dark edge, so the three read apart in one tincture */
const M1000_PEARL={back:'M50,80L13,44C13,24 30,9 50,9C70,9 87,24 87,44Z',front:'M50,93L15,64C24,54 36,50 50,50C64,50 76,54 85,64Z'};
czCharge=(f=>function(k,c,d,flat){
  if(k!=='pearl')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.3}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return czSil([[M1000_PEARL.back,0]],c,d,flat)+L('M50,80L22,32M50,80L34,17M50,80L50,13M50,80L66,17M50,80L78,32')
    +czSil([[czCirc(50,42,13),0]],c,d,flat)+`<path d="${czCirc(45.5,37.5,4.2)}" fill="#fff" fill-opacity=".5"/>`
    +czSil([[M1000_PEARL.front,0]],c,d,flat)+L('M50,93L25,61M50,93L37,54M50,93L50,52M50,93L63,54M50,93L75,61');
})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-pearl')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-52*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('pearl',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
/* ten gold bars as the box shows them: four along the bottom, three over them, two, and one on top */
function m1000Bars(){
  const bar=(x,y)=>`<path d="M${x+4},${y}H${x+26}L${x+30},${y+11}H${x}Z" fill="url(#m1000au)" stroke="#7a5510" stroke-width=".8" stroke-linejoin="round"/><path d="M${x+5},${y+1.2}H${x+25}L${x+26},${y+3.4}H${x+4}Z" fill="#fff6c8" fill-opacity=".6"/>`;
  let o='';for(let row=0;row<4;row++)for(let i=0;i<4-row;i++)o+=bar(2+row*15.5+i*31,38-row*12);
  return `<svg class="m1000-au" viewBox="0 0 128 51" aria-hidden="true"><defs><linearGradient id="m1000au" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7d76a"/><stop offset=".55" stop-color="#d9a92b"/><stop offset="1" stop-color="#a87a17"/></linearGradient></defs>${o}</svg>`;
}
/* the map colour, after the 750-nation gift's in Settings */
function m1000McSw(n,st){
  return ctgMcOk(n,M1000_MC)?`<button type="button" class="sw${st.mapc===M1000_MC?' on':''}" style="--sw:${M1000_MC}" data-act="mapc" data-val="${M1000_MC}" aria-pressed="${st.mapc===M1000_MC}" aria-label="Map colour: ${M1000_MCN}, a gift for 1,000 nations" title="${M1000_MCN}, a gift for 1,000 nations"></button>`:'';
}
/* the pop-up */
const M1000_BOX={1:['supplies','Supplies'],2:['gold bars','Gold bars'],4:['the Pearl regalia','Pearl regalia']};
function m1000Close(){const o=document.getElementById('m1000');if(o)o.remove();}
function m1000Say(){
  const b=m1000Bits(S.nation),left=[1,2,4].filter(k=>!(b&k)).length,say=document.getElementById('m1000-say'),ok=document.getElementById('m1000-ok'),go=document.getElementById('m1000-go'),lt=document.getElementById('m1000-later');
  if(say)say.textContent=!left?'All three gifts are yours.':left===3?'Click a box to open it.':left===1?'One more box to open.':`${left} more boxes to open.`;
  if(ok)ok.hidden=!!left;if(go)go.hidden=!(b&4);if(lt)lt.hidden=!left;
}
function m1000Show(){
  if(document.getElementById('m1000'))return;const n=S.nation,b=m1000Bits(n),ks=[1,2,4];
  const a=cz(n).a||czDefaultArms(n);
  const box=k=>`<button type="button" class="m50-box m1000-b${k}" id="m1000-box${k}" aria-label="Open the ${['first','second','third'][ks.indexOf(k)]} gift: ${M1000_BOX[k][0]}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>`;
  const li=(pic,nm,what)=>`<li><span class="m200-pic" aria-hidden="true">${pic}</span><span><b>${nm}</b><small>${what}</small></span></li>`;
  const reg=[
    li(czArmsSVG({...a,s:'baroque',c:''}),'Baroque','Shield for your arms'),
    li(czArmsSVG({...a,s:'baroque',d:'plain',t:['nacre',a.t[1]],c:''}),'Nacre','Tincture for your arms: mother of pearl'),
    li(`<svg class="m200-ch" viewBox="0 0 100 100">${czCharge('pearl','#ece6f2','#3a3248')}</svg>`,'Pearl','Charge for your arms and emblem for your flag'),
    li(`<span class="hexchip m200-mc" style="--hx:${M1000_MC}"></span>`,esc(M1000_MCN),'Map colour'),
    li('<span class="m200-ep m1000-ep">M</span>','of the Thousand',`Epithet: ${esc(n.name)} of the Thousand`)].join('');
  const sup=RES.map(r=>`<li>${resIco(r)}<span>+${M1000_N} ${esc(resName(r))}</span></li>`).join('');
  const au=`${M1000_AU} ${esc(resName('gold'))} ${M1000_AU===1?RARE_INFO.gold.one:RARE_INFO.gold.many}`;
  const gift=(k,inner,sub,cls)=>`<div class="m100-gift${cls?' '+cls:''}${b&k?' open':''}" id="m1000-g${k}">${box(k)}<p class="m100-n">${M1000_BOX[k][1]}</p>${sub?`<p class="m200-sub">${sub}</p>`:''}<div class="m100-got">${inner}</div></div>`;
  const o=document.createElement('div');o.id='m1000';o.className='m50-bg m100-bg';
  o.innerHTML=`<div class="m50 m100 m200 m1000" role="dialog" aria-modal="true" aria-labelledby="m1000-h" aria-describedby="m1000-d"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="m1000-h">1,000 nations milestone reached!</h2><p id="m1000-d">Edictum has a thousand nations, and ${esc(n.name)} is one of them. Three gifts to celebrate: open them all.</p>
  <div class="m100-boxes m1000-boxes">
    ${gift(1,`<p class="m100-big"><b>+${M1000_N}</b> of every material</p><ul class="m100-list">${sup}</ul>`,'For your stores')}
    ${gift(2,`<p class="m100-big"><b>+${M1000_AU}</b> gold bars</p><div class="m100-list m1000-gold">${m1000Bars()}<span>${resIco('gold')}+${au}</span></div>`,'For your treasury')}
    ${gift(4,`<ul class="m100-list m100-reg m200-reg m1000-reg">${reg}</ul>`,'6 new things for your arms, flag and map','m1000-wide')}
  </div>
  <p class="hint m100-say" id="m1000-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="m1000-ok" hidden>Collect</button><button type="button" class="linkish small" id="m1000-go" hidden>Try the regalia on in Customise</button></div>
  <button type="button" class="linkish small m50-later" id="m1000-later">Later</button></div>`;
  document.body.appendChild(o);m1000Say();
  const first=document.querySelector('#m1000 .m100-gift:not(.open) .m50-box')||document.getElementById('m1000-ok');if(first)first.focus();
}
function m1000Open(k){
  const n=S.nation,b=m1000Bits(n);if(!m1000Due(n)||![1,2,4].includes(k)||(b&k))return;
  const m=clone(n),now=Date.now();
  if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M1000_N;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}
  if(k===2)rareAdd(m,'gold',M1000_AU);
  m.m1000=b|k;
  commit(m);
  const g=document.getElementById('m1000-g'+k);if(!g)return;g.classList.add('open');m1000Say();
  const box=g.querySelector('.m50-box'),fr=document.querySelector('#m1000 .m50');
  if(box&&fr){const x=box.offsetLeft+box.offsetWidth/2,y=box.offsetTop+box.offsetHeight/2,pal={1:['#E2B13C','#5C3D26','#23804A','#C0282D','#8A5F36'],2:['#F7D76A','#D9A92B','#A87A17','#FFF6C8','#7A5510'],4:['#FFFFFF','#F0E1F0','#F2A1EF','#E2EDF5','#E3F1E6']}[k];
    for(let i=0;i<24;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*260-130)}px;--y:${Math.round(-70-Math.random()*160)}px;--r:${Math.round(Math.random()*720)}deg;background:${pal[i%5]}`;fr.appendChild(c);}}
  setTimeout(()=>{const nx=document.querySelector('#m1000 .m100-gift:not(.open) .m50-box')||document.getElementById('m1000-ok');if(nx&&!nx.hidden)nx.focus();},700);
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#m1000-box1,#m1000-box2,#m1000-box4,#m1000-ok,#m1000-go,#m1000-later');if(!t)return;
  if(t.id.startsWith('m1000-box')){m1000Open(+t.id.slice(9));return;}
  if(t.id==='m1000-later')M1000.later=true;
  m1000Close();if(t.id==='m1000-go')go('customise');else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('m1000'))return;if(m1000Bits(S.nation)!==M1000_ALL)M1000.later=true;m1000Close();quietRender();});
/* after the 50-player gift and the 100- to 750-nation gifts, and never over the founders' gift or the New Year's */
setInterval(()=>{try{const n=S.nation;
  if(M1000.later||!n||n.npc||navigator.webdriver&&!window.EDICTUM_M1000||document.hidden||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  m1000Count();
  if(!m1000Due(n)||document.getElementById('m1000')||document.getElementById('m750')||document.getElementById('fgf')||document.getElementById('ny27')||document.getElementById('m500')||document.getElementById('m400')||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m400Due(n)&&!M400.later||m500Due(n)&&!M500.later||m750Due(n)&&!M750.later||m100Busy())return;
  m1000Show();}catch(e){}},2000);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.M1000P=()=>({M1000,M1000_U,M1000_N,M1000_AU,M1000_ALL,M1000_MC,M1000_MCN,m1000Bits,m1000Got,m1000Due,m1000In,m1000Open,m1000Show,m1000McSw,unlocksOf,xsMax,rareNow,ctgMcOk,mcGiftName,czShOk,czShGot,czShHow,czShieldPath,CZ_SH_GIFT,CZ_SHIELDS,czTnOk,czArmsSVG,czCharge,czEmblemSVG,flagSVG,nationColor});}catch(e){}
