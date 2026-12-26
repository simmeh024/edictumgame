/* ───────── 500-nation gift ─────────
   The 400-nation gift again, for the first five hundred, with three boxes, each opened with a click: M500_N (250) of
   every material (RES, above the storage limit, see xsMax); the Quingenary regalia, four things for Customise that
   cannot be had any other way (the Quingenti card pattern, the Malachite frame for the flag, the Malachite seal on
   enacted decisions and the epithet "of the Five Hundred"); and the Winter Lodge, a complete office for Redecorate
   (src/office/decor.json set 'winter': the Frozen pond floor, Snowflake paper, Glacier walls, the Snowflake rug, the
   Sleigh sofa, the Desk of carved ice, the Ice lantern and the Winter fir), locked like an achievement's set until
   this box is open (OFC_GIFT_SETS). n.m500 keeps the boxes opened as bits (m500Bits: 1 supplies, 2 regalia, 4 the
   Winter Lodge), public, so others see the regalia and the office; closed with a box still shut, it comes back on the
   next visit. Counted like the gifts before it (all nations, and those founded after this one), on its own: again
   every M500_EVERY until the total reaches 500, then once a visit. It waits for the pop-ups before it. */
/* M500_AT nations make the milestone; M500_N of every material is the first box */
const M500_AT=500,M500_N=250,M500_EVERY=10*60e3,M500_ALL=7;
const M500={tot:null,after:null,f:0,at:0,busy:false,later:false};
/* declared, not const: xsMax and the office (earlier parts) ask for them */
function m500Bits(n){return n&&Number.isInteger(n.m500)?n.m500&7:0;}
function m500Got(n){return !!n&&!n.npc&&(m500Bits(n)&2)===2;}
function m500Office(n){return (m500Bits(n)&4)===4;}
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m500)?d.m500&M500_ALL:0;if(v)n.m500=v;else delete n.m500;});
/* one of the first five hundred: settled once a box is open, else by this visit's counts for this nation */
function m500In(n){
  if(m500Bits(n))return true;
  return M500.f>0&&M500.f===Math.floor(+n.founded||0)&&M500.tot!=null&&M500.tot>=M500_AT&&M500.after!=null&&M500.tot-M500.after<=M500_AT;
}
const m500Due=n=>!!n&&!n.npc&&!!n.name&&+n.founded>0&&m500Bits(n)!==M500_ALL&&m500In(n);
function m500Count(){
  const n=S.nation,f=Math.floor(+(n&&n.founded)||0);
  if(!(f>0)||m500Bits(n)||M500.busy||S.mode!=='world'||!S.db||typeof S.db.count!=='function')return;
  /* pacing for the count, not a timer of the game's (test/region-clock.test.mjs) */
  const now=Date.now();if(M500.f===f&&(M500.after!=null||now-M500.at<M500_EVERY))return;
  M500.busy=true;M500.at=now;
  Promise.resolve().then(()=>S.db.count('summaries')).then(tot=>{
    if(!(tot>=M500_AT)){M500.tot=tot;M500.after=null;M500.f=f;return;}
    return S.db.count('summaries',[['f','>',f]]).then(after=>{M500.tot=tot;M500.after=after;M500.f=f;});
  }).catch(()=>{}).then(()=>{M500.busy=false;});
}
/* the regalia's four unlocks */
const M500_U=['p-quingenti','f-malachite','s-malachite','t-quingenti'];
Object.assign(UNLOCKS,{'p-quingenti':{k:'pattern',n:'Quingenti',src:'m500'},'f-malachite':{k:'frame',n:'Malachite',src:'m500'},
  's-malachite':{k:'stamp',n:'Malachite seal',src:'m500'},'t-quingenti':{k:'title',n:'of the Five Hundred',src:'m500'}});
UNLOCK_SOURCES.push({earned:n=>m500Got(n)?M500_U.slice():[],
  how:id=>M500_U.includes(id)?'A gift to the nations that were here when Edictum reached 500 nations.':null});
