/* ───────── the New Year 2027 gift ─────────
   The owner asked (13 December 2026) for a special gift: a pop-up at 00:01 on 1 January 2027, or at the first visit after
   it, saying "Happy New Year from the Edictum team! May 2027 bring your nation growth and prosperity. Here is a special
   gift.", over a background of fireworks, with five boxes, each opened with a click and each holding customisations:
     1  the New Year's Eve Gala, a complete office for Redecorate (src/office/decor.json set 'newyear': the Ballroom
        parquet, Confetti paper, Champagne walls, the Midnight rug, the Gala sofa, the Countdown desk, the Star lamp and
        the Champagne tower), locked like the Winter Lodge until this box is open (OFC_GIFT_SETS)
     2  the Stroke of Midnight card pattern (p-midnight) and the New Year Gala letter paper (lp-ny-gala)
     3  the Firework Pink map colour (NY27_MC, in the helpers: ctgMcOk reads n.ny27) and the Sparkler border (tb-sparkler)
     4  the Toasting flutes, a charge for the arms and an emblem for the flag (c-toast, e-toast), and the Fireworks flag
        pattern (fp-fireworks, falling back to Plain)
     5  for the passport: the Midnight entry stamp (ps-midnight), Champagne pages (pt-champagne), the Streamers page print
        (pg-streamers) and the Fireworks UV mark (pu-fireworks, what the pages show under the UV lamp)
   "00:01 on 1 January" is the player's own clock, as the festive logos are; the pop-up is offered until the end of
   January (NY27_UNTIL), and a nation that has opened a box may come back for the rest at any time. Every player
   nation gets it, founded before the New Year or during January. n.ny27 keeps the boxes opened as bits (ny27Bits, in
   the helpers: 1, 2, 4, 8, 16), public, so others see the office, the arms, the flag, the map colour and the stamp.
   Closed with a box still shut, it comes back on the next visit. It never opens over another gift's pop-up and waits
   for the milestone gifts that are due; the founders' gift waits for it. */
const NY27_ALL=31,NY27_KS=[1,2,4,8,16];
/* from 00:01 on 1 January 2027 until the end of January, by the player's own clock */
const NY27_FROM=new Date(2027,0,1,0,1).getTime(),NY27_UNTIL=new Date(2027,1,1).getTime();
const NY27={later:false};
/* the time the gift goes by: the clock, or the browser tests' moment (window.EDICTUM_NY27, a time in ms) */
const ny27Now=()=>typeof window.EDICTUM_NY27==='number'?window.EDICTUM_NY27:Date.now();
const ny27Open=t=>t>=NY27_FROM&&t<NY27_UNTIL;
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.ny27)?d.ny27&NY27_ALL:0;if(v)n.ny27=v;else delete n.ny27;});
const ny27Due=n=>!!n&&!n.npc&&!!n.name&&+n.founded>0&&ny27Bits(n)!==NY27_ALL&&(ny27Bits(n)>0||ny27Open(ny27Now()));

/* the boxes' unlocks (the office and the map colour are not unlocks: OFC_GIFT_SETS and ctgMcOk read n.ny27 themselves) */
const NY27_U={2:['p-midnight','lp-ny-gala'],4:['tb-sparkler'],8:['c-toast','e-toast','fp-fireworks'],16:['ps-midnight','pt-champagne','pg-streamers','pu-fireworks']};
const NY27_UALL=Object.values(NY27_U).flat();
Object.assign(UNLOCKS,{'p-midnight':{k:'pattern',n:'Stroke of Midnight',src:'ny27'},'lp-ny-gala':{k:'paper',n:'New Year Gala',src:'ny27'},
  'tb-sparkler':{k:'boundary',n:'Sparkler',src:'ny27'},'c-toast':{k:'charge',n:'Toasting flutes',src:'ny27'},'e-toast':{k:'emblem',n:'Toasting flutes',src:'ny27'},
  'fp-fireworks':{k:'fpat',n:'Fireworks',src:'ny27'},'ps-midnight':{k:'ppshape',n:'Midnight',src:'ny27'},'pt-champagne':{k:'pptint',n:'Champagne',src:'ny27'},
  'pg-streamers':{k:'pppat',n:'Streamers',src:'ny27'},'pu-fireworks':{k:'ppuv',n:'Fireworks',src:'ny27'}});
