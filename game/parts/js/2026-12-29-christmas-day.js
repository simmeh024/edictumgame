/*@eager: its edict is numbered as the game loads, and it opens by itself at the first visit of the day*/
/* ───────── Christmas Day 2026: Do Not Open Until the 25th ─────────
   The owner asked (23 December 2026) for a special edict pushed to every player on the 25th, with Christmas decoration, four
   answers, and after the answer a Christmas present to click open: "Choose a free pack from the Shop".

   The edict (XD_ID). From the player's own 25 December until the end of their 7 January it lies pinned on top of the desk of
   every nation that has decided one edict, full desk or not, with no veto. It opens by itself once per visit until it is
   answered. It arrives wrapped: the bow is pulled to read it. Each answer is a good one and saves n.xd {t: when, k: 1-4,
   o: when the present was opened}, which is shared with the nation.
   The present (xdShow). Opens after the answer, and again on the next visit while it is still shut.
   The free pack. While n.xd is there, the player has not chosen and the server still takes a choice (the catalogue's xmasGift),
   the Shop shows a banner and "Take it free" on every pack it covers: any one-off pack on sale that the nation does not own,
   never the Founder's Package or the Club. The server keeps the one choice (shop step xgift, shopXGift/<uid>; SHOP.doc.xg).
   A guest gives an email address, as when buying (gmlField).
   Hidden under navigator.webdriver unless window.EDICTUM_XD, a time in ms, says what day it is (tests). CSS prefix xd-. */
const XD_ID='xmas-parcel',XD_FROM=new Date(2026,11,25).getTime(),XD_UNTIL=new Date(2027,0,8).getTime();
const XD={pulled:false,went:false,later:false,hold:false,done:'',busy:false,p:''};
const XD_ISSUES=[{id:XD_ID,c:'weird',t:'Do Not Open Until the 25th',q:'A parcel four metres high stood on the steps of the government in {CAP} this morning. Nobody saw it arrive, and the snow around it has no footprints, only hoofprints. The label reads: “To {N}. Do not open until the 25th.” The security service has X-rayed it and reports that it contains a present. The cabinet has been taking turns shaking it since breakfast.',o:[
  {t:'“Nobody sends {N} a box without asking me,” says Defence Minister {DEF}. “Controlled explosion. Everybody behind the sandbags, and somebody hold my cocoa.”',e:{xd:1,happy:2,mil:1},fx:'the bomb squad of {N} blew up a Christmas present, and three districts of {CAP} are still finding glitter'},
  {t:'“Nobody gives anything away for nothing,” says Finance Minister {FIN}. “Find the receipt.”',e:{xd:2,happy:2,econ:1},fx:'the receipt was at the bottom of the box, and reads “Nice try, Minister”'},
  {t:'“Open it along the tape, slowly, so we can use the paper again,” says Interior Minister {INT}, producing a small pair of scissors.',e:{xd:3,happy:2,env:1},fx:'it took the cabinet of {N} seven hours to unwrap one present, and the paper is in a drawer with last year’s'},
  {t:'“It is Christmas. You just OPEN it,” says Merribelle Figgins, aged six, who walked past four security checks to say so.',e:{xd:4,happy:2,civil:1},fx:'a six-year-old is in charge of the national security of {N} until the New Year, and nothing has gone wrong yet'}]}];
/* its number comes after every other edict's, so no number moves */
for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.xd=1;}
if(typeof ADME_EXTRA==='object')ADME_EXTRA.xd='Christmas Day parcel (1 to 4: how it is opened; every answer brings the present)';

const xdTest=()=>typeof window.EDICTUM_XD==='number';
const xdNow=()=>xdTest()?window.EDICTUM_XD:Date.now();
const xdDay=t=>t>=XD_FROM&&t<XD_UNTIL;
const xdHere=()=>!OBS&&!PV&&S.mode==='world'&&!(typeof navigator!=='undefined'&&navigator.webdriver&&!xdTest())&&!(SHOP.doc&&SHOP.doc.fr);
applyEffects=(f=>function(n,e){
  if(!(e&&typeof e==='object'&&'xd' in e))return f.apply(this,arguments);
  const rest=Object.assign({},e);delete rest.xd;const r=f.call(this,n,rest);
  try{if(n&&!n.npc&&!n.xd){const k=e.xd|0;n.xd={t:Date.now(),k:k>=1&&k<=4?k:1};}}catch(err){}
  return r;
})(applyEffects);
NORM_HOOKS.push((n,d)=>{
  delete n.xd;const x=d&&d.xd;
  if(x&&typeof x==='object'&&!Array.isArray(x)&&Number.isFinite(+x.t)&&+x.t>0){const v={t:+x.t,k:[1,2,3,4].includes(x.k)?x.k:1};if(Number.isFinite(+x.o)&&+x.o>0)v.o=+x.o;n.xd=v;}
});