/* a Roman D with serifs, h high, its middle at (x, y) */
function m500D(x,y,h){
  const k=h/60,q=v=>(+v).toFixed(1),X=v=>q(x+(v-22)*k),Y=v=>q(y+v*k);
  return `M${X(0)},${Y(-30)}H${X(14)}A${q(30*k)},${q(30*k)} 0 0 1 ${X(14)},${Y(30)}H${X(0)}V${Y(25)}H${X(5)}V${Y(-25)}H${X(0)}Z M${X(12)},${Y(-22.5)}H${X(14)}A${q(22.5*k)},${q(22.5*k)} 0 0 1 ${X(14)},${Y(22.5)}H${X(12)}Z`;
}
/* the Quingenti card pattern: a medal with a double rim round a wreath of fifty leaves and a Roman D (five hundred) on
   the right, beside five hundred dots */
function m500PatBody(seed){
  const q=v=>(+v).toFixed(1),r=rng(seed||19),cx=835,cy=160;
  let o=`<circle cx="${cx}" cy="${cy}" r="130"/><circle cx="${cx}" cy="${cy}" r="124" stroke-opacity=".6"/><circle cx="${cx}" cy="${cy}" r="72" stroke-opacity=".6"/>`;
  /* the wreath: two branches of twenty-five leaves each, from the knot at the bottom up to the top */
  for(const sg of [-1,1])for(let i=0;i<25;i++){
    const a=Math.PI/2+sg*(0.18+i*0.112),x=cx+100*Math.cos(a),y=cy+100*Math.sin(a),side=i%2?1:-1,ox=x+side*8*Math.cos(a),oy=y+side*8*Math.sin(a),rot=a*180/Math.PI+90+sg*side*28;
    o+=`<ellipse cx="${q(ox)}" cy="${q(oy)}" rx="3.4" ry="9" transform="rotate(${q(rot)} ${q(ox)} ${q(oy)})" stroke-width="1.1"/>`;}
  for(const sg of [-1,1]){let p='';for(let i=0;i<=25;i++){const a=Math.PI/2+sg*(0.14+i*0.112);p+=(i?'L':'M')+q(cx+100*Math.cos(a))+','+q(cy+100*Math.sin(a));}o+=`<path d="${p}" stroke-width="1.2"/>`;}
  o+=`<path d="M${cx-14},${cy+100}q14,-10 28,0M${cx-6},${cy+97}l-8,22M${cx+6},${cy+97}l8,22" stroke-width="1.3"/>`;
  o+=`<path d="${m500D(cx,cy,74)}" stroke-width="1.4" fill-rule="evenodd"/>`;
  /* five hundred dots, twenty-five by twenty */
  for(let i=0;i<20;i++)for(let j=0;j<25;j++)o+=`<circle cx="${405+j*11}" cy="${55.5+i*11}" r="1.8" fill="currentColor" stroke="none"/>`;
  /* and small six-armed stars of frost further off */
  for(let i=0;i<14;i++){const x=26+r()*330,y=24+r()*272,s=3+r()*5;let d='';for(let k=0;k<3;k++){const a=k*Math.PI/3;d+=`M${q(x-s*Math.cos(a))},${q(y-s*Math.sin(a))}L${q(x+s*Math.cos(a))},${q(y+s*Math.sin(a))}`;}
    o+=`<path d="${d}" stroke-opacity=".55" stroke-linecap="round"/>`;}
  return o;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-quingenti')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${m500PatBody(seed)}</g></svg>`;
})(czPatSVG);
/* the Malachite frame: banded green stone, a gold beaded rule, and a gold plaque with D under the flag */
CZ_FR['f-malachite']=[18,18,264,34];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-malachite')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(2),Rr=(x,y,w,h,sw,a)=>`<rect x="${x}" y="${y}" width="${q(w)}" height="${q(h)}" fill="none" stroke-width="${sw}"${a}/>`,py=H-21;
  let bd='';for(const [x,y] of czPerim(9,9,282,H-18,Math.round((282+H-18)*2/9)))bd+=`<circle cx="${q(x)}" cy="${q(y)}" r="1.9" fill="#f1d77a" stroke="#6b4e0e" stroke-width=".5"/>`;
  /* the stone's bands: wavy lines in lighter and darker greens, as malachite is cut */
  let bn='';const rr=rng(500);for(let i=0;i<26;i++){const y0=-20+i*((H+40)/25),a=4+rr()*7,w=60+rr()*60,ph=rr()*6.28;let p='';for(let x=0;x<=300;x+=10)p+=(x?'L':'M')+q(x)+','+q(y0+a*Math.sin(x/w*6.28+ph)+x*.12);
    bn+=`<path d="${p}" fill="none" stroke="${i%3?'#0b3f2a':'#5fc995'}" stroke-opacity="${i%3?'.45':'.4'}" stroke-width="${q(1+rr()*2.4)}"/>`;}
  return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d5a3a"/><stop offset=".25" stop-color="#1c8a59"/><stop offset=".5" stop-color="#0f6442"/><stop offset=".75" stop-color="#24a06a"/><stop offset="1" stop-color="#0a4a30"/></linearGradient></defs><rect width="300" height="${q(H)}" fill="url(#${id})"/>${bn}`
    +Rr(1,1,298,H-2,1.2,' stroke="#e7c766" stroke-opacity=".85"')+Rr(3.5,3.5,293,H-7,.7,' stroke="#062a1b" stroke-opacity=".7"')+Rr(16.5,16.5,267,179,1.4,' stroke="#e7c766" stroke-opacity=".9"')+bd
    +`<rect x="124" y="${q(py-8)}" width="52" height="16" rx="3" fill="#f1d77a" stroke="#6b4e0e" stroke-width=".9"/><text x="150" y="${q(py+4.3)}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="12" letter-spacing="3" fill="#0b4a30">D</text>`,''];
})(czFrameArt);
/* the Malachite seal: a banded green medal with a gold rim, the nation's name round a Roman D */
czStampArt=(f=>function(s,n){
  if(s!=='s-malachite')return f.apply(this,arguments);
  const id='czs'+(++czSeq),nm=String((n&&n.name)||''),ring=('One of the five hundred · '+theName(n||{pretitle:'Republic',name:nm})+' · ').toUpperCase(),fs=Math.max(4.2,Math.min(7,250/(ring.length*.74))).toFixed(2);
  let bd='';for(let i=0;i<50;i++){const a=i*Math.PI/25;bd+=`<circle cx="${(60+51*Math.cos(a)).toFixed(2)}" cy="${(60+51*Math.sin(a)).toFixed(2)}" r="1.5" fill="#f1d77a" stroke="#6b4e0e" stroke-width=".4"/>`;}
  let rg='';for(const [r,c] of [[31,'#0f6442'],[26,'#1f9563'],[21,'#0b5135'],[16,'#2aa770'],[11,'#0e5d3d']])rg+=`<circle cx="60" cy="60" r="${r}" fill="${c}"/>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="${id}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#3cb57f"/><stop offset=".5" stop-color="#127048"/><stop offset="1" stop-color="#073a26"/></radialGradient><path id="${id}p" d="M60,60m-41,0a41,41 0 1,1 82,0a41,41 0 1,1 -82,0"/></defs>
<circle cx="60" cy="60" r="57" fill="url(#${id})" stroke="#e2c15c" stroke-width="2"/>${bd}${rg}<circle cx="60" cy="60" r="34" fill="none" stroke="#e2c15c" stroke-width=".9"/>
<text class="cz-st-ring" font-size="${fs}" fill="#f4e7b8"><textPath href="#${id}p">${esc(ring)}</textPath></text><path d="${m500D(60,60,34)}" fill="#f1d77a" stroke="#6b4e0e" stroke-width=".5" fill-rule="evenodd"/><path d="${czEll(42,30,15,6.5,-32)}" fill="#fff" fill-opacity=".2"/></svg>`;
})(czStampArt);
/* the Winter Lodge as the pop-up shows it (decor.json has the same pieces, fetched only when an office is drawn) */
const M500_OFC=[['th_floor_frozenpond','Frozen pond','Floor'],['','Snowflake paper','Wallpaper'],['','Glacier','Wall colour'],['th_p_c_snowflake','Snowflake rug','Carpet'],
  ['th_p_s_sleigh','Sleigh sofa','Sofa'],['th_p_d_icedesk','Desk of carved ice','Desk'],['th_p_l_icelamp','Ice lantern','Lamp'],['th_p_m_winterfir','The winter fir','For a corner']];
