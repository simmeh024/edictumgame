/*@eager: the cleaners of a nation's save drop a shield, emblem, pattern, coin face or portrait piece they do not know, so the pack's must be known before the first nation is read*/
/* ───────── the Retro Pack: thirty-five pieces of the seventies, €1.99 (24 December 2026; docs/shop.md › The Retro Pack) ─────────
   The owner asked for a retro pack after the Saga Pack ("Same but now a retro pack, 1,99 32 items"), then for three more
   backs for the Par Pari cards, saw every piece on a design sheet and said "Build it as drawn". The pieces and where they live:
     the arms    sh-plectrum, a guitar pick with a tortoiseshell rim; c-skate, the winged skate
     the flag    e-skate (the same skate as an emblem), fp-ribbon (five stripes that turn a corner and climb), f-tvset
     the banner  p-lounge
     the map     pn-tvtower, te-shag, tb-cord, hx-cola, pl-testcard (the poster as a channel's test card)
     the name    t-groovy, cd-coastroad, s-astv, a-disco (CSS), m-splitflap (CSS: the first motto frame a pack sells)
     passport    in-standby (dot-matrix lamps), ps-cassette (0530)
     letters     lp-i-fanfold, ls-rt-disc, lg-rt-tuned, lm-caravan
     money       cn-opart, cm-chrome, cs-daisy
     portraits   rp-headphones (headwear 41) and rp-shades (detail 32), which can be worn together
     newer parts np-tape (CSS), mo-jukebox, and four card backs: pb-album, pb-mirror, pb-flower, pb-lava (functions/parpari-core.js)
     an office and an anthem style: of-lounge (src/office/decor.json, 1130) and an-rink (src/anthem.js, 1140)
   As with the Saga Pack, what must be there the moment a nation is drawn is here, made from numbers with that pack's small
   kit (SGK). The large pictures (the coast road of the card and the scene, the caravan stamp, the gold disc, the tower with
   its windows, the jukebox) are the lazy page game/lazy/retroart.js, asked for the first time one is about to show (rtArt);
   until then each has a plain stand-in. The words in sign-painter's letters are outlines, not a font. Nothing here copies a
   real product, a real channel's test card or a maker's mark. */
const RTK=(()=>{
  const {q,q1,rnd,P,L,C,G,S,RL,keep}=SGK;
  const K={cream:'#f8e8c8',must:'#efb23c',orange:'#e96b2a',rust:'#b5361f',teal:'#1d7f7b',brown:'#4a2417',ink:'#2b1611',pale:'#fff6e2'},FIVE=[K.cream,K.must,K.orange,K.rust,K.teal];
  const R=(x,y,w,h,f,a)=>`<rect x="${q(x)}" y="${q(y)}" width="${q(w)}" height="${q(h)}" fill="${f}"${a?' '+a:''}/>`;
  const st=a=>a.map(([o,c,p])=>`<stop offset="${o}" stop-color="${c}"${p==null?'':` stop-opacity="${p}"`}/>`).join('');
  const lg=(id,a,x2,y2)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2||0}" y2="${y2==null?1:y2}">${st(a)}</linearGradient>`;
  const rg=(id,a,cx,cy,r)=>`<radialGradient id="${id}" cx="${cx==null?.5:cx}" cy="${cy==null?.5:cy}" r="${r==null?.5:r}">${st(a)}</radialGradient>`;
  /* the five-stripe ribbon: a course of straight runs and bends (['F', length], ['L' or 'R', radius, degrees]), and each
     stripe its own parallel path, o its distance to the right of the middle */
  function lane(x,y,deg,course,o){
    let a=deg*Math.PI/180,px=x,py=y;const at=()=>`${q(px-Math.sin(a)*o)},${q(py+Math.cos(a)*o)}`;let d='M'+at();
    for(const [k,v,t] of course){
      if(k==='F'){px+=Math.cos(a)*v;py+=Math.sin(a)*v;d+='L'+at();continue;}
      const s=k==='R'?1:-1,cx=px-Math.sin(a)*v*s,cy=py+Math.cos(a)*v*s,r=q(Math.max(.01,v-s*o)),u=t*Math.PI/180*s,ax=px-cx,ay=py-cy;
      px=cx+ax*Math.cos(u)-ay*Math.sin(u);py=cy+ax*Math.sin(u)+ay*Math.cos(u);a+=u;d+=`A${r},${r} 0 0 ${s>0?1:0} ${at()}`;
    }
    return d;
  }
  const ribbon=(x,y,deg,course,cols,w,edge,ew)=>(edge?L(lane(x,y,deg,course,0),edge,q(cols.length*w+2*ew),'stroke-linejoin="round"'):'')+cols.map((c,i)=>L(lane(x,y,deg,course,(i-(cols.length-1)/2)*w),c,q(w+.35),'stroke-linejoin="round"')).join('');
  /* lamps, five by seven to a letter, 30 bits in rows from the top left */
  const F57={A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',D:'11110100011000110001100011000111110',E:'11111100001000011110100001000011111',L:'10000100001000010000100001000011111',N:'10001110011010110011100011000110001',P:'11110100011000111110100001000010000',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',Y:'10001100010101000100001000010000100'};
  const dots=(t,p,on)=>{let d='';[...t].forEach((c,i)=>{const g=F57[c];for(let k=0;k<35;k++)if(on?g&&g[k]==='1':(k+1)%5||i<t.length-1)d+=`M${q1((i*6+k%5+.5)*p)},${q1((Math.floor(k/5)+.5)*p)}h.01`;});return d;};
  /* the winged skate: a high boot on two wheels, a wing at the ankle, 100 × 100, facing right. c the piece, d its lines */
  const feather=(x,y,a,l,w,sw)=>G(`translate(${x} ${y}) rotate(${a})`,P(`M0,${q1(-w*.38)}C${q1(l*.35)},${q1(-w*.62)} ${q1(l*.8)},${q1(-w*.6)} ${q1(l)},${q1(-w*.12)}C${q1(l*1.02)},${q1(w*.2)} ${q1(l*.9)},${q1(w*.46)} ${q1(l*.72)},${q1(w*.5)}C${q1(l*.4)},${q1(w*.56)} ${q1(l*.16)},${q1(w*.5)} 0,${q1(w*.38)}Z`,'\u0001',`stroke="\u0002" stroke-width="${q(sw*.8)}" stroke-linejoin="round"`)+L(`M${q1(l*.2)},0Q${q1(l*.55)},${q1(-w*.08)} ${q1(l*.86)},${q1(w*.04)}`,'\u0002',q(sw*.44),'stroke-linecap="round"'));
  const BOOT='M35.5,22C43,19.5 53,18.2 62.5,18.5C64.3,18.6 65.3,19.6 65.3,21.3C65.3,28.5 65.3,35 66.5,40.5C67.8,46 71.5,48.8 77.5,50.6C86,53.1 93.5,56.4 95.3,63.2C96,66 95.7,69 95,71.5H31.5C29.5,65 32.8,59.5 34.2,52.5C36,43 34.6,33 33.7,25C33.6,23.4 34.2,22.5 35.5,22Z';
  const SKATE=sw=>keep('skate'+sw,()=>{
    const c='\u0001',d='\u0002',o=`stroke="${d}" stroke-width="${sw}" stroke-linejoin="round"`,wh=(x,y)=>C(x,y,10.2,c,o)+C(x,y,5.2,d)+C(x,y,3.3,c)+C(x,y,1.3,d);
    return P('M28.5,71H96.5C97.5,74.5 96,77.5 92.5,77.5H53.5C52,77.5 51.5,79 51.2,81.5L50.8,83.5H31.5C29.5,79.5 28.5,75 28.5,71Z',c,o)+P('M40.5,83L36.5,91H48L45,83ZM75,77.5L72.5,91H86L81.5,77.5Z',c,o)+P('M89.5,77.5L98,81.5C98.6,85.5 96.5,89 92.8,89.2L87,83Z',c,o)+wh(41.5,90.5)+wh(80,90.5)
      +P('M54.5,19.5C55.5,12.5 60,7.8 65.5,7.5C68.6,7.3 70,9.2 69.2,12C68,16 66.5,19.5 65.3,23Z',c,o)+P(BOOT,c,o)+S('M56,69.5C54.5,62.5 47,57.5 37,58.5M63.5,69.5C61.5,58.5 50.5,51 38.5,52.2',d,q(sw*1.25))
      +S('M34.5,29.5C44,26.8 55,25.8 65.3,26.3M80.5,51.8C78.5,57 80,64 84,71',d,q(sw*.85))+S('M59,31.5L66.5,34.5M60,37.2L67,40.2M62,43L69.5,45.2M65.5,48.6L74,49.6M66,31L59.5,36.5M66.5,37L60.5,42.5M69,42.5L63.5,48.3',d,q(sw*.8))
      +[[33,55,181,27,9],[32,51,193,34,9.8],[31.5,46.5,205,39.5,10.4],[32,42,217,42.5,10.6],[34,38,229,42.5,10.4],[36.5,35,241,40,9.8],[37,54,190,18,8.4],[36,49.5,204,22,9],[36.5,44.5,218,24.5,9.2],[38.5,40.5,232,24.5,9],[41,37.5,246,22.5,8.4]].map(f=>feather(...f,sw)).join('')
      +P('M46.5,55C40,60 32,57.5 31.5,51C31,45 35.5,43.5 37.5,40C39.5,36.5 42.5,33.5 47,35.5C52,37.8 52.5,50 46.5,55Z',c,o)+S('M36.2,52.5C38.5,54.5 42,53.8 43.8,51.2M37.5,46.5C39.8,48.2 43.2,47.6 45,45M41,41C42.8,42.4 45.5,42 47,40',d,q(sw*.7));});
  const skate=(c,d,sw)=>SKATE(sw||1.7).split('\u0001').join(c).split('\u0002').join(d);
  const skateAt=(x,y,s,c,d,sw)=>G(`translate(${q(x)} ${q(y)}) scale(${q(s)}) translate(-50 -54)`,skate(c,d,sw));
  return {q,q1,rnd,P,L,C,G,S,R,RL,keep,K,FIVE,lg,rg,lane,ribbon,dots,skate,skateAt};
})();

