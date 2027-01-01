/*@eager: a passport's design and the stamps in it are cleaned as the record is read, so every piece must be known by then*/
/* ───────── the second book: pages XXI to XL, and fifteen designs for the Passport Studio (1 January 2027; docs/customise.md) ─────────
   Players had filled the two hundred places a passport had. It has four hundred now (PP_PAGES, 0530), and the new pages have
   ten engraved scenes of their own. The first book pays land, as it did: a credit for every 20 stamps, ten in all. The second
   pays no land, but every 20 stamps bring one of ten designs, in the order of PP_GIFTS. Five more are everybody's at once. */
const PP_GIFTS=['pk-balloon','pg-routes','ps-compass','pt-dusk','pf-verdigris','ps-airmail','po-mapframe','px-quilt','pg-metro','pu-stars'];
Object.assign(UNLOCKS,{
  'px-herring':{k:'pptex',n:'Herringbone',src:'free'},'po-rope':{k:'pporn',n:'Sailor’s rope',src:'free'},'ps-suitcase':{k:'ppshape',n:'Suitcase',src:'free'},
  'pb-track':{k:'ppbord',n:'Railway line',src:'free'},'pk-loco':{k:'ppicon',n:'Steam engine',src:'free'},
  'pk-balloon':{k:'ppicon',n:'Hot-air balloon',src:'pages'},'pg-routes':{k:'pppat',n:'Flight paths',src:'pages'},'ps-compass':{k:'ppshape',n:'Compass',src:'pages'},
  'pt-dusk':{k:'pptint',n:'Dusk',src:'pages'},'pf-verdigris':{k:'ppfoil',n:'Verdigris',src:'pages'},'ps-airmail':{k:'ppshape',n:'Airmail',src:'pages'},
  'po-mapframe':{k:'pporn',n:'Map frame',src:'pages'},'px-quilt':{k:'pptex',n:'Quilted',src:'pages'},'pg-metro':{k:'pppat',n:'Metro map',src:'pages'},'pu-stars':{k:'ppuv',n:'Night sky',src:'pages'}
});
const ppGiftAt=id=>PP_FIRST+(PP_GIFTS.indexOf(id)+1)*PP_CREDIT_EVERY;
UNLOCK_SOURCES.push({earned:n=>PP_GIFTS.slice(0,Math.max(0,ppSteps(n)-PP_CREDITS)),how:id=>PP_GIFTS.includes(id)?`Collect ${ppGiftAt(id)} entry stamps in your passport.`:''});
uxUnlockInfo=(f=>function(id){return PP_GIFTS.includes(id)?{label:'Open your passport',view:'passport',target:'.pp-tabs'}:f.apply(this,arguments);})(uxUnlockInfo);
czProg=(f=>function(id,n){if(!PP_GIFTS.includes(id))return f.apply(this,arguments);const k=ppCount(n),at=ppGiftAt(id);return {f:Math.min(1,k/at),txt:`${k} of ${at} entry stamps`};})(czProg);

