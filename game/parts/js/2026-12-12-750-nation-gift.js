/* ───────── 750-nation gift ─────────
   The 500-nation gift again, for the first seven hundred and fifty, with three boxes, each opened with a click: M750_N
   (300) of every material (RES, above the storage limit, see xsMax); M750_AU (7) gold bars (rareAdd); and the Diamond
   regalia (a seventy-fifth anniversary is the diamond one), pieces for the arms, the flag and the map that cannot be had
   any other way: the Brilliant shield (CZ_SH_GIFT), the Cut diamond as a charge and as a flag emblem (c-gem, e-gem),
   the Facets flag pattern (fp-facets), the Diamond frame round the flag (f-diamond), the Canary and Ice Blue map colours
   (M750_MC, M750_MC2, ctgMcOk) and the epithet "of the Seven Hundred and Fifty" (t-dccl). n.m750 keeps the boxes
   opened as bits (m750Bits, in the helpers: 1 supplies, 2 gold, 4 regalia), public, so others see the regalia; closed
   with a box still shut, it comes back on the next visit. Counted like the gifts before it (all nations, and those
   founded after this one), on its own: again every M750_EVERY until the total reaches 750, then once a visit. It waits
   for the pop-ups before it. */
/* M750_AT nations make the milestone */
const M750_AT=750,M750_EVERY=10*60e3,M750_ALL=7;
const M750={tot:null,after:null,f:0,at:0,busy:false,later:false};
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m750)?d.m750&M750_ALL:0;if(v)n.m750=v;else delete n.m750;});
/* one of the first seven hundred and fifty: settled once a box is open, else by this visit's counts for this nation */
function m750In(n){
  if(m750Bits(n))return true;
  return M750.f>0&&M750.f===Math.floor(+n.founded||0)&&M750.tot!=null&&M750.tot>=M750_AT&&M750.after!=null&&M750.tot-M750.after<=M750_AT;
}
const m750Due=n=>!!n&&!n.npc&&!!n.name&&+n.founded>0&&m750Bits(n)!==M750_ALL&&m750In(n);
function m750Count(){
  const n=S.nation,f=Math.floor(+(n&&n.founded)||0);
  if(!(f>0)||m750Bits(n)||M750.busy||S.mode!=='world'||!S.db||typeof S.db.count!=='function')return;
  /* pacing for the count, not a timer of the game's (test/region-clock.test.mjs) */
  const now=Date.now();if(M750.f===f&&(M750.after!=null||now-M750.at<M750_EVERY))return;
  M750.busy=true;M750.at=now;
  Promise.resolve().then(()=>S.db.count('summaries')).then(tot=>{
    if(!(tot>=M750_AT)){M750.tot=tot;M750.after=null;M750.f=f;return;}
    return S.db.count('summaries',[['f','>',f]]).then(after=>{M750.tot=tot;M750.after=after;M750.f=f;});
  }).catch(()=>{}).then(()=>{M750.busy=false;});
}
/* the regalia's unlocks (the shield and the map colours are not unlocks: czShGot and ctgMcOk read n.m750 themselves) */
const M750_U=['c-gem','e-gem','fp-facets','f-diamond','t-dccl'];
Object.assign(UNLOCKS,{'c-gem':{k:'charge',n:'Cut diamond',src:'m750'},'e-gem':{k:'emblem',n:'Cut diamond',src:'m750'},
  'fp-facets':{k:'fpat',n:'Facets',src:'m750'},'f-diamond':{k:'frame',n:'Diamond',src:'m750'},'t-dccl':{k:'title',n:'of the Seven Hundred and Fifty',src:'m750'}});
EMBLEMS['e-gem']='Cut diamond';if(!CZ_EMBS.includes('e-gem'))CZ_EMBS.push('e-gem');CZ_CHB.gem='a diamond';
UNLOCK_SOURCES.push({earned:n=>m750Got(n)?M750_U.slice():[],
  how:id=>M750_U.includes(id)?'A gift to the nations that were here when Edictum reached 750 nations.':null});
/* the Cut diamond: a brilliant seen from the side, its table on top, its crown facets zigzagging down to the girdle and
   its pavilion facets meeting at the point */
czCharge=(f=>function(k,c,d,flat){
  if(k!=='gem')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.3}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return czSil([['M32,20H68L90,40L50,88L10,40Z',0]],c,d,flat)
    +`<path d="M32,20L24,40L40,40Z" fill="#fff" fill-opacity=".28"/>`
    +L('M10,40H90',1.5)+L('M24,40L32,20L40,40L50,20L60,40L68,20L76,40')+L('M24,40L50,88M40,40L50,88M60,40L50,88M76,40L50,88');
})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-gem')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-54*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('gem',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
/* the Facets flag pattern: a brilliant seen from above, sixteen facets fanning out to the edges, every other one in the
   second colour, and an eight-pointed star of the third round the table in the middle, which carries the emblem */