/* ── on the desk ── */
function xdWants(n){return !!n&&!n.npc&&!n.xd&&Array.isArray(n.inbox)&&xdHere()&&xdDay(xdNow())&&decisions(n)>=1;}
/* the desk with the parcel on top of it: asked by syncInbox's wrapper in js/1160-gold-rush.js, inside the desk's memo (so
   the parcel comes at most a minute late). The nation it is given is left as it is */
const xdOn=m=>m.inbox.some(x=>x&&x.id===XD_ID);
function xdDesk(m,now){return xdWants(m)&&!xdOn(m)?Object.assign({},m,{inbox:[{id:XD_ID,at:now,pin:1}].concat(m.inbox)}):m;}
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.xd?'<span class="edict-xd">A parcel</span>':'');})(edictTopicBadge);
dismiss=(f=>function(id){if(id===XD_ID){toast('A parcel this size cannot be vetoed. It would not fit back through the door.');return;}return f.apply(this,arguments);})(dismiss);

/* ── the decoration: drawn here, the same at every draw, so a redraw leaves what moves alone ── */
const xdRnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
const XD_BULB=['#e5484d','#f5c542','#46a758','#3e8ed0','#e86fb0'];
/* a string of lights and fir along the top */
function xdGarland(){
  let s='';for(let i=0;i<12;i++){const x=i*110;let fir='';
    for(let j=0;j<15;j++){const t=j/14,px=x+t*110,py=9+Math.sin(Math.PI*t)*22;fir+=`M${px.toFixed(1)} ${py.toFixed(1)}l${(-7+xdRnd(i*15+j,1)*3).toFixed(1)} ${(5+xdRnd(i*15+j,2)*5).toFixed(1)}M${px.toFixed(1)} ${py.toFixed(1)}l${(4+xdRnd(i*15+j,3)*4).toFixed(1)} ${(6+xdRnd(i*15+j,4)*4).toFixed(1)}`;}
    s+=`<path d="M${x} 9q55 44 110 0" class="xd-gw"/><path d="${fir}" class="xd-gf"/>`;
    for(let j=0;j<4;j++){const t=(j+.5)/4,px=x+t*110,py=14+Math.sin(Math.PI*t)*22,c=XD_BULB[(i*4+j)%5];s+=`<g class="xd-gb" style="--c:${c};--d:${((i*4+j)%7)*.31}s"><circle cx="${px.toFixed(1)}" cy="${(py+5).toFixed(1)}" r="9" class="xd-glow"/><ellipse cx="${px.toFixed(1)}" cy="${(py+5).toFixed(1)}" rx="3.6" ry="5.2"/><rect x="${(px-1.8).toFixed(1)}" y="${(py-2).toFixed(1)}" width="3.6" height="3" fill="#4b4b3c"/></g>`;}
    s+=`<path d="M${x} 8c-9-9-17-3-10 3 3 2 7 0 10-3 9-9 17-3 10 3-3 2-7 0-10-3l-5 13M${x} 8l5 13" class="xd-gr"/>`;}
  return `<div class="xd-garland" aria-hidden="true"><svg viewBox="0 0 1320 52" width="1320" height="52">${s}</svg></div>`;
}
function xdFlakes(k){let s='';for(let i=0;i<k;i++){const z=2+xdRnd(i,5)*5;s+=`<i style="left:${(xdRnd(i,6)*100).toFixed(1)}%;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;animation-duration:${(7+xdRnd(i,7)*9).toFixed(1)}s;animation-delay:-${(xdRnd(i,8)*16).toFixed(1)}s;--w:${Math.round(xdRnd(i,9)*50-25)}px;--y:${Math.round(xdRnd(i,10)*96)}%"></i>`;}return `<div class="xd-snow" aria-hidden="true">${s}</div>`;}
/* the parcel: k '' for the scene, 'big' for the present that opens (its lid, bow and box move apart) */
function xdParcel(){
  return `<g class="xdp-bx"><path d="M50 128H270V282q0 8-8 8H58q-8 0-8-8Z" fill="url(#xdp-r)"/><path d="M50 128H270V146H50Z" fill="#000" opacity=".22"/>${[[78,176],[112,250],[78,266],[238,190],[212,246],[246,262],[108,196],[214,172]].map(([x,y])=>`<path d="M${x} ${y-8}v16M${x-7} ${y-4}l14 8M${x-7} ${y+4}l14-8" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>`).join('')}<path d="M142 128H178V290H142Z" fill="url(#xdp-g)"/></g>
  <g class="xdp-lid"><path d="M38 92q0-6 6-6H276q6 0 6 6V126q0 6-6 6H44q-6 0-6-6Z" fill="url(#xdp-l)"/><path d="M140 86H180V132H140Z" fill="url(#xdp-g)"/><path d="M44 86H276q6 0 6 6v3H38v-3q0-6 6-6Z" fill="#fff" opacity=".35"/>
  <g class="xdp-bow"><path d="M160 84C120 20 52 18 60 56c6 28 62 32 100 28Z" fill="url(#xdp-g)"/><path d="M160 84c40-64 108-66 100-28-6 28-62 32-100 28Z" fill="url(#xdp-g)"/><path d="M160 82C132 46 92 40 88 56c-3 14 38 26 72 26Zm0 0c28-36 68-42 72-26 3 14-38 26-72 26Z" fill="#8a6414" opacity=".45"/><path d="M152 84l-34 40 14-2 6 12 26-46Zm16 0 34 40-14-2-6 12-26-46Z" fill="#d9a92f"/><rect x="144" y="66" width="32" height="28" rx="9" fill="#f7d774" stroke="#b5851b" stroke-width="2"/></g></g>`;
}
const XD_DEFS='<defs><linearGradient id="xdp-r" x1="0" x2="1"><stop offset="0" stop-color="#d8343a"/><stop offset=".55" stop-color="#b71f2b"/><stop offset="1" stop-color="#7d1220"/></linearGradient><linearGradient id="xdp-l" x1="0" x2="1"><stop offset="0" stop-color="#ee4a4e"/><stop offset=".6" stop-color="#c92632"/><stop offset="1" stop-color="#931a28"/></linearGradient><linearGradient id="xdp-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe49a"/><stop offset=".5" stop-color="#e2b13c"/><stop offset="1" stop-color="#a8781a"/></linearGradient><linearGradient id="xd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1838"/><stop offset=".65" stop-color="#24406f"/><stop offset="1" stop-color="#54719c"/></linearGradient><radialGradient id="xd-win"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#f1a93a"/></radialGradient></defs>';
function xdTree(x,y,h){const w=h*.62;let s=`<rect x="${x-h*.05}" y="${y-h*.1}" width="${h*.1}" height="${h*.12}" fill="#4a3220"/>`;
  for(let i=0;i<3;i++){const t=y-h*.08-i*h*.27,ww=w*(1-i*.26)/2;s+=`<path d="M${x-ww} ${t}Q${x} ${t+h*.06} ${x+ww} ${t}L${x} ${t-h*.42}Z" fill="${['#17452f','#1d5539','#256847'][i]}"/><path d="M${x-ww*.62} ${t-h*.12}Q${x} ${t-h*.02} ${x+ww*.62} ${t-h*.12}L${x} ${t-h*.42}Z" fill="#fff" opacity=".22"/>`;
    for(let j=0;j<4-i;j++)s+=`<circle class="xd-tw" style="--d:${((i*3+j*2+Math.round(x))%7)*.27}s" cx="${(x-ww*.7+ww*1.4*(j+.5)/(4-i)).toFixed(1)}" cy="${(t-h*.045).toFixed(1)}" r="${(h*.022).toFixed(1)}" fill="${XD_BULB[(i+j)%5]}"/>`;}
  return s+`<path d="M${x} ${y-h*1.08}l${h*.03} ${h*.055} ${h*.06} ${h*.008}-${h*.044} ${h*.042} ${h*.011} ${h*.06}-${h*.057}-${h*.03}-${h*.057} ${h*.03} ${h*.011}-${h*.06}-${h*.044}-${h*.042} ${h*.06}-${h*.008}Z" fill="#ffd95a"/>`;}