/* ── the pages ── */
PP_TINT['pt-dusk']=['#33203f','#80609a'];
const PP_VIG2=[
  'M0,58H120M52,58L56,22H64L68,58M54.5,36H65.5M53,47H67M54,22H66M56,22V14H64V22M55,14L60,8L65,14M52,17L30,10M52,19L28,22M68,17L90,10M68,19L92,22M34,58Q40,48 52,50M68,50Q80,48 88,58',
  'M0,58H120M50,58L54,26H66L70,58M54,26Q60,16 66,26M60,24L38,8L44,4L64,20M60,24L82,40L76,44L56,28M60,24L76,2L81,7L64,28M60,24L44,46L39,41L56,20M56,58V48H64V58M8,58V52M6,52Q8,46 10,52M18,58V52M16,52Q18,46 20,52M28,58V52M26,52Q28,46 30,52M90,58V52M88,52Q90,46 92,52M100,58V52M98,52Q100,46 102,52M110,58V52M108,52Q110,46 112,52',
  'M0,58H120M8,58L42,16L76,58M42,16L54,58M61,39L76,24L106,58M76,24L82,58M100,51Q98,44 102,32M102,32Q92,28 88,34M102,32Q94,22 88,24M102,32Q106,22 114,24M102,32Q112,30 116,36',
  'M0,58H120M44,58V46H76V58M36,46Q42,45 44,40H76Q78,45 84,46ZM48,40V32H72V40M40,32Q46,31 48,26H72Q74,31 80,32ZM52,26V19H68V26M45,19Q51,18 53,13H67Q69,18 75,19ZM60,13V3M57,8H63M57,58V50H63V58M10,58Q14,46 22,50Q30,42 34,58M88,58Q92,46 98,50Q108,44 112,58',
  'M36,4C48,4 54,12 54,20C54,28 46,34 43,39H29C26,34 18,28 18,20C18,12 24,4 36,4ZM36,4C42,10 43,28 40,39M36,4C30,10 29,28 32,39M31,39L33,45H39L41,39M33,45V49H39V45M84,16C92,16 96,21 96,27C96,33 91,36 89,40H79C77,36 72,33 72,27C72,21 76,16 84,16ZM84,16Q88,28 86,40M84,16Q80,28 82,40M81,40L82,44H86L87,40M82,44V47H86V44M0,58Q20,50 40,56T80,55T120,57M58,12q3,-3 6,0q3,-3 6,0',
  'M0,58H120M40,58V38H80V58M36,38H84M42,38A18,18 0 0 1 78,38M54,21L70,8L75,13L61,24M56,58V48H64V58M46,46H50M70,46H74M14,14V20M11,17H17M100,10V16M97,13H103M24,32V36M22,34H26M96,32V36M94,34H98M108,24V28M106,26H110',
  'M0,58L20,34L30,44L62,12L92,46L104,34L120,50M54,20L58,24L62,20L66,24L70,20M0,8L120,2M30,6.5V14M20,14H40V28H20ZM20,20H40M30,14V20M0,58H120',
  'M37,27a23,23 0 1 0 46,0a23,23 0 1 0 -46,0M42,27a18,18 0 1 0 36,0a18,18 0 1 0 -36,0M60,4V50M37,27H83M44,11L76,43M76,11L44,43M60,27L46,58M60,27L74,58M0,58H120M57,1h6v5h-6zM80,24h6v5h-6zM34,24h6v5h-6zM41,8h6v5h-6zM73,8h6v5h-6zM10,58V48H26V58M8,48L18,40L28,48ZM94,58V48H110V58M92,48L102,40L112,48Z',
  'M0,50Q15,46 30,50T60,50T90,50T120,50M0,57Q15,53 30,57T60,57T90,57T120,57M8,46L14,34H66L72,46M20,34V26H30V34M34,34V22H44V34M48,34V28H58V34M92,48V8M100,48V8M92,14L100,22M92,22L100,14M92,30L100,38M92,38L100,30M60,12H114V8H60ZM68,12V18M64,18H72V24H64ZM64,8L96,2L110,8',
  'M0,58H120M40,58V38H80V58M34,40L60,20L86,40M54,58V46H66V58M70,27V18H76V32M73,14q4,-4 0,-8M20,58V52M10,52L20,38L30,52ZM12,42L20,30L28,42ZM100,58V52M90,52L100,38L110,52ZM92,42L100,30L108,42Z'];
