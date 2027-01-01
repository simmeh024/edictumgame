/* ───────── national identity: the banner as a security-printed document (Round 5, A) ───────── */
/* The banner on Nation and visit pages prints like a banknote: a guilloche in the flag's own inks,
   the motto as microtext on the border, a serial number, and a foil strip carrying the arms that
   catches the light from the pointer or the phone's tilt. One rAF-throttled handler drives every
   foil on screen (the banner, gold and platinum honours, legendary and rare artefacts) through three
   CSS custom properties; it does nothing while none is visible, and never with reduced motion. */
const ID={src:'',px:-1,py:-1,tx:.5,ty:.5,b0:null,fb:0,fg:0,om:0,ot:0,zz:false,raf:0,obs:new Set(),vis:new Set(),io:null,cache:new Map(),ori:false,tiltOK:false,still:false,hv:null,pp:null,mq:null};
const ID_SEL='.id-foil,.ach-card.on.at-g,.ach-card.on.at-p,.ach-mini.on.at-g,.ach-mini.on.at-p,.ach-card.on.at-x,.ach-mini.on.at-x,.ach-card.on.at-o,.ach-mini.on.at-o,.col-case.own.r-l,.col-case.own.r-r,.col-sheet.own.r-l,.col-sheet.own.r-r,.id-bd.id-lit';
try{ID.mq=window.matchMedia('(prefers-reduced-motion: reduce)');}catch(e){}

/* ── inks ── */
function idRGB(c){const h=String(c||'').trim().replace('#','');if(!/^[0-9a-fA-F]{6}$/.test(h))return null;return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}
function idLum(c){const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);}
function idHSL(c){const r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360;}return [h,s,l];}
function idHslRgb(h,s,l){const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return [f(0),f(8),f(4)].map(v=>Math.round(v*255));}
const idCss=(k,a)=>`hsla(${k[0].toFixed(0)},${(k[1]*100).toFixed(0)}%,${(k[2]*100).toFixed(0)}%,${a==null?1:+a.toFixed(3)})`;
/* up to three inks from the flag: hue kept, white, black and greys left out, lightness moved until each reads on the sheet */
function idInks(cols,sheet,fb){
  const dark=idLum(sheet)<.2,Ls=idLum(sheet),out=[],con=c=>{const L=idLum(c);return (Math.max(L,Ls)+.05)/(Math.min(L,Ls)+.05);};
  const fit=(h,s,l)=>{s=Math.min(s,dark?.72:.74);if(dark){l=Math.max(l,.6);while(l<.9&&con(idHslRgb(h,s,l))<5)l+=.02;}else{l=Math.min(l,.44);while(l>.14&&con(idHslRgb(h,s,l))<4.2)l-=.02;}return [h,s,l];};
  const near=h=>out.some(o=>Math.min(Math.abs(o[0]-h),360-Math.abs(o[0]-h))<26);
  for(const c of cols){const rgb=idRGB(c);if(!rgb)continue;const [h,s,l]=idHSL(rgb);if(s<.16||l>.93||l<.07||near(h))continue;out.push(fit(h,s,l));if(out.length>=3)break;}
  for(const c of fb){if(out.length>=2)break;const rgb=idRGB(c);if(!rgb)continue;const [h,s,l]=idHSL(rgb);if(out.length&&near(h)&&s>.1)continue;out.push(fit(h,Math.max(s,.05),l));}
  if(!out.length)out.push(fit(168,.4,.4));
  while(out.length<3)out.push(out[out.length===1?0:1]);
  return out;
}
function idRoot(){const rs=getComputedStyle(document.documentElement),v=k=>rs.getPropertyValue(k).trim();const sheet=idRGB(v('--sheet'))||[248,251,249];return {v,sheet,dark:idLum(sheet)<.2};}
function idFlagCols(n){const f=(n&&n.flag)||{};return [...(Array.isArray(f.c)?f.c:[]),f.e&&f.e!=='none'?f.ec:''].map(c=>safeColor(c,'')).filter(Boolean);}

/* ── the serial number: from the nation's seed and founding date ── */
function idSerial(n){
  const L='ABCDEFGHJKLMNPRSTUVWXYZ',k=String((n&&n.seed)||'')+'|'+((n&&n.founded)||0)+'|'+((n&&n.name)||''),h=hash(k+':serial'),h2=hash(k+':digits');
  const d=String(h2%1e8).padStart(8,'0'),sum=[...d].reduce((s,c,i)=>s+(+c)*(i%2?3:7),0);
  return L[h%23]+L[Math.floor(h/23)%23]+' '+d.slice(0,4)+' '+d.slice(4)+' '+L[(sum+h)%23];
}
function idYear(n){return n&&n.founded>0?new Date(n.founded).getFullYear():0;}
function idSeries(n){const y=idYear(n);return y?'Series '+y:'Old series';}
function idSeed(n){return hash(String((n&&n.seed)||'')+'|'+((n&&n.name)||'x'))%999983;}
function idStillNow(){let r=document.documentElement.getAttribute('data-motion')==='reduce';try{if(!r&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)r=true;}catch(e){}return ID.still=r;}