UNLOCK_SOURCES.push({earned:n=>{if(!n||n.npc)return [];const b=ny27Bits(n);return NY27_KS.filter(k=>(b&k)&&NY27_U[k]).flatMap(k=>NY27_U[k]);},
  how:id=>NY27_UALL.includes(id)?'A New Year gift from the Edictum team, for 2027.':null});
const NY27_Q=v=>(Math.round(v*10)/10).toString();
/* a firework: rays out from cx,cy (radius R), a spark at the end of each; the same for the same seed */
function ny27Burst(cx,cy,R,n,seed){const r=rng(seed||1);let d='',s='';
  for(let i=0;i<n;i++){const a=i*2*Math.PI/n+(r()-.5)*.14,r0=R*(.26+r()*.08),r1=R*(.74+r()*.26),c=Math.cos(a),si=Math.sin(a);
    d+=`M${NY27_Q(cx+r0*c)},${NY27_Q(cy+r0*si)}L${NY27_Q(cx+r1*c)},${NY27_Q(cy+r1*si)}`;s+=`M${NY27_Q(cx+(r1+R*.09)*c)},${NY27_Q(cy+(r1+R*.09)*si)}h.01`;}
  return {d,s};}
/* a four-pointed spark */
const ny27Spark=(x,y,k)=>`M${NY27_Q(x)},${NY27_Q(y-k)}L${NY27_Q(x+k*.28)},${NY27_Q(y-k*.28)}L${NY27_Q(x+k)},${NY27_Q(y)}L${NY27_Q(x+k*.28)},${NY27_Q(y+k*.28)}L${NY27_Q(x)},${NY27_Q(y+k)}L${NY27_Q(x-k*.28)},${NY27_Q(y+k*.28)}L${NY27_Q(x-k)},${NY27_Q(y)}L${NY27_Q(x-k*.28)},${NY27_Q(y-k*.28)}Z`;

/* ── box 2: the Stroke of Midnight card pattern: a clock at midnight on the right, both hands on twelve, its hours in
   Roman numerals, and fireworks going off across the rest of the card ── */
const NY27_ROMAN=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
function ny27PatBody(seed){
  const r=rng(seed||27),cx=835,cy=160;
  let o=`<circle cx="${cx}" cy="${cy}" r="132"/><circle cx="${cx}" cy="${cy}" r="125" stroke-opacity=".6"/><circle cx="${cx}" cy="${cy}" r="12" stroke-opacity=".7"/>`;
  let tk='';for(let i=0;i<60;i++){const a=i*Math.PI/30-Math.PI/2,big=i%5===0,r0=big?103:110,r1=116;tk+=`M${NY27_Q(cx+r0*Math.cos(a))},${NY27_Q(cy+r0*Math.sin(a))}L${NY27_Q(cx+r1*Math.cos(a))},${NY27_Q(cy+r1*Math.sin(a))}`;}
  o+=`<path d="${tk}" stroke-width="1.3"/>`;
  for(let i=0;i<12;i++){const a=i*Math.PI/6-Math.PI/2;o+=`<text x="${NY27_Q(cx+84*Math.cos(a))}" y="${NY27_Q(cy+84*Math.sin(a)+6)}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="17" fill="currentColor" stroke="none">${NY27_ROMAN[i]}</text>`;}
  o+=`<path d="M${cx},${cy+16}L${cx-5},${cy}L${cx},${cy-56}L${cx+5},${cy}Z M${cx},${cy+20}L${cx-3},${cy}L${cx},${cy-80}L${cx+3},${cy}Z" stroke-width="1.3" stroke-linejoin="round"/>`;
  /* the fireworks: five bursts of rays, a spark at each end, smaller ones further off, and stars */
  for(const [x,y,R,n] of [[560,96,70,22],[420,214,52,18],[650,240,44,16],[300,92,38,14],[210,226,30,12]]){const b=ny27Burst(x,y,R,n,hash('ny'+x+':'+seed));
    o+=`<path d="${b.d}" stroke-width="1.3" stroke-linecap="round"/><path d="${b.s}" stroke-width="3.4" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="2.6" fill="currentColor" stroke="none"/>`;}
  let sp='';for(let i=0;i<16;i++){const x=40+r()*640,y=24+r()*272,k=3+r()*5;sp+=ny27Spark(x,y,k);}
  return o+`<path d="${sp}" fill="currentColor" fill-opacity=".5" stroke="none"/>`;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-midnight')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${ny27PatBody(seed)}</g></svg>`;
})(czPatSVG);