/* ── the large pictures: a lazy page of the pack's own, as the Saga Pack's (sgArt) ── */
LZ_API.retroart=()=>({RTK});
const RT_ART={ask:false};
function rtArt(){
  try{const m=LZ.mods.retroart;if(m)return m;
    if(!RT_ART.ask&&!LZ.bad.retroart){RT_ART.ask=true;lzLoad('retroart').then(rtCome,()=>{RT_ART.ask=false;});}
  }catch(e){}
  return null;
}
function rtCome(){
  if(!LZ.mods.retroart)return;SHOP_PIN['pn-tvtower']=LZ.mods.retroart.pin('pn-tvtower')||SHOP_PIN['pn-tvtower'];
  try{const el=document.createElement('style');el.id='rt-art';el.textContent=':root{'+[['coast','card','coastroad'],['wax','wax','disc'],['post','post','caravan']].map(([v,k,id])=>`--rt-${v}:url("${pkUrl(k,id)}")`).join(';')+'}';document.head.appendChild(el);}catch(e){}
  try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}
}

/* ── 1. the Plectrum: the field shows inside a thin pale line, and round it lies the tortoiseshell rim, over everything ── */
const RT_PICK='M50,114.5C43.5,114.5 39.5,109 34.5,101.5C19.5,79 6.5,53 4.5,33C2.7,14.5 24,6.5 50,6.5C76,6.5 97.3,14.5 95.5,33C93.5,53 80.5,79 65.5,101.5C60.5,109 56.5,114.5 50,114.5Z',
  RT_PICKI='M50,103C45.5,103 42.3,98.5 38.5,92.5C26.5,73.5 16.3,52.5 14.7,35.5C13.5,21.5 30,16 50,16C70,16 86.5,21.5 85.3,35.5C83.7,52.5 73.5,73.5 61.5,92.5C57.7,98.5 54.5,103 50,103Z';
const rtTortoise=()=>RTK.keep('tort',()=>{const {q1,rnd}=RTK,r=rnd(44),o=['',''];
  for(let i=0;i<58;i++){const a=r()*6.283,x=50+44*Math.cos(a),y=56+52*Math.sin(a),z=2.5+r()*4.6,n=6,p=[];for(let k=0;k<n;k++){const t=k/n*6.283,m=z*(.55+r()*.75);p.push([x+m*Math.cos(t),y+m*Math.sin(t)*.85]);}
    let d='';p.forEach((v,k)=>{const w=p[(k+1)%n],l=p[(k+n-1)%n];d+=(k?'':`M${q1((l[0]+v[0])/2)},${q1((l[1]+v[1])/2)}`)+`Q${q1(v[0])},${q1(v[1])} ${q1((v[0]+w[0])/2)},${q1((v[1]+w[1])/2)}`;});o[i%3?0:1]+=d+'Z';}
  return o;});
function rtRim(){
  const {P,L,rg,K}=RTK,id='rtp'+(++czSeq),[dk,lt]=rtTortoise();
  return `<defs><clipPath id="${id}"><path clip-rule="evenodd" d="${RT_PICK+RT_PICKI}"/></clipPath>${rg(id+'r',[[0,'#e9a13a'],[.55,'#b5641c'],[1,'#6e300e']],.4,.2,.9)}</defs><g clip-path="url(#${id})"><rect width="100" height="120" fill="url(#${id}r)"/>${P(lt,'#f7c667','opacity=".75"')+P(dk,'#3a1509','opacity=".9"')}<path d="M9.5,38C8,22 24,12 48,10.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/></g>`
    +L(RT_PICKI,K.ink,5)+L(RT_PICKI,K.cream,2.4);
}
CZ_SHIELDS.plectrum='Plectrum';CZ_SH_SHOP.plectrum='sh-plectrum';
czShieldPath=(f=>function(s){return s==='plectrum'?RT_PICK:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);return a&&a.s==='plectrum'?h.replace(/<path d="[^"]*" class="cz-ol"/,m=>rtRim()+m):h;})(czArmsSVG);
czChargePos=(f=>function(a){
  if(!a||a.s!=='plectrum')return f.apply(this,arguments);
  let y=48,s=.52;if(a.d==='chief'){y+=11;s*=.82;}else if(a.d==='bordure')s*=.85;return {x:50,y,s};
})(czChargePos);

/* ── 2 and 3. the Winged Skate, a charge for the arms and, in one colour with its lines cut through to the field, an emblem
   for the flag ── */
czCharge=(f=>function(k,c,d,flat){return k==='skate'?`<g transform="translate(50 50) scale(.96) translate(-50 -54)">${RTK.skate(c,d,flat?1.7:2.2)}</g>`:f.apply(this,arguments);})(czCharge);
CZ_CHB.skate='a winged skate';EMBLEMS['e-skate']='Winged Skate';if(!CZ_EMBS.includes('e-skate'))CZ_EMBS.push('e-skate');FG_EU.add('e-skate');
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-skate')return f.apply(this,arguments);
  const s=r/50,id='rts'+(++czSeq);
  return `<g transform="translate(${SGK.q(x-50*s)},${SGK.q(y-54*s)}) scale(${s.toFixed(4)})"><mask id="${id}" maskUnits="userSpaceOnUse" x="-4" y="-2" width="108" height="106">${RTK.skate('#fff','#000')}</mask><rect x="-4" y="-2" width="108" height="106" fill="${col}" mask="url(#${id})"/></g>`;})(czEmblemSVG);

/* ── 4. Ribbon, a flag pattern: five stripes in the second and third colour that cross, turn and climb out at the top ── */
FG_PAT.ribbon=(a,b,c,d,R)=>{const e=c||'#e96b2a';return [R(0,0,300,200,a)+RTK.ribbon(-10,160,0,[['F',88],['L',58,90],['F',4],['R',58,90],['F',130]],[b,e,b,e,b],13,'',0),62,60,.68];};
PATTERNS.ribbon=['Ribbon',3];FG_PU.ribbon='fp-ribbon';FG_PFB.ribbon='bi-h';FG_UNDER.ribbon=0;

/* ── 5. Television Set, a frame: a walnut cabinet with its two dials, loudspeaker and rabbit ears. Drawn 300 wide with the
   screen at 12,10 and set at 5/6; the tube's dark edge lies over the flag, so that its square corners stay out of sight ── */