/* ── the banner's pieces ── */
function idFlag(html){return String(html).replace(/<div class="(czf |flag-frame)/,'<div data-vt="hero-flag" class="$1');}
function idPattern(n){
  const p=cz(n).p,cv=m=>`<canvas class="guill id-guill" data-id="${m}" data-seed="${idSeed(n)}" data-fc="${idFlagCols(n).join(' ')}" aria-hidden="true"></canvas>`;
  return (p==='p-guilloche'?cv('g'):p==='p-plain'?'':cv('f')+czPatSVG(p,hash(n.name||'x')%9973))+idPrint(n,p!=='p-plain');
}
/* ── the border round the card: the rank's own, or an earlier one chosen in Customise (never a higher one) ── */
function idBdIndex(n){
  if(!n||typeof n!=='object'||n.npc)return 0;
  const rk=Math.min(ID_BD.length-1,achRankOf(n).i),c=cz(n).bd,i=c?ID_BD.findIndex(b=>b[0]===c):-1;
  return i>=0?Math.min(i,rk):rk;
}
const idBdLook=i=>(ID_BD[i]||ID_BD[0])[2].split(' ')[0];
/* the mark beside a name in the chat and on the Community Board, in the colours of its rank's border (css/0120, .rgc-rk).
   From RK_SHINE up it is a cut stone on a turning star, with a light that runs across it and a sparkle (.rk-sh): the
   owner asked for moving, shining icons for the ranks at the top, and for them to start at The Last Word (1 January
   2027). To let more or fewer ranks shine, start at another border. It is drawn, not a GIF: sharp at any size, and still for a player who asked for less motion. */
const RK_SHINE=ID_BD.findIndex(b=>b[0]==='b-lastword');
function rkMark(i,nm,cls){
  i=Math.min(ID_BD.length-1,i);if(!(i>0))return '';const t=esc('Rank: '+nm),sh=i>=RK_SHINE;
  return `<i class="rgc-rk${cls?' '+cls:''}${sh?' rk-sh':''} id-rk-${idBdLook(i)}" role="img" aria-label="${t}" title="${t}">${sh?'<b></b>':''}</i>`;
}
function idBdCls(n){const i=idBdIndex(n);return i?' id-rk id-rk-'+idBdLook(i):'';}
/* corner pieces, drawn for the top left corner on a 26-unit square and mirrored into the others */
const ID_BD_ART=(()=>{
  const q=v=>(+v).toFixed(2),bk='<path class="bk" d="M0,0H26V26H0Z"/>',arms='<path class="ln" d="M21,13H26M13,21V26" stroke-width="1"/>';
  const ring=(cx,cy,r,n,rr,cls)=>{let s='';for(let k=0;k<n;k++){const a=k*Math.PI*2/n;s+=`<circle class="${cls}" cx="${q(cx+r*Math.cos(a))}" cy="${q(cy+r*Math.sin(a))}" r="${rr}"/>`;}return s;};
  const star=(cx,cy,n,ro,ri,rot)=>{let d='';for(let k=0;k<n*2;k++){const a=(rot||-90)*Math.PI/180+k*Math.PI/n,r=k%2?ri:ro;d+=(k?'L':'M')+q(cx+r*Math.cos(a))+','+q(cy+r*Math.sin(a));}return d+'Z';};
  const leaves=(x0,y0)=>{let s=`<path class="l3" d="M${x0},${y0}H25M${y0},${x0}V25" stroke-width=".7"/>`;
    [11,14.6,18.2,21.8].forEach((x,k)=>{for(const sd of [-1,1]){const cls=(k+(sd>0?1:0))%2?'k1':'k2';
      s+=`<ellipse class="${cls} s3" rx="3.2" ry="1.25" transform="translate(${q(x+1.3)},${q(y0+sd*1.5)}) rotate(${sd*28})"/><ellipse class="${cls} s3" rx="3.2" ry="1.25" transform="translate(${q(y0+sd*1.5)},${q(x+1.3)}) rotate(${90-sd*28})"/>`;}});
    return s;};
  const fleur='<path class="k3" transform="translate(13,13) rotate(-45) scale(.6)" d="M0,-9C2.6,-6 2.6,-2.5 0,0C-2.6,-2.5 -2.6,-6 0,-9ZM1,0C3,-1.5 4.5,-4.5 7,-4.5C8.8,-4.5 9.4,-2 8,-.6C7.2,.2 5.6,0 5.2,-1C6.6,-1 6.8,-2.6 5.8,-2.6C4,-2.6 3,.5 1.4,1.6ZM-1,0C-3,-1.5 -4.5,-4.5 -7,-4.5C-8.8,-4.5 -9.4,-2 -8,-.6C-7.2,.2 -5.6,0 -5.2,-1C-6.6,-1 -6.8,-2.6 -5.8,-2.6C-4,-2.6 -3,.5 -1.4,1.6ZM-4,1.2H4V3H-4ZM0,3C1.4,4.5 1.6,6.5 0,8.5C-1.6,6.5 -1.4,4.5 0,3Z"/>';
  let spokes='';for(let k=0;k<16;k++){const a=k*Math.PI/8;spokes+=`M${q(13+2.6*Math.cos(a))},${q(13+2.6*Math.sin(a))}L${q(13+6.6*Math.cos(a))},${q(13+6.6*Math.sin(a))}`;}
  let rays='';for(let k=0;k<8;k++){const a=k*Math.PI/4+Math.PI/8;rays+=`M11,11L${q(11+11.5*Math.cos(a))},${q(11+11.5*Math.sin(a))}`;}
  const setting='<circle class="k2 s3" cx="11" cy="11" r="6.3"/>'+ring(11,11,5.4,8,.75,'k1');
  const svg=b=>`<svg viewBox="0 0 26 26">${bk}${b}</svg>`;
  return {
    br:svg('<path class="ln" d="M7,7H23M7,7V23" stroke-width="1.6"/><path class="ln" d="M10.5,10.5H17M10.5,10.5V17" stroke-width=".8"/><circle class="k2" cx="7" cy="7" r="2"/>'),
    ros:svg(arms+'<circle class="k3" cx="13" cy="13" r="7.6"/>'+ring(13,13,4.3,8,2.2,'k1')+'<circle class="k2" cx="13" cy="13" r="2.3"/>'),
    gui:svg(arms+'<circle class="k2 s3" cx="13" cy="13" r="8"/><g class="l3" stroke-width=".5"><circle cx="13" cy="13" r="6.6"/><circle cx="13" cy="13" r="4.6"/><circle cx="13" cy="13" r="2.6"/><path d="'+spokes+'"/></g><circle class="k1" cx="13" cy="13" r="1.4"/>'),
    fleur:svg('<rect class="k2" x="4.5" y="4.5" width="17" height="17" rx="1"/><rect class="l3" x="6.8" y="6.8" width="12.4" height="12.4" stroke-width=".6"/>'+fleur),
    laurel:svg(leaves(8,8)+'<circle class="k2 s3" cx="8" cy="8" r="3.6"/><circle class="k1" cx="7.1" cy="7.1" r="1.2"/>'),
    gem:svg(leaves(11,11)+setting)+'<s class="id-bd-gm"></s>',
    star:svg(`<path class="k1 s3" d="${star(12,12,8,9.6,3.4)}"/><circle class="k2" cx="12" cy="12" r="2.1"/><circle class="k1" cx="21.5" cy="7" r=".9"/><circle class="k1" cx="7" cy="21.5" r=".9"/><circle class="k1" cx="22.5" cy="20" r=".6"/>`),
    cstar:svg(`<circle class="k3" cx="12" cy="12" r="8.6"/><circle class="ln" cx="12" cy="12" r="7.4" stroke-width=".7"/><path class="k1" d="${star(12,12,5,5.6,2.3)}"/><path class="k1" d="${star(21.5,6.5,4,2.2,.7)}${star(6.5,21.5,4,2.2,.7)}"/>`),
    opal:svg(setting+'<circle class="k1" cx="20" cy="6.2" r="1.3"/><circle class="k1" cx="6.2" cy="20" r="1.3"/><circle class="k1" cx="23.6" cy="6.2" r=".9"/><circle class="k1" cx="6.2" cy="23.6" r=".9"/>')+'<s class="id-bd-gm"></s>',
    prism:svg(`<path class="ln" d="${rays}" stroke-width=".8"/>`+leaves(11,11)+setting)+'<s class="id-bd-gm"></s>',
    rivet:svg('<path class="k2 s3" d="M3,3H22V9H9V22H3Z"/>'+[[6,6],[12.5,6],[19,6],[6,12.5],[6,19]].map(([x,y])=>`<circle class="k1 s3" cx="${x}" cy="${y}" r="1.5"/>`).join('')),
    pearl:svg('<circle class="k2 s3" cx="11" cy="11" r="5.4"/><circle class="k1 s3" cx="11" cy="11" r="3.6"/><circle class="k1 s3" cx="19.2" cy="7" r="1.9"/><circle class="k1 s3" cx="7" cy="19.2" r="1.9"/><circle class="k1 s3" cx="24" cy="7" r="1.2"/><circle class="k1 s3" cx="7" cy="24" r="1.2"/><circle cx="10" cy="10" r="1.1" fill="#fff"/>'),
    bi:svg('<path class="ln" d="M20.5,12H26M12,20.5V26" stroke-width="1"/><circle class="k2 s3" cx="12" cy="12" r="8.4"/><circle class="l1" cx="12" cy="12" r="6.3" stroke-width=".6"/>'+ring(12,12,4.7,10,.6,'k1')+'<circle class="bk s3" cx="12" cy="12" r="2.8"/>'),
    lap:svg(`<rect class="k3" x="3.5" y="3.5" width="17" height="17" rx="1.5"/><rect class="ln" x="5.2" y="5.2" width="13.6" height="13.6" rx="1" stroke-width=".8"/><path class="k2" d="${star(12,12,8,6.4,2.4)}"/><circle class="k1" cx="12" cy="12" r="1.3"/>`),
    sun:svg(`<path class="k2" d="${star(11,11,12,10.5,4.6,-90)}"/><circle class="k3" cx="11" cy="11" r="4.4" stroke="var(--bd-2)" stroke-width=".9"/><circle class="k1" cx="11" cy="11" r="1.6"/>`),
    crystal:svg('<path class="k2 s3" d="M11,1.8L20.2,11L11,20.2L1.8,11Z"/><path class="l1" d="M11,1.8V20.2M1.8,11H20.2M11,6.4L15.6,11L11,15.6L6.4,11Z" stroke-width=".5"/><path class="k1" d="M11,1.8L15.6,11L11,6.4L6.4,11Z" fill-opacity=".55"/><circle class="k1" cx="21.5" cy="6.5" r=".8"/><circle class="k1" cx="6.5" cy="21.5" r=".8"/>'),
    planet:svg(`<ellipse class="l1" cx="11" cy="11" rx="9.4" ry="2.9" transform="rotate(-28 11 11)" stroke-width="1.1"/><circle class="k2 s3" cx="11" cy="11" r="5.4"/><circle class="k1" cx="9.3" cy="9.2" r="1.4" fill-opacity=".7"/><path class="l1" d="M2.7,15.4A9.4,2.9 -28 0 0 19.3,6.6" stroke-width="1.1"/><path class="k1" d="${star(21.5,6,4,2.3,.7)}${star(6,21.5,4,2.3,.7)}"/>`)
  };
})();
const ID_CROWN='<svg class="id-bd-cr" viewBox="0 0 12 9" aria-hidden="true"><path d="M1,8.4L.3,2.2L3.4,4.6L6,.4L8.6,4.6L11.7,2.2L11,8.4Z" fill="currentColor"/></svg>';
/* i: the border's place in ID_BD; plate: the words on the nameplate; lit: catches the same light as the foil */
function idBdHTML(i,plate,lit){
  const b=ID_BD[i]||ID_BD[0],look=b[2],cor=b[3],pl=b[4];if(look==='plain')return '';
  const c=cor?[1,2,3,4].map(k=>`<b class="id-bd-c id-bd-c${k}">${ID_BD_ART[cor]}</b>`).join(''):'';
  return `<div class="id-bd ${look.split(' ').map(k=>'id-bd-'+k).join(' ')}${lit?' id-lit':''}" aria-hidden="true">${c}<i class="id-bd-r"></i>${pl&&plate?`<span class="id-bd-pl">${pl===2?ID_CROWN:''}<span>${esc(plate)}</span></span>`:''}</div>`;
}
function idBorder(n){const i=idBdIndex(n);return i?idBdHTML(i,achRankOf(n).name,i>=ID_BD_LIT):'';}
/* a small picture of a border on a blank card, for the ranks list and Customise; inner: what sits on the card */
function idBdSwatch(i,inner,cls){
  const b=ID_BD[i]||ID_BD[0];
  return `<span class="id-bdsw${cls?' '+cls:''}" aria-hidden="true"><span class="id-bdsw-c${i?' id-rk id-rk-'+idBdLook(i):''}">${inner||''}${idBdHTML(i,ACH_RANKS[i]?ACH_RANKS[i][1]:'',false)}</span></span>`;
}
/* what sits on the little card: the nation's flag and three lines standing for its name and motto */
function idBdCardInner(n){return `<span class="id-bdsw-f">${flagSVG((n&&n.flag)||{},'')}</span><span class="id-bdsw-l" style="top:52px;width:80px"></span><span class="id-bdsw-l" style="top:68px;width:58px"></span><span class="id-bdsw-l" style="top:84px;width:70px"></span>`;}
/* ───────── a border seen larger ─────────
   The ranks list shows each rank's card border about the size of a stamp. Selecting one opens it at twice the size, on
   a card with the viewer's own flag, with the rank it belongs to and how far away that is; the buttons (and the arrow
   keys) step to the border before and after. The dialog sits outside the page (#bdz-root), so a redraw leaves it open. */
let bdzOpen=-1,bdzBack=null;
function bdzHTML(i){
  const b=ID_BD[i],R=ACH_RANKS[i],n=S.nation,mine=n&&n.name&&!n.npc&&!OBS?n:null,last=ID_BD.length-1,rk=mine?achRankOf(mine).i:-1,worn=mine?idBdIndex(mine):-1;
  const st=!mine?'':i>rk?`${fmt0(Math.max(0,R[0]-achPoints(mine)))} prestige to go.`:worn===i?'Your card wears it now.':i?'Yours to wear: choose it under Customise.':'';
  return `<div class="bdz-modal" role="dialog" aria-modal="true" aria-labelledby="bdz-h"><button type="button" class="bdz-scrim" data-act="bdz-close" aria-label="Close" tabindex="-1"></button>
    <div class="bdz-sheet"><button type="button" class="bdz-x linkish small" data-act="bdz-close" id="bdz-x">Close</button>
    <p class="eyebrow">Card border · rank ${i+1} of ${ID_BD.length}</p><h2 class="bdz-h" id="bdz-h">${esc(b[1])}</h2>
    <p class="bdz-sum">${i?`The border of <b>${esc(R[1])}</b>, at ${fmt0(R[0])} prestige.`:`The card of a nation that is still <b>${esc(R[1])}</b>.`}${st?` <span id="bdz-st">${esc(st)}</span>`:''}</p>
    <div class="bdz-stage">${idBdSwatch(i,idBdCardInner(mine),'bdz-sw')}</div>
    ${i>=RK_SHINE?`<p class="bdz-mk">${rkMark(i,R[1])}<span>This mark shines beside the nation’s name in the chat.</span></p>`:''}
    <div class="bdz-nav"><button type="button" class="btn ghost small" data-act="bdz-go" data-d="-1"${i<=0?' disabled':''}>← ${i>0?esc(ACH_RANKS[i-1][1]):'First rank'}</button>
      <button type="button" class="btn ghost small" data-act="bdz-go" data-d="1"${i>=last?' disabled':''}>${i<last?esc(ACH_RANKS[i+1][1]):'Top rank'} →</button></div>
    ${mine&&i&&i<=rk&&worn!==i?`<p class="bdz-cz"><button type="button" class="linkish small" data-act="go" data-v="customise">Open Customise →</button></p>`:''}</div></div>`;
}
function bdzShow(i,keep){
  if(!(i>=0&&i<ID_BD.length))return;let el=document.getElementById('bdz-root');
  if(!el){el=document.createElement('div');el.id='bdz-root';document.body.appendChild(el);}
  bdzOpen=i;el.innerHTML=bdzHTML(i);const f=(keep&&el.querySelector(`[data-act="bdz-go"][data-d="${keep}"]:not([disabled])`))||document.getElementById('bdz-x');if(f)f.focus();
}
/* closing puts the focus back on the swatch of the border last shown (the list may have been redrawn meanwhile) */
function bdzHide(){
  const el=document.getElementById('bdz-root'),i=bdzOpen;if(el)el.innerHTML='';bdzOpen=-1;
  /* opened from beside the next rank (not the list), the focus goes back there; a row the list hides (hr-win) is shown first */
  const back=bdzBack&&bdzBack.isConnected&&!bdzBack.closest('.ach-ladder')?bdzBack:null;
  const b=back||document.querySelector(`.ach-ladder [data-act="bd-zoom"][data-i="${i}"]`)||bdzBack;bdzBack=null;
  if(b&&!back&&b.closest('li.hr-far')&&b.closest('ol.hr-win'))hrLadderAll(b.closest('.ach-ladder'),true);
  if(b&&b.isConnected)try{b.focus();}catch(e){}
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='bd-zoom'){bdzBack=el;bdzShow(+el.dataset.i);return;}
  if(a==='bdz-close'){bdzHide();return;}
  if(a==='bdz-go'){bdzShow(bdzOpen+ +el.dataset.d,el.dataset.d);return;}
  if(bdzOpen>=0&&el.closest('#bdz-root'))bdzHide();
});
document.addEventListener('keydown',e=>{
  if(bdzOpen<0)return;
  if(e.key==='Escape'){e.preventDefault();bdzHide();}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const d=e.key==='ArrowLeft'?-1:1;bdzShow(bdzOpen+d,String(d));}
});
/* the Census page's Hall of Honours: the region's player nations by prestige, each in the border it wears */
function idHonoursCensus(all){
  const pl=all.filter(x=>!x.npc).map(x=>{const p=achPoints(x.n);return {x,p,r:achRankOf(x.n,p),i:idBdIndex(x.n)};}).sort((a,b)=>b.p-a.p||(a.x.n.name<b.x.n.name?-1:a.x.n.name>b.x.n.name?1:0));
  if(!pl.length)return '';
  const k=pl.findIndex(q=>q.x.me),me=k>=0?pl[k]:null,ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
  return `<section class="section id-hon" aria-labelledby="id-hon-h"><div class="id-hon-top"><div><p class="eyebrow">Honours</p><h2 class="h2" id="id-hon-h">Hall of Honours</h2></div>
    <p class="hint">The player nations of ${esc(REGION)} by prestige, each in the border its rank has earned.${me?` ${esc(me.x.n.name)} is ${ord(k+1)} of ${pl.length}, with the rank of ${esc(me.r.name)}.`:''} Computer nations do not keep a register.</p></div>
    <ol class="id-hon-l">${pl.map((q,j)=>`<li class="id-hon-r${q.x.me?' me':''}"><span class="br-r">${j+1}</span>${idBdSwatch(q.i,idBdCardInner(q.x.n),'id-hon-sw')}<span class="id-hon-n">${nationLink(q.x.id,q.x.n.name,q.x.me)}<span class="id-hon-k">${esc(q.r.name)}</span></span><span class="br-v">${fmt0(q.p)}</span></li>`).join('')}</ol>
    <p class="id-hon-f"><button class="linkish" data-act="go" data-v="achievements">Every rank and its border, on the Achievements page</button></p></section>`;
}
function idPrint(n,cv){
  const m=(czText(n.motto||'',80)||fullName(n)).toUpperCase(),u=m+' · ';let s='';while(s.length<640)s+=u;s=esc(s);
  const ser=idSerial(n);
  return `<div class="id-mt" aria-hidden="true"><span class="id-mt-t">${s}</span><span class="id-mt-r">${s}</span><span class="id-mt-b">${s}</span><span class="id-mt-l">${s}</span>${cv?'':'<i></i><i></i><i></i><i></i>'}</div><p class="id-ser"><span class="cz-sr">Serial number </span>${ser}</p><p class="id-ser2" aria-hidden="true">${esc(idSeries(n))} · ${ser.replace(/ /g,'')}</p>${idFoil(n)}`;
}
function idSealSVG(n,o){
  o=o||{};const id='ids'+(++czSeq),f=(n&&n.flag)||{},e=EMBLEMS[f.e]&&f.e!=='none'?f.e:'';
  const ring=(fullName(n)+' · '+idSeries(n)+' · ').toUpperCase(),fs=Math.max(4.2,Math.min(7.2,226/(ring.length*.64))).toFixed(2);
  let tk='';for(let i=0;i<48;i++){const a=i*Math.PI/24,r0=i%4?29.2:28.2;tk+=`M${(50+r0*Math.cos(a)).toFixed(2)},${(50+r0*Math.sin(a)).toFixed(2)}L${(50+30.6*Math.cos(a)).toFixed(2)},${(50+30.6*Math.sin(a)).toFixed(2)}`;}
  const ini=esc((Array.from(String((n&&n.name)||'S').trim())[0]||'S').toUpperCase());
  const mid=e?emblemSVG(e,50,50,19,'currentColor'):`<text x="50" y="60.5" text-anchor="middle" font-size="29" style="font-family:${o.font||'var(--f-display)'};font-weight:600">${ini}</text>`;
  return `<svg class="id-sealart" viewBox="0 0 100 100"${o.x?' xmlns="http://www.w3.org/2000/svg"':''}><defs><path id="${id}" d="M50,50m-38.6,0a38.6,38.6 0 1,1 77.2,0a38.6,38.6 0 1,1 -77.2,0"/></defs><g fill="none" stroke="currentColor"><circle cx="50" cy="50" r="47" stroke-width="1.8"/><circle cx="50" cy="50" r="44.6" stroke-width=".6"/><circle cx="50" cy="50" r="32.2" stroke-width="1"/><path d="${tk}" stroke-width=".7"/></g><text font-size="${fs}" fill="currentColor" letter-spacing=".4" style="font-family:${o.mono||'var(--f-mono)'};font-weight:600"><textPath href="#${id}">${esc(ring)}</textPath></text><g fill="currentColor">${mid}</g></svg>`;
}
function idFoil(n){
  const c=cz(n),a=c.a&&c.a.on?c.a:null,hv=!ID.still&&ID.src&&ID.hv?ID.hv:null;
  return `<div class="id-foil${a?' id-wa':''}" aria-hidden="true"${hv?` style="--id-x:${hv[0]};--id-y:${hv[1]};--id-o:${hv[2]}"`:''}><span class="id-fs"><i class="id-fh"></i><i class="id-fl"></i><i class="id-fg"></i></span><span class="id-seal"><i class="id-sc"></i>${a?czArmsSVG(a,{cls:'id-arms'}):idSealSVG(n)}<i class="id-sg"></i></span></div>${idTiltNeed()&&!ID.still?'<button type="button" class="id-tilt" data-act="id-tilt" data-fr="Penchez" data-es="Inclina" aria-label="Tilt your phone to light the foil">Tilt</button>':''}`;
}
function idActs(n){return n===S.nation&&S.view==='nation'?'<div class="id-acts"><button type="button" class="linkish small" data-act="go" data-v="passport">Passport</button><button type="button" class="linkish small id-pbtn" data-act="id-passport">Identity card</button><button type="button" class="linkish small" data-act="vl-preview">As others see it</button></div>':'';}

/* ── the guilloche: drawn once per size, theme and flag, then copied from a small cache ── */
function idGuill(cv){
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(w*dpr),H=Math.round(h*dpr),R0=idRoot();
  const hero=cv.parentNode,seal=hero&&hero.querySelector&&hero.querySelector('.id-seal');let cx=w*.86,cy=h*.5;
  if(seal){const a=hero.getBoundingClientRect(),b=seal.getBoundingClientRect();if(b.width){cx=b.left+b.width/2-a.left-(hero.clientLeft||0);cy=b.top+b.height/2-a.top-(hero.clientTop||0);}}
  const inks=idInks((cv.dataset.fc||'').split(' '),R0.sheet,[R0.v('--guill'),R0.v('--ink-2')]),mode=cv.dataset.id,seed=+cv.dataset.seed||1;
  const pad=parseFloat(getComputedStyle(hero).paddingTop)||30;
  const key=[mode,seed,W,H,cx.toFixed(1),cy.toFixed(1),pad,inks.map(k=>idCss(k)).join(),R0.dark?1:0].join('|');
  if(cv._idk===key&&cv.width===W&&cv.height===H)return;
  const c=ID.cache.get(key);
  if(c&&c!==cv&&!c.isConnected&&c.width===W&&c.height===H){cv.replaceWith(c);ID.cache.delete(key);ID.cache.set(key,c);return;}
  if(cv._idk&&ID.cache.get(cv._idk)===cv)ID.cache.delete(cv._idk);
  cv.width=W;cv.height=H;const g=cv.getContext('2d');if(!g)return;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  idGuillArt(g,{w,h,cx,cy,inks,dark:R0.dark,mode,seed,band:pad>=21?13:0,alpha:w<520?.85:1});
  cv._idk=key;ID.cache.set(key,cv);while(ID.cache.size>3)ID.cache.delete(ID.cache.keys().next().value);
}
/* line work, a rosette in three layers round the seal, and a rope border. o: w,h,cx,cy,inks,dark,mode ('g' all, 'f' border only),seed,band (inset, 0 for none),alpha,R,lw */
function idGuillArt(g,o){
  const {w,h,cx,cy,inks,dark}=o,r=rng(o.seed||1),A=(dark?.34:.26)*(o.alpha||1),col=(i,a)=>idCss(inks[i%inks.length],a),T=Math.PI*2;
  g.lineJoin='miter';g.lineCap='butt';
  if(o.mode==='g'){
    /* the field: fine waves, fading in towards the seal */
    const ph=r()*T,f1=.016+r()*.012,f2=.0045+r()*.004,amp=2.6+r()*2.4,gap=o.gap||5.2;
    const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,col(1,0));gr.addColorStop(.28,col(1,A*.1));gr.addColorStop(.7,col(1,A*.32));gr.addColorStop(1,col(1,A*.44));
    g.strokeStyle=gr;g.lineWidth=(o.lw||.55)*.9;g.beginPath();
    for(let y=-10;y<h+10;y+=gap){for(let x=0;x<=w+8;x+=7){const yy=y+amp*Math.sin(x*f1+y*.04+ph)*Math.sin(x*f2+ph*.7+y*.012);x?g.lineTo(x,yy):g.moveTo(x,yy);}}
    g.stroke();
    /* the rosette */
    const R=o.R||clamp(Math.max(w,h)*.34,120,290),N=Math.round(clamp(R*4.2,520,1500));g.lineWidth=o.lw||.6;
    const ring=(a,b,m,cp,ci,al)=>{g.strokeStyle=col(ci,al);g.beginPath();for(let j=0;j<cp;j++){const p=j/cp*T;for(let i=0;i<=N;i++){const t=i/N*T,rd=R*(a+b*Math.sin(m*t+p));i?g.lineTo(cx+rd*Math.cos(t),cy+rd*Math.sin(t)):g.moveTo(cx+rd*Math.cos(t),cy+rd*Math.sin(t));}}g.stroke();};
    const m0=30+Math.floor(r()*4)*2,m1=22+Math.floor(r()*3)*2,m2=14+Math.floor(r()*3)*2;
    ring(.965,.03,m0,5,0,A);ring(.83,.046,m1,5,1,A*.92);ring(.69,.05,m2,4,0,A*.86);
    g.strokeStyle=col(2,A*.75);g.beginPath();for(const k of [.595,.612,.452]){g.moveTo(cx+R*k,cy);g.arc(cx,cy,R*k,0,T);}g.stroke();
    /* a sunburst between the rings */
    g.strokeStyle=col(1,A*.42);g.beginPath();const sb=96+Math.floor(r()*4)*8;for(let i=0;i<sb;i++){const t=i/sb*T;g.moveTo(cx+R*.462*Math.cos(t),cy+R*.462*Math.sin(t));g.lineTo(cx+R*.585*Math.cos(t),cy+R*.585*Math.sin(t));}g.stroke();
    /* the lace round the seal: rotated epitrochoids */
    const k=5+Math.floor(r()*3),A1=R*.27,B1=R*.15,cp=18,M=Math.round(clamp(R*2.4,360,800));g.strokeStyle=col(2,A*1.05);g.beginPath();
    for(let j=0;j<cp;j++){const rot=j/cp*T/(k+1),c=Math.cos(rot),s=Math.sin(rot);for(let i=0;i<=M;i++){const t=i/M*T,x0=A1*Math.cos(t)+B1*Math.cos(k*t),y0=A1*Math.sin(t)-B1*Math.sin(k*t),x=cx+x0*c-y0*s,y=cy+x0*s+y0*c;i?g.lineTo(x,y):g.moveTo(x,y);}}
    g.stroke();
    /* and a finer hypotrochoid net in the first ink */
    const q=7+Math.floor(r()*4),Rr=R*.4,rr=Rr/q,d=rr*1.9,M2=Math.round(clamp(R*5,700,1600));g.strokeStyle=col(0,A*.7);g.lineWidth=(o.lw||.6)*.85;g.beginPath();
    for(let i=0;i<=M2;i++){const t=i/M2*T,x=cx+(Rr-rr)*Math.cos(t)+d*Math.cos((Rr-rr)/rr*t),y=cy+(Rr-rr)*Math.sin(t)-d*Math.sin((Rr-rr)/rr*t);i?g.lineTo(x,y):g.moveTo(x,y);}
    g.stroke();
  }
  /* the rope border: two waves out of phase along each edge, with a rosette in each corner */
  const I=o.band;if(!I)return;
  const am=1.9,per=11,c0=I+7,ab=A*(o.mode==='g'?1.25:1.1);g.lineWidth=(o.lw||.6)*.9;
  for(const [ph,ci] of [[0,0],[Math.PI,1]]){g.strokeStyle=col(ci,ab);g.beginPath();
    const edge=(x0,y0,x1,y1)=>{const L=Math.hypot(x1-x0,y1-y0),nx=(y1-y0)/L,ny=-(x1-x0)/L,n=Math.ceil(L/2.2);for(let i=0;i<=n;i++){const t=i/n,ww=am*Math.sin(t*L/per*T+ph),x=x0+(x1-x0)*t+nx*ww,y=y0+(y1-y0)*t+ny*ww;i?g.lineTo(x,y):g.moveTo(x,y);}};
    edge(c0,I,w-c0,I);edge(w-I,c0,w-I,h-c0);edge(w-c0,h-I,c0,h-I);edge(I,h-c0,I,c0);g.stroke();}
  g.strokeStyle=col(2,ab);g.beginPath();
  for(const [x,y] of [[I,I],[w-I,I],[w-I,h-I],[I,h-I]]){for(let i=0;i<=120;i++){const t=i/120*T,rd=4.6*Math.abs(Math.cos(2*t))+1.4;i?g.lineTo(x+rd*Math.cos(t),y+rd*Math.sin(t)):g.moveTo(x+rd*Math.cos(t),y+rd*Math.sin(t));}g.moveTo(x+6.6,y);g.arc(x,y,6.6,0,T);}
  g.stroke();
}