/* ── box 2: the New Year Gala letter paper: champagne paper under a double gold rule, fireworks in the top corner and
   a smaller one at the foot, a scatter of confetti across the head ── */
function ny27PaperURI(par,big){
  let o='';const r=rng(big?2027:1231),cols=['#c9a04a','#d94a86','#2f9ea3','#a67c2e'];
  const at=big?[[150,52,44,20,0],[86,30,22,14,1],[184,112,18,12,2]]:[[48,150,30,16,1],[96,176,16,10,2]];
  for(const [x,y,R,n,c] of at){const b=ny27Burst(x,y,R,n,x*7+y);o+=`<path d='${b.d}' stroke='${cols[c]}' stroke-width='1.5' stroke-linecap='round' fill='none'/><path d='${b.s}' stroke='${cols[c]}' stroke-width='3' stroke-linecap='round'/>`;}
  if(big)for(let i=0;i<22;i++){const x=r()*200,y=r()*40;o+=`<rect x='${NY27_Q(x)}' y='${NY27_Q(y)}' width='5' height='2.2' fill='${cols[i%4]}' transform='rotate(${NY27_Q(r()*180)} ${NY27_Q(x)} ${NY27_Q(y)})'/>`;}
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' preserveAspectRatio='${par} meet'><g opacity='.6'>${o}</g></svg>`);
}
LP_X['lp-ny-gala']={n:'New Year Gala',bg:'#fbf5e4',ink:'#1b2350',bd:'#c9a04a',acc:'#a67c2e',g:'✦',bw:'2px',ff:'Georgia,serif',sh:'inset 0 0 0 3px #fbf5e4,inset 0 0 0 4px #c9a04a',
  pat:`url("${ny27PaperURI('xMaxYMin',1)}"),url("${ny27PaperURI('xMinYMax',0)}")`,ps:'100% 100%,100% 100%',pr:'no-repeat,no-repeat'};
{const v=LP_X['lp-ny-gala'];try{const el=document.createElement('style');el.id='lp-papers-ny27';
  el.textContent=`.lp-ny-gala{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-bw:${v.bw};--lp-sh:${v.sh};--lp-ff:${v.ff}}`;
  document.head.appendChild(el);}catch(e){}}

/* ── box 3: the Sparkler border on the map: a gold fuse along the border, glowing beads of light on it, and pink and
   teal sparks between them (the dash lengths are map units, so each hex side takes the same six) ── */
CTG_TB.push('tb-sparkler');
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-sparkler')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R;
  g.lineJoin='round';g.lineCap='round';g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);
  g.strokeStyle=M.col.sheet;g.globalAlpha=0.8;g.lineWidth=Math.max(R*.3,(mine?5:4.2)/s);g.stroke();g.globalAlpha=1;
  g.strokeStyle='#7a5718';g.lineWidth=Math.max(R*.16,(mine?2.6:2)/s);g.stroke();
  g.strokeStyle='#f3d27a';g.lineWidth=Math.max(R*.08,(mine?1.4:1.1)/s);g.stroke();
  g.setLineDash([0.001,R/3]);g.globalAlpha=0.55;g.strokeStyle='#ffd45a';g.lineWidth=Math.max(R*.34,(mine?4.4:3.6)/s);g.stroke();
  g.globalAlpha=1;g.strokeStyle='#fffbe6';g.lineWidth=Math.max(R*.15,(mine?2:1.6)/s);g.stroke();
  g.setLineDash([0.001,R*2/3]);g.lineWidth=Math.max(R*.1,1.2/s);
  g.lineDashOffset=-R/6;g.strokeStyle='#ff3fa4';g.stroke();g.lineDashOffset=-R/2;g.strokeStyle='#3cc4c8';g.stroke();
  g.setLineDash([]);g.lineDashOffset=0;
})(ctgBorder);

/* ── box 4: the Toasting flutes, two flutes of champagne in saltire, their rims touching under a spark; a charge for the
   arms and, through czEmblemSVG, an emblem for the flag. One flute is drawn round its foot and turned each way ── */
