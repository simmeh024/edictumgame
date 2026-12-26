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
   every M1000_EVERY until the total reaches 1,000, then once a visit. It waits for the pop-ups before it.
   On 20 December 2026 the owner made it bigger: three more boxes and two animated pieces. Bit 8, a week of the Chancery
   Club (the server's: functions/shop.js, shop step m1000club, which counts the first thousand itself and queues the week
   after any membership); bit 16, the obsidian achievement One of the Thousand (odd-here1000); bit 32, the time capsule:
   the box opens on one line to write (shop step m1000line, functions/m1000.js), sealed until Edictum reaches 10,000
   nations, then read by every nation; its bit is set once the line is sealed, or when the nation leaves none. The Pearl
   regalia gained the Thousand Pearls card pattern (p-mille: strands of pearls a light runs along) and the String of
   pearls passport ornament (po-pearls: pearls round the cover, a light running round them), both animated and both still
   under Reduce motion or No flashing. And the 48-hour Double starts at 1,000 nations (2026-12-20-double.js). */
/* M1000_AT nations make the milestone */
const M1000_AT=1000,M1000_EVERY=10*60e3,M1000_ALL=63;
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
const M1000_U=['tn-nacre','c-pearl','e-pearl','t-mille','p-mille','po-pearls'];
Object.assign(UNLOCKS,{'tn-nacre':{k:'tinct',n:'Nacre',src:'m1000'},'c-pearl':{k:'charge',n:'Pearl',src:'m1000'},'e-pearl':{k:'emblem',n:'Pearl',src:'m1000'},
  't-mille':{k:'title',n:'of the Thousand',src:'m1000'},'p-mille':{k:'pattern',n:'Thousand Pearls (animated)',src:'m1000'},
  'po-pearls':{k:'pporn',n:'String of pearls (animated)',src:'m1000'}});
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
/* Thousand Pearls (animated): three strands of pearls hung in swags across the card and a ring of pearls round a Roman M,
   with a light that runs across every pearl (one gradient moved by SMIL, so the card costs one animation however many
   pearls it has). Drawn still under Reduce motion (mfxRM), and accessibility's No flashing pauses every SMIL animation. */
let m1000PatSeq=0;
function m1000PatBody(){
  const q=v=>(+v).toFixed(1),id='m1kpg'+(++m1000PatSeq),live=!(typeof mfxRM==='function'&&mfxRM());let o='',hi='';
  const pearl=(x,y,R)=>{o+=`<circle cx="${q(x)}" cy="${q(y)}" r="${q(R)}"/>`;hi+=`<circle cx="${q(x-R*.32)}" cy="${q(y-R*.34)}" r="${q(R*.42)}"/>`;};
  for(const [y,sag,w,R,x0,x1] of [[22,38,150,3.4,170,1000],[296,-40,170,3.8,140,1000],[150,30,130,3,90,690]]){
    for(let a=x0;a<x1;a+=w){const b=Math.min(x1,a+w),n=Math.max(4,Math.round((b-a)/(R*2.7)));
      for(let i=0;i<n;i++){const t=i/n;pearl(a+t*(b-a),y+sag*4*t*(1-t),R);}pearl(a,y,R*1.45);}}
  const cx=860,cy=158,RR=70;for(let i=0;i<30;i++){const th=i/30*2*Math.PI;pearl(cx+RR*Math.cos(th),cy+RR*Math.sin(th),4.4);}
  o+=`<path d="M833,186V130L860,166L887,130V186" stroke-width="2.6" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="${RR-12}" stroke-opacity=".5"/>`;
  const grad=`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="160"><stop offset="0" stop-color="currentColor" stop-opacity=".22"/><stop offset=".44" stop-color="currentColor" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="1"/><stop offset=".56" stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity=".22"/>${live?'<animateTransform attributeName="gradientTransform" type="translate" from="-1100 0" to="1100 0" dur="7s" repeatCount="indefinite"/>':''}</linearGradient>`;
  return `<defs>${grad}</defs>${o}<g fill="url(#${id})" stroke="none">${hi}</g>`;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-mille')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${m1000PatBody()}</g></svg>`;
})(czPatSVG);
/* String of pearls (animated), a passport cover ornament: pearls round the cover, 17 in from its edge, struck in the foil.
   The cover draws its ornament four times (the glint's mask, the pressed shadow and highlight, then the foil): only the
   foil's has the light that runs round the pearls (pp-plg, a dash along the frame clipped to the pearls), so the
   cover keeps one animation. Still under Reduce motion and No flashing (the styles). */