/* ── the light: pointer or tilt, one rAF per frame at most, only for foils on screen ── */
function idRef(el){return el.classList.contains('id-foil')?el.closest('.hero')||el:el;}
/* cards and cases get a light layer of their own, added once after render: a clipped span whose two children move by transform only */
function idSheen(el){
  if(el.classList.contains('id-foil')||el.classList.contains('id-bd'))return el;
  const host=el.querySelector('.col-glass,.col-d-glass')||el;let s=host.firstElementChild;
  if(!s||!s.classList.contains('id-sh')){s=document.createElement('span');s.className='id-sh';s.setAttribute('aria-hidden','true');s.innerHTML='<i></i>';host.insertBefore(s,host.firstChild);}
  return s;
}
function idApply(list){
  if(!ID.src||ID.still)return;
  const rs=[];for(const el of list)if(el.isConnected)rs.push([el,idRef(el).getBoundingClientRect()]);
  for(const [el,r] of rs){
    if(!r.width||!r.height)continue;let u,v,o;
    if(ID.src==='t'){u=ID.tx;v=ID.ty;o=.45;}
    else{u=(ID.px-r.left)/r.width;v=(ID.py-r.top)/r.height;const dx=Math.max(0,Math.abs(ID.px-r.left-r.width/2)-r.width/2),dy=Math.max(0,Math.abs(ID.py-r.top-r.height/2)-r.height/2);o=clamp(1-Math.hypot(dx,dy)/180,0,1);}
    u=+clamp(u,-.2,1.2).toFixed(2);v=+clamp(v,-.2,1.2).toFixed(2);o=+o.toFixed(2);
    const t=el._idt||el,p=t._idv||(t._idv=[NaN,NaN,NaN]);
    for(const L of idLayers(t)){const s=L.style;if(p[0]!==u)s.setProperty('--id-x',u);if(p[1]!==v)s.setProperty('--id-y',v);if(p[2]!==o)s.setProperty('--id-o',o);}
    p[0]=u;p[1]=v;p[2]=o;
    if(el.classList.contains('id-foil'))ID.hv=[u,v,o];
  }
}
/* the light is set on the layers that read it, not on the foil: custom properties are inherited, so a change on the
   foil restyled everything inside it and painted the foil again, while the layers move by transform alone (on a
   slow phone a move cost 29 ms with the paint, 14 without). A rank border is the exception: its sheen (--bd-sh) is
   declared on the border itself, so the light goes there. */
function idLayers(t){return t._idL||(t._idL=t.classList.contains('id-bd')?[t]:t.classList.contains('id-sh')?[...t.children]:[...t.querySelectorAll('.id-fs>i,.id-seal>i')]);}
function idKick(){if(!ID.raf&&ID.vis.size&&ID.src&&!ID.still&&!document.hidden)ID.raf=requestAnimationFrame(()=>{ID.raf=0;idApply(ID.vis);});}
function idTouchOnly(){try{return window.matchMedia('(hover: none) and (pointer: coarse)').matches;}catch(e){return false;}}
function idTiltNeed(){try{return !ID.tiltOK&&typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'&&idTouchOnly();}catch(e){return false;}}
function idTiltFree(){try{return typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission!=='function'&&idTouchOnly();}catch(e){return false;}}
/* a phone held in the hand trembles by a degree or so, and the sensor reports it sixty times a second: the light
   follows the tilt smoothed on both axes, moves for a change of 0.02 or more, at most thirty times a second, and
   stops listening after ten seconds without such a change (a touch, a scroll, a new page or coming back to the
   tab listens again) */
function idOrient(e){
  if(e.beta==null||e.gamma==null)return;
  const now=performance.now();
  if(ID.b0==null){ID.b0=ID.fb=e.beta;ID.fg=e.gamma;ID.om=now;}
  ID.b0+=(e.beta-ID.b0)*.02;ID.fb+=(e.beta-ID.fb)*.25;ID.fg+=(e.gamma-ID.fg)*.25;
  const tx=.5+clamp(ID.fg/32,-1,1)*.62,ty=.5+clamp((ID.fb-ID.b0)/28,-1,1)*.62;
  if(ID.src==='t'){
    if(Math.abs(tx-ID.tx)<.02&&Math.abs(ty-ID.ty)<.02){if(now-ID.om>10000)idOriSleep();return;}
    if(now-ID.ot<33)return;
  }
  ID.tx=tx;ID.ty=ty;ID.src='t';ID.om=ID.ot=now;idKick();
}
function idOriSync(){const on=!ID.still&&!ID.zz&&ID.vis.size>0&&(ID.tiltOK||idTiltFree());if(on===ID.ori)return;ID.ori=on;try{if(on)window.addEventListener('deviceorientation',idOrient,{passive:true});else{window.removeEventListener('deviceorientation',idOrient);ID.b0=null;}}catch(e){}}
function idOriSleep(){ID.zz=true;idOriSync();}
function idOriWake(){if(!ID.zz)return;ID.zz=false;idOriSync();}
function idTiltAsk(){
  try{DeviceOrientationEvent.requestPermission().then(r=>{if(r==='granted'){ID.tiltOK=true;idOriSync();document.querySelectorAll('.id-tilt').forEach(b=>b.remove());}else toast('Tilt is switched off for this page. Touch the foil to catch the light instead.');}).catch(()=>toast('This browser would not share the tilt of your phone.'));}catch(e){}
}
/* after every render: forget foils that were replaced, watch the new ones, and light them at once so a tick never flickers */
function idWatch(){
  idStillNow();
  if(!ID.io){if(typeof IntersectionObserver!=='function')return;ID.io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)ID.vis.add(e.target);else ID.vis.delete(e.target);}idOriSync();idKick();},{rootMargin:'80px 0px'});}
  for(const el of ID.obs)if(!el.isConnected){ID.io.unobserve(el);ID.obs.delete(el);ID.vis.delete(el);}
  const fresh=[];
  /* a card kept by a page drawn again in place keeps its sheen, unless the part that held it was drawn anew */
  for(const el of document.querySelectorAll(ID_SEL)){if(ID.obs.has(el)){if(el._idt&&!el._idt.isConnected){el._idt=idSheen(el);fresh.push(el);}continue;}el._idt=idSheen(el);ID.obs.add(el);ID.io.observe(el);fresh.push(el);}
  if(fresh.length&&ID.src==='p'&&!ID.still)idApply(fresh);
  ID.zz=false;idOriSync();
}
document.addEventListener('pointermove',e=>{if(!e.isPrimary)return;ID.px=e.clientX;ID.py=e.clientY;if(ID.src!=='t')ID.src='p';idKick();},{passive:true});
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!e.isPrimary)return;idOriWake();ID.px=e.clientX;ID.py=e.clientY;if(ID.src!=='t')ID.src='p';idKick();},{passive:true});
window.addEventListener('scroll',()=>{idOriWake();if(ID.src==='p')idKick();},{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ID.raf){cancelAnimationFrame(ID.raf);ID.raf=0;}if(!document.hidden)idOriWake();});
try{if(ID.mq&&ID.mq.addEventListener)ID.mq.addEventListener('change',()=>{idStillNow();idOriSync();});}catch(e){}
(()=>{const app=document.getElementById('app');if(app&&typeof MutationObserver==='function')new MutationObserver(idWatch).observe(app,{childList:true});})();