const NY27_FLUTE='M-9,0A9,2.8 0 1,0 9,0A9,2.8 0 1,0 -9,0ZM-1.5,-1V-28.5H1.5V-1ZM0,-27C-6.4,-35 -8.4,-52 -7.4,-67H7.4C8.4,-52 6.4,-35 0,-27Z';
const NY27_FT=['transform="translate(25 92) rotate(16)"','transform="translate(75 92) rotate(-16)"'];
czCharge=(f=>function(k,c,d,flat){
  if(k!=='toast')return f.apply(this,arguments);
  let ray='';for(const a of [-160,-130,-100,-80,-50,-20]){const t=a*Math.PI/180;ray+=`M${NY27_Q(50+6*Math.cos(t))},${NY27_Q(19+6*Math.sin(t))}L${NY27_Q(50+13*Math.cos(t))},${NY27_Q(19+13*Math.sin(t))}`;}
  const L=(p,w,x)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w}" stroke-linecap="round"${x?' '+x:''}/>`;
  return czSil([[NY27_FLUTE,0,NY27_FT[0]],[NY27_FLUTE,0,NY27_FT[1]],[ray,2.4]],c,d,flat)
    +NY27_FT.map(t=>L('M-6.6,-57H6.6',1.1,t)+`<g ${t}><circle cx="-2" cy="-47" r="1.2" fill="${d}"/><circle cx="1.8" cy="-40" r="1" fill="${d}"/><circle cx="-.6" cy="-33.5" r=".8" fill="${d}"/></g>`).join('');
})(czCharge);
CZ_CHB.toast='two flutes of champagne in saltire';
EMBLEMS['e-toast']='Toasting flutes';if(!CZ_EMBS.includes('e-toast'))CZ_EMBS.push('e-toast');
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-toast')return f.apply(this,arguments);
  const s=r/42;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-56*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('toast',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);

/* ── box 4: the Fireworks flag pattern: the field, a great burst round the middle in the second colour (the emblem sits
   in its heart, on the field), four smaller bursts in the corners in the second and third, and sparks ── */