CZ_FR['f-tvset']=[35,73.33,230,68.3];
const RT_TUBE=(()=>{const H=204;return `M30,15C90,11.5 210,11.5 270,15C279,15.5 284,20 284.5,29C287,80 287,${H-80} 284.5,${H-29}C284,${H-20} 279,${H-15.5} 270,${H-15}C210,${H-11.5} 90,${H-11.5} 30,${H-15}C21,${H-15.5} 16,${H-20} 15.5,${H-29}C13,${H-80} 13,80 15.5,29C16,20 21,15.5 30,15Z`;})();
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-tvset')return f.apply(this,arguments);
  const {q,q1,rnd,P,L,C,G,R,S,K,FIVE,lg,rg,keep}=RTK,h=204,y1=h+34,dk='#24100a',o=w=>`stroke="${dk}" stroke-width="${w}" stroke-linejoin="round"`,at=b=>G('translate(25 65) scale(.8333)',b).split('\u0001').join(id);
  const set=keep('tvset',()=>{const r=rnd(5);let gr='',sl='';for(let i=0;i<30;i++){const y=q1(-5+(y1+8)*(i+.5)/30);gr+=`M-8,${y}q${q1(70+r()*40)},${q1((r()-.5)*6)} 158,0t158,0`;}for(let i=0;i<6;i++)sl+=`M98,${q1(h+5+i*3.6)}H176`;
    const leg=(x,k)=>P(`M${x-5},${y1}H${x+7}L${x+k*17+2},${y1+34}H${x+k*17-3}Z`,'#7a4322',o(1.6))+P(`M${q1(x+k*13.5-3.2)},${y1+26}H${q1(x+k*13.5+3.6)}L${x+k*17+2},${y1+34}H${x+k*17-3}Z`,'#e7b64c',o(1.2)),ear=(x,y)=>S(`M150,-8L${x},${y}`,dk,4.2)+S(`M150,-8L${x},${y}`,'#cfd3d2',2.3)+C(x,y,4,'#e7b64c',o(1.4));
    const knob=(x,a)=>C(x,h+13.5,10.8,'none','stroke="#f6e8c8" stroke-width="1.1" stroke-linecap="round" stroke-dasharray=".01 5.65"')+C(x,h+14.5,9.5,dk)+C(x,h+13.5,8.8,'#d9c7a0',o(1))+C(x,h+13.5,6,'#f6e8c8','stroke="#a58c5c" stroke-width=".7"')+G(`rotate(${a} ${x} ${h+13.5})`,R(x-.9,h+6.8,1.8,6.5,K.rust,'rx=".9"'));
    return `<defs>${lg('\u0001w',[[0,'#9a5a2d'],[.5,'#7a4322'],[1,'#5f3218']])}<clipPath id="\u0001c"><rect x="-10" y="-8" width="320" height="${h+42}" rx="20"/></clipPath></defs>`+ear(66,-68)+ear(240,-62)+P('M128,-6C130,-18 170,-18 172,-6Z',K.brown,o(1.8))+leg(38,-1)+leg(262,1)
      +R(-10,-8,320,h+42,'url(#\u0001w)','rx="20" '+o(2.4))+`<g clip-path="url(#\u0001c)">${L(gr,'#3a1a0c',.9,'opacity=".38"')}</g>`+L('M4,-4.5H296','#e0a066',1.4,'opacity=".7" stroke-linecap="round"')+P(RT_TUBE,'#120806','stroke="#d8b87c" stroke-width="8.4"')+L(RT_TUBE,'#120806',5.4)
      +R(90,h+.5,94,27,'#2c140c','rx="5" '+o(1.2))+L(sl,'#d8b87c',1.5,'stroke-linecap="round"')+knob(214,40)+knob(248,-70)+FIVE.map((k,i)=>R(16+i*11.5,h+8,10,12,k,'rx="1.5" '+o(.9))).join('')+C(281,h+13.5,3.6,'#ff5a3c',o(1.2))+C(280,h+12.4,1.1,'#ffd0bf');});
  const glass=keep('tvglass',()=>`<defs><clipPath id="\u0001t"><path d="${RT_TUBE}"/></clipPath>${rg('\u0001v',[[0,'#000',0],[.78,'#000',.02],[1,'#000',.5]],.5,.5,.72)+lg('\u0001g',[[0,'#fff',.42],[1,'#fff',.03]],.4,1)}</defs>`
    +P(`M10.5,8.5H289.5V${h-8.5}H10.5Z${RT_TUBE}`,'#120806','fill-rule="evenodd"')+`<g clip-path="url(#\u0001t)">${R(10,8,280,h-16,'url(#\u0001v)')+P(`M14,10H132C96,50 62,110 40,${h}H8Z`,'url(#\u0001g)','opacity=".5"')}</g>`+L(RT_TUBE,'#120806',1.2));
  return [at(set),at(glass)];
})(czFrameArt);