/* ───────── the passport card: drawn on a canvas, shown as an image the player can save ───────── */
function idImg(svg,w,h){
  return fuReady(svg).then(svg=>new Promise(res=>{let done=false;const im=new Image(),end=v=>{if(!done){done=true;res(v);}};im.onload=()=>end(im);im.onerror=()=>end(null);setTimeout(()=>end(null),2500);
    const s=String(svg).replace(/^<svg /,`<svg ${/^<svg[^>]*xmlns=/.test(svg)?'':'xmlns="http://www.w3.org/2000/svg" '}width="${w}" height="${h}" `).replace(/(<svg[^>]*>)/,'$1<style>.cz-ol{stroke:#262626}.cz-sc{fill:#f4eedd;stroke:#8b7650;stroke-width:.8}.cz-sc-e{fill:#d6c8a5;stroke:#8b7650;stroke-width:.8}.cz-sc-t{fill:#3b2f17;font-family:Georgia,serif;font-weight:700;letter-spacing:.06em}<\/style>');
    try{im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);}catch(e){end(null);}}));
}
function idRR(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
/* lines of at most maxW, breaking long words; the last line ends in an ellipsis if text is left over */
function idWrap(g,t,maxW,max){
  const words=String(t||'').split(/\s+/).filter(Boolean),out=[];let cur='';
  const push=w=>{while(g.measureText(w).width>maxW&&w.length>1){let k=w.length-1;while(k>1&&g.measureText(w.slice(0,k)+'-').width>maxW)k--;out.push(w.slice(0,k)+'-');w=w.slice(k);}return w;};
  for(const w of words){const c=cur?cur+' '+w:w;if(g.measureText(c).width<=maxW){cur=c;continue;}if(cur)out.push(cur);cur=push(w);}
  if(cur)out.push(cur);
  if(out.length>max){const keep=out.slice(0,max);let l=keep[max-1].replace(/-$/,'');while(l&&g.measureText(l+'…').width>maxW)l=l.slice(0,-1);keep[max-1]=l.replace(/\s+$/,'')+'…';return keep;}
  return out;
}
/* the largest size from hi down to lo at which t fits in maxW on at most max lines */
function idFit(g,t,font,hi,lo,maxW,max){for(let s=hi;s>=lo;s-=1){g.font=font(s);const ls=idWrap(g,t,maxW,99);if(ls.length<=max&&ls.every(l=>g.measureText(l).width<=maxW+.5))return {s,ls};}g.font=font(lo);return {s:lo,ls:idWrap(g,t,maxW,max)};}
function idHighlights(x,now){
  try{const all=allNations(),keys=['happy','civil','econ','pol','wealth','equal','health','edu','safety','env','culture','tour','sci'],N=all.length;
    return keys.filter(k=>cenHas(k,x)).map(k=>({k,r:cenRankOf(k,x,all,now),v:statVal(k,x,now)})).filter(q=>q.r>0).sort((a,b)=>a.r-b.r||b.v-a.v).slice(0,3).map(q=>({n:cenName(q.k),r:q.r,N,v:q.k==='wealth'?null:clamp(q.v,0,100),t:statFmt(q.k,x,now)}));}catch(e){return [];}
}
/* the capital's name, and that of a second one where there is one */
function capsList(n){return n.capital?[n.capital]:[];}
const capsN=n=>capsList(n).length,capsOf=n=>capsList(n).join(' and ');
function idMRZ(n,ser){
  const A=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'<');
  const pad=(s,k)=>(s+'<'.repeat(k)).slice(0,k),d=n.founded>0?new Date(n.founded):null,ymd=d?String(d.getFullYear()%100).padStart(2,'0')+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0'):'000000';
  const cd=s=>{let t=0;for(let i=0;i<s.length;i++){const c=s[i],v=c==='<'?0:/\d/.test(c)?+c:c.charCodeAt(0)-55;t+=v*[7,3,1][i%3];}return String(t%10);};
  const l1=pad('PN<MRR'+A(n.name)+'<<'+A(n.pretitle),44),s=A(ser).replace(/</g,''),l2b=s+cd(s)+'<'+ymd+cd(ymd)+'<'+A(n.capital);
  return [l1,pad(l2b,43)+cd(pad(l2b,43))];
}
/* the flag in its customised frame, as one standalone SVG for the card */
function idFramedSVG(n,dark){
  const f=cz(n).f,G=CZ_FR[f],fl=flagSVG(n.flag,'Flag of '+n.name);if(!G)return {svg:fl,h:200,fr:0};
  const [x,y,w,bot]=G,fh=+(w*2/3).toFixed(2),H=+(y+fh+(bot||y)).toFixed(2),[back,front]=czFrameArt(f,H,'idf'+(++czSeq));
  return {svg:`<svg viewBox="0 0 300 ${H}"><style>.czf-sheet{fill:${dark?'#12201f':'#f8fbf9'}}.czf-ink{stroke:${dark?'#a0b6b1':'#45605c'}}<\/style>${back}${fl.replace('<svg ',`<svg x="${x}" y="${y}" width="${w}" height="${fh}" `)}<rect x="${x}" y="${y}" width="${w}" height="${fh}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>${front}</svg>`,h:H,fr:1};
}
/* the card's border on the identity card: the ring in the rank's metal, without the corner pieces */
const ID_BD_CV={bronze:['#6b3a14','#e2a46a','#9c5a24','#f6cfa6','#86481b','#c98a4f'],silver:['#5a646d','#f4f6f8','#99a2aa','#ffffff','#78818a','#dde2e6'],
  gold:['#7a560e','#f7e08f','#c08d22','#fff4c4','#a87a17','#ecc85e'],holo:['#f4c3da','#fbe4ab','#c2efd5','#b9dcf6','#d8c8f7','#f4c3da'],
  violet:['#1f1147','#6d4cc2','#2c1a5e','#9277e6','#24134f'],stars:['#0f1a45','#24397f','#121d4a','#2b4593','#101a44'],
  pewter:['#5d6268','#a9adb2','#7c8187','#c4c7ca','#686d73'],iron:['#3a4046','#6b737b','#2f3439','#5a6168','#30353a'],rose:['#8e4f42','#f3c4b0','#c07b66','#ffe1d4','#a8604f','#e7a991'],
  jade:['#0d5a42','#58b98f','#1f7a5a','#8fdcb8','#17694d','#3fa37b'],lapis:['#0f1f5c','#2f54b8','#1a3289','#3d63c9','#13256a'],plat:['#8c97a3','#ffffff','#c9d1d9','#f4f7fa','#aab4bf','#ffffff'],
  obsidian:['#050508','#2a2633','#0b0a10','#34303d','#08070b'],aurora:['#1b2a4a','#2ee6a6','#2bb3c9','#7b5cff','#2ee6a6'],nebula:['#1a0b3a','#5b1e7a','#c4458f','#2a1660','#1f5fa8'],
  opal:['#ffc9e0','#fff0bf','#bff0d8','#bfe0ff','#dccbff','#ffc9e0'],prism:['#ff5f6d','#ffc371','#f9f871','#5ef3a5','#4fc3ff','#8e7dff','#ff6bd6'],
  comet:['#0b1b3d','#6fb7ff','#1f4b8f','#e8f4ff','#16336b'],ember:['#3a0a00','#c2410c','#f59e0b','#fde68a','#b91c1c'],tide:['#0b4f6c','#20a4b8','#c8f1f5','#20a4b8','#0b4f6c'],
  sovereign:['#7a560e','#ffd86b','#ff9ad5','#9ad8ff','#c8a6ff','#fff4c4'],
  flare:['#5a1200','#ff7a18','#ffd166','#fff3b0','#ff4d00'],storm:['#0d1240','#3a4bd8','#9ad8ff','#e6f7ff','#5a3bd8'],nova:['#1a0033','#ff4fd8','#ffd1f5','#fff','#7a2bff'],
  obsid:['#050508','#6d4cc2','#2a2633','#b57bff','#0b0a10'],lastword:['#000','#b57bff','#ffffff','#ff6bd6','#4fc3ff','#000'],
  afterglow:['#1a0d1f','#7a2b5e','#ff6bd6','#ffb86b','#fff7e0','#1a0d1f'],blank:['#ffffff','#ff9aa5','#ffe08a','#bdf7c9','#a8deff','#d8c8ff','#ffffff'],
  ink:['#0a0f2c','#1c2a6b','#3b5bdb','#8ca8ff','#1c2a6b','#0a0f2c'],gilt:['#7a560e','#f7e08f','#fff8e1','#d4a017','#f7e08f','#7a560e'],lamp:['#06301a','#1f8a4c','#7ee2a8','#c9a227','#1f8a4c','#06301a'],
  marble:['#e2ddd2','#ffffff','#b9b4aa','#ffffff','#c9b37e','#ebe7df'],illum:['#14267a','#2f54b8','#ffd86b','#d63a2f','#1f7a5a','#14267a'],spines:['#7a2b2b','#c9a227','#1f5fa8','#1f8a4c','#6d4cc2','#b5432f','#2a6f7a'],
  candle:['#2a1405','#7a3e0a','#f59e0b','#ffe8a3','#c2410c','#2a1405'],scripts:['#0f3b57','#c2410c','#d4a017','#1f8a4c','#7a2bff','#0f3b57'],quote:['#111111','#f5f5f0','#c9a227','#3a3a3a','#f5f5f0','#111111'],
  sampler:['#efe6d2','#b5432f','#2f6b3a','#efe6d2','#1f4b8f','#b5432f'],argent:['#5b6470','#cfd6de','#ffffff','#ffd1dc','#9aa5b3','#5b6470'],type:['#2b2d31','#6b6f78','#c9a227','#9aa0a8','#4a4d54','#2b2d31'],
  astral:['#050a24','#1b2a6b','#ffffff','#9ad8ff','#c8a6ff','#050a24'],story:['#ffd86b','#ff6bd6','#4fc3ff','#5ef3a5','#fff4c4','#c9a227','#ffd86b'],
  hearth:['#1a0d07','#7c2d12','#f97316','#fcd34d','#b8321a','#1a0d07'],woodcut:['#1b1b1b','#f1e7cf','#c0392b','#d9c8a3','#4a3b2a','#1b1b1b'],tapestry:['#26357a','#9b2335','#c8962e','#efe3c8','#2f6b3a','#26357a'],
  dusk:['#2b1a4f','#6a3fb5','#b388ff','#ff8fb1','#ffcf73','#2b1a4f'],pages:['#fffdf6','#ffd86b','#ff6bd6','#4fc3ff','#5ef3a5','#c9a227','#fffdf6'],
  brass:['#6b4a12','#e9c568','#b5872b','#fff3c9','#8f6619','#d9b053'],moonlit:['#101830','#8794c4','#f4f7ff','#b9c4e6','#2c3a6b','#101830'],stampink:['#2a1466','#7a45e0','#f3ecff','#e0455a','#5b2fc4','#2a1466'],
  drawers:['#2e1a0c','#8a5527','#c9942f','#6b3f1d','#a86c34','#2e1a0c'],ledger:['#0d3b2e','#ffd86b','#1f8a4c','#fff8e1','#d4a017','#17694d','#0d3b2e'],
  lantern:['#3a1d05','#ffb02e','#fff3c4','#ff8a1f','#ffe08a','#3a1d05'],mirror:['#4b5a6b','#ffffff','#a9bccf','#eaf4ff','#6f8296','#ffffff'],
  earthrise:['#05070f','#1d6fd1','#eaf6ff','#2fa36b','#0b1e4a','#05070f'],daylight:['#1e88e5','#ffffff','#ffd54a','#8fd3ff','#fff6cf','#1e88e5'],
  boreal:['#041a24','#25e6a0','#7df9d0','#7a4dff','#0f5b6b','#041a24'],eclipsed:['#050308','#ffdf8a','#2a1420','#ff8a3d','#0d0710','#050308'],
  certified:['#bfe9ff','#ffffff','#ffd1ec','#d8fff0','#ffffff','#c9c6ff'],namestar:['#120b3d','#ffd65c','#3a2a9b','#fff6d6','#6b57e0','#120b3d'],
  sunrise:['#4a1446','#ff5a5f','#ffb347','#fff0b8','#ff7f6e','#4a1446'],triplicate:['#ffffff','#ffe45c','#ff9ec4','#ffffff','#7fd6ff','#ffe45c','#ff9ec4'],
  rift:['#ff5f6d','#ffc371','#f9f871','#5ef3a5','#4fc3ff','#8e7dff','#ff6bd6'],apex:['#ffffff','#ffd86b','#ff6bd6','#4fc3ff','#5ef3a5','#ffffff']};