const NY27_FG=(()=>{
  const ray=(cx,cy,r0,r1,n,w,rot)=>{let d='';for(let i=0;i<n;i++){const a=(rot||0)+i*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a),px=-s*w/2,py=c*w/2;
      d+=`M${NY27_Q(cx+r0*c+px)},${NY27_Q(cy+r0*s+py)}L${NY27_Q(cx+r1*c)},${NY27_Q(cy+r1*s)}L${NY27_Q(cx+r0*c-px)},${NY27_Q(cy+r0*s-py)}Z`;
      d+=`M${NY27_Q(cx+(r1+w*1.3)*c+w*.7)},${NY27_Q(cy+(r1+w*1.3)*s)}a${NY27_Q(w*.7)},${NY27_Q(w*.7)} 0 1,0 ${NY27_Q(-w*1.4)},0a${NY27_Q(w*.7)},${NY27_Q(w*.7)} 0 1,0 ${NY27_Q(w*1.4)},0Z`;}return d;};
  let sp='';for(const [x,y,k] of [[112,24,5],[190,178,5],[22,104,4],[280,100,4],[150,186,3.5],[146,14,3.5]])sp+=ny27Spark(x,y,k);
  return {b:ray(150,100,40,92,24,5.4,0)+ray(52,46,9,34,14,3.2,.1)+ray(46,160,8,28,12,2.8,.2),c:ray(252,48,9,32,14,3.2,.15)+ray(256,158,10,36,16,3.4,0)+sp};
})();
FG_PAT.fireworks=(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${NY27_FG.b}" fill="${b}"/><path d="${NY27_FG.c}" fill="${c||b}"/>`,150,100,.62];
PATTERNS.fireworks=['Fireworks',3];FG_UNDER.fireworks=0;FG_PU.fireworks='fp-fireworks';FG_PFB.fireworks='plain';

/* ── box 5, the passport: Champagne pages, the Streamers print (ribbons curling across the page, and confetti) and the
   Fireworks UV mark (bursts in the colours a UV lamp brings out); the Midnight stamp is drawn with the others
   (ppStampBody, ppMidnightRim) ── */
PP_TINT['pt-champagne']=['#f7eed6','#c6a65a'];
const NY27_STREAM=(()=>{const r=rng(2027);let d='',cf='';
  for(let k=0;k<7;k++){let x=-20+r()*60,y=20+k*58+r()*20,p=`M${NY27_Q(x)},${NY27_Q(y)}`;const tilt=(r()-.5)*.5;
    while(x<320){const nx=x+26+r()*14,ny=y+tilt*30+(r()-.5)*14,c=(r()<.3)?-1:1;p+=`C${NY27_Q(x+10)},${NY27_Q(y-16*c)} ${NY27_Q(nx-10)},${NY27_Q(ny+16*c)} ${NY27_Q(nx)},${NY27_Q(ny)}`;x=nx;y=ny;}
    d+=p;}
  for(let i=0;i<70;i++){const x=r()*300,y=r()*420,a=r()*Math.PI;cf+=r()<.7?`M${NY27_Q(x)},${NY27_Q(y)}l${NY27_Q(4*Math.cos(a))},${NY27_Q(4*Math.sin(a))}`:'';}
  let st='';for(let i=0;i<18;i++)st+=ny27Spark(r()*300,r()*420,2.2+r()*2);
  return {d,cf,st};})();
ppPagePattern=(f=>function(g,ink){
  if(g!=='pg-streamers')return f.apply(this,arguments);
  return `<path d="${NY27_STREAM.d}" fill="none" stroke="${ink}" stroke-width=".9" stroke-linecap="round"/><path d="${NY27_STREAM.cf}" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/><path d="${NY27_STREAM.st}" fill="${ink}" stroke="none"/>`;
})(ppPagePattern);
PP_UVART['pu-fireworks']=(n,i,r)=>{
  const cols=['#ff6ad5','#59e0ff','#c6ff5c','#f9ff7d','#b58cff'];let o='';const k=i===1?2:4;
  for(let j=0;j<k;j++){const x=50+r()*200,y=i===1?60+r()*110:50+r()*320,R=36+r()*44,b=ny27Burst(x,y,R,16+Math.floor(r()*8),Math.floor(r()*1e6)),c=cols[(i+j)%cols.length];
    o+=`<path d="${b.d}" fill="none" stroke="${c}" stroke-width="1.1" stroke-linecap="round" opacity=".85"/><path d="${b.s}" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`;}
  return o+(i>1?`<text x="150" y="411" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="11" fill="#c6ff5c">${i===PP_SEQ-2?'·':roman(i-1)}</text>`:'');
};

/* ── the pop-up: five boxes in a row, what each holds below them once opened, fireworks behind it all ── */
const NY27_BOX={1:['the New Year’s Eve Gala office','Office'],2:['a card pattern and letter paper','Card & letters'],4:['a map colour and a border','Map'],
  8:['a charge, an emblem and a flag pattern','Flag & arms'],16:['passport stamps, pages and a UV mark','Passport']};
const NY27_OFC=[['th_floor_ballroom','Ballroom parquet','Floor'],['','Confetti paper','Wallpaper'],['','Champagne','Wall colour'],['th_p_c_midnight','Midnight rug','Carpet'],
  ['th_p_s_gala','Gala sofa','Sofa'],['th_p_d_gala','Countdown desk','Desk'],['th_p_l_star','Star lamp','Lamp'],['th_p_m_champtower','Champagne tower','For a corner']];
const NY27_PAPER=`<svg viewBox="0 0 40 30" aria-hidden="true"><rect width="40" height="30" fill="#1b2350"/><path d="${ny27Spark(9,8,3.4)+ny27Spark(29,21,2.6)}" fill="#e3c063"/><rect x="22" y="5" width="5" height="2.2" fill="#e0457b" transform="rotate(30 24.5 6.1)"/><rect x="6" y="20" width="4.4" height="2" fill="#3cc4c8" transform="rotate(-20 8.2 21)"/><circle cx="34" cy="10" r="1" fill="#dfe6ee"/><circle cx="17" cy="26" r=".9" fill="#dfe6ee"/></svg>`;
function ny27Close(){const o=document.getElementById('ny27');if(o)o.remove();}
const ny27HasOfc=n=>!!(n&&n.ofc&&OFC_ROOMS[n.ofc.r]);
function ny27Say(){
  const b=ny27Bits(S.nation),left=NY27_KS.filter(k=>!(b&k)).length,$=id=>document.getElementById(id),say=$('ny27-say'),ok=$('ny27-ok'),go=$('ny27-go'),of=$('ny27-of'),lt=$('ny27-later');
  if(say)say.textContent=!left?'All five gifts are yours. Happy New Year!':left===5?'Click a box to open it.':left===1?'One more box to open.':`${left} more boxes to open.`;
  if(ok)ok.hidden=!!left;if(go)go.hidden=!(b&30);if(of)of.hidden=!(b&1)||!ny27HasOfc(S.nation);if(lt)lt.hidden=!left;
}
function ny27Show(){
  if(document.getElementById('ny27'))return;const n=S.nation,b=ny27Bits(n);
  const seed=hash(String(n.seed||n.name||'ny27')),ord=['first','second','third','fourth','fifth'];
  const li=(pic,nm,what)=>`<li><span class="m200-pic" aria-hidden="true">${pic}</span><span><b>${nm}</b><small>${what}</small></span></li>`;
  const T=f=>{try{return f();}catch(e){return '';}};
  const cols=(n.flag&&Array.isArray(n.flag.c)?n.flag.c:DEF_FLAG.c).slice(0,3);
  const ofc=NY27_OFC.map(([f,nm,what],i)=>`<li><span class="m500-op" aria-hidden="true">${f?`<img src="${OFC_DIR}${f}.webp?v=${OFC_DV}" alt="" loading="lazy" decoding="async">`:i===1?NY27_PAPER:'<i class="m500-paint ny27-paint"></i>'}</span><b>${esc(nm)}</b><small>${esc(what)}</small></li>`).join('');
  const inner={
    1:`<ul class="m100-list m500-ofc">${ofc}</ul>${ny27HasOfc(n)?'':'<p class="hint m500-noofc">Your nation has no office yet. The New Year’s Eve Gala waits in Redecorate for the day it has one.</p>'}`,
    2:`<ul class="m100-list m100-reg m200-reg ny27-reg">${li(`<span class="cz-pt m200-pt">${T(()=>czPatSVG('p-midnight',seed,1))}</span>`,'Stroke of Midnight','Card pattern')
      +li(`<span class="lp-sw ${lpClass('lp-ny-gala')} ny27-lp"><i></i><i></i></span>`,'New Year Gala','Letter paper')}</ul>`,
    4:`<ul class="m100-list m100-reg m200-reg ny27-reg">${li(`<span class="hexchip m200-mc" style="--hx:${NY27_MC}"></span>`,esc(NY27_MCN),'Map colour')
      +li(`<span class="ny27-land">${T(()=>ctgLandSVG(n,{mini:1,tb:'tb-sparkler',col:NY27_MC}))}</span>`,'Sparkler','Border on the map')}</ul>`,
    8:`<ul class="m100-list m100-reg m200-reg ny27-reg">${li(`<svg class="m200-ch" viewBox="0 0 100 100">${czCharge('toast','#f1d785','#3b2a0c')}</svg>`,'Toasting flutes','Charge for your arms and emblem for your flag')
      +li(`<span class="ny27-fp">${T(()=>flagSVG({p:'fireworks',c:cols,e:'none'},''))}</span>`,'Fireworks','Pattern for your flag')}</ul>`,
    16:`<ul class="m100-list m100-reg m200-reg ny27-reg">${li(`<svg class="ny27-ps" viewBox="0 0 122 66">${T(()=>ppStampBody({sh:'ps-midnight',bd:'pb-single',ink:'pi-gold',ic:'',t1:n.name,t2:'2027',nm:n.name},ny27Now(),'ny27ps',false))}</svg>`,'Midnight','Entry stamp')
      +li(`<span class="ny27-pg" style="background:${PP_TINT['pt-champagne'][0]};border-color:${PP_TINT['pt-champagne'][1]}"></span>`,'Champagne','Passport pages')
      +li(`<span class="ny27-pg"><svg viewBox="0 0 300 420"><rect width="300" height="420" fill="${PP_TINT['pt-champagne'][0]}"/><g opacity=".8">${T(()=>ppPagePattern('pg-streamers',PP_TINT['pt-champagne'][1]))}</g></svg></span>`,'Streamers','Page print')
      +li(`<span class="ny27-pg">${T(()=>ppUvTile(n,'pu-fireworks'))}</span>`,'Fireworks','UV mark: what the lamp shows on every page')}</ul>`};
  const box=(k,i)=>`<div class="ny27-gift${b&k?' open':''}" id="ny27-g${k}"><span class="ny27-bx"><button type="button" class="m50-box ny27-b${k}" id="ny27-box${k}" aria-label="Open the ${ord[i]} gift: ${NY27_BOX[k][0]}"${b&k?' disabled':''}><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button></span><p class="ny27-n">${NY27_BOX[k][1]}</p></div>`;
  const card=k=>`<section class="ny27-c" id="ny27-c${k}" aria-label="${esc(NY27_BOX[k][1])}"${b&k?'':' hidden'}><h3 class="ny27-ch">${esc(NY27_BOX[k][1])}</h3>${inner[k]}</section>`;
  const o=document.createElement('div');o.id='ny27';o.className='m50-bg m100-bg ny27-bg';
  o.innerHTML=`<canvas class="ny27-fw" aria-hidden="true"></canvas><div class="m50 m100 ny27" role="dialog" aria-modal="true" aria-labelledby="ny27-h" aria-describedby="ny27-d"><p class="eyebrow">All regions · New Year 2027</p>
  <h2 class="h2" id="ny27-h">Happy New Year from the Edictum team!</h2><p id="ny27-d">May 2027 bring your nation growth and prosperity. Here is a special gift.</p>
  <div class="ny27-row">${NY27_KS.map(box).join('')}</div>
  <div class="ny27-got">${NY27_KS.map(card).join('')}</div>
  <p class="hint m100-say" id="ny27-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="ny27-ok" hidden>Collect</button><button type="button" class="linkish small" id="ny27-go" hidden>Try them on in Customise</button><button type="button" class="linkish small" id="ny27-of" hidden>Furnish your ${esc(ny27HasOfc(n)?ofcGo(n.ofc.r):'office')} for the New Year’s Eve Gala</button></div>
  <button type="button" class="linkish small m50-later" id="ny27-later">Later</button></div>`;
  document.body.appendChild(o);ny27Say();ny27Fireworks(o.querySelector('.ny27-fw'));
  const first=document.querySelector('#ny27 .ny27-gift:not(.open) .m50-box')||document.getElementById('ny27-ok');if(first)first.focus();
}
function ny27OpenBox(k){
  const n=S.nation,b=ny27Bits(n);if(!ny27Due(n)||!NY27_KS.includes(k)||(b&k))return;
  const m=clone(n);m.ny27=b|k;commit(m);
  const g=document.getElementById('ny27-g'+k),c=document.getElementById('ny27-c'+k);if(!g)return;g.classList.add('open');if(c)c.hidden=false;ny27Say();
  const bx=g.querySelector('.m50-box');if(bx)bx.disabled=true;
  /* confetti from the box, and a firework over it */
  const fr=document.querySelector('#ny27 .m50');
  if(bx&&fr){const br=bx.getBoundingClientRect(),fb=fr.getBoundingClientRect(),x=br.left+br.width*.375-fb.left,y=br.top+br.height*.3-fb.top,pal=['#F3D27A','#FF3FA4','#3CC4C8','#FFFFFF','#B58CF0'];
    for(let i=0;i<24;i++){const e=document.createElement('i');e.className='m50-cf';e.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*240-120)}px;--y:${Math.round(-60-Math.random()*150)}px;--r:${Math.round(Math.random()*720)}deg;background:${pal[i%5]}`;fr.appendChild(e);}
    if(NY27_FW.boom)NY27_FW.boom(br.left+br.width*.375,br.top);}
  if(c)setTimeout(()=>{try{c.scrollIntoView({block:'nearest',behavior:'smooth'});}catch(e){}},420);
  setTimeout(()=>{const nx=document.querySelector('#ny27 .ny27-gift:not(.open) .m50-box')||document.getElementById('ny27-ok');if(nx&&!nx.hidden)nx.focus({preventScroll:true});},700);
}
/* the fireworks behind the pop-up: rockets rise from the foot of the screen and burst, their sparks falling and
   fading; still bursts for players who ask for less motion. It stops when the pop-up closes. */
const NY27_FW={boom:null};
function ny27Fireworks(cv){
  if(!cv||!cv.getContext)return;const g=cv.getContext('2d');if(!g)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),cols=['#ffd45a','#ff3fa4','#3cc4c8','#ffffff','#b58cf0','#ff8a3c','#8dff7d'];
  const size=()=>{cv.width=Math.max(1,Math.round(cv.clientWidth*dpr));cv.height=Math.max(1,Math.round(cv.clientHeight*dpr));};size();
  const pk=a=>a[Math.floor(Math.random()*a.length)],P=[],U=[];
  const burst=(x,y,c,c2,k)=>{const nP=k||70;for(let i=0;i<nP;i++){const a=Math.random()*Math.PI*2,v=(.6+Math.random()*2.4)*dpr;P.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,d:.008+Math.random()*.01,c:i%3?c:c2,s:(1+Math.random()*1.2)*dpr});}};
  let still=(typeof axNoFlash==='function'&&axNoFlash());try{still=still||matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
  if(still){/* six bursts, drawn once */
    g.globalCompositeOperation='lighter';
    for(let j=0;j<6;j++){const x=cv.width*(.1+.8*Math.random()),y=cv.height*(.1+.5*Math.random()),c=pk(cols),R=(40+Math.random()*50)*dpr;g.strokeStyle=c;g.lineWidth=1.4*dpr;g.globalAlpha=.8;g.beginPath();
      for(let i=0;i<22;i++){const a=i*Math.PI*2/22;g.moveTo(x+R*.25*Math.cos(a),y+R*.25*Math.sin(a));g.lineTo(x+R*Math.cos(a),y+R*Math.sin(a));}g.stroke();}
    NY27_FW.boom=null;return;}
  NY27_FW.boom=(cx,cy)=>{const r=cv.getBoundingClientRect();burst((cx-r.left)*dpr,(cy-r.top)*dpr,pk(cols),pk(cols),60);};
  let next=0,last=0;const onR=()=>size();window.addEventListener('resize',onR);
  const step=t=>{
    if(!cv.isConnected){window.removeEventListener('resize',onR);NY27_FW.boom=null;return;}
    requestAnimationFrame(step);if(document.hidden)return;
    const dt=Math.min(3,last?(t-last)/16.7:1);last=t;
    /* a rocket every half second or so, two at the start and now and then */
    if(t>next){next=t+300+Math.random()*700;for(let k=(!last||Math.random()<.25)?2:1;k>0;k--){const x=cv.width*(.08+.84*Math.random());U.push({x,y:cv.height+4,vx:(Math.random()-.5)*.6*dpr,vy:-(6.5+Math.random()*3.4)*dpr*Math.min(1.4,cv.height/(700*dpr)+.4),c:pk(cols),c2:pk(cols)});}}
    g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,0,cv.width,cv.height);g.globalCompositeOperation='lighter';
    for(let i=U.length-1;i>=0;i--){const u=U[i];u.x+=u.vx*dt;u.y+=u.vy*dt;u.vy+=.09*dpr*dt;g.globalAlpha=.9;g.fillStyle='#ffe9b0';g.beginPath();g.arc(u.x,u.y,1.6*dpr,0,Math.PI*2);g.fill();
      if(u.vy>=-.6*dpr){burst(u.x,u.y,u.c,u.c2);U.splice(i,1);}}
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy=p.vy*.985+.035*dpr*dt;p.l-=p.d*dt;
      if(p.l<=0){P.splice(i,1);continue;}g.globalAlpha=Math.max(0,p.l);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.s,0,Math.PI*2);g.fill();}
    g.globalAlpha=1;};
  requestAnimationFrame(step);
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#ny27-box1,#ny27-box2,#ny27-box4,#ny27-box8,#ny27-box16,#ny27-ok,#ny27-go,#ny27-of,#ny27-later');if(!t)return;
  if(t.id.startsWith('ny27-box')){ny27OpenBox(+t.id.slice(8));return;}
  if(t.id==='ny27-later')NY27.later=true;
  ny27Close();if(t.id==='ny27-go')go('customise');else if(t.id==='ny27-of'){OFE.tab='sets';ofeOpen('newyear');}else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('ny27'))return;if(ny27Bits(S.nation)!==NY27_ALL)NY27.later=true;ny27Close();quietRender();});
/* never over another gift's pop-up (they share .m50-bg) or the founders' gift, after the milestone gifts that are due */
setInterval(()=>{try{const n=S.nation;
  if(NY27.later||!n||n.npc||navigator.webdriver&&typeof window.EDICTUM_NY27!=='number'||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  if(!ny27Due(n)||document.getElementById('ny27')||document.querySelector('.m50-bg')||document.getElementById('fgf')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m400Due(n)&&!M400.later||m500Due(n)&&!M500.later||m100Busy())return;
  ny27Show();}catch(e){}},2000);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.NY27P=()=>({NY27,NY27_U,NY27_ALL,NY27_KS,NY27_FROM,NY27_UNTIL,NY27_MC,NY27_MCN,ny27Bits,ny27Has,ny27Due,ny27Open,ny27Now,ny27OpenBox,ny27Show,unlocksOf,ctgMcOk,mcGiftName,nationColor,ofcLk,ofcHasSet,ofcDecGet,OFC_GIFT_SETS,ofeOpen,OFE,cz,czPatSVG,czCharge,czEmblemSVG,flagSVG,FG_PU,PATTERNS,
  ppDesign,ppUVSVG,ppStampBody,ppPagePattern,PP_TINT,LP_X,CTG_TB,ctgLandSVG});}catch(e){}