/* ── 6. Lounge Wallpaper, a banner pattern: rings inside rings, and the soft square between them ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-lounge')return f.apply(this,arguments);
  const id='czp'+(++czSeq),{C,P}=RTK,k='currentColor',ring=(x,y)=>C(x,y,35.5,'none',`stroke="${k}" stroke-width="6" stroke-opacity=".95"`)+C(x,y,26,'none',`stroke="${k}" stroke-width="5.5" stroke-opacity=".6"`)+C(x,y,17.5,k,`fill-opacity=".32" stroke="${k}" stroke-width="1.6"`)+C(x,y,8,k);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="80" height="80" patternUnits="userSpaceOnUse">${ring(0,0)+ring(80,0)+ring(0,80)+ring(80,80)+P('M40,23C44.8,35.2 44.8,35.2 57,40C44.8,44.8 44.8,44.8 40,57C35.2,44.8 35.2,44.8 23,40C35.2,35.2 35.2,35.2 40,23Z',k,'fill-opacity=".9"')}</pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);

/* ── 7. the Television Tower beside the capital: the plain mast, until the one with its windows and signal has come ── */
const RT_TOWER=[['M54,46C57,45 58.4,42.5 59.3,38.4L60.7,28H63.3L64.7,38.4C65.6,42.5 67,45 70,46Z','#f1e2c2'],['M58.1,30.5H65.9L64.5,32.6H59.5Z','#1d7f7b'],['M56.4,23.3A5.6,5.6 0 0 1 67.6,23.3A5.6,5.6 0 0 1 56.4,23.3Z','#ec7a30'],['M56.6,22H67.4V24.5H56.6Z','#2b1611'],['M60.9,17.7V8.5H63.1V17.7Z','#c93a20'],['M61.1,8.5V6.5A.9,.9 0 0 1 62.9,6.5V8.5Z','#ff5a3c']];
SHOP_PIN['pn-tvtower']=RT_TOWER.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/>`).join('');
sgPinLayer('pn-tvtower',RT_TOWER);

/* ── 8. Shag Pile, the land on the map: thick yarn brushed this way and that, the dark of the pile below and lit strands on
   top. The brush's direction follows the place on the map, so it runs on from hex to hex. On the canvas the strands are
   counted out: fewer to a hex the smaller it stands and the larger the nation, none from far out ── */
function rtYarn(x,y,i,n){
  const r=SGK.rnd(i*7919+11),g=['','','',''],R=HEX_R,q=SGK.q1;
  for(let k=0;k<n;k++){const a=r()*6.283,m=Math.sqrt(r())*R*1.06,px=x+m*Math.cos(a),py=y+m*Math.sin(a),t=1.5*Math.sin(px*.085+1.2)+1.7*Math.cos(py*.11+px*.035)+(r()-.5)*1.5,l=(.31+r()*.2)*R,b=(r()-.5)*.15*R,ux=Math.cos(t),uy=Math.sin(t),z=r();
    g[z<.36?0:z<.6?1:z<.86?2:3]+=`M${q(px)},${q(py)}q${q(ux*l*.5-uy*b)},${q(uy*l*.5+ux*b)} ${q(ux*l)},${q(uy*l)}`;}
  return g;
}
const RT_PILE=[['#2b0f06',.115,.34],['#2b0f06',.08,.16],['#ffffff',.09,.28],['#fff3cf',.062,.62]];
CTG_TE.push('te-shag');
const RT_PILES=new Map();
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-shag')return f.apply(this,arguments);
  const px=M.s*HEX_W,R=HEX_R;if(M.draft||px<7)return;
  g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();g.globalAlpha=.3;g.fillStyle=col;g.fill();
  /* cells: only the hexes in view (M.scr is not there yet at this stage of the drawing) */
  const n=Math.min(px<14?14:px<26?30:px<48?54:84,Math.max(8,Math.floor(7500/Math.max(1,cells.length)))),fat=Math.max(1,Math.sqrt(84/n)*.86);
  if(RT_PILES.size>4000)RT_PILES.clear();g.lineCap='round';
  RT_PILE.forEach(([c,w,a],k)=>{g.strokeStyle=c;g.globalAlpha=a;g.lineWidth=Math.max(w*R*fat,.55/M.s);for(const i of cells){const key=i+'/'+n;let p=RT_PILES.get(key);if(!p){p=rtYarn(MAP.cx[i],MAP.cy[i],i,n).map(d=>new Path2D(d));RT_PILES.set(key,p);}g.stroke(p[k]);}});
  g.globalAlpha=1;
})(ctgFinish);
/* the same pile for the Shop's and Customise's picture of the land */
function rtShagSVG(own,ownD,u,id){
  const n=own.length>20?46:64,g=['','','',''];own.forEach((c,i)=>rtYarn(c.x,c.y,i,n).forEach((d,k)=>{g[k]+=d;}));
  return `<clipPath id="${id}y"><path d="${ownD}"/></clipPath><g clip-path="url(#${id}y)" fill="none" stroke-linecap="round">${g.map((d,k)=>`<path d="${d}" stroke="${RT_PILE[k][0]}" stroke-width="${SGK.q(Math.max(RT_PILE[k][1]*HEX_R*1.1,.5*u))}" opacity="${RT_PILE[k][2]}"/>`).join('')}</g>`;
}

/* ── 9. Telephone Cord, the border on the map: the sides are joined into one line round the land, its corners eased, and the
   line coils along it, the far half of each turn first and the near half over it. Far out it is a line in the cord's
   colour. The coil is worked out once for a border and kept ── */
const RT_CORD=['#5a1f0c','#b9531b','#f08a3c','#ffd9a8'];
function rtCoil(segs){
  const {q}=SGK,key=(x,y)=>Math.round(x*4)+','+Math.round(y*4),from=new Map();for(const s of segs){const k=key(s[0],s[1]);if(!from.has(k))from.set(k,[]);from.get(k).push(s);}
  let back='',front='';
  for(const k0 of [...from.keys()])for(let s;(s=(from.get(k0)||[]).pop());){
    const l=[[s[0],s[1]]];for(let g=0;s&&g<20000;g++){l.push([s[2],s[3]]);s=(from.get(key(s[2],s[3]))||[]).pop();}
    const cum=[0];for(let i=1;i<l.length;i++)cum.push(cum[i-1]+Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]));const T=cum[cum.length-1];if(!(T>1))continue;
    let j=1;const at0=z=>{z=((z%T)+T)%T;while(j>1&&cum[j-1]>z)j--;while(cum[j]<z)j++;const v=(z-cum[j-1])/(cum[j]-cum[j-1]);return [l[j-1][0]+(l[j][0]-l[j-1][0])*v,l[j-1][1]+(l[j][1]-l[j-1][1])*v];};
    const m=Math.max(8,Math.round(T/.7)),pt=[];for(let i=0;i<m;i++){let x=0,y=0;for(let k=-3;k<=3;k++){const p=at0(i*T/m+k*.9);x+=p[0]/7;y+=p[1]/7;}pt.push([x,y]);}
    const at=z=>{const u=z/T*m,i=Math.floor(u),a=pt[((i%m)+m)%m],b=pt[(((i+1)%m)+m)%m],v=u-i;return [a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v,b[0]-a[0],b[1]-a[1]];};
    const n=Math.round(T/2.75),p=T/n;
    for(let i=0;i<n;i++)for(const h of [0,1]){let d='';for(let k=0;k<=7;k++){const f=(h+k/7)/2,[x,y,dx,dy]=at((i+f)*p),e=Math.hypot(dx,dy)||1,ph=f*2*Math.PI,u=-1.25*Math.sin(ph),v=-2.35*Math.cos(ph);d+=(k?'L':'M')+q(x+(dx*u-dy*v)/e)+','+q(y+(dy*u+dx*v)/e);}if(h)front+=d;else back+=d;}
  }
  return [back,front];
}
CTG_TB.push('tb-cord');
const RT_COILS=new Map();
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-cord')return f.apply(this,arguments);
  const s=M.s,T=M.T,seg=[];let px=0,py=0,sig=0;edgeList({moveTo(x,y){px=x;py=y;},lineTo(x,y){seg.push([px,py,x,y]);sig=(Math.imul(sig,31)+Math.round(px*8)*7+Math.round(py*8)*13+Math.round(x*8)*3+Math.round(y*8))|0;}},cells,(i,j)=>j<0||T.owner[j]!==o);
  g.lineJoin='round';g.lineCap='round';const line=(p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke(p);};
  if(M.draft||HEX_R*s<6.5){const p=new Path2D();for(const [a,b,c,d] of seg){p.moveTo(a,b);p.lineTo(c,d);}line(p,M.col.sheet,Math.max(3,(mine?5.2:4.4)/s));line(p,RT_CORD[0],Math.max(2,(mine?3.6:3)/s));line(p,RT_CORD[2],Math.max(1.1,(mine?1.8:1.5)/s));return;}
  const k=o+'/'+seg.length+'/'+sig;let c=RT_COILS.get(k);if(!c){if(RT_COILS.size>60)RT_COILS.clear();c=rtCoil(seg).map(d=>new Path2D(d));RT_COILS.set(k,c);}
  line(c[0],RT_CORD[0],1.72);line(c[0],RT_CORD[1],.92);line(c[1],RT_CORD[0],1.82);line(c[1],RT_CORD[2],.92);if(HEX_R*s>=11)line(c[1],RT_CORD[3],.26);
})(ctgBorder);
/* the same cord for the picture of the land: sides as [[x,y],[x,y]] */
function rtCordSVG(sides){const [a,b]=rtCoil(sides.map(([p,q])=>[p[0],p[1],q[0],q[1]])),S=(d,c,w)=>SGK.S(d,c,w);return S(a,RT_CORD[0],1.72)+S(a,RT_CORD[1],.92)+S(b,RT_CORD[0],1.82)+S(b,RT_CORD[2],.92)+S(b,RT_CORD[3],.26);}

/* ── 10. Cola, for the territory on the world map ── */
CTG_MC['#5A2E1A']=['hx-cola','Cola'];

/* ── 11. Test Card, a look of the nation poster: the picture a channel sends when the programmes are over. Round the sheet
   runs the chequered edge that shows whether a set cuts the picture off; inside it a grey field with its grid, the colour
   bars at the head, the grey steps and the fine lines at the foot, a ring target in each corner, and the sheet itself on
   the pale plate between them, under the great circle ── */
const RT_BARS=['#f8e8c8','#efb23c','#7fb8a8','#1d7f7b','#e96b2a','#b5361f','#3a2a55'],RT_GREY=['#26120e','#4f3d33','#7a6858','#a39380','#cfc0a5','#fff6e2'];
PST_LOOKS.testcard={n:'Test Card',lock:'pl-testcard',pack:'retropack',paper:'#fff6e2',ink:'#2b1611',ink2:'#6b4a33',accent:'#b5361f',veil:0.45,ol:'#2b1611',frame:'testcard',
  pal:{'--sea':'#7fb8a8','--sea-2':'#9acabb','--land':'#fbeccd','--hill':'#f0dab0','--mount':'#d9bb8c','--forest':'#d5d79a','--marsh':'#bcd8bd','--arid':'#f7d58a','--polder':'#eadf9b','--coast':'#17605f','--terr-a':'.62','--ink':'#2b1611','--sheet':'#fff6e2','--stamp':'#3a2a55','--down':'#b5361f','--accent':'#b5361f'}};
pstFrame=(f=>function(g,W,H,L){
  if(L.frame!=='testcard')return f.apply(this,arguments);
  const ink='#2b1611',pale='#fff6e2',E=10,B=25,TAU=Math.PI*2,box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);},ring=(x,y,r,c,w)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.strokeStyle=c;g.lineWidth=w;g.stroke();};
  box(0,0,W,H,'#8f8877');g.strokeStyle=pale;g.lineWidth=1;g.beginPath();for(let x=(W/2)%20;x<W;x+=20){g.moveTo(x,0);g.lineTo(x,H);}for(let y=(H/2)%20;y<H;y+=20){g.moveTo(0,y);g.lineTo(W,y);}g.stroke();
  const nx=Math.round(W/20/2)*2+1,ny=Math.round(H/20/2)*2+1;for(let i=0;i<nx;i++){box(i*W/nx,0,W/nx+.3,E,i%2?pale:ink);box(i*W/nx,H-E,W/nx+.3,E,i%2?pale:ink);}for(let i=0;i<ny;i++){box(0,i*H/ny,E,H/ny+.3,i%2?pale:ink);box(W-E,i*H/ny,E,H/ny+.3,i%2?pale:ink);}
  g.fillStyle=pale;g.beginPath();const a=24;g.moveTo(B+a,B);g.lineTo(W-B-a,B);g.arc(W-B,B,a,Math.PI,Math.PI/2,true);g.lineTo(W-B,H-B-a);g.arc(W-B,H-B,a,-Math.PI/2,Math.PI,true);g.lineTo(B+a,H-B);g.arc(B,H-B,a,0,-Math.PI/2,true);g.lineTo(B,B+a);g.arc(B,B,a,Math.PI/2,0,true);g.closePath();g.fill();
  g.save();g.clip();ring(W/2,H/2,Math.min(W,H)/2-B-4,'#eadabb',9);ring(W/2,H/2,Math.min(W,H)/2-B-4,'#d9c5a0',1);g.strokeStyle='#eadabb';g.lineWidth=1.2;g.beginPath();g.moveTo(B,H/2);g.lineTo(W-B,H/2);g.moveTo(W/2,B);g.lineTo(W/2,H-B);g.stroke();g.restore();g.strokeStyle=ink;g.lineWidth=1.3;g.stroke();
  for(const [x,y] of [[B,B],[W-B,B],[B,H-B],[W-B,H-B]]){g.save();g.beginPath();g.rect(E,E,W-2*E,H-2*E);g.clip();g.beginPath();g.arc(x,y,20.5,0,TAU);g.fillStyle='#8f8877';g.fill();[17.8,13.4,9].forEach((r,i)=>ring(x,y,r,i%2?ink:pale,2.7));g.beginPath();g.arc(x,y,4.4,0,TAU);g.fillStyle=ink;g.fill();ring(x,y,20.5,ink,1);g.restore();}
  const w=Math.min(W*.52,340),x0=(W-w)/2,y0=E+1.5,h=B-E-3;box(x0-2,y0-1.5,w+4,h+3,ink);RT_BARS.forEach((c,i)=>box(x0+i*w/7,y0,w/7+.3,h,c));
  const y1=H-B+1.5,gw=w*.52;box(x0-2,y1-1.5,w+4,h+3,ink);RT_GREY.forEach((c,i)=>box(x0+i*gw/6,y1,gw/6+.3,h,c));box(x0+gw,y1,w-gw,h,pale);
  let x=x0+gw+5;const fit=(w-gw-10)/170;for(const [n,z] of [[4,8.6],[6,6],[8,4.2],[10,3],[14,2.1]]){for(let i=0;i<n;i++)box(x+i*z*fit,y1,z*fit/2,h,ink);x+=n*z*fit+1;}
})(pstFrame);
/* the poster, small, for the Shop: the test card whole, with a patch of the nation's land in the middle and its name */
function rtPosterMini(n){
  const {q,P,L,C,R,K,FIVE}=RTK,id='rtc'+(++czSeq),nm=String(n&&n.name||'Your nation').toUpperCase().slice(0,18),pale=K.pale,ink=K.ink;let gr='',ed='',fr='',land='';
  for(let x=-10;x<=310;x+=20)gr+=`M${x},0V420`;for(let y=-4;y<=420;y+=20)gr+=`M0,${y}H300`;
  let e0='',e1='';for(let i=0;i<15;i++){const d=`M${i*20},0h20v9h-20ZM${i*20},411h20v9h-20Z`;if(i%2)e1+=d;else e0+=d;}for(let i=0;i<21;i++){const d=`M0,${i*20}h9v20h-9ZM291,${i*20}h9v20h-9Z`;if(i%2)e1+=d;else e0+=d;}ed=P(e1,pale)+P(e0,ink);
  let x=38;for(const [k,w] of [[5,8.6],[7,6],[10,4.2],[14,3],[20,2.1]]){for(let i=0;i<k;i++)fr+=`M${q(x+i*w)},262h${q(w/2)}v24h${q(-w/2)}Z`;x+=k*w+3;}
  for(const [c,r] of CTG_PATCH)land+='M'+[0,1,2,3,4,5].map(j=>q(130+(c+(r%2?.5:0))*HEX_W*1.55+HCX[j]*15.5)+','+q(169+r*23.25+HCY[j]*15.5)).join('L')+'Z';
  const sm=(X,Y)=>C(X,Y,27,'#8f8877')+[23,17,11].map((r,i)=>C(X,Y,r,'none',`stroke="${i%2?ink:pale}" stroke-width="3.4"`)).join('')+C(X,Y,5,ink),t=(y,s,z,x2)=>`<text x="150" y="${y}" text-anchor="middle" font-size="${z}" ${x2}>${s}</text>`,mo='font-family="\'IBM Plex Mono\',monospace" font-weight="700"';
  return `<svg class="ctg-pst rt-pst" viewBox="0 0 300 420" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="150" cy="196" r="134"/></clipPath></defs>`+R(0,0,300,420,'#8f8877')+L(gr,pale,1.2)+ed+sm(37,37)+sm(263,37)+sm(37,383)+sm(263,383)
    +`<g clip-path="url(#${id})">`+R(0,40,300,320,ink)+R(0,62,300,34,pale)+t(87,'CHANNEL 1',15,mo+` letter-spacing="1.5" fill="${ink}"`)+RT_BARS.map((c,i)=>R(14+i*39,96,39.4,46,c)).join('')+R(0,148,300,88,pale)+R(0,262,300,24,pale)+P(fr,ink)+RT_GREY.map((c,i)=>R(36+i*38,286,38.4,20,c)).join('')+'</g>'
    +t(256,esc(nm),q(Math.min(19,240/(nm.length*.78+1))),`font-family="'Bodoni Moda',Georgia,serif" font-weight="700" letter-spacing="1.5" fill="${pale}"`)+C(150,196,134,'none',`stroke="${pale}" stroke-width="3"`)+C(150,196,136.5,'none',`stroke="${ink}" stroke-width="1"`)
    +P(land,K.orange,`stroke="${ink}" stroke-width="4" stroke-linejoin="round"`)+P(land,K.orange,`stroke="${pale}" stroke-width=".8"`)+R(68,372,164,24,ink)+R(70,374,160,20,pale)+t(388,'A MAP OF THE NATION',8.6,mo+` letter-spacing=".9" fill="${ink}"`)+R(68,14,164,28,ink)+FIVE.map((c,i)=>R(q(72+i*31.2),18,31.4,20,c)).join('')+'</svg>';
}

/* ── 13. the Coast Road at Sundown card, its picture --rt-coast (CSS); asked for when a card in it is drawn ── */
czHeroCls=(f=>function(n){try{if(cz(n).cd==='cd-coastroad')rtArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);
shopCardMini=(f=>function(n,cd){if(cd==='cd-coastroad')rtArt();return f.apply(this,arguments);})(shopCardMini);

/* the sign-painter's letters, as outlines, 100 to the em: "As seen on", "Television" and "Stay tuned" */
const RT_SAYS={seen:'M23-20c7-1 15-1 23,0c1,2 2,5 2,8c-2,2-6,2-6,6l1,4c2,2 5,2 8,2l16,0c3,0 5,0 8,0c1,0 3-1 3-2c2-2 2-4 0-6c0-2-4-4-5-6l-3-8c-1-4-2-9-4-14c-2-3-6-16-6-19c0-3 4-3 4-8c0-1 0-3-2-3l-2-2c-7,0-14,0-20,0c-6,0-12,0-18,0c-2,0-3,2-4,2c0,2-1,2-1,4c1,4 6,5 5,10l-8,22c-1,5-2,11-6,16c-1,4-6,5-5,10c1,4 5,4 9,4c4,0 14,2 16-3c4-7-6-7-7-11c0-2 1-4 2-6zM34-56l8,24l-16,0l8-24zM104-52c-6,1-12,3-16,8c-3,3-4,7-4,10c1,20 24,15 26,20c0,2 0,4 0,5c0,1-2,2-3,2c-2,0-5-1-6-1c-5-4-7-11-14-10c-1,0-3,2-3,4c-2,3 2,14 6,16c3,0 4-4 7-3l4,1l7,2c5-1 10-2 14-4c2-2 4-4 6-7c4-10-1-20-11-24l-11-3c-1,0-2-2-2-3l-1-1c0-2 1-2 3-3c10-3 16,16 22,9c2-2 1-6 0-8c0-3 0-8-3-10c-3-1-5,3-7,2l-4-1c-4-1-7-1-10-1zM176-52c-6,1-11,3-15,7c-3,3-4,7-4,11c1,12 9,16 19,18c2,0 5,0 6,2c2,1 2,4 0,5c0,1-1,2-2,2c-2,0-4-1-6-1c-5-4-8-12-14-10c-2,1-3,2-4,4c-1,2 2,14 6,15c2,1 4-2 6-2c2,0 4,1 6,1l7,2c11-1 21-6 21-18c0-5-2-9-5-12c-6-6-11-6-18-8c-2,0-3-2-3-4c0,0 0,0 0,0c0-2 1-2 2-3c10-3 13,11 20,10c1,0 2-1 2-1c2-3 1-16-2-18c-4,0-5,3-8,2c-1,0-2,0-4-1c-3-1-6-1-10-1zM252-20c-4,0-7,4-10,6c-8,2-15-2-17-10c6,0 19,2 24,0c3-2 5-5 5-8c0-24-40-26-48-4c-1,6-2,12-1,17c3,17 23,25 39,17c4-2 8-6 9-10c1-3 1-6-1-8zM305-20c-3,0-7,4-11,6c-7,2-14-2-16-10c6,0 20,2 24,0c4-2 5-5 5-8c0-24-39-26-47-4c-2,5-2,10-2,16c2,18 22,26 38,18c5-2 9-5 10-10c1-2 2-6-1-8zM338-34c2-2 4-2 6-2c6,0 4,10 4,14l0,10c0,3-3,4-4,6l0,2c0,0 1,2 2,2c2,3 10,2 14,2c2,0 10,1 12-2c2,0 2,0 2-2c0-3-2-4-4-7l0-4c0-7 1-17 0-25c-2-8-10-14-19-11c-5,1-9,5-13,9c0-3 0-6-1-8c-1-2-2-2-3-2c-4,0-20,6-22,10c-2,4 2,4 4,7c1,3 0,10 0,14l0,9c0,4-6,6-3,10c2,3 14,2 18,2c3,0 7,1 9-2c1,0 2-1 2-2c0-4-3-4-4-7l0-9l0-14zM429-52c-15,2-26,13-25,28c0,17 14,26 29,25c16-1 27-13 25-28c0-16-14-25-29-25zM490-34c2-2 4-2 6-2c6,0 4,10 4,14l0,10c0,3-3,4-3,7l0,1c0,1 0,2 1,2c2,3 10,2 14,2c2,0 10,1 13-2c1,0 1,0 1-2c1-4-4-4-4-10c0-8 1-18 0-25c-2-9-10-15-19-12c-5,1-9,5-13,9c0-4 1-7-2-9c-2-3-22,5-24,9c-2,4 3,4 4,8c1,2 0,9 0,13l0,9c0,4-6,6-3,10c3,3 14,2 18,2c3,0 8,1 9-2c2,0 2-1 2-2c0-3-3-4-4-7l0-9l0-14zM232-30c-3,0-6,0-8,0c0-3 0-7 2-10c0,0 1-2 2-2c4,0 4,4 4,6c0,2 0,4 0,6zM284-30c-2,0-4,0-6,0c-1-3-1-7 1-10c1,0 1-2 2-2c3,0 4,4 5,7c0,1 0,3-2,5zM428-41c6,1 11,27 8,31l-4,0c-4-4-10-29-4-31z',tele:'M150-74c-4,0-18,6-21,8c-1,2-1,2-1,4c0,3 4,3 5,6c1,2 0,6 0,10l0,22l0,12c-1,3-5,4-5,8c0,2 2,4 4,4c4,0 24,0 26,0c2-2 2-4 2-6c0-2-4-3-4-6c-2-3-1-8-1-12l0-33c0-4 1-11 0-14c-1-2-3-3-5-3zM305-72c-7,2-13,5-11,12c1,7 10,8 15,8c7,0 13-4 11-12c0-6-10-8-15-8zM396-72c-6,2-12,5-10,12c0,7 10,8 15,8c7,0 13-4 11-12c0-6-10-8-16-8zM23-56l0,25l0,16c-1,5-7,4-7,11c2,4 6,4 9,4l23,0c2,0 4-1 5-2c3-8-5-8-6-13l0-17l0-24c2,0 4,0 6,1c5,3 5,14 12,11c2,0 3-2 3-3c1-3-3-19-6-21c-4-2-8,0-12,0l-12,0l-16,0c-4,0-10-2-14,0c-4,1-8,18-6,22c0,2 2,3 4,3c8,1 5-13 17-13zM118-20c-4,0-8,4-11,6c-7,2-15-2-17-10c6,0 20,2 24,0c4-2 6-5 6-8c-1-24-40-26-48-4c-2,5-2,11-2,16c3,18 23,26 39,18c4-2 8-5 9-10c1-2 2-6 0-8zM216-20c-4,0-8,4-12,6c-7,2-14-2-16-10c6,0 20,2 24,0c4-2 5-5 5-8c0-24-37-26-47-5c-2,5-2,11-2,17c3,18 22,26 38,18c5-2 9-5 10-10c1-2 2-6 0-8zM313-52c-4,1-17,6-20,8c-1,1-1,2-1,4c0,2 4,3 4,6c1,2 1,18 0,22c0,2-2,3-3,5c-2,3 1,7 5,7c3,0 20,0 22,0c2-2 3-4 2-6c0-4-3-3-4-8c0-6 2-32 0-36c-1-2-3-2-5-2zM350-52c-6,1-11,3-16,7c-2,3-3,7-3,11c0,12 9,16 19,18c2,0 5,0 6,2c2,1 1,4 0,5c0,1-1,2-2,2c-2,0-5-1-6-1c-6-4-8-11-14-10c-2,0-4,2-4,4c-1,3 2,14 6,16c4,0 4-4 8-3l4,1l7,2c11-1 21-6 21-19c0-5-2-9-6-11c-5-6-10-6-16-8c-2,0-4-2-4-4c0-2 0-2 2-3c10-3 16,16 22,9c2-2 2-6 1-8c-1-3-1-8-3-9c-4-2-5,2-8,1l-4-1c-3-1-6-1-10-1zM405-52c-4,1-18,6-21,8c0,2 0,2 0,4c0,2 4,4 4,6c1,2 0,20 0,22c0,4-4,4-4,8c0,3 3,4 5,4l14,0l8,0c3-1 5-4 3-7c-1-1-2-2-3-3l-1-4c0-5 1-32 0-36c-2-2-3-2-5-2zM449-52c-15,2-27,12-25,28c0,16 13,26 28,25c16-1 27-13 26-28c0-16-14-25-29-25zM514-34c2-2 4-2 6-2c6,0 4,10 4,14l0,10c0,3-3,4-4,7l1,1l0,1l0,1l1,0c0,0 0,0 0,0c2,3 12,2 16,2c3,0 9,1 12-2c2-4-4-6-4-10c-1-12 6-37-12-40c-8,0-14,4-20,10c0-3 1-7-2-9c-2-3-22,5-24,9c-2,4 3,4 4,8c2,2 0,10 0,13c0,3 1,7 0,9c0,4-6,6-3,10c3,3 14,2 17,2c4,0 9,1 11-2c3-4-1-6-3-8c0-4 0-20 0-24zM226-50c-2,0-4,2-4,5c0,3 4,4 5,7c5,8 7,16 11,26l5,9c1,2 3,3 5,4c4,1 12,1 14-1c6-5 14-30 18-38c1-2 4-3 5-6c2-4-3-6-6-6l-13,0c-2,0-3,1-4,2c-2,6 3,6 6,8c0,1 0,2 0,4c0,4-6,17-8,22l0-1c-2-5-8-19-8-23c0-4 8-4 6-10c-2-2-4-2-6-2l-18,0l-8,0zM97-30c-3,0-5,0-7,0c-2-10 6-18 8-5c0,1 0,3-1,5zM194-30c-2,0-4,0-6,0c-1-3 0-7 1-10c1,0 1-2 3-2c2,0 4,4 4,7c0,1 0,3-2,5zM455-10c-1,0-1,0-3,0c-4-4-9-28-4-31c6-1 11,27 7,31z',stay:'M358-37c-2-1-2-1-3-1c-8-3-23,9-27,14c-2,3-4,7-5,9l-3,3c-6,4-11,8-18,7c-2-1-4-1-4-4c2-5 14-7 16-12l-2-3c-3,0-6,2-9,1c1-3 9-7 12-9c0,2 0,2 1,3c5,1 10-3 9-9c-7-8-39,10-27,20l-4,4c-4,2-10,12-16,8c-2-8 22-30 12-34c-3,0-7,1-10,3c-4,3-7,6-10,9c1-3 6-8 5-12c-3,0-6,0-8,2c-6,6-15,33-25,32c-4-4 10-26 12-32l0-1c-3-1-6,0-7,1c-3,2-5,6-7,10c-2,4-16,20-21,20c-1-5 11-21 13-27c-1-3-3-4-6-3c-2,2-10,16-12,20l-2,6c-2,2-10,8-12,6l0-4c1-8 14-28 18-35c4-1 15,0 16-3c0-2 0-2-1-3c-3-3-5-2-9-2c1-3 4-5 4-9l-2-1l-4,1c-2,0-6,8-8,10c-6,0-16-2-18,6c2,4 10,2 13,2c-4,8-25,36-15,44c7,4 11,0 16-3c6,13 20-5 25-10c-1,3-2,5-2,9c1,7 10,6 15,3l4,1c4-2 6-6 8-9c4-5 18-21 23-23c-3,8-17,22-10,30c1,2 3,3 5,4c4,0 8-2 12-6c8,10 24,4 31-2c5,16 23-2 27-8c-1,2-2,6-2,10c0,13 23,2 22-8c0-2 0-2 0-4c-5,2-9,12-15,10l-1-2c1-4 4-8 5-12c7-12 14-25 21-38c2-2 8-10 9-14c-2-2-6-1-8,0c-3,3-5,7-7,10l-14,25zM56-22c-2,10-38,18-44,10l1-2c-7-1-9,10 0,14c3,2 7,2 11,2c12-1 25-4 34-11c4-3 8-8 7-13c-1-16-35-14-37-23c5-9 28-18 36-17c0,1-2,2 0,4c4,0 10,0 14-2c2,0 3-2 4-3c4-11-22-7-27-7c-11,3-22,8-30,15c-3,3-7,7-7,11c0,18 33,14 38,22zM92-53c-6,1-12-1-16,5c-1,1-2,2-2,3c4,3 10,1 13,1c-4,8-27,39-13,45c6,2 10-1 15-5c7,12 20,0 25-7c-2,11 5,16 15,9c7,10 17-4 21-8c-2,4-4,10-6,14c-2,2-4,4-6,5c-4,4-10,13-8,19c1,2 3,2 5,2c6-1 9-10 11-14c8-10 20-17 28-25c1-2 1-5 0-7c-4,2-18,16-22,20c0-4 2-6 4-9c4-7 8-13 12-20c1-3 4-7 5-11c-1-2-3-2-5-2c-2,1-7,8-8,10c-4,5-17,20-22,20c0-4 8-17 10-22c1-1 2-2 2-4c0-2-2-4-4-4c-2,2-4,6-5,8l-8,14l-3,6c-2,2-6,4-8,4l-1,0l0-2l0-2c1-6 5-12 8-18c1-2 3-4 3-6c0-3-4-4-6-3l-2,3c-8-10-26,5-30,12c-2,2-4,5-4,8l-1,3c-1,2-9,7-11,5c-1-2-1-4 0-5c1-6 6-12 8-17c4-6 6-12 10-17c4-1 14,0 16-3c0-2 0-2-1-3c-3-3-5-2-9-2c2-3 4-6 4-9l-2-1l-4,1c-2,0-6,8-8,9zM354-32c-3,4-19,25-24,25c-1-2 0-5 2-7c4-8 12-16 22-18zM122-32c-2,4-6,8-9,12c-3,3-13,14-17,14c-2-6 11-20 16-22c2-2 6-4 10-4z'};

/* ── 14. As Seen on Television, the stamp on every decree: a screen and its rays, the word cut out of a solid band ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-astv')return f.apply(this,arguments);
  return SGK.keep('astv',()=>{const {q1,P}=SGK,k='#b5361f';let d='';for(let i=0;i<52;i++){const a=i/52*2*Math.PI-Math.PI/2,o=i%2;d+=(i?'L':'M')+q1(88+(o?75:87)*Math.cos(a))+','+q1(56+(o?46.5:55)*Math.sin(a));}
    const z=.215,X=88-556*z/2,Y=62.8,u=v=>q1(v/z);
    return `<svg viewBox="-4 -4 184 120" aria-hidden="true"><g transform="rotate(-6 88 56)"><g fill="none" stroke="${k}"><path d="${d}Z" stroke-width="2.8" stroke-linejoin="round"/><ellipse cx="88" cy="56" rx="69" ry="42" stroke-width="1.1"/></g>`
      +`<path transform="translate(${q1(X)} ${Y}) scale(${z})" fill="${k}" fill-rule="evenodd" d="M${u(17-X)},${u(44-Y)}H${u(159-X)}V${u(69-Y)}H${u(17-X)}Z${RT_SAYS.tele}"/><path transform="translate(${q1(88-528*.13/2)} 40.5) scale(.13)" fill="${k}" fill-rule="evenodd" d="${RT_SAYS.seen}"/>`
      +`<g fill="${k}" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-weight="600"><text x="88" y="27.5" font-size="6.6" letter-spacing=".8">ENACTED BY DECREE</text><text x="88" y="81" font-size="6.4" letter-spacing="1.5">CHANNEL 1</text></g><path d="M79,89.5H85M91,89.5H97" stroke="${k}" stroke-width="1.3" stroke-linecap="round"/>${P('M88,86.1l1,2.3 2.4,.1 -1.9,1.6 .7,2.4 -2.2,-1.4 -2.2,1.4 .7,-2.4 -1.9,-1.6 2.4,-.1z',k)}</g></svg>`;});
})(czStampArt);

/* ── 15. Disco Orchid (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-disco')CZ.disp.acc='a-disco';}catch(e){}

/* ── 16. the passport's inscription: PLEASE STAND BY in the lamps of a studio sign, the colour bars over and under it ── */
const rtLamps=(p,on,off)=>SGK.L(RTK.dots('PLEASE STAND BY',p,false),off,SGK.q(p*.84),'stroke-linecap="round"')+SGK.L(RTK.dots('PLEASE STAND BY',p,true),on,SGK.q(p*.84),'stroke-linecap="round"');
const rtBarLine=(x,y,w,h)=>RTK.FIVE.slice(1).map((c,i)=>RTK.R(x+i*w/4,y,w/4+.2,h,c)).join('');
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-standby')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=d&&d.g&&d.g.tc?ppTintOf(d.g.tc):PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],red=dark?'#ffb08a':'#a93017',off=dark?'#4d3b36':'#ead9cb',p=2.62,w=89*p,x=150-w/2;
  return h.replace(/(<svg x="168" y="300")/,()=>`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".96" stroke="${red}" stroke-width="1.4"/>${rtBarLine(x,137.5,w,3)+rtBarLine(x,181.5,w,3)}<g transform="translate(${SGK.q(x)} ${SGK.q(161-3.5*p)})">${rtLamps(p,red,off)}</g></g><svg x="168" y="300"`);
})(ppObsSVG);
const rtInsMini=()=>`<span class="shop-ins-mini rt"><svg viewBox="-3 -11 184 36" aria-hidden="true">${rtBarLine(0,-9,178,2.6)+rtBarLine(0,20.4,178,2.6)+rtLamps(2,'currentColor','#ead9cb')}</svg></span>`;

/* ── 19. Fan-Fold, a letter paper: pale green bars, and down each side the strip with its holes and its perforation ── */
{const uri=(w,h,b)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${b}</svg>`)}")`;
  const side=x=>uri(24,24,`<circle cx="${x}" cy="12" r="4.4" fill="#cdbf9d" stroke="#9a8f70" stroke-width=".9"/><path d="M${x-3.6},9.6a4.4,4.4 0 0 1 7.2,0" fill="none" stroke="#7d7255" stroke-width="1"/><path d="M${x<12?22.5:1.5},1v5M${x<12?22.5:1.5},9v5M${x<12?22.5:1.5},17v5" stroke="#a39878" stroke-width="1"/>`);
  const v=LP_X['lp-i-fanfold']={n:'Fan-Fold',bg:'#f9f4e3',ink:'#2b2018',bd:'#b9ad8c',acc:'#a93017',ff:"'IBM Plex Mono',ui-monospace,monospace",
    pat:`${side(10)},${side(14)},repeating-linear-gradient(180deg,#d3e5c8 0 26px,transparent 26px 52px)`,ps:'24px 24px,24px 24px,calc(100% - 48px) 100%',pr:'repeat-y,repeat-y,no-repeat',po:'0 0,100% 0,24px 0'};
  try{const el=document.createElement('style');el.id='lp-papers-rt';el.textContent=`.lp-i-fanfold{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff};background-position:${v.po}}`;document.head.appendChild(el);}catch(e){}}