/* Flight paths: a dozen cities, the routes between them bowed as on a map in a seat pocket, three aeroplanes under way */
const PPX_CITY=[[38,72],[122,56],[238,86],[276,172],[196,156],[72,184],[28,272],[128,250],[232,262],[270,352],[162,346],[62,372]],PPX_FLY=[[0,1],[0,2,2],[0,5],[1,4,1],[2,4],[2,3],[4,7],[5,7,2],[5,3],[6,7],[6,0],[7,10],[7,3,1],[8,9],[8,4],[10,9,2],[11,10],[11,8],[6,11],[11,5]];
function ppxRoutes(ink){
  let s='',d='',p='',q=0;for(const [a,b,k] of PPX_FLY){const [x0,y0]=PPX_CITY[a],[x1,y1]=PPX_CITY[b],w=(q++%2?-1:1)*.2,cx=(x0+x1)/2+(y1-y0)*w,cy=(y0+y1)/2-(x1-x0)*w,m=`M${x0},${y0}Q${PP_Q(cx)},${PP_Q(cy)} ${x1},${y1}`;if(k){s+=m;if(k>1)p+=`<g transform="translate(${PP_Q((x0+x1)/4+cx/2)},${PP_Q((y0+y1)/4+cy/2)}) rotate(${PP_Q(Math.atan2(y1-y0,x1-x0)*180/Math.PI+90)}) scale(.23) translate(-50,-50)">${ppIconSVG('pk-plane',ink)}</g>`;}else d+=m;}
  return `<g fill="none" stroke="${ink}"><path d="${s}" stroke-width="1.3"/><path d="${d}" stroke-width="1.1" stroke-dasharray="4 2.8"/>${PPX_CITY.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" stroke-width="1"/><circle cx="${x}" cy="${y}" r="2.2" fill="${ink}" stroke="none"/>`).join('')}</g>${p}`;
}
/* Metro map: five lines that only turn by half a right angle, their stops, and the places where one changes */
function ppxMetro(ink){
  const L=['M-4,64H96L148,116V236L206,294V424','M304,40H232L180,92V150L96,234H-4','M40,424V330L104,266H214L262,218V-4','M-4,350H128L176,398H304','M72,-4V150L120,198H304'],
    S='30,64 66,64 120,88 148,170 176,264 206,330 206,366 206,408 276,40 206,66 180,122 130,200 66,234 28,234 40,380 72,298 150,266 194,266 262,180 262,120 262,76 28,350 78,350 250,398 280,398 72,24 72,112 206,198 236,198 284,198',C='72,64 148,182 148,198 178,266 206,398 262,198 262,40 104,350';
  const at=(v,r)=>v.split(' ').map(c=>{const [x,y]=c.split(',');return `<circle cx="${x}" cy="${y}" r="${r}"/>`;}).join('');
  return `<g fill="none" stroke="${ink}" stroke-linejoin="round" stroke-width="2.2"><path d="${L[0]+L[2]}"/><path d="${L[1]+L[4]}" stroke-width="1.2"/><path d="${L[3]}" stroke-dasharray="8 3"/><g fill="${ink}" stroke="none">${at(S,3)}</g><g stroke-width="1.6">${at(C,6)}</g></g>`;
}
ppPagePattern=(f=>function(g,ink){return g==='pg-routes'?ppxRoutes(ink):g==='pg-metro'?ppxMetro(ink):f.apply(this,arguments);})(ppPagePattern);
/* Night sky, under the UV lamp: a few of six constellations, elsewhere on every page */
const PPX_SKY=['M0,12L18,6L32,12L46,20L48,38L74,40L78,18L46,20','M0,0L16,24L34,10L48,34L70,22','M10,0L44,4L36,32L28,34L20,36L10,0M20,36L8,70L48,66L36,32','M24,0L24,60M0,22L46,26','M0,40L24,30L46,20L70,10M30,0L46,20L58,48','M0,30L22,20L40,0L56,10L40,28L22,20M40,28L72,40'];
PP_UVART['pu-stars']=(n,i,r)=>{
  const cols=['#59e0ff','#f9ff7d','#ff6ad5','#c6ff5c'],cell=(i===1?[[78,70],[208,92]]:[[78,82],[210,112],[80,226],[218,258],[84,352],[208,364]]),from=Math.floor(r()*6);let o='',dust='';
  for(let k=0;k<64;k++)dust+=`<circle cx="${PP_Q(r()*300)}" cy="${PP_Q(r()*420)}" r="${PP_Q(.4+r()*.8)}"/>`;
  cell.forEach(([x,y],k)=>{const d=PPX_SKY[(from+k)%6],c=cols[(i+k)%4],s=.95+r()*.35,seen=new Set((d.match(/[\d.]+,[\d.]+/g)||[]));let st='';
    for(const p of seen){const [a,b]=p.split(',').map(Number),R=2+r()*2.4;st+=`M${a},${PP_Q(b-R)}L${PP_Q(a+R*.28)},${PP_Q(b-R*.28)}L${PP_Q(a+R)},${b}L${PP_Q(a+R*.28)},${PP_Q(b+R*.28)}L${a},${PP_Q(b+R)}L${PP_Q(a-R*.28)},${PP_Q(b+R*.28)}L${PP_Q(a-R)},${b}L${PP_Q(a-R*.28)},${PP_Q(b-R*.28)}Z`;}
    o+=`<g transform="translate(${PP_Q(x+(r()-.5)*24)},${PP_Q(y+(r()-.5)*18)}) rotate(${Math.round((r()-.5)*70)}) scale(${s.toFixed(2)}) translate(-36,-26)"><path d="${d}" fill="none" stroke="${c}" stroke-width=".8" opacity=".6"/><path d="${st}" fill="${c}"/></g>`;});
  return `<g fill="#dff6ff" opacity=".8">${dust}</g>${o}${i>1?`<text x="150" y="411" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="11" fill="#c6ff5c">${i===PP_SEQ-2?'·':roman(i-1)}</text>`:''}`;
};

/* ── the cover ── */
ppTexture=(f=>function(x,id){
  const all=(w,h,b)=>[`<pattern id="${id}l" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${b}</pattern>`,`<rect width="300" height="420" fill="url(#${id}l)"/>`];
  if(x==='px-herring')return all(24,6,'<path d="M0,-9L12,3M0,-3L12,9M0,3L12,15M12,0L24,-12M12,6L24,-6M12,12L24,0M12,18L24,6" stroke="#000" stroke-opacity=".28" stroke-width="2"/><path d="M12,0V6M24,0V6M0,0V6" stroke="#fff" stroke-opacity=".07"/>');
  if(x==='px-quilt')return all(40,40,'<path d="M0,1.4L40,41.4M40,1.4L0,41.4M20,-18.6L-1,1.4M20,-18.6L41,1.4" stroke="#fff" stroke-opacity=".16" stroke-width="1.6"/><path d="M0,0L40,40M40,0L0,40" stroke="#000" stroke-opacity=".34" stroke-width="2.2"/><g fill="#000" fill-opacity=".4"><circle cx="20" cy="20.6" r="3.2"/><circle cx="0" cy=".6" r="3.2"/><circle cx="40" cy=".6" r="3.2"/><circle cx="0" cy="40.6" r="3.2"/><circle cx="40" cy="40.6" r="3.2"/></g><g fill="#fff" fill-opacity=".3"><circle cx="20" cy="20" r="2.5"/><circle cx="0" cy="0" r="2.5"/><circle cx="40" cy="0" r="2.5"/><circle cx="0" cy="40" r="2.5"/><circle cx="40" cy="40" r="2.5"/></g>');
  return f.apply(this,arguments);})(ppTexture);
/* Sailor's rope: a line laid round the cover, its strands across it. m: how far from the edge its middle is, R: how round its corners */
function ppxRope(){return ppMemo('rope',()=>{
  const m=18,R=26,w=300-2*m-2*R,h=420-2*m-2*R,q=R*Math.PI/2,P=2*(w+h)+4*q,at=(s,o)=>{s=(s%P+P)%P;let x=m+R,y=m,a=0;
    for(const [len,arc] of [[w,0],[q,1],[h,0],[q,1],[w,0],[q,1],[h,0],[q,1]]){const t=Math.min(s,len);if(arc){const cx=x-R*Math.sin(a)*1,cy=y+R*Math.cos(a),b=a+t/R;x=cx+R*Math.sin(b);y=cy-R*Math.cos(b);a=b;}else{x+=t*Math.cos(a);y+=t*Math.sin(a);}if(s<=len)break;s-=len;}
    return PP_Q(x+o*Math.sin(a))+','+PP_Q(y-o*Math.cos(a));};
  const N=Math.round(P/7.2);let d='';for(let i=0;i<N;i++){const s=i*P/N;d+=`M${at(s,3.6)}C${at(s+3.4,3.2)} ${at(s+1.6,-3.2)} ${at(s+5,-3.6)}`;}return d;});}
ppOrnament=(f=>function(o,paint){
  const S=(d,w,x)=>`<path d="${d}" fill="none" stroke="${paint}" stroke-width="${w}"${x||''}/>`,box=(a,r)=>r?`M${a+r},${a}H${300-a-r}A${r},${r} 0 0 1 ${300-a},${a+r}V${420-a-r}A${r},${r} 0 0 1 ${300-a-r},${420-a}H${a+r}A${r},${r} 0 0 1 ${a},${420-a-r}V${a+r}A${r},${r} 0 0 1 ${a+r},${a}Z`:`M${a},${a}H${300-a}V${420-a}H${a}Z`;
  if(o==='po-rope')return S(box(14.4,29.6),1.2)+S(box(21.6,22.4),1.2)+S(ppxRope(),1.3,' stroke-linecap="round"');
  if(o==='po-mapframe'){let t='';for(let i=1;i<15;i++)t+=`M${PP_Q(16+i*268/15)},20V${i%5?23.5:27}M${PP_Q(16+i*268/15)},400V${i%5?396.5:393}`;for(let i=1;i<21;i++)t+=`M20,${PP_Q(16+i*388/21)}H${i%7?23.5:27}M280,${PP_Q(16+i*388/21)}H${i%7?276.5:273}`;
    return S(box(12),1)+S(box(20),1)+S('M16,16H284M16,404H284',5,` stroke-dasharray="${(268/15).toFixed(3)}"`)+S('M16,16V404M284,16V404',5,` stroke-dasharray="${(388/21).toFixed(3)}"`)+S(t,.8);}
  return f.apply(this,arguments);})(ppOrnament);

/* ── devices, in one colour in a 100 × 100 box ── */
ppIconSVG=(f=>function(id,c){
  const F=d=>`<path d="${d}" fill="${c}"/>`,S=(d,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,ring=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="2.6" fill="${c}"/>`;
  /* a little within the box, so that on a stamp neither runs into the name over it or the date under it */
  const in9=s=>`<g transform="translate(6.5 6) scale(.87)">${s}</g>`;
  if(id==='pk-loco')return in9(F('M6,22H42V29H38V62H8V29H6ZM15,34V47H31V34ZM40,40H80A9,11 0 0 1 80,62H40ZM50,38A7,8 0 0 1 64,38ZM69,38V26H66V19H83V26H80V38ZM4,64H92V70H4ZM87,72H92L99,88H84Z')+`<circle cx="73" cy="9" r="5" fill="${c}"/><circle cx="60" cy="7" r="4" fill="${c}"/><circle cx="50" cy="10" r="2.8" fill="${c}"/>`+ring(23,82,10)+ring(49,82,10)+ring(73,84.5,7.5)+S('M23,82H49',3.4));
  if(id==='pk-balloon')return in9(S('M50,5C75,5 88,22 88,39C88,56 70,65 62,76H38C30,65 12,56 12,39C12,22 25,5 50,5Z',5)+F('M50,5C59,15 63,27 63,41C63,55 60,66 56,76H44C40,66 37,55 37,41C37,27 41,15 50,5Z')+S('M41,77L44,86M59,77L56,86',3)+F('M40,86H60V95A3,3 0 0 1 57,98H43A3,3 0 0 1 40,95Z'));
  return f.apply(this,arguments);})(ppIconSVG);