const M750_FG=(()=>{
  const f=v=>Math.round(v*10)/10,P=(a,rx,ry)=>`${f(150+Math.cos(a)*rx)},${f(100+Math.sin(a)*ry)}`;
  let w='';for(let k=0;k<16;k+=2)w+=`M150,100L${P(k*Math.PI/8,420,280)}L${P((k+1)*Math.PI/8,420,280)}Z`;
  const V=j=>P(Math.PI/8+j*Math.PI/4,56,46);
  let oct='',star='';for(let j=0;j<8;j++){oct+=(j?'L':'M')+V(j);star+=(j?'L':'M')+V(j)+'L'+P((j+1)*Math.PI/4,90,74);}
  return {w,oct:oct+'Z',star:star+'Z'};
})();
FG_PAT.facets=(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${M750_FG.w}" fill="${b}"/><path d="${M750_FG.star}" fill="${c}"/><path d="${M750_FG.oct}" fill="none" stroke="${a}" stroke-width="3" stroke-linejoin="round"/>`,150,100,.72];
PATTERNS.facets=['Facets',3];FG_UNDER.facets=2;FG_PU.facets='fp-facets';FG_PFB.facets='per-saltire';
/* the Diamond frame: white and ice-blue facets of light, a rule of small diamonds, flashes of colour where the light
   splits, and a plaque with DCCL under the flag */
CZ_FR['f-diamond']=[18,18,264,34];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-diamond')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(2),Rr=(x,y,w,h,sw,a)=>`<rect x="${x}" y="${y}" width="${q(w)}" height="${q(h)}" fill="none" stroke-width="${sw}"${a}/>`,py=H-21;
  let bd='';for(const [x,y] of czPerim(9,9,282,H-18,Math.round((282+H-18)*2/9)))bd+=`<path d="M${q(x)},${q(y-2.6)}L${q(x+2)},${q(y)}L${q(x)},${q(y+2.6)}L${q(x-2)},${q(y)}Z" fill="#ffffff" stroke="#6f86a0" stroke-width=".45"/>`;
  /* the facets: long light and shade bands slanting across the stone, kept inside it */
  let fc='';for(let i=0;i<14;i++){const x=-60+i*30;fc+=`<path d="M${x},0L${x+46},0L${x+46-H*.55},${q(H)}L${x-H*.55},${q(H)}Z" fill="${i%2?'#ffffff':'#a9c3da'}" fill-opacity="${i%3?'.22':'.36'}"/>`;}
  /* where the light splits: small four-pointed flashes in the colours of a prism */
  let fl='';for(const [x,y,c] of [[11,40,'#ff9ec7'],[289,62,'#9fe3ff'],[11,H-70,'#fff09a'],[289,H-44,'#ffb98a'],[52,H-13,'#b8ffcf'],[248,H-13,'#c9b8ff']]){
    const s=4.6;fl+=`<path d="M${x},${q(y-s)}L${q(x+s*.28)},${q(y-s*.28)}L${q(x+s)},${q(y)}L${q(x+s*.28)},${q(y+s*.28)}L${x},${q(y+s)}L${q(x-s*.28)},${q(y+s*.28)}L${q(x-s)},${q(y)}L${q(x-s*.28)},${q(y-s*.28)}Z" fill="${c}" stroke="#ffffff" stroke-width=".5"/>`;}
  return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4e1ec"/><stop offset=".2" stop-color="#ffffff"/><stop offset=".42" stop-color="#bfd0df"/><stop offset=".6" stop-color="#f7fbff"/><stop offset=".8" stop-color="#b3c6d8"/><stop offset="1" stop-color="#eaf2f9"/></linearGradient><clipPath id="${id}c"><rect width="300" height="${q(H)}"/></clipPath></defs><rect width="300" height="${q(H)}" fill="url(#${id})"/><g clip-path="url(#${id}c)">${fc}</g>`
    +Rr(1,1,298,H-2,1.2,' stroke="#ffffff" stroke-opacity=".9"')+Rr(3.5,3.5,293,H-7,.7,' stroke="#5d7690" stroke-opacity=".6"')+Rr(16.5,16.5,267,179,1.4,' stroke="#5d7690" stroke-opacity=".85"')+bd+fl
    +`<rect x="118" y="${q(py-8)}" width="64" height="16" rx="3" fill="#f7fbff" stroke="#5d7690" stroke-width=".9"/><text x="150" y="${q(py+4.3)}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="12" letter-spacing="2.5" fill="#34485c">DCCL</text>`,''];
})(czFrameArt);
/* seven gold bars as the box shows them: four along the bottom and three on top */
function m750Bars(){
  const bar=(x,y)=>`<path d="M${x+4},${y}H${x+26}L${x+30},${y+11}H${x}Z" fill="url(#m750au)" stroke="#7a5510" stroke-width=".8" stroke-linejoin="round"/><path d="M${x+5},${y+1.2}H${x+25}L${x+26},${y+3.4}H${x+4}Z" fill="#fff6c8" fill-opacity=".6"/>`;
  let o='';for(let i=0;i<4;i++)o+=bar(2+i*31,26);for(let i=0;i<3;i++)o+=bar(17.5+i*31,14);
  return `<svg class="m750-au" viewBox="0 0 128 39" aria-hidden="true"><defs><linearGradient id="m750au" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7d76a"/><stop offset=".55" stop-color="#d9a92b"/><stop offset="1" stop-color="#a87a17"/></linearGradient></defs>${o}</svg>`;
}
/* the pop-up */
const M750_BOX={1:['supplies','Supplies'],2:['gold bars','Gold bars'],4:['the Diamond regalia','Diamond regalia']};
function m750Close(){const o=document.getElementById('m750');if(o)o.remove();}
function m750Say(){
  const b=m750Bits(S.nation),left=[1,2,4].filter(k=>!(b&k)).length,say=document.getElementById('m750-say'),ok=document.getElementById('m750-ok'),go=document.getElementById('m750-go'),lt=document.getElementById('m750-later');
  if(say)say.textContent=!left?'All three gifts are yours.':left===3?'Click a box to open it.':left===1?'One more box to open.':`${left} more boxes to open.`;
  if(ok)ok.hidden=!!left;if(go)go.hidden=!(b&4);if(lt)lt.hidden=!left;
}
function m750Show(){
  if(document.getElementById('m750'))return;const n=S.nation,b=m750Bits(n),ks=[1,2,4];
  const a=cz(n).a||czDefaultArms(n);
  const box=k=>`<button type="button" class="m50-box m750-b${k}" id="m750-box${k}" aria-label="Open the ${['first','second','third'][ks.indexOf(k)]} gift: ${M750_BOX[k][0]}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>`;
  const li=(pic,nm,what)=>`<li><span class="m200-pic" aria-hidden="true">${pic}</span><span><b>${nm}</b><small>${what}</small></span></li>`;
  let fr='',fp='';try{fr=czFramed('f-diamond',flagSVG(n.flag,''));}catch(e){}
  try{fp=flagSVG({p:'facets',c:(n.flag&&Array.isArray(n.flag.c)?n.flag.c:DEF_FLAG.c).slice(0,3),e:'none'},'');}catch(e){}
  const reg=[
    li(czArmsSVG({...a,s:'brilliant',c:''}),'Brilliant','Shield for your arms'),
    li(`<svg class="m200-ch" viewBox="0 0 100 100">${czCharge('gem','#c4e3f6','#1d2d3a')}</svg>`,'Cut diamond','Charge for your arms and emblem for your flag'),
    li(`<span class="m750-fp">${fp}</span>`,'Facets','Pattern for your flag'),
    li(`<span class="m200-fr">${fr}</span>`,'Diamond','Frame for your flag'),
    li(`<span class="hexchip m200-mc" style="--hx:${M750_MC}"></span>`,esc(M750_MCN),'Map colour'),
    li(`<span class="hexchip m200-mc" style="--hx:${M750_MC2}"></span>`,esc(M750_MC2N),'Map colour'),
    li('<span class="m200-ep m750-ep">DCCL</span>','of the Seven Hundred and Fifty',`Epithet: ${esc(n.name)} of the Seven Hundred and Fifty`)].join('');
  const sup=RES.map(r=>`<li>${resIco(r)}<span>+${M750_N} ${esc(resName(r))}</span></li>`).join('');
  const au=`${M750_AU} ${esc(resName('gold'))} ${M750_AU===1?RARE_INFO.gold.one:RARE_INFO.gold.many}`;
  const gift=(k,inner,sub,cls)=>`<div class="m100-gift${cls?' '+cls:''}${b&k?' open':''}" id="m750-g${k}">${box(k)}<p class="m100-n">${M750_BOX[k][1]}</p>${sub?`<p class="m200-sub">${sub}</p>`:''}<div class="m100-got">${inner}</div></div>`;
  const o=document.createElement('div');o.id='m750';o.className='m50-bg m100-bg';
  o.innerHTML=`<div class="m50 m100 m200 m750" role="dialog" aria-modal="true" aria-labelledby="m750-h" aria-describedby="m750-d"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="m750-h">750 nations milestone reached!</h2><p id="m750-d">Edictum has 750 nations, and ${esc(n.name)} is one of them. Three gifts to celebrate: open them all.</p>
  <div class="m100-boxes m750-boxes">
    ${gift(1,`<p class="m100-big"><b>+${M750_N}</b> of every material</p><ul class="m100-list">${sup}</ul>`,'For your stores')}
    ${gift(2,`<p class="m100-big"><b>+${M750_AU}</b> gold bars</p><div class="m100-list m750-gold">${m750Bars()}<span>${resIco('gold')}+${au}</span></div>`,'For your treasury')}
    ${gift(4,`<ul class="m100-list m100-reg m200-reg m750-reg">${reg}</ul>`,'8 new things for your arms, flag and map','m750-wide')}
  </div>
  <p class="hint m100-say" id="m750-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="m750-ok" hidden>Collect</button><button type="button" class="linkish small" id="m750-go" hidden>Try the regalia on in Customise</button></div>
  <button type="button" class="linkish small m50-later" id="m750-later">Later</button></div>`;
  document.body.appendChild(o);m750Say();
  const first=document.querySelector('#m750 .m100-gift:not(.open) .m50-box')||document.getElementById('m750-ok');if(first)first.focus();
}
function m750Open(k){
  const n=S.nation,b=m750Bits(n);if(!m750Due(n)||![1,2,4].includes(k)||(b&k))return;
  const m=clone(n),now=Date.now();
  if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M750_N;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}
  if(k===2)rareAdd(m,'gold',M750_AU);
  m.m750=b|k;
  commit(m);
  const g=document.getElementById('m750-g'+k);if(!g)return;g.classList.add('open');m750Say();
  const box=g.querySelector('.m50-box'),fr=document.querySelector('#m750 .m50');
  if(box&&fr){const x=box.offsetLeft+box.offsetWidth/2,y=box.offsetTop+box.offsetHeight/2,pal={1:['#E2B13C','#5C3D26','#23804A','#C0282D','#8A5F36'],2:['#F7D76A','#D9A92B','#A87A17','#FFF6C8','#7A5510'],4:['#FFFFFF','#7FDBE6','#FFE23B','#FF9EC7','#BFD0DF']}[k];
    for(let i=0;i<24;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*260-130)}px;--y:${Math.round(-70-Math.random()*160)}px;--r:${Math.round(Math.random()*720)}deg;background:${pal[i%5]}`;fr.appendChild(c);}}
  setTimeout(()=>{const nx=document.querySelector('#m750 .m100-gift:not(.open) .m50-box')||document.getElementById('m750-ok');if(nx&&!nx.hidden)nx.focus();},700);
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#m750-box1,#m750-box2,#m750-box4,#m750-ok,#m750-go,#m750-later');if(!t)return;
  if(t.id.startsWith('m750-box')){m750Open(+t.id.slice(8));return;}
  if(t.id==='m750-later')M750.later=true;
  m750Close();if(t.id==='m750-go')go('customise');else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('m750'))return;if(m750Bits(S.nation)!==M750_ALL)M750.later=true;m750Close();quietRender();});
/* after the 50-player gift and the 100- to 500-nation gifts, and never over the founders' gift or the New Year's */
setInterval(()=>{try{const n=S.nation;
  if(M750.later||!n||n.npc||navigator.webdriver&&!window.EDICTUM_M750||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  m750Count();
  if(!m750Due(n)||document.getElementById('m750')||document.getElementById('m1000')||document.getElementById('fgf')||document.getElementById('ny27')||document.getElementById('m500')||document.getElementById('m400')||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m400Due(n)&&!M400.later||m500Due(n)&&!M500.later||m100Busy())return;
  m750Show();}catch(e){}},2000);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.M750P=()=>({M750,M750_U,M750_N,M750_AU,M750_ALL,M750_MC,M750_MC2,M750_FG,m750Bits,m750Got,m750Due,m750In,m750Open,m750Show,unlocksOf,xsMax,rareNow,ctgMcOk,mcGiftName,czShOk,czShGot,czShieldPath,CZ_SH_GIFT,CZ_SHIELDS,flagSVG,flagNorm,czFramed,czCharge,czEmblemSVG,czFrameArt,FG_PU,PATTERNS,nationColor,m750McSw});}catch(e){}