/* ── 20. the Gold Disc: a record in gold leaf, pressed into dark wax (--rt-wax) ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-rt-disc'||!n)return f.apply(this,arguments);rtArt();return '<span class="dm-wax ls-rt-disc" aria-hidden="true"></span>';})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-rt-disc']='#D69A28';
/* ── 21. Stay tuned, the sign-off, on its three stripes ── */
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-rt-tuned')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`),z=.66;
  return `<span class="dm-sig hc rt-tun"><svg viewBox="0 0 300 104" width="132" height="46" role="img" aria-label="Stay tuned">${['#efb23c','#e96b2a','#b5361f'].map((c,i)=>SGK.S(`M${24+i*5},${88.5+i*5}C80,${SGK.q(74+i*5.2)} 190,${SGK.q(68+i*5.2)} ${276-i*10},${76+i*5}`,c,4.3)).join('')}<path transform="translate(16 62) scale(${z})" fill="currentColor" d="${RT_SAYS.stay}"/></svg>${who}</span>`;})(dmSignN);
/* ── 22. Caravan Post: a stamp of the caravan under its awning (--rt-post), cancelled as the flag's is ── */
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-caravan')return f.apply(this,arguments);
  rtArt();return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-caravan').replace(/<span class="dm-pm-st"><span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span><\/span>/,()=>'<span class="dm-pm-st"></span>');})(dmStampN);