/* the steps of the government at night, with the parcel, its trees, and hoofprints in the snow */
function xdScene(){
  let st='';for(let i=0;i<46;i++)st+=`<circle class="${i%4?'':'xd-tw'}" style="--d:${(i%9)*.4}s" cx="${(xdRnd(i,1)*900).toFixed(0)}" cy="${(xdRnd(i,2)*130).toFixed(0)}" r="${(.6+xdRnd(i,3)*1.3).toFixed(1)}" fill="#fff" opacity="${(.4+xdRnd(i,4)*.6).toFixed(2)}"/>`;
  const col=x=>`<rect x="${x}" y="112" width="16" height="96" fill="#c9cfdd"/><rect x="${x+10}" y="112" width="6" height="96" fill="#8d97ad"/><rect x="${x-3}" y="108" width="22" height="6" fill="#dfe4ee"/><rect x="${x-3}" y="205" width="22" height="6" fill="#dfe4ee"/>`;
  const win=x=>`<rect x="${x}" y="134" width="20" height="44" rx="10" fill="url(#xd-win)"/><path d="M${x+10} 134v44M${x} 156h20" stroke="#7a5a26" stroke-width="1.6"/>`;
  let hoof='';for(let i=0;i<11;i++){const x=560+i*30,y=262-Math.sin(i/3)*9+(i%2)*9;hoof+=`<path d="M${x} ${y}q-5 4-3 9 3 1 3-3 0 4 3 3 2-5-3-9Z" fill="#7f97b8" transform="rotate(68 ${x} ${y})"/>`;}
  return `<div class="xd-scene" aria-hidden="true"><svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">${XD_DEFS}<rect width="900" height="300" fill="url(#xd-sky)"/>${st}<circle cx="742" cy="58" r="30" fill="#fdf3cf"/><circle cx="731" cy="50" r="27" fill="#fff" opacity=".35"/>
    <g class="xd-sleigh"><path d="M0 0c3-6 9-7 12-3l9-2c2-6 8-6 9-1l-3 5H8Zm34-4c4-3 6-2 8 0l4-5 1 5 5 2-6 1-2 4-1-4h-5l-3 4Zm22-3c4-3 6-2 8 0l4-5 1 5 5 2-6 1-2 4-1-4h-5l-3 4Z" fill="#1a2238"/></g>
    <path d="M0 214Q150 168 330 204T640 196T900 210V300H0Z" fill="#b9cae0"/>
    <path d="M276 108 450 48 624 108Z" fill="#dfe4ee"/><path d="M306 104 450 56 594 104Z" fill="#aab4c8"/><path d="M268 110Q300 88 360 82 420 50 450 44 480 50 540 82 600 88 632 110 540 102 450 60 360 102 268 110Z" fill="#fff"/><rect x="280" y="106" width="340" height="106" fill="#5e6a84"/>
    ${win(322)}${win(376)}${win(504)}${win(558)}<rect x="430" y="140" width="40" height="70" rx="3" fill="#6b3b22"/><path d="M450 140v70" stroke="#3c2012" stroke-width="2"/>${[296,350,404,480,534,588].map(col).join('')}
    <path d="M262 211H638V221H262ZM246 221H654V232H246ZM230 232H670V244H230Z" fill="#e8edf5"/><path d="M262 219H638V221H262ZM246 230H654V232H246ZM230 242H670V244H230Z" fill="#93a2bb"/>
    ${xdTree(186,250,132)}${xdTree(714,250,132)}${xdTree(92,264,96)}${xdTree(812,264,96)}
    <path d="M0 246Q220 232 450 246T900 244V300H0Z" fill="#f4f8fd"/><path d="M0 262Q240 250 470 266T900 260V300H0Z" fill="#dbe6f3"/>${hoof}
    <ellipse cx="450" cy="272" rx="92" ry="9" fill="#6f86a8" opacity=".55"/><g transform="translate(364 118) scale(.54)">${xdParcel()}<g transform="translate(196 176) rotate(9)"><path d="M-44 -52 0 0" stroke="#f3e7c4" stroke-width="3"/><path d="M0 0H92V52H0L-14 26Z" fill="#fff6dc" stroke="#c9b27a" stroke-width="2"/><circle cx="-3" cy="26" r="4" fill="#b71f2b"/><path d="M14 16H78M14 27H70M14 38H54" stroke="#7a6a48" stroke-width="4" stroke-linecap="round"/></g></g>
  </svg>${xdFlakes(34)}</div>`;
}
/* the edict, still wrapped: paper, two ribbons, a tag and the bow to pull */
function xdWrapped(){
  const n=S.nation;
  return `<article class="xd-wrap" id="xd-wrap"><div class="xd-half l" aria-hidden="true"></div><div class="xd-half r" aria-hidden="true"></div><span class="xd-rib v" aria-hidden="true"></span><span class="xd-rib h" aria-hidden="true"></span>${xdGarland()}
    <div class="xd-tag"><p>To ${esc(n.name)}</p><p><b>Do not open until the 25th.</b></p></div>
    <button type="button" class="xd-bow" data-act="xd-pull" aria-label="An edict has arrived, gift-wrapped. Pull the bow to open it."><svg viewBox="40 14 240 130" aria-hidden="true">${XD_DEFS}<g class="xdp-bow">${xdParcel().split('<g class="xdp-bow">')[1].replace(/<\/g><\/g>\s*$/,'')}</g></svg><span class="xd-pull">Pull the bow</span></button></article>`;
}
function xdDress(h){
  if(!XD.pulled)return h.replace(/<article class="paper edict">[\s\S]*<\/article>/,()=>xdWrapped());
  /* on a player's first edicts the speeches are folded behind Read more (js/1220-first-steps.js): not here, the joke comes last */
  return h.replace(/<span class="ntr-rest" hidden>/g,'<span>').replace(/<button [^>]*data-act="ntr-more"[^>]*>[^<]*<\/button>/g,'')
    .replace('<article class="paper edict">',()=>'<article class="paper edict xd">'+xdGarland()+xdScene())
    .replace(/<div class="issue-foot">[\s\S]*?<\/div>/,()=>'<div class="issue-foot xd-foot"><span class="hint">Every answer opens the parcel. It cannot be vetoed: it would not fit back through the door.</span></div>');
}
issueView=(f=>function(v){const h=f.apply(this,arguments);return S.openIssue===XD_ID&&!S.result?xdDress(h):h;})(issueView);
const xdStill=()=>{let s=axNoFlash()||axCalm();try{s=s||matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}return s;};
function xdPull(){
  if(XD.pulled)return;const w=document.getElementById('xd-wrap');XD.pulled=true;
  const open=()=>{render();const a=document.querySelector('.paper.edict.xd .h1');if(a){a.setAttribute('tabindex','-1');try{a.focus({preventScroll:true});}catch(e){}}};
  if(!w||xdStill()){open();return;}
  w.classList.add('pulled');setTimeout(open,900);
}