/* ── entry stamps ── */
PP_SHX['ps-suitcase']=()=>({outline:'M14,10H108A8,8 0 0 1 116,18V55A8,8 0 0 1 108,63H14A8,8 0 0 1 6,55V18A8,8 0 0 1 14,10ZM45,10V6A4,4 0 0 1 49,2H73A4,4 0 0 1 77,6V10',inner:'M14,12.6H108A5.4,5.4 0 0 1 113.4,18V55A5.4,5.4 0 0 1 108,60.4H14A5.4,5.4 0 0 1 8.6,55V18A5.4,5.4 0 0 1 14,12.6Z',
  extra:'<path d="M6,22V18A8,8 0 0 1 14,10H18A12,12 0 0 1 6,22ZM116,22V18A8,8 0 0 0 108,10H104A12,12 0 0 0 116,22ZM6,51V55A8,8 0 0 0 14,63H18A12,12 0 0 0 6,51ZM116,51V55A8,8 0 0 1 108,63H104A12,12 0 0 1 116,51ZM27,7.6H35V13H27ZM87,7.6H95V13H87Z" stroke="none"/>',w:97});
/* the stripes of an airmail letter round its edge, every other one left open */
PP_SHX['ps-airmail']=()=>({outline:'M3,3H119V63H3Z',inner:'M8.6,8.6H113.4V57.4H8.6Z',w:97,extra:ppMemo('airmail',()=>{let d='';
  for(let i=0;i<10;i++){const x=6+i*11.6;d+=`M${PP_Q(x+3)},4.4H${PP_Q(x+8)}L${PP_Q(x+5)},7.4H${PP_Q(x)}ZM${PP_Q(x+3)},58.6H${PP_Q(x+8)}L${PP_Q(x+5)},61.6H${PP_Q(x)}Z`;}
  for(let i=0;i<4;i++){const y=12+i*11.6;d+=`M4.4,${PP_Q(y+3)}V${PP_Q(y+8)}L7.4,${PP_Q(y+5)}V${PP_Q(y)}ZM114.6,${PP_Q(y+3)}V${PP_Q(y+8)}L117.6,${PP_Q(y+5)}V${PP_Q(y)}Z`;}
  return `<path d="${d}" stroke="none"/>`;})});