/* ── 23 and 24. Headphones (headwear 41) and Wide sunglasses (detail 32), so that both can be worn at once ── */
const RT_W=41,RT_X=32;
for(const [row,at,nm,id] of [['w',RT_W,'Headphones','rp-headphones'],['x',RT_X,'Wide sunglasses','rp-shades']]){if(PT_ROW_BY[row]&&Array.isArray(PT_ROW_BY[row][2])&&PT_ROW_BY[row][2].length===at)PT_ROW_BY[row][2].push(nm);PT_SHOP[row+at]=id;PT_SHOP_BY[id]=row+at;}
const rtOval=(cx,cy,rx,ry)=>`M${SGK.q(cx-rx)},${cy}a${rx},${ry} 0 1 0 ${2*rx},0a${rx},${ry} 0 1 0 ${-2*rx},0Z`,rtPap=d=>`<path class="F" d="${d}"/>`;
const rtShades=()=>SGK.keep('shades',()=>{let b='';const lens=y=>y<38?1.4-(y-36)*.5:y>44?(y-44)*(y-44)*.1:0;for(let i=0;i<13;i++){const y=36.6+i*.8,k=lens(y),h=SGK.q(.7-i*.042);b+=`M${SGK.q(56+k)},${SGK.q(y)}H${SGK.q(65.9-k*.9)}v${h}H${SGK.q(56+k)}Z`;}
  return ptL('M44.5,38.6L56.5,37.4V41.2L44.5,41.4C42.5,43.5 41.5,45.5 40.5,46.5C39.5,45 41,40 44.5,38.6Z',1.6,1)+ptK('M44.5,38.6L56.5,37.4V41.2L44.5,41.4C42.5,43.5 41.5,45.5 40.5,46.5C39.5,45 41,40 44.5,38.6Z')+ptL('M54.5,35.6C58.5,34.2 63.5,34.2 66.3,35.7C68.2,37 68.2,43.5 66.3,47.2C64.6,50.3 58.2,50.7 55.8,47.5C53.6,44.3 53.2,38.8 54.5,35.6Z',2.2,1)
    +ptK('M54.5,35.6C58.5,34.2 63.5,34.2 66.3,35.7C68.2,37 68.2,43.5 66.3,47.2C64.6,50.3 58.2,50.7 55.8,47.5C53.6,44.3 53.2,38.8 54.5,35.6Z')+rtPap('M56,37C59,36 63,36 65.4,37C66.5,38.8 66.3,42.9 64.9,45.9C63.5,48 59,48.3 57.2,46C55.5,43.5 55.2,39.5 56,37Z')+ptK(b)+ptL('M57.8,46.8L62.3,36.4',1.2,1)+ptL('M46.5,40H55',.5,1);});