/* ── the present ── */
const xdOpt=()=>{const n=S.nation,x=n&&n.xd;return x?XD_ISSUES[0].o[x.k-1]:null;};
function xdPacks(){const c=shopCat();return c?SHOP_PRODUCTS.filter(xdPackOk):[];}
/* a pack the present covers and the nation does not own yet: the server's own rule (shop-core.js, xgiftPacks). xdNot: packs that
   came out while the present was still being unwrapped (the catalogue's xmasGift.not) */
const xdNot=()=>{const c=shopCat(),g=c&&c.xmasGift;return g&&g.not||[];};
function xdPackOk(p){const P=shopCatP(p);return !!P&&!xdNot().includes(p)&&P.kind==='once'&&!P.giftOnly&&!P.choose&&p!=='founder'&&shopWin(p)&&!shopOwns(p)&&!shopIncl(p);}
/* the present is there to choose: the edict answered, nothing chosen yet, and the server still taking a choice */
function xdOpenGift(){
  const n=S.nation,d=SHOP.doc,c=shopCat(),g=c&&c.xmasGift,t=xdTest()?xdNow():shopNow();
  return !!(n&&n.xd&&xdHere()&&d&&!SHOP.cached&&!d.xg&&!XD.done&&g&&t<Date.parse(g.until)&&xdPacks().length);
}
const xdStat=(k,p)=>{try{window.edictumStat&&window.edictumStat(k,p?{product:SHOP_PRODUCTS.indexOf(p)}:{});}catch(e){}};
function xdClose(){const o=document.getElementById('xdp');if(o)o.remove();}
function xdShow(){
  if(document.getElementById('xdp'))return;const n=S.nation,o=xdOpt();if(!n||!o)return;
  /* the Shop's status (its catalogue and prices) for the reveal and the page after it */
  try{if(!SHOP.cfg)shopStatus();}catch(e){}
  try{lzLoad('ppcore').then(xdArt,()=>{});}catch(e){}
  const el=document.createElement('div');el.id='xdp';el.className='m50-bg xdp-bg';
  el.innerHTML=`<div class="xdp-stars" aria-hidden="true"></div>${xdFlakes(70)}<div class="xdp-hill" aria-hidden="true"></div>
  <div class="xdp" role="dialog" aria-modal="true" aria-labelledby="xdp-h" aria-describedby="xdp-d">
    <div class="xdp-before"><p class="xdp-fx" id="xdp-d">${esc(cap1(fill(o.fx,n)))}.</p><h2 class="xdp-t" id="xdp-h">And there is one box left.</h2></div>
    <div class="xdp-stage"><span class="xdp-rays" aria-hidden="true"></span><button type="button" class="xdp-box" id="xdp-box" aria-label="A Christmas present for ${esc(n.name)}. Click to open it."><svg viewBox="0 0 320 310" aria-hidden="true">${XD_DEFS}${xdParcel()}</svg></button></div>
    <p class="xdp-tap" id="xdp-tap">Click the present to open it</p>
    <div class="xdp-got" id="xdp-got" aria-live="polite"></div></div>
    <button type="button" class="linkish small xdp-later" id="xdp-later">Later</button>`;
  document.body.appendChild(el);const b=document.getElementById('xdp-box');if(b)b.focus();
  xdStat('xmas_present_shown');
}
/* a pack as a Par Pari card: dealt face down, then turned to the pack's own card back (its pb- piece; js/2026-12-22-pack-pieces.js,
   drawn by game/lazy/ppcore.js, asked for when the present appears: until it is here the card shows the pack's colour) */