const M1000_PP={x:17,y:17,w:266,h:386,r:10};
function m1000PearlRing(){
  const {x,y,w,h}=M1000_PP,P=2*(w+h),n=Math.round(P/8.2),out=[];
  for(let i=0;i<n;i++){const s=i*P/n;out.push(s<w?[x+s,y]:s<w+h?[x+w,y+s-w]:s<2*w+h?[x+w-(s-w-h),y+h]:[x,y+h-(s-2*w-h)]);}
  return out;
}
ppOrnament=(f=>function(o,paint){
  if(o!=='po-pearls')return f.apply(this,arguments);
  const ring=m1000PearlRing(),c=(r,fill)=>ring.map(([x,y])=>`<circle cx="${PP_Q(x)}" cy="${PP_Q(y)}" r="${r}"${fill?` fill="${fill}"`:''}/>`).join('');
  let s=c(3.1,paint)+`<path d="M24,24H276V396H24Z" fill="none" stroke="${paint}" stroke-width=".7"/>`;
  if(!/^(#fff|rgba\()/i.test(String(paint))){const {x,y,w,h}=M1000_PP,id='m1kpp'+(++ppSeq);
    s+=`<clipPath id="${id}">${c(3.4)}</clipPath><path class="pp-plg" clip-path="url(#${id})" d="M${x},${y}H${x+w}V${y+h}H${x}Z" pathLength="1000" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="60 940" stroke-opacity=".9"/>`;}
  return s;
})(ppOrnament);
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
/* the pop-up: six gifts. The supplies (1), the gold (2), the Club week (8) and the achievement (16) two by two, then the
   Pearl regalia (4) and the time capsule (32) across. The Club week and the capsule's line are the server's to give
   (functions/m1000.js): their bits are set once it has answered. The capsule's box opens on a line to write. */
const M1000_BOX={1:['supplies','Supplies'],2:['gold bars','Gold bars'],8:['a week of the Chancery Club','A week of the Club'],16:['an achievement','One of the Thousand'],4:['the Pearl regalia','Pearl regalia'],32:['the time capsule','The time capsule']};
const M1000_KS=[1,2,8,16,4,32],M1000_CAP=140;
const M1K={busy:0,line:null,asked:false,err:{}};
/* the two server steps go through here (the browser test stands in for the server through the probe) */
let m1000Req=d=>shopReq(d);
function m1000Close(){const o=document.getElementById('m1000');if(o)o.remove();}
function m1000Say(){
  const b=m1000Bits(S.nation),left=M1000_KS.filter(k=>!(b&k)).length,say=document.getElementById('m1000-say'),ok=document.getElementById('m1000-ok'),go=document.getElementById('m1000-go'),lt=document.getElementById('m1000-later');
  const capOpen=!!document.querySelector('#m1000-g32.open');
  if(say)say.textContent=!left?'All six gifts are yours.':left===M1000_KS.length?'Click a box to open it.':left===1&&!(b&32)&&capOpen?'Seal a line in the time capsule, or leave none, to finish.':left===1?'One more box to open.':`${left} more boxes to open.`;
  if(ok)ok.hidden=!!left;if(go)go.hidden=!(b&4);if(lt)lt.hidden=!left;
}
/* the Club box's words: the week, and where the membership now runs to */
function m1000ClubTxt(until){const v=typeof shopVip==='function'?shopVip():null,now=Date.now(),u=+until>now?+until:v&&+v.until>now?+v.until:0;
  return u?`Added to your membership, which now runs until ${fmtDate(u)}.`:'Added to your membership.';}
/* the time capsule: the line sealed, none left, or the field to write it in */
function m1000CapHTML(){
  const b=m1000Bits(S.nation);
  if(M1K.line)return `<p class="m1000-cap-line">“${esc(M1K.line)}”</p><p class="hint">Sealed. It opens for every nation to read when Edictum reaches 10,000 nations.</p>`;
  if(b&32)return '<p class="hint">You left no line. The capsule opens when Edictum reaches 10,000 nations.</p>';
  return `<p class="m1000-cap-h">Write one line for the nations still to come. Nobody can read it until Edictum reaches 10,000 nations; then every nation can.</p>
    <label class="m1000-cap-lb" for="m1000-cap-t">Your line for the time capsule</label><textarea id="m1000-cap-t" maxlength="${M1000_CAP}" rows="2" placeholder="To the nations of 10,000…"></textarea>
    <div class="m1000-cap-row"><span class="hint" id="m1000-cap-n" aria-live="polite">0 of ${M1000_CAP}</span><button type="button" class="btn small" id="m1000-cap-seal">Seal it in the capsule</button><button type="button" class="linkish small" id="m1000-cap-skip">Leave no line</button></div>
    <p class="hint m1000-err" id="m1000-cap-say" aria-live="polite"></p>`;
}
function m1000CapDraw(){const w=document.getElementById('m1000-cap');if(w)w.innerHTML=m1000CapHTML();m1000Say();}
/* a line sealed on another device, or before a Later: read once a visit, while the box is still to finish */
function m1000CapRead(){
  if(M1K.asked||m1000Bits(S.nation)&32||!S.db||typeof S.db.doc!=='function'||!S.uid)return;M1K.asked=true;
  Promise.resolve().then(()=>S.db.doc('capsule/'+S.uid).get()).then(s=>{const t=s&&s.exists?String((s.data()||{}).t||''):'';if(!t)return;
    M1K.line=t;m1000Set(32);const g=document.getElementById('m1000-g32');if(g)g.classList.add('open');m1000CapDraw();}).catch(()=>{M1K.asked=false;});
}
function m1000Show(){
  if(document.getElementById('m1000'))return;const n=S.nation,b=m1000Bits(n);
  const a=cz(n).a||czDefaultArms(n);
  const box=k=>`<button type="button" class="m50-box m1000-b${k}" id="m1000-box${k}" aria-label="Open the ${['first','second','third','fourth','fifth','sixth'][M1000_KS.indexOf(k)]} gift: ${M1000_BOX[k][0]}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>`;
  const li=(pic,nm,what)=>`<li><span class="m200-pic" aria-hidden="true">${pic}</span><span><b>${nm}</b><small>${what}</small></span></li>`;
  const reg=[
    li(czArmsSVG({...a,s:'baroque',c:''}),'Baroque','Shield for your arms'),
    li(czArmsSVG({...a,s:'baroque',d:'plain',t:['nacre',a.t[1]],c:''}),'Nacre','Tincture for your arms: mother of pearl'),
    li(`<svg class="m200-ch" viewBox="0 0 100 100">${czCharge('pearl','#ece6f2','#3a3248')}</svg>`,'Pearl','Charge for your arms and emblem for your flag'),
    li(`<span class="hexchip m200-mc" style="--hx:${M1000_MC}"></span>`,esc(M1000_MCN),'Map colour'),
    li('<span class="m200-ep m1000-ep">M</span>','of the Thousand',`Epithet: ${esc(n.name)} of the Thousand`),
    li(`<span class="cz-pt m1000-pt">${czPatSVG('p-mille',7,1)}</span>`,'Thousand Pearls','Card pattern, animated'),
    li(`<svg class="m1000-po" viewBox="0 0 300 420"><rect width="300" height="420" rx="10" fill="#4b1c5e"/>${ppOrnament('po-pearls','#e8c766')}</svg>`,'String of pearls','Passport cover ornament, animated')].join('');
  const sup=RES.map(r=>`<li>${resIco(r)}<span>+${M1000_N} ${esc(resName(r))}</span></li>`).join('');
  const au=`${M1000_AU} ${esc(resName('gold'))} ${M1000_AU===1?RARE_INFO.gold.one:RARE_INFO.gold.many}`;
  const ach=ACH_TIER.o;
  const gift=(k,inner,sub,cls)=>`<div class="m100-gift${cls?' '+cls:''}${b&k?' open':''}" id="m1000-g${k}">${box(k)}<p class="m100-n">${M1000_BOX[k][1]}</p>${sub?`<p class="m200-sub">${sub}</p>`:''}<p class="hint m1000-err" id="m1000-err${k}" aria-live="polite"></p><div class="m100-got">${inner}</div></div>`;
  const dbl=typeof dblWin==='function'&&dblWin();
  const o=document.createElement('div');o.id='m1000';o.className='m50-bg m100-bg';
  o.innerHTML=`<div class="m50 m100 m200 m1000" role="dialog" aria-modal="true" aria-labelledby="m1000-h" aria-describedby="m1000-d"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="m1000-h">1,000 nations milestone reached!</h2><p id="m1000-d">Edictum has a thousand nations, and ${esc(n.name)} is one of them. Six gifts to celebrate: open them all.</p>
  ${dbl?`<p class="m1000-dbl"><span aria-hidden="true">×2</span> And for 48 hours, everything every nation gains is doubled.</p>`:''}
  <div class="m100-boxes m1000-boxes">
    ${gift(1,`<p class="m100-big"><b>+${M1000_N}</b> of every material</p><ul class="m100-list">${sup}</ul>`,'For your stores')}
    ${gift(2,`<p class="m100-big"><b>+${M1000_AU}</b> gold bars</p><div class="m100-list m1000-gold">${m1000Bars()}<span>${resIco('gold')}+${au}</span></div>`,'For your treasury')}
    ${gift(8,`<p class="m100-big"><b>7 days</b> of the Chancery Club</p><p class="hint" id="m1000-club">${b&8?esc(m1000ClubTxt()):''}</p>`,'Every member’s perk, free for a week')}
    ${gift(16,`<p class="m1000-medal" aria-hidden="true">M</p><p class="m100-big"><b>One of the Thousand</b></p><p class="hint">${esc(ach.n)} achievement · ${ach.p} prestige</p>`,'For your honours')}
    ${gift(4,`<ul class="m100-list m100-reg m200-reg m1000-reg">${reg}</ul>`,'8 new things for your arms, flag, card, passport and map','m1000-wide')}
    ${gift(32,`<div class="m1000-cap" id="m1000-cap">${m1000CapHTML()}</div>`,'A line for the future, opened at 10,000 nations','m1000-wide')}
  </div>
  <p class="hint m100-say" id="m1000-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="m1000-ok" hidden>Collect</button><button type="button" class="linkish small" id="m1000-go" hidden>Try the regalia on in Customise</button></div>
  <button type="button" class="linkish small m50-later" id="m1000-later">Later</button></div>`;
  document.body.appendChild(o);m1000Say();m1000CapRead();
  const first=document.querySelector('#m1000 .m100-gift:not(.open) .m50-box')||document.getElementById('m1000-ok');if(first)first.focus();
}
/* a bit kept in the record, once */
function m1000Set(k){const n=S.nation;if(!n)return;const b=m1000Bits(n);if(b&k)return;const m=clone(n);m.m1000=b|k;commit(m);}
/* a box opened: its lid off, confetti in its colours, and the next box to hand */
function m1000Opened(k){
  const g=document.getElementById('m1000-g'+k);if(!g)return;g.classList.add('open');m1000Say();
  const box=g.querySelector('.m50-box'),fr=document.querySelector('#m1000 .m50');
  if(box&&fr){const x=box.offsetLeft+box.offsetWidth/2,y=box.offsetTop+box.offsetHeight/2,pal={1:['#E2B13C','#5C3D26','#23804A','#C0282D','#8A5F36'],2:['#F7D76A','#D9A92B','#A87A17','#FFF6C8','#7A5510'],4:['#FFFFFF','#F0E1F0','#F2A1EF','#E2EDF5','#E3F1E6'],8:['#1F4D3A','#E2B13C','#F6E7BD','#2E6B52','#B08D3C'],16:['#1C1A22','#4B3D63','#8A6FC0','#D9CDEE','#2A2533'],32:['#B87333','#E0A96D','#7A4A1E','#F3D5A8','#5B3716']}[k];
    for(let i=0;i<24;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*260-130)}px;--y:${Math.round(-70-Math.random()*160)}px;--r:${Math.round(Math.random()*720)}deg;background:${pal[i%5]}`;fr.appendChild(c);}}
  if(k===32){setTimeout(()=>{const t=document.getElementById('m1000-cap-t');if(t)t.focus();},600);return;}
  setTimeout(()=>{const nx=document.querySelector('#m1000 .m100-gift:not(.open) .m50-box')||document.getElementById('m1000-ok');if(nx&&!nx.hidden)nx.focus();},700);
}
function m1000ErrTxt(e){const c=e&&e.code;
  if(c==='unavailable'||c==='internal'||!(e&&e.message))return 'The server could not be reached. Check your connection and try again.';
  return String(e.message).slice(0,200);}
function m1000Err(k,t){const p=document.getElementById(k===32?'m1000-cap-say':'m1000-err'+k);if(p)p.textContent=t||'';}
function m1000Open(k){
  const n=S.nation,b=m1000Bits(n);if(!m1000Due(n)||!M1000_KS.includes(k)||(b&k))return;
  if(k===32){m1000Opened(32);return;}
  if(k===8){m1000Club();return;}
  const m=clone(n),now=Date.now();
  if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M1000_N;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}
  if(k===2)rareAdd(m,'gold',M1000_AU);
  m.m1000=b|k;
  commit(m);
  m1000Opened(k);
}
/* the Club box: the server counts the first thousand and adds the week; the box opens once it has */
function m1000Club(){
  if(M1K.busy&8)return;M1K.busy|=8;m1000Err(8,'Opening…');
  m1000Req({step:'m1000club'}).then(r=>{
    if(!r||!r.ok)throw new Error('The Club week could not be added. Try again in a minute.');
    m1000Err(8,'');m1000Set(8);const c=document.getElementById('m1000-club');if(c)c.textContent=m1000ClubTxt(r.vip&&r.vip.until);m1000Opened(8);
  }).catch(e=>m1000Err(8,m1000ErrTxt(e))).finally(()=>{M1K.busy&=~8;});
}
/* the capsule: the line sealed by the server (once), or none */
function m1000CapSeal(){
  const t=document.getElementById('m1000-cap-t'),v=String(t&&t.value||'').replace(/\s+/g,' ').trim();
  if(!v){m1000Err(32,'Write a line first, or leave none.');if(t)t.focus();return;}
  if(M1K.busy&32)return;M1K.busy|=32;m1000Err(32,'Sealing…');const btn=document.getElementById('m1000-cap-seal');if(btn)btn.disabled=true;
  m1000Req({step:'m1000line',t:v}).then(r=>{
    if(!r||!r.ok)throw new Error('The line could not be sealed. Try again in a minute.');
    M1K.line=String(r.t||v);m1000Set(32);m1000CapDraw();
  }).catch(e=>{m1000Err(32,m1000ErrTxt(e));const b2=document.getElementById('m1000-cap-seal');if(b2)b2.disabled=false;}).finally(()=>{M1K.busy&=~32;});
}
function m1000CapSkip(){if(!confirm('Leave no line in the time capsule? You cannot add one later.'))return;m1000Set(32);m1000CapDraw();}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='m1000-cap-t'){const c=document.getElementById('m1000-cap-n');if(c)c.textContent=`${e.target.value.length} of ${M1000_CAP}`;}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#m1000-box1,#m1000-box2,#m1000-box4,#m1000-box8,#m1000-box16,#m1000-box32,#m1000-ok,#m1000-go,#m1000-later,#m1000-cap-seal,#m1000-cap-skip');if(!t)return;
  if(t.id.startsWith('m1000-box')){m1000Open(+t.id.slice(9));return;}
  if(t.id==='m1000-cap-seal'){m1000CapSeal();return;}
  if(t.id==='m1000-cap-skip'){m1000CapSkip();return;}
  if(t.id==='m1000-later')M1000.later=true;
  m1000Close();if(t.id==='m1000-go')go('customise');else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('m1000'))return;if(m1000Bits(S.nation)!==M1000_ALL)M1000.later=true;m1000Close();quietRender();});
/* the line in every region's chat when Edictum reaches 1,000 nations (functions/m1000.js: sys 'mile', k 'n1000'): its
   words, and a button to the gift for a nation of the first thousand that has boxes still to open */
const N1K_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M7.5 16V8.5L12 13l4.5-4.5V16"/></g></svg>';
function n1kChatHtml(m){
  const n=S.nation,due=!OBS&&!PV&&m1000Due(n);
  return rgcText(m.x,null)+(due?` <button type="button" class="btn small cz83-go" data-act="m1000-gift">Open your gifts</button>`:m1000Bits(n)?` <span class="chip cz83-chip">Gifts opened</span>`:'');
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-act="m1000-gift"]');if(!t)return;M1000.later=false;if(m1000Due(S.nation))m1000Show();});
/* after the 50-player gift and the 100- to 750-nation gifts, and never over the founders' gift or the New Year's */
setInterval(()=>{try{const n=S.nation;
  if(M1000.later||!n||n.npc||navigator.webdriver&&!window.EDICTUM_M1000||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  m1000Count();
  if(!m1000Due(n)||document.getElementById('m1000')||document.getElementById('m750')||document.getElementById('fgf')||document.getElementById('ny27')||document.getElementById('m500')||document.getElementById('m400')||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m400Due(n)&&!M400.later||m500Due(n)&&!M500.later||m750Due(n)&&!M750.later||m100Busy())return;
  m1000Show();}catch(e){}},2000);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.M1000P=()=>({M1000,M1K,stubReq:f=>{m1000Req=f;},ACH_BY_ID,M1000_KS,m1000Set,m1000CapHTML,m1000PatBody,m1000PearlRing,ppOrnament:(o,p)=>ppOrnament(o,p),czPatSVG:(p,s,m)=>czPatSVG(p,s,m),M1000_U,M1000_N,M1000_AU,M1000_ALL,M1000_MC,M1000_MCN,m1000Bits,m1000Got,m1000Due,m1000In,m1000Open,m1000Show,m1000McSw,unlocksOf,xsMax,rareNow,ctgMcOk,mcGiftName,czShOk,czShGot,czShHow,czShieldPath,CZ_SH_GIFT,CZ_SHIELDS,czTnOk,czArmsSVG,czCharge,czEmblemSVG,flagSVG,nationColor});}catch(e){}