const M500_PAPER='<svg viewBox="0 0 40 30" aria-hidden="true"><rect width="40" height="30" fill="#2b4a6b"/><g fill="none" stroke="#f4f7fa" stroke-width="1" stroke-linecap="round"><path d="M12 15V6M12 15V24M12 15L19.8 10.5M12 15L4.2 19.5M12 15L19.8 19.5M12 15L4.2 10.5"/><path d="M30 10V6M30 10V14M30 10L33.5 8M30 10L26.5 12M30 10L33.5 12M30 10L26.5 8"/></g><circle cx="29" cy="23" r="1" fill="#f4f7fa"/><circle cx="36" cy="18" r=".8" fill="#f4f7fa"/></svg>';
/* the pop-up */
const M500_BOX={1:['supplies','Supplies'],2:['the Quingenary regalia','Quingenary regalia'],4:['the Winter Lodge','The Winter Lodge']};
function m500Close(){const o=document.getElementById('m500');if(o)o.remove();}
const m500HasOfc=n=>!!(n&&n.ofc&&OFC_ROOMS[n.ofc.r]);
function m500Say(){
  const b=m500Bits(S.nation),left=[1,2,4].filter(k=>!(b&k)).length,say=document.getElementById('m500-say'),ok=document.getElementById('m500-ok'),go=document.getElementById('m500-go'),of=document.getElementById('m500-of'),lt=document.getElementById('m500-later');
  if(say)say.textContent=!left?'All three gifts are yours.':left===3?'Click a box to open it.':left===1?'One more box to open.':`${left} more boxes to open.`;
  if(ok)ok.hidden=!!left;if(go)go.hidden=!(b&2);if(of)of.hidden=!(b&4)||!m500HasOfc(S.nation);if(lt)lt.hidden=!left;
}
function m500Show(){
  if(document.getElementById('m500'))return;const n=S.nation,b=m500Bits(n);
  const seed=hash(String(n.seed||n.name||'m500')),ks=[1,2,4];
  const box=k=>`<button type="button" class="m50-box m500-b${k}" id="m500-box${k}" aria-label="Open the ${['first','second','third'][ks.indexOf(k)]} gift: ${M500_BOX[k][0]}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>`;
  const li=(pic,nm,what)=>`<li><span class="m200-pic" aria-hidden="true">${pic}</span><span><b>${nm}</b><small>${what}</small></span></li>`;
  let fl='';try{fl=czFramed('f-malachite',flagSVG(n.flag,''));}catch(e){}
  const reg=[
    li(`<span class="cz-pt m200-pt">${czPatSVG('p-quingenti',seed,1)}</span>`,'Quingenti','Card pattern'),
    li(`<span class="m200-fr">${fl}</span>`,'Malachite','Frame for your flag'),
    li(`<span class="m200-st">${czStampArt('s-malachite',n)}</span>`,'Malachite seal','Stamp on enacted decisions'),
    li('<span class="m200-ep m500-ep">D</span>','of the Five Hundred',`Epithet: ${esc(n.name)} of the Five Hundred`)].join('');
  const ofc=M500_OFC.map(([f,nm,what],i)=>`<li><span class="m500-op" aria-hidden="true">${f?`<img src="${OFC_DIR}${f}.webp?v=${OFC_DV}" alt="" loading="lazy" decoding="async">`:i===1?M500_PAPER:'<i class="m500-paint"></i>'}</span><b>${esc(nm)}</b><small>${esc(what)}</small></li>`).join('');
  const sup=RES.map(r=>`<li>${resIco(r)}<span>+${M500_N} ${esc(resName(r))}</span></li>`).join('');
  const gift=(k,inner,sub,cls)=>`<div class="m100-gift${cls?' '+cls:''}${b&k?' open':''}" id="m500-g${k}">${box(k)}<p class="m100-n">${M500_BOX[k][1]}</p>${sub?`<p class="m200-sub">${sub}</p>`:''}<div class="m100-got">${inner}</div></div>`;
  const o=document.createElement('div');o.id='m500';o.className='m50-bg m100-bg';
  o.innerHTML=`<div class="m50 m100 m200 m500" role="dialog" aria-modal="true" aria-labelledby="m500-h" aria-describedby="m500-d"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="m500-h">500 nations milestone reached!</h2><p id="m500-d">Edictum has 500 nations, and ${esc(n.name)} is one of them. Three gifts to celebrate: open them all.</p>
  <div class="m100-boxes m500-boxes">
    ${gift(1,`<p class="m100-big"><b>+${M500_N}</b> of every material</p><ul class="m100-list">${sup}</ul>`,'For your stores')}
    ${gift(2,`<ul class="m100-list m100-reg m200-reg">${reg}</ul>`,'4 new things for Customise')}
    ${gift(4,`<ul class="m100-list m500-ofc">${ofc}</ul>${m500HasOfc(n)?'':'<p class="hint m500-noofc">Your nation has no office yet. The Winter Lodge waits in Redecorate for the day it has one.</p>'}`,'A complete winter office for Redecorate','m500-wide')}
  </div>
  <p class="hint m100-say" id="m500-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="m500-ok" hidden>Collect</button><button type="button" class="linkish small" id="m500-go" hidden>Try the regalia on in Customise</button><button type="button" class="linkish small" id="m500-of" hidden>Furnish your ${esc(m500HasOfc(n)?ofcGo(n.ofc.r):'office')} with the Winter Lodge</button></div>
  <button type="button" class="linkish small m50-later" id="m500-later">Later</button></div>`;
  document.body.appendChild(o);m500Say();
  const first=document.querySelector('#m500 .m100-gift:not(.open) .m50-box')||document.getElementById('m500-ok');if(first)first.focus();
}
function m500Open(k){
  const n=S.nation,b=m500Bits(n);if(!m500Due(n)||![1,2,4].includes(k)||(b&k))return;
  const m=clone(n),now=Date.now();
  if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M500_N;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}
  m.m500=b|k;
  commit(m);
  const g=document.getElementById('m500-g'+k);if(!g)return;g.classList.add('open');m500Say();
  const box=g.querySelector('.m50-box'),fr=document.querySelector('#m500 .m50');
  if(box&&fr){const x=box.offsetLeft+box.offsetWidth/2,y=box.offsetTop+box.offsetHeight/2,pal={1:['#E2B13C','#5C3D26','#23804A','#C0282D','#8A5F36'],2:['#0F6442','#F1D77A','#24A06A','#E6ECF2','#0A4A30'],4:['#F4F7FA','#B3262E','#9FD0E8','#2B4A6B','#2C6A4A']}[k];
    for(let i=0;i<24;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*260-130)}px;--y:${Math.round(-70-Math.random()*160)}px;--r:${Math.round(Math.random()*720)}deg;background:${pal[i%5]}`;fr.appendChild(c);}}
  setTimeout(()=>{const nx=document.querySelector('#m500 .m100-gift:not(.open) .m50-box')||document.getElementById('m500-ok');if(nx&&!nx.hidden)nx.focus();},700);
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#m500-box1,#m500-box2,#m500-box4,#m500-ok,#m500-go,#m500-of,#m500-later');if(!t)return;
  if(t.id.startsWith('m500-box')){m500Open(+t.id.slice(8));return;}
  if(t.id==='m500-later')M500.later=true;
  m500Close();if(t.id==='m500-go')go('customise');else if(t.id==='m500-of'){OFE.tab='sets';ofeOpen('winter');}else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('m500'))return;if(m500Bits(S.nation)!==M500_ALL)M500.later=true;m500Close();quietRender();});
/* after the 50-player and the 100-, 200-, 300- and 400-nation gifts, and never over the founders' gift */
setInterval(()=>{try{const n=S.nation;
  if(M500.later||!n||n.npc||navigator.webdriver&&!window.EDICTUM_M500||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  m500Count();
  if(!m500Due(n)||document.getElementById('m500')||document.getElementById('fgf')||document.getElementById('m400')||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m400Due(n)&&!M400.later||m100Busy())return;
  m500Show();}catch(e){}},2000);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.M500P=()=>({M500,M500_U,M500_N,M500_ALL,M500_OFC,m500Bits,m500Got,m500Office,m500Due,m500In,m500Open,m500Show,unlocksOf,xsMax,rareNow,ofcDecGet,ofcLk,ofcHasSet,OFC_GIFT_SETS,ofeOpen,OFE,czPatSVG,czFrameArt,czStampArt});}catch(e){}