function idBdCanvas(g,W,H,i,dark){
  if(!i)return;const look=idBdLook(i);g.save();
  if(look==='double'){g.strokeStyle=dark?'rgba(214,236,228,.5)':'rgba(18,41,42,.55)';g.lineWidth=1.5;idRR(g,2,2,W-4,H-4,29);g.stroke();idRR(g,7,7,W-14,H-14,24);g.stroke();g.restore();return;}
  const cs=ID_BD_CV[look]||ID_BD_CV.gold,lw=i>=ID_BD_LIT+6?9:i>=ID_BD_LIT-2?8:6,gr=g.createLinearGradient(0,0,W,H);cs.forEach((c,k)=>gr.addColorStop(k/(cs.length-1),c));
  g.strokeStyle=gr;g.lineWidth=lw;idRR(g,lw/2,lw/2,W-lw,H-lw,30-lw/2);g.stroke();
  if(look==='stars'||look==='violet'||look==='lapis'||look==='nebula'){g.fillStyle=look==='stars'||look==='lapis'?'#f7d56e':look==='nebula'?'#ffd6f6':'#efe8ff';
    try{for(const [x,y] of czPerim(lw/2,lw/2,W-lw,H-lw,96))g.fill(new Path2D(czStarPts(x,y,5,2.6,1.1)));}catch(e){}}
  g.strokeStyle=cs[0];g.lineWidth=1;idRR(g,lw+.5,lw+.5,W-2*lw-1,H-2*lw-1,Math.max(4,30-lw));g.globalAlpha=.6;g.stroke();
  g.restore();
}
async function idCard(n,x){
  x=x||{id:myId(),n,me:true};
  const W=1000,H=630,K=2,cv=document.createElement('canvas');cv.width=W*K;cv.height=H*K;const g=cv.getContext('2d');if(!g)return '';
  const R0=idRoot(),dark=R0.dark,v=R0.v,now=Date.now(),c=cz(n),arms=c.a&&c.a.on?c.a:null,ser=idSerial(n),title=czTitle(n);
  const P=dark?{b0:'#0a1514',b1:'#12221f',ink:'#e6efeb',ink2:'#a9beb8',ink3:'#86a098',rule:'rgba(214,236,228,.16)',red:'#ff8b7b',acc:v('--accent')||'#5ec2a9',mrz:'rgba(6,14,13,.5)',stamp:'#b59cf5'}
    :{b0:'#f8f6ee',b1:'#e6eee9',ink:'#13292a',ink2:'#45605c',ink3:'#5d736d',rule:'rgba(18,41,42,.2)',red:'#b2382b',acc:v('--accent')||'#1d6a5c',mrz:'rgba(255,255,255,.55)',stamp:'#6a3db3'};
  const FD=v('--f-display')||'Georgia,serif',FM=v('--f-mono')||'monospace',FB=v('--f-body')||'system-ui,sans-serif';
  try{if(document.fonts&&document.fonts.load)await Promise.race([Promise.all([`600 40px ${FD}`,`italic 400 20px ${FD}`,`500 12px ${FM}`,`600 15px ${FB}`].map(f=>document.fonts.load(f).catch(()=>0))),new Promise(r=>setTimeout(r,1200))]);}catch(e){}
  const inks=idInks(idFlagCols(n),idRGB(dark?'#12221F':'#F3F4EE'),[v('--guill'),v('--ink-2')]);
  const FR=idFramedSVG(n,dark),[flagIm,armsIm,sealIm]=await Promise.all([idImg(FR.svg,600,Math.round(FR.h*2)),arms?idImg(czArmsSVG(arms,{}),212,252):null,arms?null:idImg(idSealSVG(n,{x:1,font:'Georgia,serif',mono:'Menlo,monospace'}).replace('<svg ','<svg color="#000" '),240,240)]);
  const draw=safe=>{
    g.setTransform(K,0,0,K,0,0);g.clearRect(0,0,W,H);g.save();idRR(g,0,0,W,H,30);g.clip();
    /* paper */
    let gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,P.b0);gr.addColorStop(1,P.b1);g.fillStyle=gr;g.fillRect(0,0,W,H);
    gr=g.createRadialGradient(840,320,10,840,320,520);gr.addColorStop(0,idCss(inks[0],dark?.14:.09));gr.addColorStop(1,idCss(inks[0],0));g.fillStyle=gr;g.fillRect(0,0,W,H);
    idGuillArt(g,{w:W,h:H,cx:912,cy:318,R:340,inks,dark,mode:'g',seed:idSeed(n),band:24,alpha:dark?.95:.9,gap:5,lw:.7});
    idBdCanvas(g,W,H,idBdIndex(n),dark);
    /* microtext round the edge */
    const m=((czText(n.motto||'',80)||fullName(n)).toUpperCase()+' · ').repeat(30);g.font=`500 5.6px ${FM}`;g.fillStyle=P.ink3;g.textBaseline='middle';
    const mt=(x,y,a,len)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.rect(0,-4,len,8);g.clip();g.fillText(m,0,0);g.restore();};
    mt(36,13,0,W-72);mt(W-13,36,Math.PI/2,H-72);mt(W-36,H-13,Math.PI,W-72);mt(13,H-36,-Math.PI/2,H-72);
    /* header */
    g.textBaseline='alphabetic';g.fillStyle=P.ink2;g.font=`600 12.5px ${FM}`;try{g.letterSpacing='2.6px';}catch(e){}
    g.fillText((REGION+' · Identity card').toUpperCase(),56,66);
    g.fillStyle=P.red;g.font=`600 17px ${FM}`;g.textAlign='right';g.fillText(ser,850,68);g.textAlign='left';try{g.letterSpacing='0px';}catch(e){}
    g.strokeStyle=P.rule;g.lineWidth=1;g.beginPath();g.moveTo(56,86.5);g.lineTo(850,86.5);g.stroke();
    /* the flag, with the arms (or a stamp) pinned to its corner */
    const fx=56,fy=112,fw=282,fr=FR.fr&&flagIm&&!safe,fh=fr?Math.round(fw*FR.h/300):188;
    if(fr){g.save();g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=18;g.shadowOffsetY=8;g.drawImage(flagIm,fx,fy,fw,fh);g.restore();}
    else{g.save();g.shadowColor='rgba(0,0,0,.28)';g.shadowBlur=18;g.shadowOffsetY=8;g.fillStyle='#fff';g.fillRect(fx,fy,fw,fh);g.restore();
      if(flagIm&&!safe)g.drawImage(flagIm,fx,fy,fw,fh);else{const fc=(n.flag&&n.flag.c)||['#1d6a5c','#ffffff','#12292a'];fc.forEach((cc,i)=>{g.fillStyle=safeColor(cc,'#888888');g.fillRect(fx+fw*i/fc.length,fy,fw/fc.length+.5,fh);});}
      g.strokeStyle='rgba(0,0,0,.28)';g.strokeRect(fx+.5,fy+.5,fw-1,fh-1);}
    if(arms&&armsIm&&!safe){g.save();g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=14;g.shadowOffsetY=6;g.drawImage(armsIm,fx+fw-64,fy+fh-88,106,126);g.restore();}
    else{g.save();g.translate(fx+fw-6,fy+fh-6);g.rotate(-.21);g.globalAlpha=dark?.85:.8;g.strokeStyle=P.stamp;g.fillStyle=P.stamp;g.lineWidth=2.4;g.beginPath();g.arc(0,0,46,0,Math.PI*2);g.stroke();g.lineWidth=1;g.beginPath();g.arc(0,0,40,0,Math.PI*2);g.stroke();
      g.textAlign='center';g.font=`700 10px ${FM}`;g.fillText('ISSUED',0,-12);g.font=`700 13px ${FM}`;g.fillText(fmtDate(now).toUpperCase(),0,6);g.font=`600 8.5px ${FM}`;g.fillText(REGION.toUpperCase(),0,22);g.textAlign='left';g.restore();}
    /* census highlights */
    const hl=idHighlights(x,now);let hy=346;
    g.fillStyle=P.ink3;g.font=`600 10.5px ${FM}`;try{g.letterSpacing='1.8px';}catch(e){}g.fillText('CENSUS HIGHLIGHTS',fx,hy);try{g.letterSpacing='0px';}catch(e){}hy+=24;
    for(const q of hl){g.font=`600 14.5px ${FB}`;g.fillStyle=P.ink;const nm=idWrap(g,q.n,190,1)[0];g.fillText(nm,fx,hy);g.font=`600 12px ${FM}`;g.fillStyle=P.acc;g.textAlign='right';g.fillText('#'+q.r+' of '+q.N,fx+fw,hy);g.textAlign='left';
      g.fillStyle=P.rule;g.fillRect(fx,hy+8,fw,3);g.fillStyle=P.acc;g.fillRect(fx,hy+8,fw*(q.v==null?clamp(1-(q.r-1)/Math.max(1,q.N),0.08,1):q.v/100),3);hy+=40;}
    if(!hl.length){g.font=`italic 400 15px ${FD}`;g.fillStyle=P.ink2;g.fillText('The census has yet to report.',fx,hy);}
    /* names */
    const X=392,MW=458;let y=124;
    g.fillStyle=P.ink2;g.font=`600 12.5px ${FM}`;try{g.letterSpacing='2.4px';}catch(e){}
    for(const l of idWrap(g,('The '+n.pretitle+' of').toUpperCase(),MW,2)){g.fillText(l,X,y);y+=18;}try{g.letterSpacing='0px';}catch(e){}
    const nf=s=>`600 ${s}px ${FD}`,fit=idFit(g,n.name,nf,62,26,MW,2);g.font=nf(fit.s);g.fillStyle=P.ink;y+=fit.s*.86;
    for(const l of fit.ls){g.fillText(l,X,y);y+=fit.s*1.02;}y-=fit.s*1.02;
    if(title){g.font=`italic 500 ${Math.min(30,Math.round(fit.s*.52))}px ${FD}`;g.fillStyle=P.ink2;const last=fit.ls[fit.ls.length-1];g.font=nf(fit.s);const lw=g.measureText(last).width;g.font=`italic 500 ${Math.min(30,Math.round(fit.s*.52))}px ${FD}`;
      if(lw+12+g.measureText(title).width<=MW)g.fillText(title,X+lw+12,y);else{y+=Math.min(30,fit.s*.52)+6;g.fillText(idWrap(g,title,MW,1)[0],X,y);}}
    y+=14;
    if(n.motto){g.font=`italic 400 19px ${FD}`;g.fillStyle=P.ink2;for(const l of idWrap(g,'“'+n.motto+'”',MW,2)){y+=24;g.fillText(l,X,y);}}
    /* the nation's name in its own script, where the nation chose it */
    try{const sp=scrFor(n,'pass');if(sp&&y<262&&scrCanvas(g,n,sp,n.name,X,y+38,24,MW,scrInk(sp)&&!dark?scrInk(sp):P.ink,{left:1}))y+=38;}catch(e){}
    /* the register */
    const rows=[[capsN(n)>1?'Capitals':'Capital',capsOf(n)],['Leader',n.leader+(n.ruler?' '+n.ruler:'')],['Population',fmtPop(popNow(n,now))],['Founded',n.founded>0?fmtDate(n.founded):'Before records began'],['Category',classify(n.s)]];
    if(typeof achPoints==='function'&&!n.npc){const p=achPoints(n);rows.push(['Prestige',fmt0(p)+' · '+achRankOf(n,p).name]);}else rows.push(['Currency',plural(n.currency)]);
    const cw=146,gy=Math.max(y+30,300);let gb=gy;
    rows.forEach(([k,val],i)=>{const cx=X+(i%3)*(cw+10),cy=gy+(i<3?0:Math.max(64,gb-gy+18));g.fillStyle=P.ink3;g.font=`600 10px ${FM}`;try{g.letterSpacing='1.6px';}catch(e){}g.fillText(k.toUpperCase(),cx,cy);try{g.letterSpacing='0px';}catch(e){}
      const f=idFit(g,String(val||''),s=>`600 ${s}px ${FB}`,15.5,11,cw,i<3?3:2);g.fillStyle=P.ink;f.ls.forEach((l,j)=>g.fillText(l,cx,cy+19+j*(f.s+3)));if(i<3)gb=Math.max(gb,cy+19+(f.ls.length-1)*(f.s+3)+4);});
    /* a signature for the state, where there is room */
    const sgY=gy+Math.max(64,gb-gy+18)+46,sig=n.ruler||('The '+n.leader);
    if(sgY+52<=512&&sig){g.save();g.translate(X+4,sgY+30);g.rotate(-.035);const sf=idFit(g,sig,s=>`italic 500 ${s}px ${FD}`,30,15,300,1);g.font=`italic 500 ${sf.s}px ${FD}`;g.fillStyle=P.ink;g.globalAlpha=.88;g.fillText(sf.ls[0],0,0);g.restore();
      g.strokeStyle=P.rule;g.lineWidth=1;g.beginPath();g.moveTo(X,sgY+40.5);g.lineTo(X+310,sgY+40.5);g.stroke();
      g.fillStyle=P.ink3;g.font=`600 9.5px ${FM}`;try{g.letterSpacing='1.4px';}catch(e){}g.fillText(idWrap(g,(n.ruler?'For the state \u00b7 '+n.leader:'Signed for the state').toUpperCase(),310,1)[0],X,sgY+55);try{g.letterSpacing='0px';}catch(e){}}
    /* machine-readable zone */
    g.fillStyle=P.mrz;g.fillRect(36,516,826,84);g.strokeStyle=P.rule;g.beginPath();g.moveTo(36,515.5);g.lineTo(862,515.5);g.stroke();
    g.fillStyle=P.ink;g.globalAlpha=.86;g.font=`500 21px ${FM}`;try{g.letterSpacing='2.2px';}catch(e){}const mz=idMRZ(n,ser);
    for(let i=0;i<2;i++){let fs=21;g.font=`500 ${fs}px ${FM}`;while(fs>12&&g.measureText(mz[i]).width>800){fs-=.5;g.font=`500 ${fs}px ${FM}`;}g.fillText(mz[i],52,550+i*32);}
    g.globalAlpha=1;try{g.letterSpacing='0px';}catch(e){}
    /* the foil band: silver, a rainbow film, a diffraction grating, a highlight, and the arms or seal as a hologram */
    const bx=880,bw=64,by=20,bh=H-40;
    gr=g.createLinearGradient(bx,0,bx+bw,0);[[0,dark?'#59646d':'#b8c1c8'],[.35,dark?'#a3adb5':'#f1f4f6'],[.7,dark?'#6f7a83':'#c7cfd5'],[1,dark?'#98a2ab':'#eef1f3']].forEach(([o,cc])=>gr.addColorStop(o,cc));g.fillStyle=gr;g.fillRect(bx,by,bw,bh);
    gr=g.createLinearGradient(bx-120,by,bx+bw+120,by+bh);const hol=dark?['#c58ab0','#c9a95e','#62b391','#5f97c2','#8f7ac6']:['#f6c2db','#fbe3a6','#bff0d2','#b5dcf7','#d6c6f7'];
    for(let i=0;i<=15;i++)gr.addColorStop(i/15,hol[i%5]);g.globalAlpha=dark?.6:.78;g.globalCompositeOperation=dark?'overlay':'multiply';g.fillStyle=gr;g.fillRect(bx,by,bw,bh);g.globalCompositeOperation='source-over';g.globalAlpha=1;
    g.fillStyle='rgba(255,255,255,.22)';for(let xx=bx+1;xx<bx+bw;xx+=3)g.fillRect(xx,by,1,bh);
    gr=g.createRadialGradient(bx+20,150,0,bx+20,150,190);gr.addColorStop(0,'rgba(255,255,255,'+(dark?.45:.75)+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(bx,by,bw,bh);
    g.strokeStyle='rgba(255,255,255,.6)';g.strokeRect(bx+.5,by+.5,bw-1,bh-1);g.strokeStyle='rgba(0,0,0,.25)';g.strokeRect(bx-.5,by-.5,bw+1,bh+1);
    const yr=idYear(n);g.save();g.translate(bx+bw/2,by+66);g.rotate(-Math.PI/2);g.font=`700 13px ${FM}`;g.fillStyle=dark?'rgba(255,255,255,.55)':'rgba(30,40,48,.55)';g.textAlign='center';g.textBaseline='middle';try{g.letterSpacing='3px';}catch(e){}g.fillText(yr?String(yr):'MR',0,0);g.restore();
    g.save();g.translate(bx+bw/2,by+bh-66);g.rotate(-Math.PI/2);g.font=`700 13px ${FM}`;g.fillStyle=dark?'rgba(255,255,255,.55)':'rgba(30,40,48,.55)';g.textAlign='center';g.textBaseline='middle';try{g.letterSpacing='3px';}catch(e){}g.fillText(ser.slice(0,2),0,0);g.restore();
    const sx=bx+bw/2,sy=318,sr=54,L=document.createElement('canvas');L.width=sr*2*K;L.height=sr*2*K;const q=L.getContext('2d');
    if(q){q.scale(K,K);let cg;try{cg=q.createConicGradient(-.6,sr,sr);}catch(e){cg=q.createLinearGradient(0,0,sr*2,sr*2);}const hs=dark?['#d48bb5','#d8b867','#6cc59d','#68a3d1','#9a84d6']:['#f7b9d6','#fbe1a0','#b3efcc','#acd8f6','#d3c0f7'];for(let i=0;i<=10;i++)cg.addColorStop(i/10,hs[i%5]);
      q.fillStyle=cg;q.beginPath();q.arc(sr,sr,sr,0,Math.PI*2);q.fill();
      const art=arms?armsIm:sealIm;if(art&&!safe){const aw=arms?60:84,ah=arms?72:84;q.save();q.globalCompositeOperation='luminosity';q.globalAlpha=.95;q.drawImage(art,sr-aw/2,sr-ah/2,aw,ah);q.restore();
        if(!arms){q.save();q.globalCompositeOperation='multiply';q.globalAlpha=.55;q.drawImage(art,sr-aw/2,sr-ah/2,aw,ah);q.restore();}}
      const sg=q.createRadialGradient(sr*.62,sr*.5,0,sr*.62,sr*.5,sr*1.1);sg.addColorStop(0,'rgba(255,255,255,.7)');sg.addColorStop(.5,'rgba(255,255,255,.08)');sg.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=sg;q.fill();
      g.save();g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=12;g.shadowOffsetY=4;g.drawImage(L,sx-sr,sy-sr,sr*2,sr*2);g.restore();
      g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.6;g.beginPath();g.arc(sx,sy,sr,0,Math.PI*2);g.stroke();g.strokeStyle='rgba(20,30,36,.35)';g.lineWidth=1;g.beginPath();g.arc(sx,sy,sr+1.6,0,Math.PI*2);g.stroke();}
    g.restore();
    /* the edge */
    g.strokeStyle=P.rule;g.lineWidth=1.2;idRR(g,.6,.6,W-1.2,H-1.2,30);g.stroke();
  };
  let url='';
  const enc=()=>{let u=cv.toDataURL('image/webp',.95);if(!/^data:image\/webp/.test(u))u=cv.toDataURL('image/png');return u;};
  try{draw(false);url=enc();}catch(e){try{draw(true);url=enc();}catch(e2){url='';}}
  return url;
}
function idPassClose(){
  const m=document.getElementById('id-pp');if(!m)return;m.remove();ID.pp=null;
  const b=document.querySelector('.id-pbtn');if(b)try{b.focus({preventScroll:true});}catch(e){}
}
function idPassOpen(){
  if(!S.nation)return;idPassClose();
  const n=S.nation,tok={};ID.pp=tok;
  const m=document.createElement('div');m.id='id-pp';m.className='id-modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','id-pp-h');
  m.innerHTML=`<button type="button" class="id-scrim" data-act="id-pp-close" aria-label="Close the identity card" tabindex="-1"></button><div class="id-sheet"><div class="id-sheet-h"><div><p class="eyebrow">${esc(REGION)} · ${esc(idSerial(n))}</p><h2 class="h2" id="id-pp-h">Identity card</h2></div><button type="button" class="btn ghost id-ppx" data-act="id-pp-close">Close</button></div><div class="id-pp-box"><div class="id-pp-wait" role="status">Printing the card…</div></div><p class="hint">Right-click or long-press to save the image.</p></div>`;
  document.body.appendChild(m);const x=m.querySelector('.id-ppx');if(x)try{x.focus({preventScroll:true});}catch(e){}
  idCard(n,{id:myId(),n,me:true}).then(url=>{
    if(ID.pp!==tok)return;const box=m.querySelector('.id-pp-box');if(!box)return;
    if(!url){box.innerHTML='<div class="id-pp-wait" role="status">This browser could not print the card.</div>';return;}
    const im=new Image();im.className='id-pp';im.width=1000;im.height=630;im.alt=`Identity card of ${theName(n)}: ${czTitle(n)?czTitle(n)+', ':''}capital ${n.capital}, serial ${idSerial(n)}`;im.src=url;box.innerHTML='';box.appendChild(im);
  });
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='id-passport'){idPassOpen();return;}
  if(a==='id-pp-close'){idPassClose();return;}
  if(a==='id-tilt'){idTiltAsk();return;}
});
document.addEventListener('keydown',e=>{
  if(!ID.pp)return;const m=document.getElementById('id-pp');if(!m){ID.pp=null;return;}
  if(e.key==='Escape'){e.stopPropagation();idPassClose();return;}
  if(e.key==='Tab'){const f=[...m.querySelectorAll('button:not([tabindex="-1"]),img')].filter(x=>x.offsetParent!==null);const b=m.querySelector('.id-ppx');if(b&&f.length<=1){e.preventDefault();b.focus();}}
},true);

/* ───────── Round 5: the living relief map ───────── */
/* Relief. Every hex has a height by land type: the sea lowest, then reclaimed land, farmland, marsh,
   forest, dry steppe, hills and mountains. A shade layer is baked once from a softened height field,
   lit from the north-west: slopes that face the light brighten, the far side darkens, higher ground
   drops a short shadow onto lower ground and the shallows lighten towards the shore. The layer is laid
   over the terrain with one drawImage at every zoom, so it costs nothing per frame. Mountains also get
   faceted peaks, baked into the low-zoom bitmap and drawn in the zoomed-in path. */