const xdBackOf=p=>{const id=(SHOP_IDS[p]||[]).find(k=>UNLOCKS[k]&&UNLOCKS[k].k==='ppback');return id?id.slice(3):'';};
const xdCard=(p,i,a)=>`<span class="xdp-card" style="--i:${i-(a.length-1)/2};--n:${i};--bg:${esc(shpPk(p).bg)}"><span class="xdp-turn"><span class="xdp-down"></span><span class="xdp-up"><span class="xdp-art" data-w="${esc(xdBackOf(p))}"></span><span class="xdp-foil"></span><b>${esc(shopCatP(p).name.replace(/ Pack$/,''))}</b></span></span></span>`;
function xdArt(){for(const e of document.querySelectorAll('.xdp-art[data-w]')){const s=e.dataset.w&&pkBackSvg(e.dataset.w);if(s){e.innerHTML=s;e.removeAttribute('data-w');}}}
function xdGotHTML(){
  const n=S.nation,ps=xdPacks(),known=!!(shopCat()&&SHOP.doc&&!SHOP.cached),all=known&&!ps.length;
  if(all)return `<p class="eyebrow">Merry Christmas from the Edictum team</p><h2 class="xdp-big">You already own every pack it could hold</h2><p>So this box is full of ribbon and gratitude. Thank you for backing Edictum.</p><div class="row xdp-row"><button type="button" class="btn xdp-go" id="xdp-ok">Merry Christmas</button></div>`;
  const cards=ps.slice(-5).map(xdCard).join('');
  return `${cards?`<div class="xdp-cards" aria-hidden="true">${cards}</div>`:''}<p class="eyebrow">Merry Christmas from the Edictum team</p><h2 class="xdp-big">Choose a free pack from the Shop</h2>
    <p>One pack of your choice, for ${esc(n.name)} to keep.${known?` ${ps.length===1?'One is':cap1(ps.length>10?String(ps.length):shopNumW(ps.length))+' are'} waiting for you, until 7 January.`:' You can choose until 7 January.'}</p>
    <div class="row xdp-row"><button type="button" class="btn xdp-go" id="xdp-go">Choose my free pack</button></div><p class="xdp-small">Any pack on sale. The Founder’s Package, the Signature Set and the Chancery Club are not packs, so they stay in the Shop.${xdNot().map(p=>shopCatP(p)).filter(Boolean).map(P=>` The ${esc(P.name)} is new and not part of the present.`).join('')}</p>`;
}
function xdOpenBox(){
  const el=document.getElementById('xdp'),n=S.nation;if(!el||el.classList.contains('open')||!n||!n.xd)return;
  el.classList.add('open');const b=document.getElementById('xdp-box');if(b)b.disabled=true;
  if(!n.xd.o){const m=clone(n);m.xd=Object.assign({},m.xd,{o:Date.now()});commit(m);try{saveSoon();}catch(e){}}
  xdStat('xmas_present_open');
  if(!xdStill()&&b){const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height*.4,pal=['#fbe49a','#e2b13c','#e5484d','#46a758','#ffffff','#7cc4ff'];
    for(let i=0;i<70;i++){const c=document.createElement('i');c.className='m50-cf xdp-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*700-350)}px;--y:${Math.round(-120-Math.random()*380)}px;--r:${Math.round(Math.random()*900)}deg;background:${pal[i%6]}`;el.appendChild(c);}
    setTimeout(()=>{for(const c of el.querySelectorAll('.xdp-cf'))c.remove();},2400);}
  setTimeout(()=>{const g=document.getElementById('xdp-got');if(!g)return;g.innerHTML=xdGotHTML();xdArt();el.classList.add('got');const l=document.getElementById('xdp-later');if(l&&document.getElementById('xdp-ok'))l.hidden=true;
    const go=document.getElementById('xdp-go')||document.getElementById('xdp-ok');if(go)go.focus({preventScroll:true});},xdStill()?0:850);
}
answer=(f=>function(id){
  const had=!!(S.nation&&S.nation.xd),r=f.apply(this,arguments);
  if(id===XD_ID&&!had&&S.nation&&S.nation.xd){try{saveSoon();}catch(e){}XD.hold=true;setTimeout(()=>{XD.hold=false;if(S.result&&S.result.id===XD_ID)xdShow();},1300);}
  return r;
})(answer);
resultView=(f=>function(){
  const h=f.apply(this,arguments);if(!(S.result&&S.result.id===XD_ID&&S.nation&&S.nation.xd))return h;
  const w=h.replace('<article class="paper result edict">',()=>'<article class="paper result edict xd">'+xdGarland());
  return S.nation.xd.o&&!xdOpenGift()?w:w.replace('<div class="row">',()=>`<div class="row"><button type="button" class="btn xd-open" data-act="${S.nation.xd.o?'xd-shop':'xd-show'}">${S.nation.xd.o?'Choose my free pack':'Open the present'}</button>`).replace('<button class="btn" data-act="open"','<button class="btn ghost" data-act="open"');
})(resultView);

/* ── in the Shop: a banner, and "Take it free" on every pack the present covers ── */
function xdShop(){xdClose();SHOP.tab='packs';SHOP.at='all';SHOP.dr='';go('shop');window.scrollTo(0,0);}
const XD_ICON=()=>`<svg class="xd-bi" viewBox="20 0 280 300" aria-hidden="true">${XD_DEFS}${xdParcel()}</svg>`;
fgfBanner=(f=>function(){const h=f.apply(this,arguments);if(!xdOpenGift())return h;
  return `<section class="xd-banner" aria-labelledby="xd-bn-h">${xdFlakes(14)}${XD_ICON()}<div><p class="eyebrow">Your Christmas present · until 7 January</p><h2 class="h2" id="xd-bn-h">Choose one pack, free</h2><p>Look through the packs below and press <b>Take it free</b> on the one you want. It is yours to keep.</p></div></section>`+h;})(fgfBanner);
const xdTakeBtn=p=>`<button type="button" class="btn xd-take" data-act="xd-take" data-p="${p}" aria-label="Take the ${esc(shopCatP(p).name)} free, as your Christmas present">Take it free</button>`;
shpCard=(f=>function(c){const h=f.apply(this,arguments);return c&&!c.gift&&!c.own&&xdOpenGift()&&xdPackOk(c.p)?h.replace('</article>',()=>`<div class="xd-cf">${xdTakeBtn(c.p)}</div></article>`):h;})(shpCard);
shopCta=(f=>function(p){const h=f.apply(this,arguments);return xdOpenGift()&&xdPackOk(p)?xdTakeBtn(p)+h:h;})(shopCta);
issuesView=(f=>function(){const h=f.apply(this,arguments);if(!xdOpenGift()||!S.nation.xd.o)return h;
  return h.replace('</header>',()=>`</header><div class="notice xd-note" role="note"><p><b>Your Christmas present is still waiting.</b> Choose one pack from the Shop, free, until 7 January.</p><div class="row"><button type="button" class="btn sm" data-act="xd-shop">Choose my free pack</button></div></div>`);})(issuesView);
function xdAsk(p){
  if(!xdOpenGift()||!xdPackOk(p)||document.getElementById('xdt'))return;XD.p=p;const guest=!shopLinked(),nm=shopCatP(p).name,k=shopPieces(p);
  const el=document.createElement('div');el.id='xdt';el.className='fgf-bg xdt-bg';
  el.innerHTML=`<form class="fgf gml xdt" novalidate role="dialog" aria-modal="true" aria-labelledby="xdt-h" aria-describedby="xdt-d">${XD_ICON()}<p class="eyebrow">Your Christmas present</p>
    <h2 class="h2" id="xdt-h">Take the ${esc(nm)}?</h2><p id="xdt-d">All ${k} pieces of it, free and yours to keep. You get one free pack, so this choice is final.</p>
    ${guest?`${gmlField('xdt-m')}<p class="hint">You are playing as a guest, so we need an address to find your pack again if this guest nation is ever lost. The game sends nothing to it. <a href="/privacy#purchases" target="_blank" rel="noopener">Privacy</a>.</p>`:''}
    <p class="err" id="xdt-err" role="alert" hidden></p>
    <div class="row fgf-row"><button type="submit" class="btn" id="xdt-ok">Yes, this one</button><button type="button" class="btn ghost" id="xdt-no">Keep looking</button></div></form>`;
  document.body.appendChild(el);
  el.querySelector('form').addEventListener('submit',e=>{e.preventDefault();xdTake();});
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();xdtClose();}});
  const f=document.getElementById(guest?'xdt-m':'xdt-ok');if(f)f.focus();
}
function xdtClose(){const el=document.getElementById('xdt');if(!el||XD.busy)return;el.remove();quietRender();}
async function xdTake(){
  const p=XD.p,ok=document.getElementById('xdt-ok'),er=document.getElementById('xdt-err');if(!p||XD.busy||XD.done)return;
  let mail='';if(!shopLinked()){mail=gmlRead('xdt-m');if(!mail)return;}
  XD.busy=true;if(er)er.hidden=true;if(ok){ok.disabled=true;ok.textContent='Unwrapping…';}
  try{await shopReq({step:'xgift',p,...(mail?{email:mail}:{})});XD.done=p;xdStat('xmas_gift_claim',p);SHOP.gr[p]=Date.now();XD.busy=false;xdGranted(p);}
  catch(e){XD.busy=false;const c=e&&e.code;if(er){er.textContent=(c==='shop_unavailable'||c==='unavailable'?'The server could not be reached. Try again in a moment.':String(e&&e.message||'Something went wrong. Try again.').replace(/ ?Nothing was charged\.?/,''));er.hidden=false;}if(ok){ok.disabled=false;ok.textContent='Yes, this one';}}
}
function xdGranted(p){
  const box=document.querySelector('#xdt .fgf');if(!box)return;
  box.innerHTML=`${XD_ICON()}<p class="eyebrow">Merry Christmas</p><h2 class="h2" id="xdt-h">The ${esc(shopCatP(p).name)} is yours</h2><p id="xdt-d">Every piece of it is in Customise now. From all of us at Edictum: a peaceful Christmas, and a prosperous reign.</p>
    <div class="row fgf-row"><button type="button" class="btn" id="xdt-cz">Open Customise</button><button type="button" class="btn ghost" id="xdt-no">Close</button></div>`;
  if(!xdStill())for(let i=0;i<30;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`--x:${Math.round(Math.random()*340-170)}px;--y:${Math.round(-80-Math.random()*170)}px;--r:${Math.round(Math.random()*720)}deg;background:${['#e2b13c','#e5484d','#46a758','#fff','#3e8ed0'][i%5]}`;box.appendChild(c);}
  const g=document.getElementById('xdt-cz');if(g)g.focus();
}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-act^="xd-"],#xdp-box,#xdp-go,#xdp-ok,#xdp-later,#xdt-no,#xdt-cz');if(!t)return;const a=t.dataset.act||t.id;
  if(a==='xd-pull')xdPull();
  else if(a==='xd-show')xdShow();
  else if(a==='xd-shop'||a==='xdp-go')xdShop();
  else if(a==='xd-take')xdAsk(t.dataset.p);
  else if(a==='xdp-box')xdOpenBox();
  else if(a==='xdp-ok'){xdClose();quietRender();}
  else if(a==='xdp-later'){XD.later=true;xdClose();quietRender();}
  else if(a==='xdt-no')xdtClose();
  else if(a==='xdt-cz'){SHOP.dr='';xdtClose();go('customise');}
});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(document.getElementById('xdp')){XD.later=true;xdClose();quietRender();}});