const rtPhones=()=>SGK.keep('phones',()=>{const q=SGK.q1;let d='';for(let i=0;i<=112;i++){const t=i/112;d+=(i?'L':'M')+q(44.5-5*t+1.5*Math.sin(t*5)+1.5*Math.cos(t*26*Math.PI))+','+q(58.5+42*t+1.15*Math.sin(t*26*Math.PI));}
  const band='M43.5,45C40.5,36 42.3,27 48.4,21.8',ink=(p,w)=>`<path class="n" d="${p}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,cup='M40.6,38.7L44.9,37.6L47.2,46.8L42.9,47.9Z';
  return ptL(d,2.6,1)+ink(d,1.1)+ptL(band,8.4,1)+rtPap(rtOval(49.2,21.7,5.6,3.4))+ink(band,6)+ptK(rtOval(49.2,21.6,4.7,2.6))+ptL('M42.6,40C41,33.5 42.8,27.5 47.2,23.3',.7,1)+ptL(cup,1.6,1)+ptK(cup)
    +rtPap(rtOval(45.5,50.5,8.9,10.6))+ptK(rtOval(45.5,50.5,8,9.7))+ptL(rtOval(45.5,50.5,6.2,7.8),.8,1)+ptL(rtOval(45.5,50.5,4.3,5.6),.6,1)+rtPap(rtOval(45.5,50.5,1.9,2.6))+ptL('M40.5,45Q41.5,42.5 43.5,41.7',.9,1);});
ptBust=(f=>function(seed,look,old){
  const L=look||{},w=L.w===RT_W,x=L.x===RT_X;if(!w&&!x)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,...(w?{w:0}:{}),...(x?{x:0}:{})},old),add=(x?rtShades():'')+(w?rtPhones():'');return {...o,lay:o.lay+add,list:[...o.list,add]};
})(ptBust);

/* ── 25. Op Art, a banknote engraving: a chequer whose squares narrow and widen, so that the paper seems to bulge ── */
CU_PATS.opart='Op Art';CU_LOCK.pat.opart='cn-opart';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='opart')return f.apply(this,arguments);
  const d=SGK.keep('opart',()=>{const ws=[5.2,4.6,3.7,2.7,1.8,1.1,.9,.9,1.1,1.8,2.7,3.7,4.6,5.2],q=SGK.q,h=4.25,k=1;let x=0,s='';ws.forEach((w,i)=>{for(let j=i%2;j<8;j+=2)s+=`M${q(x)},${q(j*h)}h${q(w*k)}v${h}h${q(-w*k)}z`;x+=w*k;});return s;});
  return `<pattern id="${id}" width="40" height="34" patternUnits="userSpaceOnUse"><path d="${d}" fill="${ink}" fill-opacity=".42"/></pattern>`;
})(cuPattern);
/* ── 26 and 27. Airbrushed Chrome, a coin's metal (the sky down to a bright horizon, the ground below it, a paler plate for
   the faces and two glints), and Daisy, a shape in any metal: ten round petals ── */
CU_METALS.chrome=['Airbrushed Chrome','#C4D3DC','#1F2C38'];CU_LOCK.met.chrome='cm-chrome';
CU_SHAPES.daisy='Daisy';CU_LOCK.shape.daisy='cs-daisy';
const RT_DAISY=(()=>{const q=SGK.q,p=t=>`${q(60+48*Math.cos(t))} ${q(60+48*Math.sin(t))}`;let d='';for(let i=0;i<10;i++){const a=(i-.5)*Math.PI/5;d+=(i?'':'M'+p(a))+`A15.8 15.8 0 0 1 ${p(a+Math.PI/5)}`;}return d+'Z';})();
cuShapePath=(f=>function(sh){return sh==='daisy'?RT_DAISY:f.apply(this,arguments);})(cuShapePath);
const RT_SKY=[[0,'#dff3ff'],[.22,'#8fc7ea'],[.46,'#2f7fb8'],[.495,'#f4fbff'],[.505,'#2a1a14'],[.62,'#6d4327'],[.8,'#d79a5c'],[1,'#fbe6c4']];
cuCoinBase=(f=>function(id,n,c,o){
  const B=f.apply(this,arguments);if(c.coin.met!=='chrome')return B;const {lg,rg,P,C}=RTK,sp=c.coin.shape==='daisy'?'M60 8a52 52 0 1 1 0 104a52 52 0 1 1 0-104Z':cuShapePath(c.coin.shape,c.coin.sides)/* a daisy's petals are all rim: the plate inside them is round */,at=(k,u,w)=>`<path d="${sp}" fill-rule="evenodd" fill="url(#${id}${u})" stroke="#1b2430" stroke-width="${w}" transform="translate(60 60) scale(${k}) translate(-60 -60)"/>`;
  const star=(x,y,s)=>{const a=SGK.q(17*s),b=SGK.q(1.8*s),e=SGK.q(a-b);return P(`M${x},${SGK.q(y-a)}l${b},${e} ${e},${b} ${-e},${b} ${-b},${e} ${-b},${-e} ${-e},${-b} ${e},${-b}z`,'#fff')+C(x,y,4.6*s,'#fff','opacity=".6"');};
  return {...B,defs:B.defs.replace(new RegExp(`<radialGradient id="${id}o"[\\s\\S]*?</radialGradient>`),()=>lg(id+'o',RT_SKY)+lg(id+'v',RT_SKY.map(([a,k])=>[SGK.q(1-a),k]).reverse())+rg(id+'w',[[0,'#f5fafc'],[.7,'#c3d1da'],[1,'#8b9ca9']],.38,.3,.85)),
    disc:B.hole?B.disc:B.disc.replace(new RegExp(`<path d="[^"]*" fill="url\\(#${id}o\\)"[^>]*/>`),m=>c.coin.shape==='daisy'?m+at(.915,'v',.7)+at(.885,'w',.7):m+at(.9,'v',.7)+at(.855,'w',.9)),over:B.over+star(25,24,.62)+star(98,86,.4)};
})(cuCoinBase);