const RLF_RS=0.35,RLF_H=[0,0,0.36,0.70,0.98,0.48,0.42,0.54,0.30],RLF_FC=[0,1,2,3,4,5].map(k=>Math.cos((60*k-225)*Math.PI/180));
let rlfF=null,rlfJob=null,rlfL=null,rlfLK='';
function rlfDark(col){const m=/^#([0-9a-f]{6})$/i.exec(String(col.land||'').trim());if(!m)return false;const v=parseInt(m[1],16);return ((v>>16)*0.3+((v>>8)&255)*0.59+(v&255)*0.11)<110;}
/* The field is baked in slices of a few milliseconds between other work, so no long task blocks the
   page: rows of heights, two soft box blurs of the heights, one wide blur of the land for the
   shallows, then the light. Until it is ready (or after reclaimed land changes it) the map draws
   with the previous field, or without the layer. */
function rlfH(J,src,dst,r,y0,y1){const W=J.W,n=2*r+1;for(let y=y0;y<y1;y++){const o=y*W;let s=src[o]*(r+1);for(let x=1;x<=r;x++)s+=src[o+Math.min(W-1,x)];for(let x=0;x<W;x++){dst[o+x]=s/n;s+=src[o+(x+r+1<W?x+r+1:W-1)]-src[o+(x-r>0?x-r:0)];}}}
function rlfV(J,src,dst,r,y0,y1){const W=J.W,H=J.H,n=2*r+1,cs=J.cs;
  if(y0===0){cs.fill(0);for(let q=-r;q<=r;q++){const o=Math.min(H-1,Math.max(0,q))*W;for(let x=0;x<W;x++)cs[x]+=src[o+x];}}
  for(let y=y0;y<y1;y++){const o=y*W,a=Math.min(H-1,y+r+1)*W,b=Math.max(0,y-r)*W;for(let x=0;x<W;x++){dst[o+x]=cs[x]/n;cs[x]+=src[a+x]-src[b+x];}}}
const RLF_STAGES=[
  (J,y0,y1)=>{const W=J.W,E=J.E,L=J.L,ch=J.ch;for(let y=y0;y<y1;y++){const my=(y+0.5)/RLF_RS;for(let x=0;x<W;x++){const c=cellAt((x+0.5)/RLF_RS,my);if(c<0||MAP.T[c]<2)continue;const k=y*W+x;L[k]=1;E[k]=ch[c];}}},
  (J,y0,y1)=>rlfH(J,J.E,J.T,1,y0,y1),(J,y0,y1)=>rlfV(J,J.T,J.B,1,y0,y1),(J,y0,y1)=>rlfH(J,J.B,J.T,1,y0,y1),(J,y0,y1)=>rlfV(J,J.T,J.B,1,y0,y1),
  (J,y0,y1)=>rlfH(J,J.L,J.T,4,y0,y1),(J,y0,y1)=>rlfV(J,J.T,J.M,4,y0,y1),
  (J,y0,y1)=>{const W=J.W,H=J.H,B=J.B,L=J.L,M=J.M,V=J.V,Z=6.3,ln=Math.hypot(1,1,1.3),lx=-1/ln,ly=-1/ln,lz=1.3/ln;
    for(let y=Math.max(1,y0);y<Math.min(H-1,y1);y++)for(let x=1;x<W-1;x++){const k=y*W+x,gx=(B[k+1]-B[k-1])*0.5*Z,gy=(B[k+W]-B[k-W])*0.5*Z,e=B[k];
      const v0=gx===0&&gy===0?0:(-gx*lx-gy*ly+lz)/Math.sqrt(gx*gx+gy*gy+1)-lz;let sh=0;for(let s=1;s<=3&&s<=x&&s<=y;s++){const d=B[k-s*(W+1)]-e-s*0.07;if(d>sh)sh=d;}
      V[k]=L[k]?v0-sh*0.9:M[k]*0.5+v0*0.4-sh*0.9;}}];
function rlfStart(){
  if((rlfF&&rlfF.sig===RECL.sig)||(rlfJob&&rlfJob.sig===RECL.sig))return;
  const W=Math.ceil(MAP.W*RLF_RS),H=Math.ceil(MAP.H*RLF_RS),N=W*H,ch=new Float32Array(MAP.N);for(let i=0;i<MAP.N;i++)ch[i]=RLF_H[paintOf(i)]||0;
  rlfJob={sig:RECL.sig,W,H,ch,E:new Float32Array(N),L:new Float32Array(N),T:new Float32Array(N),B:new Float32Array(N),M:new Float32Array(N),V:new Float32Array(N),cs:new Float32Array(W),st:0,y:0,work:0,slices:0};
  setTimeout(rlfRun,0);
}
function rlfRun(){
  const J=rlfJob;if(!J)return;if(J.sig!==RECL.sig){rlfJob=null;rlfStart();return;}
  const t0=performance.now();J.slices++;
  while(performance.now()-t0<5){const y1=Math.min(J.H,J.y+24);RLF_STAGES[J.st](J,J.y,y1);J.y=y1;
    if(J.y>=J.H){J.st++;J.y=0;if(J.st>=RLF_STAGES.length){J.work+=performance.now()-t0;rlfF={sig:J.sig,W:J.W,H:J.H,V:J.V,ms:J.work,slices:J.slices};rlfJob=null;rlfL=null;rlfLK='';rlfStore(rlfF);redrawMaps();return;}}}
  J.work+=performance.now()-t0;setTimeout(rlfRun,0);
}
function rlfField(){if(!rlfF||rlfF.sig!==RECL.sig){if(!rlfF&&!rlfLoad)rlfCached().then(hit=>{if(!hit)rlfStart();});else rlfStart();}return rlfF;}
/* Prewarmed only for a player with a nation: a visitor on the front page sees no map, and the first map
   drawn starts the job itself (rlfField). A finished field is kept in IndexedDB per region, land and
   version (rlfStore, as 16-bit steps of 1/8192: finer than the layer's 8-bit alpha), so a returning player's page reads it back instead of working it out again. */
const RLF_VER=1;
const rlfKey=()=>[RLF_VER,REG.id,MAP.N,MAP.W,MAP.H,RECL.sig].join('|');
function rlfDB(){return rlfDB.p||(rlfDB.p=new Promise((ok,no)=>{try{const q=indexedDB.open('edictum-cache',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);}catch(e){no(e);}}));}
function rlfStore(F){rlfDB().then(db=>{const t=db.transaction('kv','readwrite');const Q=new Int16Array(F.V.length);for(let i=0;i<Q.length;i++)Q[i]=Math.max(-32767,Math.min(32767,Math.round(F.V[i]*8192)));t.objectStore('kv').put({k:rlfKey(),W:F.W,H:F.H,Q},'rlf:'+REG.id);}).catch(()=>{});}
let rlfLoad=null;
function rlfCached(){
  if(rlfLoad)return rlfLoad;const key=rlfKey();
  return rlfLoad=rlfDB().then(db=>new Promise(ok=>{const q=db.transaction('kv').objectStore('kv').get('rlf:'+REG.id);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null);}))
    .catch(()=>null).then(v=>{if(v&&v.k===key&&v.k===rlfKey()&&v.Q instanceof Int16Array&&v.Q.length===v.W*v.H&&!rlfF){const V=new Float32Array(v.Q.length);for(let i=0;i<V.length;i++)V[i]=v.Q[i]/8192;rlfF={sig:RECL.sig,W:v.W,H:v.H,V,ms:0,slices:0,cached:true};rlfJob=null;rlfL=null;rlfLK='';redrawMaps();return true;}return false;});
}
/* The map work a press on Found waits for (the rivers, and what lies round every cell for the advisors' pins), done while
   the founding form stands, in idle moments and slices of 5 ms. Once per page, for every visitor who sees the form since
   28 December 2026 (hmView; docs/load-speed.md, "Ready to play sooner"): it used to wait until the name box was entered,
   and whoever pressed Quick Found under the suggested name had it all still to come, a quarter of a second on a PC and
   several times that on a phone. The pins read the fields as the rivers water them, so they come after the rivers.
   The relief (more=true) is several times that work and no press waits for it, for a map is drawn without it and again
   with it: it starts early only for a visitor who has touched the form, not for everyone who looks at the page. */
function foundWarm(more){
  if(S.nation)return;
  const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:3000}):setTimeout(f,300);
  if(more&&!foundWarm.more){foundWarm.more=1;idle(()=>{try{if(!rlfF)rlfCached().then(hit=>{if(!hit&&!S.nation)idle(rlfStart);});}catch(e){}});}
  if(foundWarm.on)return;foundWarm.on=1;
  let i=0;const rings=()=>{if(S.nation)return;if(!rvTried){setTimeout(rings,100);return;}
    try{const R=fdRings(),t0=performance.now();for(;i<MAP.N&&(i&63||performance.now()-t0<5);i++)if(MAP.T[i]>=2)R.at(i);if(i<MAP.N)idle(rings);else foundWarm.on=2;}catch(e){}};
  idle(()=>{try{if(!rvQ&&!rvTried)rvIdle();}catch(e){}idle(rings);});
}
document.addEventListener('focusin',e=>{if(e.target&&e.target.id==='d-name')foundWarm(true);});
/* the name box starts with a suggested name (and Suggest puts in another): while it holds one, coming into the box
   selects it, so typing replaces the suggestion instead of adding to it. A click would put the caret back on the
   mouse's release, so that one release is held back. */
let nmSel=0;
document.addEventListener('focusin',e=>{const t=e.target;if(!t||t.id!=='d-name'||!S.draft||!S.draft.nmAuto||S.nation)return;try{t.select();}catch(x){}nmSel=Date.now();});
document.addEventListener('mouseup',e=>{if(nmSel&&Date.now()-nmSel<1500&&e.target&&e.target.id==='d-name')e.preventDefault();nmSel=0;});
function rlfWarm(){if(!S.nation||rlfF)return;rlfCached().then(hit=>{if(!hit)rlfStart();});}
if(window.requestIdleCallback)requestIdleCallback(rlfWarm,{timeout:2500});else setTimeout(rlfWarm,600);
function rlfLayer(col){
  const F=rlfField();if(!F)return null;const dk=rlfDark(col),key=F.sig+'|'+dk;if(rlfL&&rlfLK===key)return rlfL;
  const c=document.createElement('canvas');c.width=F.W;c.height=F.H;const g=c.getContext('2d');if(!g)return null;
  const im=g.createImageData(F.W,F.H),d=im.data,V=F.V,hi=dk?[226,240,228]:[255,253,240],lo=dk?[0,3,6]:[26,38,52],hg=dk?0.42:1.05,lg=dk?1.3:0.95,hm=dk?0.17:0.42,lm=dk?0.6:0.42;
  for(let k=0,j=0;k<V.length;k++,j+=4){const v=V[k];if(v>0.004){d[j]=hi[0];d[j+1]=hi[1];d[j+2]=hi[2];d[j+3]=Math.min(hm,v*hg)*255;}else if(v<-0.004){d[j]=lo[0];d[j+1]=lo[1];d[j+2]=lo[2];d[j+3]=Math.min(lm,-v*lg)*255;}}
  g.putImageData(im,0,0);rlfL=c;rlfLK=key;return c;
}
/* Laid over terrain and national colours, under markings, borders and names (map-space transform).
   Small hexes take the baked layer; once hexes are large the same light is drawn as crisp vector
   bevels along each height step, with a soft three-band shadow on the lower side. */
const RLF_VEC=18;
function rlfShade(g,col,s,byP){
  if(s*HEX_W>=RLF_VEC&&byP)return rlfVec(g,col,byP);
  const c=rlfLayer(col);if(!c)return;const sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=true;g.drawImage(c,0,0,c.width/RLF_RS,c.height/RLF_RS);g.imageSmoothingEnabled=sm;
}
function rlfVec(g,col,byP){
  const dk=rlfDark(col),P=()=>[0,1,2,3].map(()=>new Path2D()),hi=P(),lo=P(),dr=[P(),P(),P(),P(),P()],gw=[0,1,2,3].map(()=>new Path2D()),F=0.866*HEX_R,DB=[0.5,1.4,2.3,3.2,4.1],GB=[0.6,1.8,3,4.2];
  const seg=(p,i,d,dist)=>{const x=MAP.cx[i],y=MAP.cy[i],k=(d+1)%6,f=HEX_R*(1-dist/F);p.moveTo(x+HCX[d]*f,y+HCY[d]*f);p.lineTo(x+HCX[k]*f,y+HCY[k]*f);};
  const qb=m=>m<0.07?-1:m<0.16?0:m<0.3?1:m<0.5?2:3;
  for(let p=2;p<byP.length;p++){const hI=RLF_H[p];for(const i of byP[p])for(let d=0;d<6;d++){
    const j=MAP.nbr[i*6+d],df=hI-(j<0?0:RLF_H[paintOf(j)]||0);if(df<=0.02)continue;if(j>=0&&MAP.T[j]<2){const e=(d+3)%6;for(let b=0;b<4;b++)seg(gw[b],j,e,GB[b]);}const lf=RLF_FC[d],q=qb(df*Math.abs(lf));if(q<0)continue;
    if(lf>0)seg(hi[q],i,d,0.8);else{seg(lo[q],i,d,0.8);if(j>=0){const e=(d+3)%6;for(let b=0;b<5;b++)seg(dr[b][q],j,e,DB[b]);}}}}
  const HA=dk?[0.05,0.08,0.11,0.14]:[0.18,0.3,0.42,0.55],LA=dk?[0.12,0.19,0.26,0.34]:[0.06,0.1,0.14,0.18],DA=dk?[0.16,0.25,0.34,0.45]:[0.06,0.1,0.14,0.19];
  const hc=dk?'rgb(226,240,228)':'rgb(255,253,240)',lc=dk?'rgb(0,3,6)':'rgb(26,38,52)';g.lineCap='butt';
  g.lineWidth=1.25;g.strokeStyle=dk?'rgb(130,196,196)':'rgb(255,255,255)';[0.2,0.14,0.085,0.04].forEach((a,b)=>{g.globalAlpha=a*(dk?0.32:1);g.stroke(gw[b]);});
  for(let q=0;q<4;q++){g.lineWidth=1.6;g.globalAlpha=HA[q];g.strokeStyle=hc;g.stroke(hi[q]);g.globalAlpha=LA[q];g.strokeStyle=lc;g.stroke(lo[q]);
    g.lineWidth=0.95;for(let b=0;b<5;b++){g.globalAlpha=DA[q]*[1,0.78,0.56,0.36,0.17][b];g.stroke(dr[b][q]);}}
  g.globalAlpha=1;g.lineCap='round';
}
/* faceted peaks: six faces round a raised summit, lit from the north-west */
function rlfFacets(g,cells,col){
  if(!cells||!cells.length)return;const dk=rlfDark(col),r=HEX_R*0.96;
  for(let k=0;k<6;k++){const b=RLF_FC[k],k2=(k+1)%6;g.beginPath();
    for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];g.moveTo(x,y-3.2);g.lineTo(x+HCX[k]*r,y+HCY[k]*r);g.lineTo(x+HCX[k2]*r,y+HCY[k2]*r);g.closePath();}
    g.fillStyle=b>0?(dk?'rgba(236,242,232,':'rgba(255,255,250,')+(b*(dk?0.07:0.46)).toFixed(3)+')':(dk?'rgba(0,0,0,':'rgba(46,38,40,')+(-b*(dk?0.32:0.2)).toFixed(3)+')';g.fill();}
}

/* The same peaks for the baked pictures (terrainBitmap, terrainTile): every peak is the same shape, so one
   is drawn into a small sprite at the picture's scale and stamped on each mountain. Filling six paths of
   thousands of triangles took over half a second on a phone when a nation was founded. */
const RLF_SPR=new Map();
function rlfFacetsBaked(g,cells,col,sc){
  if(!cells||!cells.length)return;const dk=rlfDark(col),key=(dk?1:0)+':'+sc;let sp=RLF_SPR.get(key);
  const R=HEX_R+2;
  if(!sp){const px=Math.ceil(2*R*sc)+2,c=document.createElement('canvas');c.width=px;c.height=px;const q=c.getContext('2d');if(!q){rlfFacets(g,cells,col);return;}
    q.setTransform(sc,0,0,sc,px/2,px/2);rlfFacetsAt(q,0,0,dk);sp={c,w:px/sc};RLF_SPR.set(key,sp);}
  for(const i of cells)g.drawImage(sp.c,MAP.cx[i]-sp.w/2,MAP.cy[i]-sp.w/2,sp.w,sp.w);
}
function rlfFacetsAt(g,x,y,dk){const r=HEX_R*0.96;
  for(let k=0;k<6;k++){const b=RLF_FC[k],k2=(k+1)%6;g.beginPath();g.moveTo(x,y-3.2);g.lineTo(x+HCX[k]*r,y+HCY[k]*r);g.lineTo(x+HCX[k2]*r,y+HCY[k2]*r);g.closePath();
    g.fillStyle=b>0?(dk?'rgba(236,242,232,':'rgba(255,255,250,')+(b*(dk?0.07:0.46)).toFixed(3)+')':(dk?'rgba(0,0,0,':'rgba(46,38,40,')+(-b*(dk?0.32:0.2)).toFixed(3)+')';g.fill();}
}

/* Markers and names: a soft wide halo under the crisp one keeps names legible on relief; capitals and
   cities sit on the map with a small shadow. */
function mfxLabel(g,t,x,y,col,lw){const a=g.globalAlpha;g.lineJoin='round';g.globalAlpha=a*0.42;g.lineWidth=lw+3.4;g.strokeStyle=col.sheet;g.strokeText(t,x,y);g.globalAlpha=a;g.lineWidth=lw;g.strokeText(t,x,y);g.fillStyle=col.ink;g.fillText(t,x,y);}
function mfxCity(g,px,py,col){g.save();g.shadowColor='rgba(0,0,0,.34)';g.shadowBlur=2.5;g.shadowOffsetY=1;g.beginPath();g.rect(px-3.6,py-3.6,7.2,7.2);g.fillStyle=col.ink;g.fill();g.restore();g.lineWidth=1.6;g.strokeStyle=col.sheet;g.stroke();}
function mfxCaps(g,T,scr,off,col){
  if(dcCapsDone(g))return;
  T.list.forEach((x,i)=>{if(!T.count[i])return;const [px,py]=scr(x.cap);if(off(px,py))return;const r=x.me?4.4:3.3;
    g.save();g.shadowColor='rgba(0,0,0,.38)';g.shadowBlur=3;g.shadowOffsetY=1.2;g.beginPath();g.arc(px,py,r+1.8,0,Math.PI*2);g.fillStyle=col.sheet;g.fill();g.restore();
    g.beginPath();g.arc(px,py,r,0,Math.PI*2);g.fillStyle=col.ink;g.fill();
    if(x.me){g.beginPath();g.arc(px,py,r+3.7,0,Math.PI*2);g.lineWidth=1.3;g.strokeStyle=col.ink;g.stroke();}});
}

/* The overlay. A canvas over each large map draws what moves: glints on the open sea, surf on the
   coasts, migrants, newly claimed and conquered land, the night and the hover. The map beneath is only
   redrawn when the view changes. One loop serves every overlay, 15 frames a second for the sea and 30 for
   claims and hover fades (none once nobody has touched the page for a while, see mfxTick), and runs only while a map is on screen, the tab
   is visible and motion is allowed; it holds still while the map moves (mfxHold). Reduced motion leaves still
   frames and simple fades. The night follows game time: a year is two real days, so a day is
   YEAR_MS/365, about 7.9 minutes. */