/* ── by itself: the edict at the first visit of the day (and every visit until it is answered), the present while it is shut ── */
function xdBusy(){
  if(document.querySelector('.m50-bg,.fgf-bg,[aria-modal="true"],dialog[open]')||SHOP.open||SHOP.wait||S.moving)return true;
  const a=document.activeElement;return !!(a&&(a.tagName==='TEXTAREA'||a.isContentEditable||a.tagName==='INPUT'&&!/^(button|checkbox|radio|range)$/.test(a.type)));
}
setInterval(()=>{try{const n=S.nation;
  if(!n||n.npc||!xdHere()||document.hidden||admHere()||tabPassive||regBlocked()||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length)||!xdDay(xdNow())||xdBusy())return;
  if(!n.xd){if(XD.went||!xdWants(n)||!xdOn(syncInbox(n,Date.now())))return;XD.went=true;go('issues');S.openIssue=XD_ID;S.result=null;render();window.scrollTo(0,0);return;}
  if(!n.xd.o&&!XD.later&&!XD.hold)xdShow();}catch(e){}},2000);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.XD=()=>({XD,XD_ID,XD_FROM,XD_UNTIL,XD_ISSUES,xdDay,xdWants,xdOpenGift,xdPacks,xdPackOk,xdShow,xdOpenBox,xdPull,xdAsk,xdTake,xdGotHTML,xdBusy});}catch(e){}