PP_SHX['ps-compass']=(cx,cy)=>({outline:czCirc(cx,cy,27.4),inner:czCirc(cx,cy,24),arc:true,ar:18.8,extra:ppMemo('compass',()=>{let t='',p='';
  for(let i=0;i<48;i++){const a=i*Math.PI/24,r=i%4?25.9:25;t+=`M${PP_Q(cx+r*Math.cos(a))},${PP_Q(cy+r*Math.sin(a))}L${PP_Q(cx+27.4*Math.cos(a))},${PP_Q(cy+27.4*Math.sin(a))}`;}
  for(let i=0;i<8;i++){const a=i*Math.PI/4,R=i%2?30.6:32.8,h=(i%2?2.4:4)/27.4,q=(r,b)=>`${PP_Q(cx+r*Math.cos(b))},${PP_Q(cy+r*Math.sin(b))}`;p+=`M${q(R,a)}L${q(27.4,a+h)}L${q(27.4,a-h)}Z`;}
  return `<path d="${t}" fill="none" stroke-width=".6"/><path d="${p}" stroke="none"/>`;})});

/* the passport photograph: what its file is lent (game/lazy/ppphoto.js; ppPortraitSVG, 0530, shows it) */
LZ_API.ppphoto=()=>({rng,mix:ppMix});