const MFX=new Set(),MFXQ=[],MFX_DAY=YEAR_MS/365,MFX_STEP=1000/30;
let mfxEv=[],mfxRaf=0,mfxIO=null,mfxSeen=null,mfxRef=[0,0],mfxFrames=0,mfxCost=0,mfxSprite=null;
function mfxPref(k){try{const v=localStorage.getItem('statehood.map.'+k);return v==null?k==='night':v==='1';}catch(e){return k==='night';}}
function mfxSetPref(k,v){try{localStorage.setItem('statehood.map.'+k,v?'1':'0');}catch(e){}}
let mfxTilt=mfxPref('tilt'),mfxNightOn=mfxPref('night');
/* asked on every frame of the map's effects: the system's setting is read from one kept media query (it follows changes
   by itself) rather than a new one each time; the game's own reduced-motion choice (CZ.disp.rm) is checked first, as
   the matchMedia wrapper above would answer it */
let mfxRMQ;
function mfxRM(){try{if(document.documentElement.getAttribute('data-motion')==='reduce'||CZ.disp.rm)return true;if(mfxRMQ===undefined)mfxRMQ=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):null;return !!(mfxRMQ&&mfxRMQ.matches);}catch(e){return false;}}
let mfxPh=null,mfxFreeze=false;
function mfxPhase(){return mfxPh!=null?mfxPh:(Date.now()/MFX_DAY)%1;}
const mfxSm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

/* Tilt: the main map's canvases lean back in CSS 3D. Pointer positions are carried back through the
   same matrix the browser uses, so hover, clicks, drags and pinches land on the hex under the finger. */
function mfxTilted(cv){const p=cv&&cv.parentElement;return !!(p&&p.classList.contains('tilted'));}
function mfxBase(cv){return mfxTilted(cv)?cv.parentElement:cv;}
/* a tilted map is larger than its frame and mostly seen foreshortened, so it is drawn at a lower pixel density */
function mfxDpr(cv){const d=Math.min(sgSaverOn()?1:2,window.devicePixelRatio||1);return mfxTilted(cv)?Math.min(d,1.25):d;}
function mfxTiltBtn(){return `<button type="button" class="mc-b mfx-tilt" data-act="map-tilt" aria-pressed="${mfxTilt}" title="Tilt the map into perspective">Tilt</button>`;}
function mapRect(cv){if(!mfxTilted(cv))return cv.getBoundingClientRect();const p=cv.parentElement,r=p.getBoundingClientRect();return {left:r.left+p.clientLeft,top:r.top+p.clientTop,width:p.clientWidth,height:p.clientHeight};}
function mapPos(cv,e){
  if(!mfxTilted(cv)){const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
  const b=mapRect(cv),cs=getComputedStyle(cv);let M;try{M=new DOMMatrix(cs.transform&&cs.transform!=='none'?cs.transform:undefined);}catch(_){M=new DOMMatrix();}
  const o=String(cs.transformOrigin||'').split(' ').map(parseFloat),ox=o[0]||0,oy=o[1]||0,X=e.clientX-b.left-cv.offsetLeft-ox,Y=e.clientY-b.top-cv.offsetTop-oy;
  const a1=M.m11-X*M.m14,b1=M.m21-X*M.m24,c1=X*M.m44-M.m41,a2=M.m12-Y*M.m14,b2=M.m22-Y*M.m24,c2=Y*M.m44-M.m42,det=a1*b2-a2*b1;
  if(Math.abs(det)<1e-9)return [-1e5,-1e5];
  return [(c1*b2-c2*b1)/det+ox,(a1*c2-a2*c1)/det+oy];
}
function mapDelta(cv,e,p){if(!mfxTilted(cv))return [e.clientX-p.x,e.clientY-p.y];const a=mapPos(cv,e),b=mapPos(cv,{clientX:p.x,clientY:p.y});return [a[0]-b[0],a[1]-b[1]];}
function mfxPersp(wrap){if(!wrap)return;const v=Math.round(Math.max(300,wrap.clientHeight)*2.1)+'px';if(wrap.style.getPropertyValue('--mfx-p')!==v)wrap.style.setProperty('--mfx-p',v);}

/* called at the end of every drawMap */
function mfxAfter(cv,kind,T,s,ox,oy,w,h,dpr,col){
  for(const q of MFX)if(!q.cv.isConnected)mfxDrop(q);
  if(kind==='mini')return;
  let ov=cv.nextElementSibling;if(!ov||!ov.classList.contains('map-fx')){ov=document.createElement('canvas');ov.className='map-fx';ov.setAttribute('aria-hidden','true');cv.after(ov);
    /* any other overlay in the frame belonged to a canvas that a redraw replaced (the page patch leaves overlays where
       they are): left there with its last frame, the night and a hover ring, it darkened the map, one more with each
       edit of the Provinces page's borders */
    if(cv.parentElement)for(const x of cv.parentElement.querySelectorAll(':scope>canvas.map-fx'))if(x!==ov)x.remove();}
  let f=cv._mfx;if(!f||f.ov!==ov){f={cv,ov,kind,vis:true,gl:[],sf:null,mig:null,lights:[],hov:-1,hovA:1,prev:-1,prevA:0,last:0,lt:0};cv._mfx=f;MFX.add(f);mfxObserve(f);}
  if(ov.width!==cv.width||ov.height!==cv.height){ov.width=cv.width;ov.height=cv.height;}
  Object.assign(f,{s,ox,oy,w,h,dpr,col,dk:rlfDark(col)});
  if(f.held&&!mapMoving(cv))f.held=false;
  if(mfxTilted(cv))mfxPersp(cv.parentElement);
  mfxBuild(f,T);
  if(kind==='main'){mfxWatch();mfxTake(f,T);}
  const now=performance.now();f.last=now;mfxFrame(f,now);mfxKick();
}
function mfxObserve(f){
  const wrap=f.cv.parentElement;if(!wrap||!('IntersectionObserver' in window))return;wrap._mfxf=f;
  if(!mfxIO)mfxIO=new IntersectionObserver(es=>{for(const e of es){const q=e.target._mfxf;if(q)q.vis=e.isIntersecting;}mfxKick();});
  mfxIO.observe(wrap);
}
function mfxDrop(f){MFX.delete(f);const wrap=f.cv.parentElement;if(mfxIO&&wrap)mfxIO.unobserve(wrap);f.cv._mfx=null;}
function mfxBusy(f,rm){return MFX_LAYERS.some(L=>{try{return !!(L.busy&&L.busy(f,rm));}catch(e){return false;}})||(f.kind==='main'&&mfxEv.length>0)||(f.hov>=0&&f.hovA<1)||f.prevA>0||(!rm&&(f.gl.length>0||!!f.sf||!!(f.mig&&f.mig.length)));}
function mfxKick(){if(!mfxRaf&&!document.hidden&&MFX.size)mfxRaf=requestAnimationFrame(mfxTick);}
/* The sea at rest (2026-11-20). It moved at 30 frames a second while the page was in use, 12 after 20 seconds without
   a touch and 4 after two minutes, for as long as the map stayed open: about a fourteenth of a laptop's main thread
   and half of a phone's, with nobody looking. Now the glints, the surf and the pulse of claimable land move at 15
   frames a second (MFX_AMB), slow enough to read the same, and stop 30 seconds after the last touch, key, wheel or
   scroll (MFX_PARK), or when the window loses focus: the last frame stays on screen, and every 10 seconds
   (MFX_NIGHT_EVERY) a frame is drawn with the sea held still, so the night shade still follows the game's day. Any
   input or the window's focus sets it going again (mfxWake). Claims, conquests and hover fades keep 30 frames a
   second and are never held. */
/* EDICTUM_MFX_PARK and EDICTUM_MFX_NIGHT: the tests' shorter waits */
const MFX_AMB=1000/15,MFX_PARK=Math.max(500,Number(window.EDICTUM_MFX_PARK)||30000),MFX_NIGHT_EVERY=Math.max(500,Number(window.EDICTUM_MFX_NIGHT)||10000);
let mfxBlur=false,mfxParkT=0,mfxParkOn=false,mfxFocusAt=0;
/* coming back to the window counts as a touch */
function mfxParked(){let last=0;try{last=QUIET.last;}catch(e){}return mfxBlur||Date.now()-Math.max(last,mfxFocusAt)>MFX_PARK;}
function mfxTick(ts){
  mfxRaf=0;if(mfxParkT){clearTimeout(mfxParkT);mfxParkT=0;}if(document.hidden||mfxFreeze)return;
  const rm=mfxRM(),park=mfxParked();let again=false,held=false;
  for(const f of MFX){if(!f.cv.isConnected){mfxDrop(f);continue;}if(!f.vis||f.held||!mfxBusy(f,rm))continue;
    /* claims, conquests and hover fades keep the full rate, and keep going while the rest holds still */
    const fast=(f.kind==='main'&&mfxEv.length)||f.prevA>0||(f.hov>=0&&f.hovA<1);
    if(park&&!fast){held=true;if(mfxNightOn&&ts-f.last>=MFX_NIGHT_EVERY-4){f.last=ts;mfxFrame(f,f.lt||ts);}continue;}
    again=true;if(ts-f.last>=(fast?MFX_STEP:MFX_AMB)-4){f.last=ts;mfxFrame(f,ts);}}
  mfxParkOn=held&&!again;
  if(again)mfxRaf=requestAnimationFrame(mfxTick);
  else if(held&&mfxNightOn)mfxParkT=setTimeout(()=>{mfxParkT=0;mfxKick();},MFX_NIGHT_EVERY);
}
function mfxWake(){if(!mfxParkOn)return;mfxParkOn=false;mfxKick();}
for(const t of ['pointerdown','pointermove','keydown','wheel','touchstart','scroll'])window.addEventListener(t,mfxWake,{capture:true,passive:true});
window.addEventListener('blur',()=>{mfxBlur=true;});
window.addEventListener('focus',()=>{mfxBlur=false;mfxFocusAt=Date.now();mfxWake();});
/* hover moves to the overlay: a quick fade in and out instead of a full redraw */
function mfxHover(cv){const f=cv&&cv._mfx;if(!f||!f.ov.isConnected)return false;if(f.held)return true;if(mfxRM()||!f.vis)mfxFrame(f,performance.now());mfxKick();return true;}
/* while the map moves the overlay's sea, coasts, migrants and hover pause and leave it; only the night
   shade is drawn again for each frame, at the moving view, so the shade has no edge; drawMap lets go when
   the map settles */
function mfxHold(cv,on){const f=cv&&cv._mfx;if(!f)return;f.held=on;if(on)f.stale=true;}
function mfxFollow(cv,s,ox,oy){
  const f=cv._mfx;if(!f||!f.held)return;const g=f.ov.getContext('2d');if(!g)return;
  if(f.stale||f.nightOn||mfxNightOn){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,f.ov.width,f.ov.height);f.stale=false;f.nightOn=false;}
  if(mfxNightOn){g.setTransform(f.dpr,0,0,f.dpr,0,0);g.globalAlpha=1;mfxNight({...f,s,ox,oy,lights:[]},g);f.nightOn=true;}
}

/* what the current view needs: open-sea glints, surf rings along the coasts, migrant routes, lights */
function mfxBuild(f,T){
  const {s,ox,oy,w,h}=f,hx=s*HEX_W,RR=1.5*HEX_R,gl=[];
  const c0=Math.max(0,Math.floor(-ox/s/HEX_W)-1),c1=Math.min(MAP.COLS-1,Math.ceil((w-ox)/s/HEX_W)),r0=Math.max(0,Math.floor((-oy/s-HEX_R)/RR)-1),r1=Math.min(MAP.ROWS-1,Math.ceil((h-oy)/s/RR)+1);
  const p=Math.min(1,2.6*HEX_R*HEX_R*s*s/2300),gL=Math.max(3.5,Math.min(12,hx*0.3));
  const sf=hx>=9?[0,1,2].map(()=>[new Path2D(),new Path2D(),new Path2D()]):null,ms=hx>=26?[1.12,1.27,1.43]:[1.16,1.36,1.56];let ns=0;
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
    const i=r*MAP.COLS+c,t=MAP.T[i],x=MAP.cx[i]*s+ox,y=MAP.cy[i]*s+oy;
    if(t===0){const u=(Math.imul(i+7,2654435761)>>>0)/4294967296;if(u<p&&gl.length<1200)gl.push(x+((u*7.31)%1-0.5)*hx*0.55,y+((u*13.7)%1-0.5)*hx*0.45,u*97%6.2832,0.5+((u*31.3)%1)*0.7);}
    else if(t>=2&&sf){const grp=sf[(Math.imul(Math.floor(c/3)+Math.floor(r/3)*7,40503)>>>4)%3];for(let d=0;d<6;d++){const j=MAP.nbr[i*6+d];if(j>=0&&MAP.T[j]>=2)continue;const k=(d+1)%6;ns++;
      for(let m=0;m<3;m++){const R=HEX_R*ms[m]*s;grp[m].moveTo(x+HCX[d]*R,y+HCY[d]*R);grp[m].lineTo(x+HCX[k]*R,y+HCY[k]*R);}}}
  }
  f.gl=gl;f.gL=gL;f.sf=ns?sf:null;
  f.mig=null;if(f.kind==='main'&&S.mapMig&&migHits.length){const mx=Math.max(...migHits.map(q=>q.f))||1;
    f.mig=migHits.map((q,k)=>{const cum=[0];for(let j=1;j<q.pts.length;j++)cum.push(cum[j-1]+Math.hypot(q.pts[j][0]-q.pts[j-1][0],q.pts[j][1]-q.pts[j-1][1]));const L=cum[cum.length-1]||1;
      return {pts:q.pts,cum,L,ref:q.ref,n:Math.max(2,Math.round((3+13*Math.sqrt(q.f/mx))*Math.min(1.6,L/160))),rad:Math.max(1.3,Math.min(3.1,q.w*0.34+0.9)),ph:(k*0.37)%1};});}
  const lights=[],sc=i=>[MAP.cx[i]*s+ox,MAP.cy[i]*s+oy],inV=(x,y)=>x>-20&&y>-20&&x<w+20&&y<h+20;
  if(f.kind!=='atlas'){T.list.forEach((x,i)=>{if(!T.count[i])return;const [a,b]=sc(x.cap);if(inV(a,b))lights.push(a,b,1);});
    if(f.kind==='main')try{for(const ct of cityState(T).all){if(!ct.active||ct.cap)continue;const [a,b]=sc(ct.c);if(inV(a,b))lights.push(a,b,0);}}catch(e){}}
  f.lights=lights;
  for(const L of MFX_LAYERS)if(L.build)try{L.build(f,T);}catch(e){}
}
function mfxFrame(f,now){
  const g=f.ov.getContext('2d');if(!g)return;const t0=performance.now(),rm=mfxRM(),t=now/1000,dt=f.lt?Math.min(0.1,Math.max(0,(now-f.lt)/1000)):0;f.lt=now;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,f.ov.width,f.ov.height);g.setTransform(f.dpr,0,0,f.dpr,0,0);g.globalAlpha=1;
  if(!rm)mfxSea(f,g,t);
  if(mfxNightOn)mfxNight(f,g);
  if(!rm&&f.mig)mfxMig(f,g,t);
  /* the layers on each turn of the globe on screen (see the globe); hover fades once a frame, on the last */
  const OX=f.ox,turns=mapTurns(OX,f.s,f.w,HEX_W*f.s);
  try{turns.forEach((o,k)=>{f.ox=o;
    for(const L of MFX_LAYERS){g.save();try{L.draw(f,g,t,rm,now);}catch(e){}g.restore();}
    if(f.kind==='main'&&mfxEv.length)mfxEvents(f,g,now,rm);
    mfxHoverDraw(f,g,k===turns.length-1?dt:0,rm);});}finally{f.ox=OX;}
  mfxFrames++;mfxCost+=performance.now()-t0;
}
function mfxSea(f,g,t){
  const dk=f.dk,ink=dk?'#86b9bb':'#ffffff',gl=f.gl,L=f.gL;
  if(gl.length){const ps=[new Path2D(),new Path2D(),new Path2D()];
    for(let k=0;k<gl.length;k+=4){const a=Math.sin(t*gl[k+3]+gl[k+2]);if(a<0.2)continue;const p=ps[a<0.5?0:a<0.8?1:2],x=gl[k]+Math.sin(t*0.4+gl[k+2])*L*0.45,y=gl[k+1];
      p.moveTo(x-L,y);p.quadraticCurveTo(x-L*0.5,y-L*0.32,x,y);p.quadraticCurveTo(x+L*0.5,y+L*0.32,x+L,y);}
    g.lineWidth=1;g.lineCap='round';g.strokeStyle=ink;const A=dk?[0.16,0.3,0.46]:[0.26,0.46,0.7];for(let q=0;q<3;q++){g.globalAlpha=A[q];g.stroke(ps[q]);}}
  if(f.sf){g.lineWidth=f.s*HEX_W>=26?1.3:1;g.strokeStyle=ink;const P=5.4,A=(dk?[0.4,0.26,0.16]:[0.62,0.4,0.24]);
    for(let gr=0;gr<3;gr++)for(let m=0;m<3;m++){const v=Math.sin(2*Math.PI*(t/P-gr/3+m*0.13));if(v<=0)continue;g.globalAlpha=A[m]*v*v*v;g.stroke(f.sf[gr][m]);}}
  g.globalAlpha=1;
}
function mfxNight(f,g){
  const {s,ox,w,h,dk}=f,Wp=2.5*MAP.W,ph=mfxPhase(),xs=MAP.W*0.5-Wp*ph,K=24,na=dk?0.26:0.12,da=dk?0.05:0.08,nc=dk?[2,6,18]:[16,26,74],dc=[255,150,64];
  const nAt=x=>{const c=Math.cos(2*Math.PI*((x-ox)/s-xs)/Wp);return [mfxSm(0.2,-0.34,c),Math.max(0,1-Math.abs(c+0.06)/0.26)];};
  /* a shade too faint to see (under about 1% anywhere on screen) is not drawn: it would cost a full-canvas fill every frame */
  const gr=g.createLinearGradient(0,0,w,0);let any=false;
  for(let k=0;k<=K;k++){const [n,d]=nAt(w*k/K),an=na*n,ad=da*d*(1-n),a=an+ad;if(a>0.012)any=true;const m=a>0?ad/a:0;
    gr.addColorStop(k/K,`rgba(${Math.round(nc[0]+(dc[0]-nc[0])*m)},${Math.round(nc[1]+(dc[1]-nc[1])*m)},${Math.round(nc[2]+(dc[2]-nc[2])*m)},${a.toFixed(3)})`);}
  if(!any)return;g.fillStyle=gr;g.fillRect(0,0,w,h);
  const L=f.lights;if(!L.length)return;
  if(!mfxSprite){mfxSprite=document.createElement('canvas');mfxSprite.width=mfxSprite.height=32;const q=mfxSprite.getContext('2d'),rg=q.createRadialGradient(16,16,0,16,16,16);rg.addColorStop(0,'rgba(255,226,160,1)');rg.addColorStop(0.25,'rgba(255,196,110,.55)');rg.addColorStop(1,'rgba(255,170,80,0)');q.fillStyle=rg;q.fillRect(0,0,32,32);}
  for(let k=0;k<L.length;k+=3){const [n]=nAt(L[k]);if(n<0.15)continue;const r=L[k+2]?13:9;g.globalAlpha=Math.min(1,(n-0.15)*1.3)*(dk?0.9:0.75);g.drawImage(mfxSprite,L[k]-r,L[k+1]-r,2*r,2*r);}
  g.globalAlpha=1;
}
function mfxMig(f,g,t){
  g.lineWidth=1;
  for(const ref of [false,true]){g.beginPath();let any=false;
    for(const r of f.mig){if(r.ref!==ref)continue;const sp=ref?44:34;
      for(let j=0;j<r.n;j++){const u=(t*sp/r.L+j/r.n+r.ph)%1,d=u*r.L;let q=1;while(q<r.cum.length-1&&r.cum[q]<d)q++;
        const a=r.pts[q-1],b=r.pts[q],v=(d-r.cum[q-1])/((r.cum[q]-r.cum[q-1])||1),x=a[0]+(b[0]-a[0])*v,y=a[1]+(b[1]-a[1])*v,rr=r.rad*Math.min(1,Math.sin(Math.PI*u)*2.4);
        if(rr<0.35)continue;g.moveTo(x+rr,y);g.arc(x,y,rr,0,6.2832);any=true;}}
    if(!any)continue;g.fillStyle=f.col.sheet;g.fill();g.strokeStyle=ref?f.col.down:f.col.accent;g.stroke();}
}