/* the poster's look and shape were read before this look was known: the device's choice, again */
try{const m=/^testcard\/([a-z]+)(?:\/([a-z]+))?$/.exec(localStorage.getItem('statehood.poster')||'');if(m&&PST_SHAPES[m[1]]){PST.look='testcard';PST.shape=m[1];if(m[2]&&PST_SIZES[m[2]])PST.size=m[2];}}catch(e){}
/* what of the pack the nation wears */
function shopRtWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{},f=n.flag||{},a=c.a||{},d=n.ofc&&n.ofc.d||{},mine=v=>typeof v==='string'&&/^(._)?lounge./.test(v)/* not bd_lounge, a rug the Board Room has of old */;
  return [...new Set([a.s==='plectrum'?'sh-plectrum':'',a.c==='c-skate'||a.c2==='c-skate'?'c-skate':'',f.e==='e-skate'?'e-skate':'',f.p==='ribbon'?'fp-ribbon':'',N.pat==='opart'?'cn-opart':'',K.met==='chrome'?'cm-chrome':'',K.shape==='daisy'?'cs-daisy':'',
    (CTG_MC[safeColor(n.mapc,'')]||[])[0]||'',[d.f,d.wp,d.wc,...(Array.isArray(d.p)?d.p.map(q=>q&&q[0]):[])].some(mine)?'of-lounge':'',n.anth&&n.anth.st==='rink'?'an-rink':'',
    ...Object.values(c),...shopPtWorn(n)].filter(id=>SHOP_IDS.retropack.includes(id)))];}
/* the browser check's window into the pack (test/retro-pack.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.rt={kit:RTK,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),poster:n=>rtPosterMini(n),
  pass:(s,t)=>ppStampBody(s,t,'rtpv'+(++czSeq),false),page:n=>ppObsSVG(shopPv(n,{ins:'in-standby'}),ppDesign(n)),note:n=>cuNoteSVG(n,shopCbCur(n,{pat:'opart'},{}),{cls:'rt-note-n',label:'Op Art'}),
  coin:(n,k,back)=>(back?cuCoinBackSVG:cuCoinSVG)(n,shopCbCur(n,{},k),{label:'A coin of the Retro Pack'}),med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,x,lm)=>shopEmbLetter(n,'lp-i-fanfold','ls-rt-disc','lg-rt-tuned',lm===''?'':'lm-caravan',x),
  piece:(id,n,big)=>shpPiece(id,n,'retropack',big),drawer:(n,t)=>shpPackView('retropack',n,t),worn:n=>shopRtWorn(n,cz(n)),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},ids:()=>SHOP_IDS.retropack.slice(),art:rtArt,url:pkUrl,coil:rtCoil,
  names:()=>({sh:CZ_SHIELDS.plectrum,pat:PATTERNS.ribbon&&PATTERNS.ribbon[0],cu:CU_PATS.opart,met:CU_METALS.chrome&&CU_METALS.chrome[0],shape:CU_SHAPES.daisy,emb:EMBLEMS['e-skate'],w41:PT_ROW_BY.w[2][41],x32:PT_ROW_BY.x[2][32],look:PST_LOOKS.testcard&&PST_LOOKS.testcard.n})};}catch(e){}