/* New claims and conquests, in your record or any player's, become events on the main map */
function mfxDocs(){const o=[];if(S.nation)o.push([myId(),S.nation]);if(S.mode!=='local'&&S.world)for(const id of Object.keys(S.world))if(id!==S.uid&&S.world[id])o.push([id,S.world[id]]);return o;}
function mfxWatch(){
  if(mfxRef[0]===S.nation&&mfxRef[1]===S.world)return;mfxRef=[S.nation,S.world];
  if(!mfxSeen)mfxSeen=new Map();const now=Date.now(),mt=a=>a.reduce((m,e)=>e&&e.t>m?e.t:m,0);
  for(const [id,d] of mfxDocs()){
    const cl=Array.isArray(d.claims)?d.claims:[],cq=Array.isArray(d.conq)?d.conq:[],p=mfxSeen.get(id);
    mfxSeen.set(id,{cl:Math.max(p?p.cl:0,mt(cl)),cq:Math.max(p?p.cq:0,mt(cq))});if(!p)continue;
    const nc=cl.filter(e=>e&&e.t>p.cl&&e.t>now-60000&&e.c>=0&&e.c<MAP.N).map(e=>e.c);if(nc.length&&nc.length<=150)MFXQ.push({k:'claim',id,cells:nc,at:now});
    for(const e of cq)if(e&&e.t>p.cq&&e.t>now-60000&&e.c>=0&&e.c<MAP.N)MFXQ.push({k:'conq',id,cells:[e.c],at:now});
  }
  if(MFXQ.length>40)MFXQ.splice(0,MFXQ.length-40);
}
function mfxTake(f,T){
  const now=Date.now();
  while(MFXQ.length){const q=MFXQ.shift();if(now-q.at>8000)continue;const ev={...q,t0:performance.now()};
    if(q.k==='claim'){const o=T.byId[q.id];ev.col=o!==undefined?T.list[o].col:f.col.accent;mfxClaimGeo(ev,T,o);}else ev.col=f.col.down;
    mfxEv.push(ev);}
}
function mfxClaimGeo(ev,T,o){
  const set=new Set(ev.cells),c0=ev.cells[0],segs=[];ev.dist=ev.cells.map(c=>hexDist(c,c0));ev.md=Math.max(1,...ev.dist);
  for(const i of ev.cells){const x=MAP.cx[i],y=MAP.cy[i];for(let d=0;d<6;d++){const j=MAP.nbr[i*6+d];if(j>=0&&(o!==undefined?T.owner[j]===o:set.has(j)))continue;const k=(d+1)%6;segs.push([x+HCX[d]*HEX_R,y+HCY[d]*HEX_R,x+HCX[k]*HEX_R,y+HCY[k]*HEX_R]);}}
  const key=(x,y)=>Math.round(x*4)+','+Math.round(y*4),at=new Map();
  segs.forEach((q,k)=>{for(const e of [key(q[0],q[1]),key(q[2],q[3])]){let a=at.get(e);if(!a)at.set(e,a=[]);a.push(k);}});
  const used=new Uint8Array(segs.length),chains=[];
  for(let k=0;k<segs.length;k++){if(used[k])continue;used[k]=1;const pts=[[segs[k][0],segs[k][1]],[segs[k][2],segs[k][3]]];
    for(;;){const [x,y]=pts[pts.length-1],kk=key(x,y),nx=(at.get(kk)||[]).find(m=>!used[m]);if(nx===undefined)break;used[nx]=1;const q=segs[nx];pts.push(key(q[0],q[1])===kk?[q[2],q[3]]:[q[0],q[1]]);}
    let L=0;for(let j=1;j<pts.length;j++)L+=Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]);chains.push({pts,L});}
  ev.chains=chains;
  /* your own claim: once the chain is drawn, the whole border pulses */
  if(o!==undefined&&T.list[o].me&&typeof Path2D==='function'){const rim=new Path2D();
    for(let i=0;i<MAP.N;i++){if(T.owner[i]!==o)continue;const x=MAP.cx[i],y=MAP.cy[i];for(let d=0;d<6;d++){const j=MAP.nbr[i*6+d];if(j>=0&&T.owner[j]===o)continue;const k=(d+1)%6;rim.moveTo(x+HCX[d]*HEX_R,y+HCY[d]*HEX_R);rim.lineTo(x+HCX[k]*HEX_R,y+HCY[k]*HEX_R);}}
    ev.rim=rim;}
}
function mfxEvents(f,g,now,rm){
  g.setTransform(f.dpr*f.s,0,0,f.dpr*f.s,f.dpr*f.ox,f.dpr*f.oy);const s=f.s,col=f.col;g.lineJoin='round';g.lineCap='round';
  mfxEv=mfxEv.filter(ev=>{
    const u=(now-ev.t0)/1000;if(u<0)return true;
    if(rm||(typeof axNoFlash==='function'&&axNoFlash())){if(u>1.2||(typeof axStill==='function'&&axStill()))return false;g.globalAlpha=0.5*(1-u/1.2);g.beginPath();for(const c of ev.cells)hexFill(g,c,HEX_R);g.fillStyle=ev.col;g.fill();g.globalAlpha=1;return true;}
    if(ev.k==='claim'){
      if(u>(ev.rim?2.6:2.3))return false;
      if(ev.rim){const v=(u-1.3)/1.25;if(v>0&&v<1){const a=Math.sin(Math.PI*v);g.globalAlpha=0.8*a;g.strokeStyle=col.accent;g.lineWidth=(2+4.5*a)/s;g.stroke(ev.rim);g.globalAlpha=1;}}
      ev.cells.forEach((c,k)=>{const x=(u-0.6*ev.dist[k]/ev.md)/1.05;if(x<=0||x>=1)return;const a=x<0.14?mfxSm(0,0.14,x):1-mfxSm(0.3,1,x);g.beginPath();hexPath(g,c,HEX_R+0.4);g.globalAlpha=0.72*a;g.fillStyle=ev.col;g.fill();
        if(x<0.4){g.globalAlpha=0.55*(1-x/0.4);g.fillStyle=col.sheet;g.fill();}});
      const p=mfxSm(0,1,(u-0.1)/1.25),fa=u<1.55?1:Math.max(0,1-(u-1.55)/0.7);
      if(fa>0){g.globalAlpha=fa;g.strokeStyle=col.ink;g.lineWidth=3.2/s;const nibs=[];
        for(const ch of ev.chains){const d=ch.L*p;g.setLineDash([d,ch.L+1]);g.beginPath();g.moveTo(ch.pts[0][0],ch.pts[0][1]);for(let j=1;j<ch.pts.length;j++)g.lineTo(ch.pts[j][0],ch.pts[j][1]);g.stroke();
          if(p>0&&p<1){let r=d;for(let j=1;j<ch.pts.length;j++){const a=ch.pts[j-1],b=ch.pts[j],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(r<=l){nibs.push([a[0]+(b[0]-a[0])*r/l,a[1]+(b[1]-a[1])*r/l]);break;}r-=l;}}}
        g.setLineDash([]);if(nibs.length){g.beginPath();for(const [x,y] of nibs){g.moveTo(x+3.4/s,y);g.arc(x,y,3.4/s,0,Math.PI*2);}g.fillStyle=col.sheet;g.fill();g.lineWidth=1.6/s;g.stroke();}}
      g.globalAlpha=1;return true;
    }
    if(u>4.8)return false;
    const c=ev.cells[0],x=MAP.cx[c],y=MAP.cy[c],dk=f.dk;
    if(u<0.55){const a=Math.pow(1-u/0.55,1.4),rg=g.createRadialGradient(x,y,0,x,y,HEX_R*1.9);rg.addColorStop(0,'rgba(255,250,228,1)');rg.addColorStop(0.35,'rgba(255,206,120,.85)');rg.addColorStop(1,'rgba(255,150,60,0)');g.globalAlpha=a;g.fillStyle=rg;g.beginPath();g.arc(x,y,HEX_R*1.9,0,Math.PI*2);g.fill();}
    if(u<1.1){const a=1-u/1.1;g.globalAlpha=a;g.beginPath();g.arc(x,y,HEX_R*(0.8+2.8*mfxSm(0,1,u/1.1)),0,Math.PI*2);g.strokeStyle=col.down;g.lineWidth=(3*a+0.6)/s;g.stroke();}
    const fade=1-mfxSm(2.9,4.8,u),fl=0.8+0.12*Math.sin(u*6.8)+0.08*Math.sin(u*15.1);
    if(u>0.12){g.globalAlpha=0.78*fade*fl*Math.min(1,(u-0.12)/0.3);g.beginPath();hexPath(g,c,HEX_R*0.94);const rg=g.createRadialGradient(x,y+1.5,0,x,y,HEX_R);rg.addColorStop(0,'#ffd27a');rg.addColorStop(0.4,'#ee6a2c');rg.addColorStop(1,'rgba(110,22,12,.35)');g.fillStyle=rg;g.fill();}
    g.fillStyle='#ffd88a';
    for(let j=0;j<9;j++){const a=u-0.1-j*0.12;if(a<0||a>1.2)continue;const q=(j*0.618)%1;g.globalAlpha=(1-a/1.2)*fade;g.beginPath();g.arc(x+(q-0.5)*12+a*3,y-a*(10+q*9),0.9,0,Math.PI*2);g.fill();}
    g.fillStyle=dk?'#a7aeac':'#4f4744';
    for(let j=0;j<9;j++){const a=u-0.25-j*0.36;if(a<0||a>2.1)continue;g.globalAlpha=0.36*(1-a/2.1)*fade;g.beginPath();g.arc(x+Math.sin(j*2.1+a*1.3)*2.5+a*4.5,y-2-a*10,2+a*3.4,0,Math.PI*2);g.fill();}
    g.globalAlpha=1;return true;
  });
  g.setTransform(f.dpr,0,0,f.dpr,0,0);
}
function mfxHoverDraw(f,g,dt,rm){
  const cur=parseInt(f.cv.dataset.hover||'-1',10);
  if(cur!==f.hov){if(f.hov>=0){f.prev=f.hov;f.prevA=f.hovA;}f.hov=cur;f.hovA=0;}
  f.hovA=rm?1:Math.min(1,f.hovA+dt/0.12);f.prevA=rm?0:Math.max(0,f.prevA-dt/0.18);
  if(!(f.hov>=0)&&!(f.prev>=0&&f.prevA>0))return;
  g.setTransform(f.dpr*f.s,0,0,f.dpr*f.s,f.dpr*f.ox,f.dpr*f.oy);g.lineJoin='round';
  const one=(c,a)=>{if(a<=0)return;g.beginPath();for(const x of pkmHover(f.cv,c))hexPath(g,x,HEX_R);g.globalAlpha=0.2*a;g.fillStyle=f.col.sheet;g.fill();g.globalAlpha=a;g.lineWidth=1.7/f.s;g.strokeStyle=f.col.ink;g.stroke();};
  if(f.prev>=0&&f.prev!==f.hov)one(f.prev,f.prevA);if(f.hov>=0)one(f.hov,1-(1-f.hovA)*(1-f.hovA));
  g.globalAlpha=1;g.setTransform(f.dpr,0,0,f.dpr,0,0);
}

/* the legend's day-and-night switch and the map's tilt button */
function mfxToggles(){return `<label class="mig-tog mfx-tog" title="A faint shadow follows the time of day in the game: one game day lasts about eight minutes"><input type="checkbox" data-mfx="night"${mfxNightOn?' checked':''}> Day and night</label>`;}
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||el.dataset.mfx!=='night')return;mfxNightOn=el.checked;mfxSetPref('night',mfxNightOn);for(const f of MFX)if(f.cv.isConnected)mfxFrame(f,performance.now());});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="map-tilt"]');if(!el)return;
  mfxTilt=!mfxTilt;mfxSetPref('tilt',mfxTilt);el.setAttribute('aria-pressed',String(mfxTilt));
  const wrap=el.closest('.map-wrap');if(!wrap)return;wrap.classList.toggle('tilted',mfxTilt);mfxPersp(wrap);
  const cv=wrap.querySelector('canvas.map-cv');if(cv){cv.dataset.hover='-1';drawMap(cv);}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)mfxKick();});
try{const mq=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');if(mq&&mq.addEventListener)mq.addEventListener('change',()=>{redrawMaps();mfxKick();});}catch(e){}

