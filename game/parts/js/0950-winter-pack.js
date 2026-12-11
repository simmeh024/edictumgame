/* ───────── the Winter Pack: twenty pieces of deep winter, on sale 1–30 December 2026 ─────────
   The owner asked (30 November 2026) for a Winter pack of twenty premium pieces, at least one in every part of Customise
   that takes pieces, for €1.99, on sale from 1 December until 30 December. The catalogue's from and until (UTC) bound
   the sale: the server refuses a checkout outside them, and shopSells (shopWin) keeps the card and its links away.
   Its UNLOCKS entries sit with the other packs' (src 'winterpack'). Here each piece is drawn and put in its place:
     the arms    sh-icicle, a heater shield whose lower curve hangs with nine icicles, each with a glint; c-reindeer, a
                 reindeer's head seen from the front, antlers spread
     the flag    e-reindeer (the same head) and fp-aurora, the Northern Lights: two curtains of light in the flag's own
                 second and third colours, with fine rays and a few stars
     portraits   rp-ushanka (headwear 27: a fur hat, its flaps down over the ears; the free Fur hat is the astrakhan one)
                 and rp-scarf (detail 19: a striped knitted scarf)
     the banner  f-hoarfrost (a pale ice frame, rime feathers creeping in from the corners), p-fairisle (a knitting chart,
                 stitch by stitch: crosses, a chain of Vs and a band of snowflakes) and pn-icepalace beside the capital
     decrees     s-thaw, "Until the Thaw" in frost-blue ink
     finery      cd-frozenlake (a winter night on the card), te-snow (snow lying in drifts on every hex) and tb-sledge (the
                 border as a sledge's two runners, hoof prints between them)
     letters     lp-i-frost (Frosted Window paper), ls-w-crystal (pale blue wax pressed with a crystal), lm-sleigh (the
                 Sleigh Post stamp)
     passport    ps-snowglobe, the entry stamp as a snow globe on its stand
     money       cn-crystal, Ice Crystals engraved over fine waves
     colour      a-glacier, Glacier Blue; and the epithet t-evergreen, "the Evergreen"
   None of it repeats a Christmas piece of Willow Street. */
const WP_Q=v=>(Math.round(v*10)/10).toString();
/* a six-armed ice crystal round cx,cy (radius R), two pairs of side shoots on each arm, and a small hexagon at its heart */
function wpCrystal(cx,cy,R,hex){let d='';
  for(let i=0;i<6;i++){const a=Math.PI/3*i-Math.PI/2,c=Math.cos(a),s=Math.sin(a);d+=`M${WP_Q(cx)},${WP_Q(cy)}L${WP_Q(cx+c*R)},${WP_Q(cy+s*R)}`;
    for(const [t,l] of [[.45,.32],[.7,.22]]){const bx=cx+c*R*t,by=cy+s*R*t;for(const k of [-1,1]){const b=a+k*Math.PI/3;d+=`M${WP_Q(bx)},${WP_Q(by)}L${WP_Q(bx+Math.cos(b)*R*l)},${WP_Q(by+Math.sin(b)*R*l)}`;}}}
  if(hex){for(let i=0;i<6;i++){const a=Math.PI/3*i-Math.PI/2;d+=(i?'L':'M')+WP_Q(cx+Math.cos(a)*R*.22)+','+WP_Q(cy+Math.sin(a)*R*.22);}d+='Z';}
  return d;}
/* a feather of frost: a stem with side shoots, and shoots on the shoots (r: the seeded random numbers, so it is the same
   every time) */
function wpFern(r,x,y,a,len,depth,k,nb){
  const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len;let d=`M${WP_Q(x)},${WP_Q(y)}L${WP_Q(ex)},${WP_Q(ey)}`;
  if(depth>0){const n=depth>1?nb:Math.max(2,nb-2);for(let i=1;i<=n;i++){const t=i/(n+1),bx=x+Math.cos(a)*len*t,by=y+Math.sin(a)*len*t,bl=len*(k*(1-t)+.05)*(.75+r()*.5);
    for(const s of [-1,1])d+=wpFern(r,bx,by,a+s*(.8+r()*.3),bl,depth-1,k,nb);}}
  return d;}

/* ── the Icicle shield: the heater's outline down to its lower curve, which hangs with nine icicles, the longest at the
   point; each icicle catches a glint of light, drawn over the shield's outline ── */
const WP_ICE_V=[[92,66],[85,80],[75,90],[62,97],[55,100],[45,100],[38,97],[25,90],[15,80],[8,66]];
const WP_ICE_T=[[88.5,88],[80,100],[68.5,108],[58.5,109],[50,117],[41.5,109],[31.5,108],[20,100],[11.5,88]];
const WP_ICE=(()=>{let d='M6,6H94V56C94,60 93,63 92,66';WP_ICE_T.forEach((T,i)=>{const V=WP_ICE_V[i],W=WP_ICE_V[i+1];
  d+=`C${WP_Q(V[0]+(T[0]-V[0])*.1)},${WP_Q(V[1]+(T[1]-V[1])*.55)} ${WP_Q(T[0]+(V[0]-T[0])*.12)},${WP_Q(T[1]-(T[1]-V[1])*.3)} ${T[0]},${T[1]}`
   +`C${WP_Q(T[0]+(W[0]-T[0])*.12)},${WP_Q(T[1]-(T[1]-W[1])*.3)} ${WP_Q(W[0]+(T[0]-W[0])*.1)},${WP_Q(W[1]+(T[1]-W[1])*.55)} ${W[0]},${W[1]}`;});
  return d+'C7,63 6,60 6,56Z';})();
const WP_GLINT=`<path d="${WP_ICE_T.map(([x,y],i)=>{const top=Math.max(WP_ICE_V[i][1],WP_ICE_V[i+1][1]);return `M${WP_Q(x-1.3)},${WP_Q(top+(y-top)*.15)}L${WP_Q(x-.4)},${WP_Q(y-3)}`;}).join('')}" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-opacity=".72"/>`;
CZ_SHIELDS.icicle='Icicle';CZ_SH_SHOP.icicle='sh-icicle';
czShieldPath=(f=>function(s){return s==='icicle'?WP_ICE:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);if(!a||a.s!=='icicle')return h;return h.replace(/(<path d="[^"]*" class="cz-ol"[^>]*\/>)/,m=>m+WP_GLINT);})(czArmsSVG);

/* ── the Reindeer: its head from the front (caboshed, as heraldry says), the antlers spread wide, each beam with four
   tines; a charge for the arms and, through czEmblemSVG, an emblem for the flag ── */
const WP_RD_BEAM='M44,58C36,51 28,45 25,34C22,24 24,14 29,6',WP_RD_TINES='M34,50C33,44 34,38 38,32M26.5,39.5C21,37.5 16,35 11,30M24,28.5C19,25.5 15.5,21 13.5,15M25.5,18C28.5,15 31.5,13 35.5,12';
czCharge=(f=>function(k,c,d,flat){
  if(k!=='reindeer')return f.apply(this,arguments);
  const MX='transform="matrix(-1 0 0 1 100 0)"',L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,ear='M41,64C34,58.5 25,58.5 18,62.5C24,69.5 33,70.5 41,67.5Z';
  return czSil([[WP_RD_BEAM,4.6],[WP_RD_TINES,3],[WP_RD_BEAM,4.6,MX],[WP_RD_TINES,3,MX],[ear,0],[ear,0,MX],['M50,110C44,110 41,105 40,98L37,72C36,64 42,59 50,59C58,59 64,64 63,72L60,98C59,105 56,110 50,110Z',0]],c,d,flat)
    +`<ellipse cx="43.6" cy="76" rx="2.1" ry="2.7" fill="${d}"/><ellipse cx="56.4" cy="76" rx="2.1" ry="2.7" fill="${d}"/><path d="M44.6,103C44.6,99.4 55.4,99.4 55.4,103C55.4,107 44.6,107 44.6,103Z" fill="${d}"/>`
    +L('M37,64.5C31.5,62.5 26.5,62.5 22.5,63.5M63,64.5C68.5,62.5 73.5,62.5 77.5,63.5',1.1)+L('M46.5,65L50,69L53.5,65M50,82V94',1.1);
})(czCharge);
CZ_CHB.reindeer='a reindeer’s head';
EMBLEMS['e-reindeer']='Reindeer';if(!CZ_EMBS.includes('e-reindeer'))CZ_EMBS.push('e-reindeer');FG_EU.add('e-reindeer');
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-reindeer')return f.apply(this,arguments);
  const s=r/42;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-58*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('reindeer',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);

/* ── the Northern Lights, a flag pattern: the field, a few stars, and two curtains of light, each a band that is
   brightest at its top edge and fades below, with fine rays cut through it in the field's colour ── */
const WP_AU={C1:'M0,64C40,32 86,80 142,50S240,20 300,46V124C250,98 200,134 146,110S46,92 0,126Z',C2:'M0,34C56,10 112,50 172,28S262,6 300,20V70C256,52 216,84 166,64S62,52 0,84Z',
  st:[[18,14],[46,8],[70,22],[104,12],[131,30],[160,9],[196,18],[221,6],[248,26],[276,12],[292,30],[12,40],[88,38],[232,40]]};
FG_PAT.aurora=(a,b,c,d,R)=>{const id='fga'+(++czSeq),c2=c||b;
  return [R(0,0,300,200,a)+`<defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}" stop-opacity="0"/><stop offset=".22" stop-color="${b}" stop-opacity=".95"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></linearGradient>`
    +`<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c2}" stop-opacity="0"/><stop offset=".3" stop-color="${c2}" stop-opacity=".4"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></linearGradient>`
    +`<pattern id="${id}r" width="7" height="200" patternUnits="userSpaceOnUse"><rect width="2.4" height="200" fill="${a}" fill-opacity=".4"/></pattern></defs>`
    +`<g fill="${c2}">${WP_AU.st.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?.9:1.4}" fill-opacity="${i%2?.55:.85}"/>`).join('')}</g>`
    +`<path d="${WP_AU.C2}" fill="url(#${id}b)"/><path d="${WP_AU.C2}" fill="url(#${id}r)"/><path d="${WP_AU.C1}" fill="url(#${id}a)"/><path d="${WP_AU.C1}" fill="url(#${id}r)"/>`,150,150,.5];};
PATTERNS.aurora=['Northern Lights',3];FG_PU.aurora='fp-aurora';FG_PFB.aurora='plain';FG_UNDER.aurora=0;

/* ── Hoarfrost, a frame round the flag: pale ice, a white rule at the flag's edge, and feathers of rime growing in from
   the four corners, over the flag a little, as frost does on a window ── */
CZ_FR['f-hoarfrost']=[16,16,268];
const WP_FR=new Map();
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-hoarfrost')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(2);let o=WP_FR.get(H);
  if(!o){const r=rng(11);let fe='',sp='';
    for(const [cx,cy,rot] of [[0,0,0],[300,0,Math.PI/2],[300,H,Math.PI],[0,H,-Math.PI/2]])for(const [da,L] of [[.07,44],[.42,30],[.79,38],[1.15,30],[1.5,44]]){const a=rot+da;fe+=wpFern(r,cx+Math.cos(a)*2,cy+Math.sin(a)*2,a,L+r()*10,2,.34,4);}
    for(let i=0;i<22;i++){const t=r(),side=Math.floor(r()*4),x=side===0||side===2?t*300:side===1?292+r()*4:4+r()*4,y=side===1||side===3?t*H:side===0?4+r()*4:H-8+r()*4;sp+=`M${WP_Q(x-2.2)},${WP_Q(y)}H${WP_Q(x+2.2)}M${WP_Q(x)},${WP_Q(y-2.2)}V${WP_Q(y+2.2)}`;}
    o={fe,sp};WP_FR.set(H,o);}
  return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef7fb"/><stop offset=".45" stop-color="#bcd9ea"/><stop offset=".7" stop-color="#e3f0f7"/><stop offset="1" stop-color="#a9cde2"/></linearGradient></defs><rect width="300" height="${q(H)}" fill="url(#${id})"/>`,
    `<rect x="15.2" y="15.2" width="269.6" height="${q(H-30.4)}" fill="none" stroke="#fff" stroke-width="1.6"/><rect x="1" y="1" width="298" height="${q(H-2)}" fill="none" stroke="#7fa9c1" stroke-width="1.3"/>`
    +`<path d="${o.fe}" fill="none" stroke="#5f8fae" stroke-width="1.7" stroke-linecap="round" stroke-opacity=".5"/><path d="${o.fe}" fill="none" stroke="#fff" stroke-width=".8" stroke-linecap="round"/><path d="${o.sp}" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`];
})(czFrameArt);

/* ── Fair Isle Knit, a banner pattern: a knitting chart of 63 × 23 stitches. Every stitch is the V of a knitted loop;
   the fabric is faint and the chart's stitches solid, by a mask of the chart's runs over one tile of stitches. Bands,
   top to bottom: dots, small crosses, a chain of Vs, eight-armed snowflakes with a diamond between, crosses, dots ── */
const WP_KNIT=(()=>{const W=16,H=14,cols=63,rows=23;
  const flake=(()=>{const g=[...Array(11)].map(()=>Array(11).fill(0)),on=(x,y)=>{if(Math.abs(x)<=5&&Math.abs(y)<=5)g[y+5][x+5]=1;};on(0,0);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){for(let k=1;k<=5;k++)on(k*dx,k*dy);if(dx&&dy){on(4*dx,3*dy);on(3*dx,4*dy);}else{on(4*dx+dy,4*dy+dx);on(4*dx-dy,4*dy-dx);}}
    return g;})();
  const on=(c,r)=>{if(r===0||r===22)return c%4===0;if(r===1||r===3||r===21)return c%4===2;if(r===2)return c%4!==0;
    if(r>=5&&r<=7)return Math.abs((c%6)-3)===7-r;
    if(r>=9&&r<=19){const u=(c+3)%16,rr=r-9;if(u<=10)return !!flake[rr][u];const m=Math.abs(u-13)+Math.abs(rr-5);return m===2||m===0;}
    return false;};
  let mask='';for(let r=0;r<rows;r++){let c=0;while(c<cols){if(!on(c,r)){c++;continue;}let e=c;while(e+1<cols&&on(e+1,r))e++;mask+=`M${c*W},${r*H}h${(e-c+1)*W}v${H}h${-(e-c+1)*W}Z`;c=e+1;}}
  return {mask,st:'M.6,.6Q4.5,1.4 8,5.6Q11.5,1.4 15.4,.6L15.4,5.4Q11,8.6 8,13.6Q5,8.6 .6,5.4Z'};})();
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-fairisle')return f.apply(this,arguments);
  const id='czp'+(++czSeq);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="16" height="14" patternUnits="userSpaceOnUse"><path d="${WP_KNIT.st}" fill="currentColor"/></pattern><mask id="${id}m"><path d="${WP_KNIT.mask}" fill="#fff"/></mask></defs><rect width="1000" height="322" fill="url(#${id})" fill-opacity=".16"/><rect width="1000" height="322" fill="url(#${id})" mask="url(#${id}m)"/></svg>`;
})(czPatSVG);

/* ── the Ice Palace beside the capital: three towers of ice blocks, a crenellated wall, a gate, and a blue pennant on the
   keep. In the Shop as SVG (the capital marker's box, its foot at y 46), on the map drawn from the same paths ── */
const WP_PAL=[['M52.5,46V35H55V33.4H57V35H63V33.4H65V35H67.5V46Z','#c2e0f0'],['M46,46V30H53V46Z','#d6ecf7'],['M45,30L49.5,20.5L54,30Z','#eef8fd'],['M67,46V30H74V46Z','#d6ecf7'],
  ['M66,30L70.5,20.5L75,30Z','#eef8fd'],['M56,46V24H64V46Z','#e1f1f9'],['M55,24C55,19.5 60,17.5 60,12.5C60,17.5 65,19.5 65,24Z','#f4fbfe'],['M58,46V41.4C58,39.4 62,39.4 62,41.4V46Z','#4d7fa1']];
SHOP_PIN['pn-icepalace']=WP_PAL.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/>`).join('')
  +'<path d="M60,12.5V8.2" stroke="currentColor" stroke-width=".8"/><path d="M60,8.2L64.6,9.6L60,11Z" fill="#2a7ea8"/>'
  +'<path d="M46.4,38H52.6M46.4,42H52.6M67.4,38H73.6M67.4,42H73.6M56.4,30H63.6M56.4,35H63.6M49.5,34V38M70.5,34V38M60,30V35" stroke="#8fbdd8" stroke-width=".55"/><path d="M47.2,31V45M57.2,25V45M68.2,31V45" stroke="#fff" stroke-width=".8" stroke-opacity=".9"/>';
let WP_PALP=null;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-icepalace')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    if(!WP_PALP)WP_PALP={parts:WP_PAL.map(([d,c])=>[new Path2D(d),c]),flag:new Path2D('M60,8.2L64.6,9.6L60,11Z')};
    const k=0.52*u;g.save();g.translate(bx-44*k,by-46*k);g.scale(k,k);g.lineJoin='round';
    g.strokeStyle=M.col.sheet;g.lineWidth=3.6;for(const [p] of WP_PALP.parts)g.stroke(p);
    for(const [p,c] of WP_PALP.parts){g.fillStyle=c;g.fill(p);}
    g.strokeStyle=M.col.ink;g.lineWidth=1;for(const [p] of WP_PALP.parts)g.stroke(p);
    g.beginPath();g.moveTo(60,12.5);g.lineTo(60,8.2);g.lineWidth=.8;g.stroke();g.fillStyle='#2a7ea8';g.fill(WP_PALP.flag);g.restore();});
}});

/* ── Until the Thaw, the stamp on every decree: frost-blue ink in a double frame, a snowflake either side ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-thaw')return f.apply(this,arguments);
  return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-5 88 48)"><g fill="none" stroke="#2c6f96"><rect x="4" y="4" width="168" height="88" rx="10" stroke-width="3"/><rect x="10" y="10" width="156" height="76" rx="6" stroke-width="1.1"/>
<path d="${wpCrystal(30,62,10,true)+wpCrystal(146,62,10,true)}" stroke-width="1.5" stroke-linecap="round"/></g>
<g fill="#2c6f96" text-anchor="middle"><text x="88" y="27" font-family="'IBM Plex Mono',monospace" font-weight="600" font-size="8.4" letter-spacing="2.2">ENACTED BY DECREE</text><text x="88" y="50" class="cz-st-big" font-size="15" letter-spacing="1.5">UNTIL THE</text><text x="88" y="77" class="cz-st-big" font-size="25" letter-spacing="3">THAW</text></g></g></svg>`;
})(czStampArt);

/* ── the Frozen Lake card: its night sky and moon are CSS; the scene along its foot (spruce, the frozen lake with
   skaters' tracks, snow) is one SVG, set here as --wp-lake ── */
{const r=rng(31);let pines='',fl='';
  const tree=(x,y,s,c)=>`<path transform='translate(${WP_Q(x)} ${WP_Q(y)}) scale(${s})' d='M0,-45L-7.5,-31H-3.5L-11.5,-18.5H-6L-15.5,-4.5H15.5L6,-18.5H11.5L3.5,-31H7.5Z' fill='${c}'/><path transform='translate(${WP_Q(x)} ${WP_Q(y)}) scale(${s})' d='M-7.5,-31Q-5.5,-33.4 -3.5,-31M3.5,-31Q5.5,-33.4 7.5,-31M-11.5,-18.5Q-8.8,-21.4 -6,-18.5M6,-18.5Q8.8,-21.4 11.5,-18.5M-15.5,-4.5Q-11,-8 -6,-4.5M6,-4.5Q11,-8 15.5,-4.5' fill='none' stroke='#dbe8f1' stroke-width='1.7' stroke-linecap='round'/>`;
  for(const [x,s] of [[18,1.3],[44,1],[68,1.2],[92,.8],[622,1.4],[596,1.05],[570,1.25],[546,.85],[524,.7]])pines+=tree(x,96+s*4,s,'#0b1b2e');
  for(const [x,s] of [[150,.5],[176,.42],[470,.46],[444,.4],[300,.38],[330,.44]])pines+=tree(x,88,s,'#1a3552');
  for(let i=0;i<46;i++)fl+=`<circle cx='${WP_Q(r()*640)}' cy='${WP_Q(r()*160)}' r='${WP_Q(.6+r()*1.3)}' fill='#fff' fill-opacity='${WP_Q(.35+r()*.45)}'/>`;
  const svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 160' preserveAspectRatio='xMidYMax slice'><path d='M0,84C80,62 160,78 240,68S420,58 500,74S600,64 640,72V160H0Z' fill='#1c3b58'/>${pines}`
    +`<path d='M0,104C120,94 520,94 640,106V132C520,140 120,140 0,130Z' fill='#3b6687'/><path d='M150,118C220,106 300,108 296,116S220,128 250,122S380,108 440,116M290,126C340,134 420,130 430,122' fill='none' stroke='#cfe2ee' stroke-width='.9' stroke-opacity='.8'/>`
    +`<path d='M0,128C100,122 200,136 320,130S520,120 640,130V160H0Z' fill='#5d84a1'/><path d='M40,142Q90,136 140,142M380,138Q450,130 520,138' fill='none' stroke='#8fb0c6' stroke-width='2' stroke-linecap='round'/>${fl}</svg>`;
  try{const el=document.createElement('style');el.id='wp-lake';el.textContent=`:root{--wp-lake:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`;document.head.appendChild(el);}catch(e){}}

/* ── Fresh Snowfall, the land on the map: the land a little paler, two drifts lying in every hex (the same two in the
   same hex every time, a shadow under each), and flakes when the map is close ── */
const WP_SNOW=[[[-.3,-.28,.46,.24],[.34,.3,.32,.17]],[[.22,-.34,.42,.22],[-.32,.26,.36,.19]],[[-.05,-.05,.5,.26],[.4,.42,.22,.12]]],WP_FLAKE=[[-.55,.05],[.5,-.1],[-.1,.52],[.15,-.58],[.58,.48],[-.48,-.5]];
CTG_TE.push('te-snow');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-snow')return f.apply(this,arguments);
  const R=HEX_R;g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  g.globalAlpha=0.2;g.fillStyle='#ffffff';g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.fill();
  if(M.draft||M.s*HEX_W<7){g.globalAlpha=1;return;}
  for(const pass of [0,1]){g.beginPath();for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];for(const [u,v,rx,ry] of WP_SNOW[i%3]){const cx=x+u*R,cy=y+v*R+(pass?0:R*.07);g.moveTo(cx+rx*R,cy);g.ellipse(cx,cy,rx*R,ry*R,0,0,Math.PI*2);}}
    g.globalAlpha=pass?0.92:0.3;g.fillStyle=pass?'#f6fafd':ctgMix(col,-0.55);g.fill();}
  if(M.s*HEX_W>=11){const r=Math.max(.4/M.s,R*.05);g.beginPath();for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];for(const [u,v] of WP_FLAKE){g.moveTo(x+u*R+r,y+v*R);g.arc(x+u*R,y+v*R,r,0,Math.PI*2);}}g.globalAlpha=.95;g.fillStyle='#ffffff';g.fill();}
  g.globalAlpha=1;
})(ctgFinish);
/* ── Sledge Tracks, the border on the map: a sledge's two runners through the snow (a dark band with a white one inside
   it) and the reindeer's hoof prints between them ── */
CTG_TB.push('tb-sledge');
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-sledge')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R,line=ctgMix(col,ctgDark(M.col.sheet)?0.6:-0.58);
  g.lineJoin='round';g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.lineCap='round';
  g.strokeStyle=M.col.sheet;g.globalAlpha=0.8;g.lineWidth=Math.max(R*.5,(mine?6.4:5.4)/s);g.stroke();g.globalAlpha=1;
  g.strokeStyle=line;g.lineWidth=Math.max(R*.4,(mine?5:4.2)/s);g.stroke();
  g.strokeStyle='#f4f8fb';g.lineWidth=Math.max(R*.26,(mine?3:2.6)/s);g.stroke();
  g.setLineDash([0.001,R*.34]);g.strokeStyle=line;g.lineWidth=Math.max(R*.1,1.4/s);g.stroke();g.setLineDash([]);
})(ctgBorder);

/* ── Frosted Window letter paper: blue-white, frost growing in from the top left and the bottom right (two SVG layers,
   each kept to its corner by its own preserveAspectRatio), a snowflake over the letter ── */
function wpFrostURI(par,cx,cy,rot){const r=rng(41+cx);let d='';for(let k=0;k<5;k++){const a=rot+.12+k*(Math.PI/2-.24)/4;d+=wpFern(r,cx,cy,a,(k===2?70:48)+r()*14,2,.36,4);}
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' preserveAspectRatio='${par} meet'><path d='${d}' fill='none' stroke='#8fb8cf' stroke-width='2' stroke-linecap='round' stroke-opacity='.45'/><path d='${d}' fill='none' stroke='#ffffff' stroke-width='.9' stroke-linecap='round'/></svg>`);}
LP_X['lp-i-frost']={n:'Frosted Window',bg:'#f1f7fb',ink:'#1c2e3f',bd:'#a6c6da',acc:'#2b6a8f',g:'❄',ff:'Georgia,serif',
  pat:`url("${wpFrostURI('xMinYMin',0,0,0)}"),url("${wpFrostURI('xMaxYMax',200,200,Math.PI)}"),linear-gradient(180deg,rgba(43,106,143,.06),transparent 45%)`,ps:'100% 100%,100% 100%,auto',pr:'no-repeat,no-repeat,no-repeat'};
{const v=LP_X['lp-i-frost'];try{const el=document.createElement('style');el.id='lp-papers-wp';el.textContent=`.lp-i-frost{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff}}`;document.head.appendChild(el);}catch(e){}}
/* ── the Ice Crystal seal: pale blue wax (CSS), the crystal pressed into it ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-w-crystal'||!n)return f.apply(this,arguments);
  return `<span class="dm-wax ls-w-crystal" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${wpCrystal(12,12,8.6,true)}" fill="none" stroke="#2f6386" stroke-width="1.3" stroke-linecap="round"/></svg></span>`;})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-w-crystal']='#6FA3C4';
/* ── the Sleigh Post stamp: the flag stamp's perforations and postmark, with the mail sledge by moonlight inside ── */
const WP_SLEIGH=(()=>{const deer='<g fill="#14253a"><ellipse cx="0" cy="0" rx="15" ry="7.4"/><path d="M10,-3C14,-8 16,-14 19,-18L24,-16C22,-11 18,-4 14,1Z"/><path d="M18,-19C21,-21 26,-20 29,-17C29,-15 27,-14 24,-14C22,-14 20,-15 18,-16Z"/></g><path d="M-9,4L-13,17M-5,5L-2,17M8,4L5,17M12,3L17,15M-15,-2L-19,-5" stroke="#14253a" stroke-width="2.6" stroke-linecap="round"/><path d="M19,-19C17,-26 14,-30 9,-34M16,-26L20,-32M13,-30L13,-37M20,-21C21,-25 24,-27 27,-27M22,-23L25,-30" fill="none" stroke="#14253a" stroke-width="1.7" stroke-linecap="round"/>';
  const sled='<path d="M-2,-2L0,-14H22L26,-6L28,2Z" fill="#b3343a" stroke="#6e1a1f" stroke-width=".8"/><path d="M-6,5H28C33,5 34,-1 30,-3" fill="none" stroke="#14253a" stroke-width="1.6" stroke-linecap="round"/><path d="M4,3V-1M22,3V-1" stroke="#14253a" stroke-width="1.2"/><rect x="2" y="-22" width="9" height="10" rx="1.5" fill="#d9c9a4" stroke="#6b5a3a" stroke-width=".7"/><circle cx="17" cy="-19" r="2.6" fill="#14253a"/><path d="M15,-16.6L19.4,-16.6L20,-12H14.4Z" fill="#14253a"/>';
  return `<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="#1d3b60"/><rect y="14" width="60" height="26" fill="#2c5379"/><circle cx="48" cy="9" r="4.2" fill="#f4f5ec"/><g fill="#fff"><circle cx="8" cy="6" r=".5"/><circle cx="20" cy="4" r=".4"/><circle cx="31" cy="9" r=".5"/><circle cx="38" cy="3" r=".4"/></g>`
    +`<path d="M0,26C14,20 26,24 38,19S54,18 60,21V40H0Z" fill="#cfe0ec"/><path d="M0,31C18,26 36,32 60,27V40H0Z" fill="#f2f7fa"/><g transform="translate(40 24.5) rotate(-8) scale(.42)">${deer}</g><path d="M25,29.5L35,26.4" stroke="#14253a" stroke-width=".5"/><g transform="translate(12 31) rotate(-8) scale(.42)">${sled}</g></svg>`;})();
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-sleigh')return f.apply(this,arguments);
  return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-sleigh').replace(/<span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span>/,()=>`<span class="dm-pm-in">${WP_SLEIGH}<small>SLEIGH POST</small></span>`);})(dmStampN);
/* ── Ice Crystals, a banknote engraving: crystals in staggered rows over fine waves ── */
CU_PATS.crystal='Ice Crystals';CU_LOCK.pat.crystal='cn-crystal';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='crystal')return f.apply(this,arguments);
  return `<pattern id="${id}" width="40" height="34" patternUnits="userSpaceOnUse"><path d="M0 8q5 -2.4 10 0t10 0t10 0t10 0M0 25q5 -2.4 10 0t10 0t10 0t10 0" fill="none" stroke="${ink}" stroke-width=".25" stroke-opacity=".7"/><path d="${wpCrystal(10,9,7,true)+wpCrystal(30,26,7,true)}" fill="none" stroke="${ink}" stroke-width=".45" stroke-linecap="round"/></pattern>`;
})(cuPattern);
/* ── Glacier Blue (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-glacier')CZ.disp.acc='a-glacier';}catch(e){}

/* ── the portraits: the Ushanka (headwear 27) and the Knitted scarf (detail 19), drawn over the bust as it would be
   without them, in the engraving's own ink with paper-coloured lines ── */
if(PT_ROW_BY.w&&Array.isArray(PT_ROW_BY.w[2])&&PT_ROW_BY.w[2].length===27)PT_ROW_BY.w[2].push('Ushanka');
if(PT_ROW_BY.x&&Array.isArray(PT_ROW_BY.x[2])&&PT_ROW_BY.x[2].length===19)PT_ROW_BY.x[2].push('Knitted scarf');
PT_HAT_S[27]=.92;PT_SHOP.w27='rp-ushanka';PT_SHOP.x19='rp-scarf';PT_SHOP_BY['rp-ushanka']='w27';PT_SHOP_BY['rp-scarf']='x19';
const WP_USH=(()=>{
  const sil='M35.2,47C34,42 34.2,36 35.4,31C36.6,24 41,18.5 48.6,16.6C55.4,15 61.2,18.4 63,25C64.2,29 64.4,32.4 63.8,35.6L56.6,36.4C55.6,36.6 54.8,37.4 54.6,38.6L54.2,52C54,55.6 51.6,57.6 48.6,57.6C45.6,57.6 43.4,55.6 43.2,52.4L42.8,40C41.4,40.4 39.6,41.4 38.8,43.4C38.2,45.2 37,47.2 35.2,47Z';
  const brim='M35.3,30.6C44,27.4 54,25.4 63.1,24.8C64.2,28.6 64.4,32.4 63.8,35.6L56.6,36.4C50,36.9 43,38.4 36.4,41C35.2,37.6 34.9,34 35.3,30.6Z';
  const flap='M42.8,38.6L54.6,37.2L54.2,52C54,55.6 51.6,57.6 48.6,57.6C45.6,57.6 43.4,55.6 43.2,52.4Z';
  const R=rng(hash('ushanka'));let cr='',br='',fl='';
  const tuft=(x0,x1,y0,y1,n,inP)=>{let o='';for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),y=y0+R()*(y1-y0);if(inP&&!inP(x,y))continue;const a=-Math.PI/2+(R()-.5)*1.6;o+=`M${WP_Q(x)} ${WP_Q(y)}l${WP_Q(Math.cos(a)*1.5)} ${WP_Q(Math.sin(a)*1.5)}`;}return o;};
  cr=tuft(38,61,18.5,28.5,60,(x,y)=>y>17+Math.abs(x-49)*.35);
  br=tuft(36.4,63,27.5,38,70,(x,y)=>y>30.6-(x-35)*.21&&y<40.6-(x-36)*.17);
  fl=tuft(43.8,53.6,39.5,56,30,(x,y)=>y<56-Math.abs(x-48.6)*.6);
  return `<path class="k" d="${sil}"/>`+ptL(sil,.8,.85)+ptL(cr,.42,.62)
    +`<path class="F" d="${brim}"/><path class="n" d="${br}" fill="none" stroke-width=".42" stroke-opacity=".75"/><path class="n" d="${brim}" fill="none" stroke-width=".55"/>`
    +`<path class="k" d="${flap}"/>`+ptL(fl,.42,.62)+ptL(flap,.6,.85)
    +ptL('M48.6,57.8C48.2,60.6 49.6,62.6 48.8,65.4',.55,.85)+`<path class="k" d="${ptC(60.4,30.8,1.5)}"/>`+ptL(ptC(60.4,30.8,1.5),.4,.8);})();
const WP_SCARF=(()=>{
  const band='M38.6,62.4C44,64.6 51,64.4 57.4,62.2L58.6,70.6C51.6,73.4 44,73.4 37.6,70.4Z',end='M53.6,69.8L58.6,70L60.8,86L54.8,87.2Z';
  let v='';for(let x=40;x<=56;x+=2.6)for(const y of [65.4,68.6])v+=`M${WP_Q(x)} ${WP_Q(y)}l.7 .9l.7 -.9`;for(let y=74;y<=84;y+=3.2)v+=`M${WP_Q(55.6+(y-70)*.12)} ${WP_Q(y)}l.7 .9l.7 -.9M${WP_Q(57.8+(y-70)*.12)} ${WP_Q(y)}l.7 .9l.7 -.9`;
  return `<path class="F" d="${band}"/><path class="F" d="${end}"/>`
    +`<path class="k" d="M38.2,65.6C44,67.8 51,67.6 57.8,65.4L58.1,67.4C51.2,69.6 44,69.8 38,67.6ZM54.4,75.6L59.2,75.2L59.5,77.6L54.7,78ZM55.1,81.4L60,81L60.3,83.3L55.4,83.8Z"/>`
    +`<path class="n" d="${band}${end}" fill="none" stroke-width=".6"/><path class="n" d="${v}" fill="none" stroke-width=".35" stroke-opacity=".7"/>`
    +`<path class="n" d="M55.4,87.2L55,90.2M57,87L56.8,90M58.6,86.6L58.7,89.6M60.2,86.2L60.5,89.2" fill="none" stroke-width=".5"/>`;})();
ptBust=(f=>function(seed,look,old){
  const L=look||{};if(L.w!==27&&L.x!==19)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,w:L.w===27?0:L.w,x:L.x===19?0:L.x},old),add=(L.x===19?WP_SCARF:'')+(L.w===27?WP_USH:'');
  return {...o,lay:o.lay+add,list:[...o.list,add],s:L.w===27?.92:o.s};
})(ptBust);

/* ── the passport's Snow Globe entry stamp is a case of ppStampBody's; the land and border in the Shop and Customise
   are branches of ctgLandSVG ── */

/* ── the Winter Pack in the Shop: the card (sec limited, while on sale or owned) and its drawer ── */
function shopWpArms(n,c){const a=Object.assign({s:'heater',d:'plain',t:['azure','argent'],c:'',ct:'argent',m:0,on:1},cz(n).a||{});return czArmsSVG({...a,s:'icicle',c:c||'c-reindeer',t:['azure','argent'],ct:'argent',d:'plain'});}
function shopWpFlag(n,frame){const s=flagSVG(Object.assign({},n.flag||{},{p:'aurora',e:'e-reindeer'}),'');return frame?czFramed('f-hoarfrost',s):s;}
function shopWpArt(n){try{return `<span class="shop-bf-art mini">${shopWpArms(n)}</span>`;}catch(e){return '';}}
/* what of the pack the nation wears: the shield, charge, emblem, flag pattern and banknotes, its Customise slots, and the
   two portrait pieces */
function shopWpWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},f=n.flag||{};
  return [...new Set([c.a&&c.a.s==='icicle'?'sh-icicle':'',c.a&&c.a.c==='c-reindeer'?'c-reindeer':'',f.e==='e-reindeer'?'e-reindeer':'',f.p==='aurora'?'fp-aurora':'',N.pat==='crystal'?'cn-crystal':'',
    ...SHOP_IDS.winterpack.filter(id=>Object.values(c).includes(id)),...shopPtWorn(n).filter(id=>SHOP_IDS.winterpack.includes(id))].filter(Boolean))];}
const WP_ITEMS=[['“the Evergreen”','an epithet after your nation’s name'],['Reindeer','a reindeer’s head as an emblem on your flag'],['Northern Lights','a flag pattern of curtains of light, in your flag’s own colours'],
  ['Icicle shield','a shield whose lower edge has frozen into nine icicles'],['Reindeer','the same head as a charge on your arms (and your cities’ crests)'],['Ushanka','a fur hat with its flaps down over the ears, for any portrait in your government'],
  ['Knitted scarf','a striped wool scarf wound round the neck'],['Hoarfrost','an ice frame for your flag, rime creeping in from its corners'],['Fair Isle Knit','a banner pattern knitted stitch by stitch, with a band of snowflakes'],
  ['Ice Palace','towers of ice beside your capital on the map'],['Until the Thaw','a frost-blue stamp on every edict you sign'],['Frozen Lake','a winter night on your nation card'],
  ['Fresh Snowfall','snow lying on your land on the map'],['Sledge Tracks','your border on the map drawn as a sledge’s runners'],['Frosted Window','letter paper with frost in its corners'],
  ['Ice Crystal','pale blue wax pressed with an ice crystal'],['Sleigh Post','a postage stamp of the mail sledge by moonlight'],['Snow Globe','the entry stamp your visitors get in their passports'],
  ['Ice Crystals','a banknote engraving of six-armed crystals'],['Glacier Blue','an accent colour, the blue of deep glacier ice']];
function shopWpPack(n,t){
  const from=shopWpFrom(),until=shopWpUntil(),soon=t<from,open=t>=from&&t<until,own=shopOwns('winterpack'),left=until-t,d=Math.floor(left/DAY),h=Math.floor(left%DAY/36e5),nm=n.name,cap=n.capital||'the capital',seed=hash(nm||'')%9973;
  const fig=(x,c,cls)=>x?`<figure${cls?` class="${cls}"`:''}>${x}<figcaption>${esc(c)}</figcaption></figure>`:'';
  let arms='',arms2='',flag='',card='',land='',stamp='',note='',pat='',pass='',letter='';
  try{arms=shopWpArms(n);arms2=czArmsSVG({s:'heater',d:'plain',t:['or','sable'],c:'c-reindeer',ct:'sable',m:0,on:1});flag=shopWpFlag(n,true);stamp=czStampArt('s-thaw',n);}catch(e){}
  try{card=`<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:'cd-frozenlake',p:'p-fairisle',t:'t-evergreen'}))}</div>`;}catch(e){}
  try{land=ctgLandSVG(n,{big:1,te:'te-snow',tb:'tb-sledge'});}catch(e){}
  try{note=cuNoteSVG(n,shopCbCur(n,{pat:'crystal'},{}),{cls:'shop-cb-n1',label:'A banknote in the Ice Crystals engraving'});}catch(e){}
  try{pat=czPatSVG('p-fairisle',seed);}catch(e){}
  try{pass=`<svg viewBox="0 0 122 66" class="shop-wp-ps" aria-hidden="true">${ppStampBody({sh:'ps-snowglobe',bd:'pb-single',ink:'pi-blue',ic:'',t1:nm,t2:'ADMITTED',nm},t,'wpps'+(++czSeq),false)}</svg>`;}catch(e){}
  try{letter=shopEmbLetter(n,'lp-i-frost','ls-w-crystal','lg-name','lm-sleigh',`From ${cap}, where the river froze early and the ferries wait for spring: until the thaw, our sledges will carry your grain across the ice.`);}catch(e){}
  const pin=`<svg viewBox="40 6 40 44" class="shop-or-pin" aria-hidden="true">${SHOP_PIN['pn-icepalace']}</svg>`;
  return `<section class="shop-item shop-winterpack" aria-labelledby="shop-wp-h"><p class="shop-wp-band" aria-hidden="true">Winter</p>
    <div class="shop-head"><div><p class="eyebrow">Permanent · one payment · twenty pieces · ${open?'only until 30 December':soon?'on sale from 1 December':'no longer on sale'}</p><h2 class="h2" id="shop-wp-h">Winter Pack</h2></div><p class="shop-price" id="shop-winterpack-price">${shopWas('winterpack')}${esc(shopPrice('winterpack'))}<span>once</span>${shopLocalTag('winterpack')}</p></div>
    <p>Twenty pieces of deep winter, one for every part of ${esc(nm)}: the flag and the arms, the portraits, the banner and the decrees, the card and the map, the letters, the passport, the money and the colour of the game itself. All yours for good.</p>
    <div class="shop-pv-box shop-wp-box"><p class="shop-pv-l">Your card, in Frozen Lake with the Fair Isle banner and “the Evergreen”</p>${card}</div>
    <div class="shop-wp-pv" aria-label="Preview on ${esc(nm)}">${fig(arms,'Icicle shield, with the Reindeer')}${fig(arms2,'The Reindeer, on any shield')}${fig(flag?`<span class="shop-wp-fr">${flag}</span>`:'','Northern Lights and the Reindeer, in the Hoarfrost frame','wide')}
      ${fig(stamp?`<span class="shop-wp-paper">${stamp}</span>`:'','Until the Thaw')}${fig(pin,'Ice Palace on the map')}${fig(land?`<span class="shop-wp-land">${land}</span>`:'','Fresh Snowfall and Sledge Tracks','wide')}
      ${fig(pass?`<span class="shop-wp-paper">${pass}</span>`:'','Snow Globe entry stamp')}${fig('<span class="cz-asw" data-a="glacier"></span>','Glacier Blue')}</div>
    <div class="shop-pv-box shop-wp-box"><p class="shop-pv-l">Your letters on Frosted Window, sealed in Ice Crystal and stamped by Sleigh Post</p><div class="emb-letters">${letter}</div></div>
    <div class="shop-pv-box shop-wp-box"><p class="shop-pv-l">Your banner knitted in Fair Isle, and the ${esc((()=>{try{return cuOf(n).nm;}catch(e){return 'currency';}})())} engraved in Ice Crystals</p><div class="shop-wp-two"><span class="shop-wp-pat">${pat}</span>${note}</div></div>
    ${shopPtSec(n,'winterpack')}
    <ul class="shop-list">${WP_ITEMS.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    <p class="shop-deadline">${open?`On sale until <time datetime="2026-12-30T23:59:59Z">30 December 2026, 23:59 UTC</time>. ${left<2*DAY?`<b>${d?d+' day'+(d===1?'':'s')+' and ':''}${h} hour${h===1?'':'s'} left.</b>`:`${d} days left.`}`:soon?'On sale from <time datetime="2026-12-01T00:00:00Z">1 December 2026, 00:00 UTC</time> until 30 December.':'The sale has ended. Yours stays yours.'}</p>
    ${own?shopOwned('winterpack'):open?`<div class="row shop-row">${shopCta('winterpack','Buy the Winter Pack · '+shopPay('winterpack'))}</div>`:''}${open?shopGiftHTML('winterpack'):''}
  </section>`;
}
/* the browser check's window into the pack (test/winter-pack.mjs sets EDICTUM_PROBE before the page loads); each a call to
   the binding as it is when called, so wrappers made later are included */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.wp={arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),pass:(s,t)=>ppStampBody(s,t,'wpt'+(++czSeq),false),
  note:(n,pat)=>cuNoteSVG(n,shopCbCur(n,{pat},{}),{cls:'shop-cb-n1',label:'Ice Crystals'}),med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),
  letter:(n,x)=>shopEmbLetter(n,'lp-i-frost','ls-w-crystal','lg-name','lm-sleigh',x),drawer:(n,t)=>shopWpPack(n,t),cards:(n,t)=>shopCards(n,t),worn:n=>shopWpWorn(n,cz(n)),cz:n=>cz(n),
  defArms:n=>czDefaultArms(n),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},
  names:()=>({w:PT_ROW_BY.w[2][27],x:PT_ROW_BY.x[2][19],sh:CZ_SHIELDS.icicle,pat:PATTERNS.aurora&&PATTERNS.aurora[0],cu:CU_PATS.crystal,emb:EMBLEMS['e-reindeer']})};}catch(e){}

/* ───────── artificial islands: three edicts that raise an island from the sea (20 November 2026) ─────────
   The owner asked for three edicts that sprout an artificial island of 4 to 5 hexes and claim it automatically, no more
   than 8 hexes out from the nation's land: the first after 50 edicts, the second after 150, the third after 500.
   - ISL_ISSUES are never drawn at random (fo). syncInbox (wrapped below) puts the next one on the desk, outside the
     edict clock, once decisions(n) reaches its isa: one at a time, lowest first, so a nation already past 500 meets
     them in order. It waits while no site is free (islSite), and while the desk is full.
   - A site is free sea, shallow or deep (still sea, no lake, nobody's), a hex of water clear of every coast (no land
     beside it, so the island stands apart), within ISL_REACH hexes of the nation's land, and no nearer another nation's
     land than its own: a compact group of the size the answer asks (4 or 5), round rather than near (islSite). The
     shallows alone are a band two or three hexes wide along most coasts, which left only lines of sand.
   - The island is land from the sea like any other: its hexes go into n.isl [{c,t,i}] (i 1-3, the island's edict),
     which every viewer replays with n.rec (readReclaims), and territory() holds them for the nation without a land
     credit. They are kept apart from n.rec, which an older build reads and would cut to shallow hexes: one that does
     not know n.isl keeps it untouched (n._fk). Its name, from the answer (isn), is kept in n.isn {1-3: name};
     landName and placePhrase use it for the island's hexes (they have no landmass of their own). Moving or settling
     again clears n.isl with n.rec.
   - With no site left when the answer is given, the land office pays a bonus land credit for each hex instead. */
const ISL_AT=[50,150,500],ISL_REACH=8,ISL_MIN=4,ISL_FALLBACK='an artificial island';
const ISL_ISSUES=[
{id:'isl-dredger',c:'nature',isle:1,isa:50,t:'An Island From the Dredger',q:'The harbour board of {CAP} has spent a month dredging the shipping lane and has nowhere to put the sand: four million tonnes of it, waiting in barges in the bay. Its chief engineer, Halvard Moerdijk-Sato, proposes pouring the lot onto a shoal in the {D} shallows and calling the result an island. The board needs only to know what the island is for, and the barge crews would like to know by Thursday.',o:[
 {t:'“Make it big and make it earn its keep,” says harbour master Ingeborg Quaresma. “Pour every barge, build five berths and a container yard, and let every ship that calls pay for a little more of the island.”',e:{econ:3,wealth:2,env:-3,tax:2,isl:5},isn:'{CAP} Port Island',fx:'a port island of dredged sand has risen off the coast of {N}, and its first container ship docked before the paint was dry'},
 {t:'“Give it to the terns,” says ornithologist Dr. Ottilie Zwanenburg. “Plant marram grass, keep the people off, and in five years it will be the finest seabird colony on the coast.”',e:{env:4,tour:1,happy:1,isl:4},isn:'{D} Tern Island',fx:'a new island of dredged sand off {N} belongs to the terns, and the only visitors allowed are the ones counting them'},
 {t:'“A beach for the people,” says the mayor of {CAP}, Bartholomew Strandlund. “Golden sand, a lido and a ferry every twenty minutes. Nobody has ever voted against a day at the seaside.”',e:{happy:3,tour:2,econ:-1,isl:4},isn:'{CAP} Lido Island',fx:'{N} has a new island of golden sand with a lido on it, and the ferry from {CAP} sells out every sunny weekend'}]},
{id:'isl-runway',c:'econ',isle:2,isa:150,t:'A Runway in the Sea',q:'The airport of {CAP} is full. Planes circle for an hour before they land, the neighbours have stopped sleeping, and there is no land left for a second runway that would not flatten a suburb. The engineers who poured {N}’s first island of sand say they could pour another, bigger and further out, if the government will tell them what to put on it.',o:[
 {t:'“Two runways and a terminal, joined to {CAP} by a bridge,” says Minister of Public Works {WRK}. “Planes over the water instead of over the bedrooms, and a duty-free shop the size of a cathedral.”',e:{econ:3,tour:3,happy:1,env:-4,isl:5},isn:'{CAP} Airport Island',fx:'the new airport of {N} stands on an island of its own, and the neighbours of the old one are sleeping again'},
 {t:'“Make it a free port,” says shipping magnate Leocadia Varga-Thorsby. “No customs, no duties, no questions. Trade will come from all over the region, and some of it will even be legal.”',e:{econ:4,wealth:2,corrupt:2,equal:-2,isl:5},isn:'{CAP} Free Port',fx:'{N} has built a free port on an island of its own, where the warehouses never close and nobody asks what is in the crates'},
 {t:'“Put the scientists on it,” says marine biologist Dr. Tomasz Willoughby-Akande. “A research station, a seawater laboratory and a pier for the survey ships. The airport can wait. The ocean has been waiting much longer.”',e:{sci:4,edu:2,env:1,econ:-1,isl:4},isn:'{D} Research Island',fx:'a marine research station stands on a new island off {N}, and its scientists have already named three new kinds of shrimp'}]},
{id:'isl-last-barge',c:'society',isle:3,isa:500,t:'The Last Barge of Sand',q:'The {D} dredging fleet has become the best in the region, and other nations now queue to hire it. Before the fleet sails off to work for them, its commander, Commodore Wilhelmus Duinkerk, offers {N} one last island, the biggest yet, as far out as the shallows go. He has brought a model of it to {CAP}, and it takes up most of the cabinet table.',o:[
 {t:'“A new town, with a harbour, a cathedral and twenty thousand homes,” says architect Saskia van Brederode. “Call it New {CAP}. In a hundred years nobody will remember that it was ever sea.”',e:{happy:2,wealth:2,equal:1,env:-3,tax:2,isl:5},isn:'New {CAP}',fx:'New {CAP} has risen from the sea, and its first twenty thousand residents argue about whether it counts as the mainland'},
 {t:'“A sea fort,” says Defence Minister {DEF}. “Granite walls, a gun on every corner and a harbour for the whole navy. Anyone who wants our coast can come and look at that first.”',e:{mil:4,safety:3,happy:-1,env:-2,isl:5},isn:'Fort {CAP}',fx:'a granite sea fort guards the approaches to {N} from an island of its own, and its guns fire once a day, at noon, to tell the time'},
 {t:'“Build it, then leave it alone,” says marine ecologist Dr. Imogen Strathallan. “Reef stones under the water, dunes above it and a lighthouse on top. In a generation the sea will make it look as if it was always there.”',e:{env:4,tour:2,culture:1,isl:4},isn:'{D} Lighthouse Isle',fx:'a lighthouse stands on a wild new island off {N}, and its reef is already crowded with fish that never used to live there'}]}];
for(const is of ISL_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
/* an island's name as kept and shown: letters, digits, spaces and a few marks, at most 40 characters ('' when none) */
function islClean(s){return typeof s==='string'?s.replace(/'/g,'’').replace(/[^\p{L}\p{M}\p{N} ’.-]/gu,'').replace(/\s+/g,' ').trim().slice(0,40):'';}
/* how far each hex is from the nation's land (D) and from any other nation's land (O), up to ISL_REACH hexes (-1
   beyond), kept for the territory and the land from the sea it was worked out from; s keeps the sites found there */
let islMemo={T:null,sig:null,i:-1,v:null,s:new Map()};
function islField(T,i){
  if(islMemo.T===T&&islMemo.sig===RECL.sig&&islMemo.i===i)return islMemo.v;
  const N=MAP.N,nb=MAP.nbr,D=new Int8Array(N).fill(-1),O=new Int8Array(N).fill(-1),qa=[],qb=[];
  for(let c=0;c<N;c++){const o=T.owner[c];if(o===i){D[c]=0;qa.push(c);}else if(o>=0){O[c]=0;qb.push(c);}}
  const bfs=(A,q)=>{for(let h=0;h<q.length;h++){const a=q[h];if(A[a]>=ISL_REACH)continue;for(let d=0;d<6;d++){const j=nb[a*6+d];if(j>=0&&A[j]<0){A[j]=A[a]+1;q.push(j);}}}};
  bfs(D,qa);bfs(O,qb);
  islMemo={T,sig:RECL.sig,i,v:{D,O},s:new Map()};return islMemo.v;
}
/* a hex an island may take: free sea, clear of every coast, near this nation's land and no nearer another's */
function islOk(T,c,F){
  if(MAP.T[c]>=2||MAP_T0[c]>=2||T.owner[c]!==-1||RECL.owner.has(c)||(LAKE||lakeMap())[c])return false;
  const d=F.D[c];if(d<2||d>ISL_REACH||(F.O[c]>=0&&F.O[c]<d))return false;
  for(let k=0;k<6;k++){const j=MAP.nbr[c*6+k];if(j>=0&&MAP.T[j]>=2)return false;}
  return true;
}
/* the hexes of an island of `size` for nation i, or null when there is none. From up to ISL_TRY hexes at each distance
   out (2 to ISL_REACH; ties broken by salt) a group grows a hex at a time, taking the hex that touches most of it; of the
   groups that reach the size, the one kept is the roundest for its distance (ISL_EDGE a pair of touching hexes, against
   a hex further out for each hex), so where the shallows run in a narrow band the island is a blob a hex or two
   further out rather than a line of sand along the coast */
const ISL_TRY=60,ISL_EDGE=4;
function islSite(T,i,size,salt){
  const F=islField(T,i),key=size+'|'+salt;if(islMemo.s.has(key))return islMemo.s.get(key);
  const N=MAP.N,nb=MAP.nbr;
  /* the hexes an island may take, worked out once for the field (F.ok, F.all), and each one's tie-break for this salt */
  if(!F.ok){F.ok=new Uint8Array(N);F.all=[];for(let c=0;c<N;c++)if(F.D[c]>=2&&islOk(T,c,F)){F.ok[c]=1;F.all.push(c);}}
  const ok=F.ok,hv=new Map();for(const c of F.all)hv.set(c,hash(salt+':'+c)%997);
  const all=F.all.slice().sort((a,b)=>F.D[a]-F.D[b]||hv.get(a)-hv.get(b)||a-b);
  const per=new Int16Array(ISL_REACH+1),seeds=all.filter(c=>per[F.D[c]]++<ISL_TRY);
  let out=null,top=-Infinity;
  for(let s=0;s<seeds.length;s++){
    const cl=[seeds[s]];let edges=0,far=F.D[seeds[s]];
    while(cl.length<size){
      let best=-1,bs=-Infinity,bt=0;
      for(const a of cl)for(let d=0;d<6;d++){const j=nb[a*6+d];if(j<0||!ok[j]||cl.includes(j))continue;
        let t=0;for(let e=0;e<6;e++)if(cl.includes(nb[j*6+e]))t++;
        const sc=t*10000-F.D[j]*1000+hv.get(j);if(sc>bs){bs=sc;best=j;bt=t;}}
      if(best<0)break;cl.push(best);edges+=bt;far+=F.D[best];
    }
    if(cl.length<size)continue;
    const sc=edges*ISL_EDGE-far;if(sc>top){top=sc;out=cl;}
  }
  islMemo.s.set(key,out);return out;
}
const islSalt=(n,k)=>String((n&&(n.seed||n.name))||'')+':isl:'+k;
/* the player's own record, or a copy of it (syncInbox and answer hand round clones) */
function islMine(n){return !!n&&!n.npc&&!!S.nation&&(n===S.nation||(n.founded===S.nation.founded&&n.name===S.nation.name));}
/* the island edict this nation has earned and not yet seen, the lowest first (one at a time), or null */
function islNext(n){
  if(!n||n.npc||!(n.founded>0))return null;
  const seen=issLast(n),dec=decisions(n);
  for(const is of ISL_ISSUES){if(seen.has(is.id))continue;return dec>=is.isa?is:null;}
  return null;
}
/* due: the next island edict, dated at the nation's latest decision, when it is not on the desk and a site is free */
function islDue(n,now){
  if(OBS||!islMine(n)||!Array.isArray(n.inbox))return [];
  const is=islNext(n);if(!is||n.inbox.some(x=>x.id===is.id))return [];
  const T=territory(),i=T.byId[myId()];if(i===undefined||!islSite(T,i,ISL_MIN,islSalt(n,is.isle)))return [];
  const last=(n.answered||[]).reduce((m,a)=>Math.max(m,+a.t||0),0);
  return [{id:is.id,at:Math.min(now,Math.max(n.founded,last))||now}];
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=[];try{due=islDue(m,now);}catch(e){console.warn('islands',e);}if(!due.length)return m;
  const out=m===n?clone(m):m;for(const x of due)if(deskN(out.inbox)<EDICT_KEEP)out.inbox.push(x);return out;
})(syncInbox);
/* the nation's land nearest an island: what it lies off */
function islShore(cells,T,i){
  const seen=new Set(cells),q=cells.slice();
  for(let h=0;h<q.length&&h<4000;h++){const a=q[h];for(let d=0;d<6;d++){const j=MAP.nbr[a*6+d];if(j<0||seen.has(j))continue;if(T.owner[j]===i&&MAP.T[j]>=2&&MAP.comp[j]>=0)return landName(j);seen.add(j);q.push(j);}}
  return 'your coast';
}
/* the answer: the island rises (or, with no site left, the land office pays for it) */
geoAfter=(f=>function(n,opt,ent,now,prior){
  const notes=f.apply(this,arguments)||[],want=opt&&opt.e&&opt.e.isl,is=ent&&ISSUE_BY_ID[ent.id];
  if(!want||!is||!is.isle||!n||n.npc)return notes;
  try{
    const T=territory(),i=T.byId[myId()],salt=islSalt(n,is.isle);
    const cells=i===undefined?null:islSite(T,i,want,salt)||(want>ISL_MIN?islSite(T,i,ISL_MIN,salt):null);
    if(!cells){const add=addBonusCredits(n,want);notes.push(['Land office',add?`No free sea was left within ${ISL_REACH} hexes of your land, so the land office paid ${add===1?'a bonus land credit':add+' bonus land credits'} for the island instead.`:'No free sea was left for the island, and you already hold the most bonus land credits allowed.']);return notes;}
    n.isl=(Array.isArray(n.isl)?n.isl:[]).filter(x=>x.i!==is.isle);cells.forEach((c,j)=>n.isl.push({c,t:now+j,i:is.isle}));
    const nm=islClean(fill(opt.isn||'',n,ent))||ISL_FALLBACK;n.isn=Object.assign({},n.isn||{},{[is.isle]:nm});
    const sh=islShore(cells,T,i);
    n.log=n.log||[];n.log.unshift({t:now,k:'isl',a:String(cells.length),b:nm,fx:sh});n.log=n.log.slice(0,60);
    notes.push(['Island',`${nm}, an island of ${cells.length} hexes, has risen from the sea off ${sh}. It is yours already, without a land credit.`]);
  }catch(err){console.warn('islands',err);}
  return notes;
})(geoAfter);
/* the island's hexes have no landmass of their own: they take the island's name */
function islAt(c){
  const k=RECL.isl&&RECL.isl.get(c);if(!k)return '';
  const id=RECL.owner.get(c),n=id===myId()?S.nation:((findNation(id)||{}).n);
  return islClean(n&&n.isn&&n.isn[k])||ISL_FALLBACK;
}
landName=(f=>function(i){if(i>=0&&RECL.isl&&RECL.isl.has(i)){const nm=islAt(i);if(nm)return nm;}return f.apply(this,arguments);})(landName);
placePhrase=(f=>function(i){if(i>=0&&RECL.isl&&RECL.isl.has(i)){const nm=islAt(i);if(nm)return 'on '+nm;}return f.apply(this,arguments);})(placePhrase);
NORM_HOOKS.push((n,d)=>{const s=d&&d.isn;if(!s||typeof s!=='object')return;const o={};for(const k of ['1','2','3']){const v=islClean(s[k]);if(v)o[k]=v;}if(Object.keys(o).length)n.isn=o;});
/* an island's hexes: sea as the map was made, on this map (cv), each once, at most five an island */
NORM_HOOKS.push((n,d)=>{const a=d&&d.isl;if(!Array.isArray(a)||!(d.cv===undefined||d.cv===MAP_VER))return;const seen=new Set(),per={1:0,2:0,3:0},o=[];
  for(const e of a){if(!e||!Number.isInteger(e.c)||e.c<0||e.c>=MAP.N||MAP_T0[e.c]>=2||seen.has(e.c)||![1,2,3].includes(e.i)||typeof e.t!=='number'||!isFinite(e.t)||per[e.i]>=5)continue;seen.add(e.c);per[e.i]++;o.push({c:e.c,t:e.t,i:e.i});}
  if(o.length)n.isl=o;});
/* on the desk: what each answer raises, under its speech */
gmbOdds=(f=>function(o,n,x){
  const h=f.apply(this,arguments);
  try{const is=x&&ISSUE_BY_ID[x.id],k=o&&o.e&&o.e.isl;if(!is||!is.isle||!k)return h;
    const T=territory(),i=T.byId[myId()],ok=i!==undefined&&!!islSite(T,i,ISL_MIN,islSalt(n,is.isle));
    return h+`<p class="opt-isl">${ok?`<b>Raises an island of ${k} hexes</b> in the sea off your coast, yours at once without a land credit.`:`<b>No free sea</b> lies within ${ISL_REACH} hexes of your land just now: the land office would pay ${k} bonus land credits instead.`}</p>`;
  }catch(e){return h;}
})(gmbOdds);
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.isle?'<span class="edict-isl">Artificial island</span>':'');})(edictTopicBadge);
logLine=(f=>function(l,n,id){
  if(l&&l.k==='isl')return `${islClean(l.b)||'An artificial island'}, an island of ${l.a==='4'?'four':l.a==='5'?'five':l.a} hexes, was raised from the sea off ${l.fx}.`;
  return f.apply(this,arguments);})(logLine);
DSP_LOG.isl={sec:'business',w:5,kick:'Land',go:'map',h:['{N} raises an island from the sea','A new island off {FX}: {B}','{B} rises off the coast of {N}'],b:'Dredgers from {N} have poured {AN} of sand into the shallows off {FX} and named the result {B}. The gulls moved in before the surveyors had left.'};
/* the browser tests' window into the islands (EDICTUM_PROBE.isl) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.isl={ISSUES:ISL_ISSUES,AT:ISL_AT,REACH:ISL_REACH,field:islField,ok:islOk,site:islSite,salt:islSalt,next:islNext,due:islDue,at:islAt,clean:islClean,RECL:()=>RECL,landName:c=>landName(c),placePhrase:c=>placePhrase(c),terrName:c=>terrName(c)};}catch(e){}

/* ───────── island towns, land bridges and more land: three edicts that build on the artificial islands (21 November 2026) ─────────
   The owner asked for three more edicts that develop the islands further, into the sea and on the island itself: after
   550 edicts a new city on one of the islands, after 750 a land bridge, after 900 three more hexes for one island.
   - ISD_ISSUES are never drawn at random (fo). syncInbox (wrapped below) puts the next one on the desk once decisions(n)
     reaches its isa and the nation holds an island of its own: one at a time, in order, outside the edict clock, dated
     at the latest answer. Each finds its island when shown and again when answered (isdPick: isdTown, isdBridge,
     isdGrow), and the desk names it: {ISLE}, {ISHORE} and {BRN} in the texts, and the note under each answer.
   - The town (isdTown) stands on a hex of an island as it was raised (n.isl, not land added since), shallow sea as the
     map was made where one will do (an older page keeps a city only on land or the shallows: normCities), at least
     CITY_MIN_DIST hexes from other nations' cities and CITY_MIN_DIST-1 from the nation's own (across the water, as
     computer nations' cities may stand), the roomiest such hex first. It is founded free, and n.isw.ti (its island, or
     0 when no hex was free) adds one to the cities the nation may found (maxCities), so the town takes no place another
     city could have had; with no hex free on any island, that one more city is the charter, founded anywhere.
   - The land bridge (isdBridge) is the shortest way of free sea (nobody's, no lake, no nearer another nation's land)
     from an island not yet touching the nation's other land to that land, at most ISL_REACH hexes. Its name: n.isw.bn.
   - More land (isdGrow): ISD_GROW hexes of free sea added to one island, the town's first, then the biggest, each the
     hex that touches most of it, never beside another nation's land.
   - The bridge and the new land are land from the sea too: n.isx [{c,t,i,k}] (k 'b' a bridge hex to island i, 'g' a
     new hex of island i), replayed with n.rec and n.isl (readReclaims: RECL.isb the bridge, RECL.isl the island). They
     are kept apart from n.isl, which the islands' own page cuts to five hexes an island: a page that does not know
     n.isx keeps it untouched (n._fk) and shows that sea as sea until it is reloaded. Moving or settling again clears
     n.isx and n.isw with the islands.
   - With no hex, no way across or no sea to add when the answer is given, the land office pays ISD_PAY bonus land
     credits instead (and a nation with every city it may found pays for the town the same way). */
const ISD_AT=[550,750,900],ISD_GROW=3,ISD_PAY=3,ISD_BRIDGE='the land bridge';
const ISD_WORDS=['no','one','two','three','four','five','six','seven','eight'];
const ISD_BADGE={town:'Island town',bridge:'Land bridge',grow:'Island land'};
const ISD_ISSUES=[
{id:'isl-town',c:'society',isd:'town',isa:550,t:'A Town on the Island',q:'Every morning the ferries from {CAP} to {ISLE} leave full, and every evening they come back full the other way: the island has jobs, a harbour and a beach, but not one front door. The planning office of {N} proposes a town charter for the island, with a mayor, a market square and homes for twelve thousand people. The charter comes on top of every city the nation may found, and the ferry company has offered to pay for the lot, on condition that it may name the first street.',o:[
 {t:'“Build it round the harbour,” says harbour pilot Marieke Oosterbaan. “Fishing boats on one side, the ferry on the other and the fish market in between. A town that smells of the sea is a town that works.”',e:{econ:2,wealth:2,env:-1},tn:'{CAP} Haven',fx:'a harbour town has been founded on {ISLE}, and its fish market opens at four in the morning'},
 {t:'“A garden town,” says urban planner Dr. Rosalind Achterberg-Mensah. “Low houses, wide streets and a park within five minutes of every door. Let the mainland keep its traffic jams.”',e:{happy:3,health:1,env:1,econ:-1},tn:'{D} Garden Town',fx:'{N} has a garden town on {ISLE}, where nobody lives more than five minutes from a park'},
 {t:'“Give it a university,” says Professor Casimir Holtrop, rector of the {D} Academy. “Students will row across if they have to, and in a generation the island will be known for its laboratories, not its beach.”',e:{edu:3,sci:2,wealth:-1},tn:'{CAP} on Sea',fx:'a university town has been founded on {ISLE}, and its first students row to their lectures'}]},
{id:'isl-causeway',c:'econ',isd:'bridge',isa:750,t:'A Road Across the Water',q:'The ferry to {ISLE} was cancelled forty times this winter, and twice the island’s bakeries ran out of flour. The engineers who raised it from the sea say the gap to {ISHORE} is narrow enough to close for good: {BRN} of sand and stone, poured from both ends, and the island would be joined to the rest of {N}. They only want to know what to build on top.',o:[
 {t:'“A causeway with four lanes and a railway,” says Minister of Public Works {WRK}. “Lorries in the morning, holidaymakers at the weekend, and no more ferry timetables pinned to fridges.”',e:{econ:3,tour:1,happy:1,env:-3},bn:'{CAP} Causeway',fx:'{ISLE} is joined to the mainland by a causeway with four lanes and a railway, and the ferry company has gone into souvenirs'},
 {t:'“A sea dyke, with a cycle path on top and polders behind it,” says dyke-reeve Hendrika Wieringa-Boateng. “It keeps the sea out, it carries the bicycles across, and it charges nobody who walks.”',e:{safety:2,health:2,env:1,econ:-1},bn:'{D} Sea Dyke',fx:'a sea dyke with a cycle path on top now joins {ISLE} to the mainland, and the sea stays on the right side of it'},
 {t:'“A bridge of dunes and marsh, with one footpath and no road at all,” says ecologist Dr. Aurelio Vasconcelos-Brandt. “The deer will cross first, then the hikers, and the island will stay an island in every way that counts.”',e:{env:4,tour:2,econ:-2},bn:'{CAP} Dune Bridge',fx:'deer and hikers cross to {ISLE} on a bridge of dunes and marsh, where nobody has been allowed to build a road'}]},
{id:'isl-more-land',c:'nature',isd:'grow',isa:900,t:'The Island Grows',q:'{ISLE} is full. Every hex of it is built on, farmed or fenced off for the terns, and the dredging fleet is home for the winter with nothing to do. Commodore Wilhelmus Duinkerk, retired these two years and bored of it, offers to take the fleet out for one last season and push the island’s shore three hexes further into the sea.',o:[
 {t:'“Quays, a container yard and a second pier,” says shipping agent Femke Lindqvist-Obi. “Every ship that cannot berth in {CAP} will berth there instead, and pay for the privilege.”',e:{econ:3,wealth:1,env:-2},fx:'{ISLE} has grown by three hexes of quays and container yards'},
 {t:'“Salt marsh, mudflats and a lagoon for the birds,” says marine ecologist Dr. Imogen Strathallan. “The island has given plenty to the people. Let it give something back to the sea.”',e:{env:4,tour:1,happy:1},fx:'{ISLE} has grown by three hexes of salt marsh and mudflats, and the wading birds found them first'},
 {t:'“A festival ground and a stadium, out on the water where the noise bothers nobody,” says concert promoter Joris van Hemert-Achebe. “Every summer the whole region will come to {ISLE}.”',e:{happy:3,culture:2,tour:2,econ:-1},fx:'{ISLE} has grown by three hexes, and the stadium on them sold out its first concert in an hour'}]}];
for(const is of ISD_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
/* a hex of this record's own islands, as raised or added to: a city may stand there before the page has replayed them */
function isdHexOf(d,c){return (Array.isArray(d&&d.isl)&&d.isl.some(e=>e&&e.c===c))||(Array.isArray(d&&d.isx)&&d.isx.some(e=>e&&e.c===c));}
/* this nation's islands as held now: island (1-3) → its hexes (as raised and added to since), from the land from the sea */
function isdOwn(T,i){
  const me=myId(),m=new Map();
  for(const [c,k] of RECL.isl){if(RECL.owner.get(c)!==me||T.owner[c]!==i)continue;if(!m.has(k))m.set(k,[]);m.get(k).push(c);}
  return new Map([...m].sort((a,b)=>a[0]-b[0]));
}
/* what the three are worked out from, kept while the map, the land from the sea, the cities and the charter stand */
let isdMemo={T:null};
function isdCtx(n){
  const T=territory(),i=T.byId[myId()];if(i===undefined)return null;
  const CS=cityState(T),ti=n&&n.isw&&Number.isInteger(n.isw.ti)?n.isw.ti:-1,nc=cityList(n).length;
  if(!(isdMemo.T===T&&isdMemo.sig===RECL.sig&&isdMemo.CS===CS&&isdMemo.ti===ti&&isdMemo.nc===nc))isdMemo={T,sig:RECL.sig,CS,ti,nc,i,own:isdOwn(T,i),v:{}};
  return isdMemo;
}
/* the town's hex {k,c}, or null: an island hex as raised, clear of cities, shallows first, then room, then distance */
function isdTown(n,M){
  const {T,i,CS,own}=M,me=myId();if(cityList(n).filter(c=>!c.cq).length>=MAX_CITIES)return null;
  const grown=new Set((Array.isArray(n.isx)?n.isx:[]).map(e=>e&&e.c)),cs=CS.all.filter(ct=>ct.active||ct.fid===me),salt=islSalt(n,'town');
  let best=null,top=-Infinity;
  for(const [k,cells] of own)for(const c of cells){
    if(grown.has(c)||MAP.T[c]<2||T.isCap[c])continue;
    let near=99;for(const ct of cs){const d=hexDist(ct.c,c);if(d<(ct.fid===me?CITY_MIN_DIST-1:CITY_MIN_DIST)){near=-1;break;}if(d<near)near=d;}
    if(near<0)continue;
    let land=0;for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j>=0&&T.owner[j]===i&&MAP.T[j]>=2)land++;}
    const sc=(MAP_T0[c]===1?1e6:0)+(near>=CITY_MIN_DIST?1e5:0)+cells.length*1e3+land*100+Math.min(near,9)*10+hash(salt+':'+c)%10;
    if(sc>top){top=sc;best={k,c};}
  }
  return best;
}
/* the land bridge {k,cells,shore}, or null: the shortest way of free sea from an island not yet joined to the nation's
   other land to that land (cells from the island's side), the island's number breaking a tie */
function isdBridge(n,M){
  const {T,i,own}=M,F=islField(T,i),nb=MAP.nbr,lake=LAKE||lakeMap(),isl=new Set();
  for(const cells of own.values())for(const c of cells)isl.add(c);
  const main=c=>c>=0&&T.owner[c]===i&&MAP.T[c]>=2&&!isl.has(c);
  const free=c=>c>=0&&MAP.T[c]<2&&MAP_T0[c]<2&&T.owner[c]===-1&&!RECL.owner.has(c)&&!lake[c]&&!(F.O[c]>=0&&F.O[c]<F.D[c]);
  const nbOf=(c,f)=>{for(let d=0;d<6;d++){const j=nb[c*6+d];if(f(j))return j;}return -1;};
  let best=null;
  for(const [k,cells] of own){
    if(cells.some(c=>nbOf(c,main)>=0))continue;
    const dep=new Map(),from=new Map(),q=[];
    for(const c of cells)for(let d=0;d<6;d++){const j=nb[c*6+d];if(free(j)&&!dep.has(j)){dep.set(j,1);from.set(j,-1);q.push(j);}}
    let goal=-1;
    for(let h=0;h<q.length;h++){const a=q[h];if(nbOf(a,main)>=0){goal=a;break;}if(dep.get(a)>=ISL_REACH)continue;
      for(let d=0;d<6;d++){const j=nb[a*6+d];if(!free(j)||dep.has(j))continue;dep.set(j,dep.get(a)+1);from.set(j,a);q.push(j);}}
    if(goal<0)continue;
    const way=[];for(let c=goal;c>=0;c=from.get(c))way.unshift(c);
    if(!best||way.length<best.cells.length)best={k,cells:way,shore:landName(nbOf(goal,main))};
  }
  return best;
}
/* the new land {k,cells}, or null: ISD_GROW hexes of free sea for one island (the town's, then the biggest), each the
   hex touching most of it, none beside another nation's land */
function isdGrow(n,M){
  const {T,i,own,ti}=M,F=islField(T,i),nb=MAP.nbr,lake=LAKE||lakeMap(),salt=islSalt(n,'grow');
  const other=c=>c>=0&&T.owner[c]>=0&&T.owner[c]!==i&&MAP.T[c]>=2;
  const free=c=>c>=0&&MAP.T[c]<2&&MAP_T0[c]<2&&T.owner[c]===-1&&!RECL.owner.has(c)&&!lake[c]&&!(F.O[c]>=0&&F.O[c]<F.D[c]);
  const order=[...own.keys()].sort((a,b)=>(b===ti)-(a===ti)||own.get(b).length-own.get(a).length||a-b);
  for(const k of order){
    const cl=own.get(k).slice(),add=[];
    while(add.length<ISD_GROW){
      let best=-1,bs=-Infinity;
      for(const a of cl)for(let d=0;d<6;d++){const j=nb[a*6+d];if(!free(j)||cl.includes(j))continue;
        let t=0,bad=false;for(let e=0;e<6;e++){const x=nb[j*6+e];if(other(x)){bad=true;break;}if(cl.includes(x))t++;}
        if(bad)continue;const sc=t*1000+hash(salt+':'+j)%997;if(sc>bs){bs=sc;best=j;}}
      if(best<0)break;cl.push(best);add.push(best);
    }
    if(add.length===ISD_GROW)return {k,cells:add};
  }
  return null;
}
const ISD_PLAN={town:isdTown,bridge:isdBridge,grow:isdGrow};
function isdPick(n,kind){
  try{const M=isdCtx(n);if(!M||!ISD_PLAN[kind])return null;if(!(kind in M.v))M.v[kind]=ISD_PLAN[kind](n,M);return M.v[kind];}
  catch(e){console.warn('islands',e);return null;}
}
/* an island's name (k), or with none the nation's first named island */
function isdIsle(n,k){
  const s=(n&&n.isn)||{};if(k)return islClean(s[k])||ISL_FALLBACK;
  for(const j of [1,2,3]){const v=islClean(s[j]);if(v)return v;}return 'your island';
}
const isdCap1=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
/* the town's name from the answer, else the name the map would suggest there; never one of the nation's own */
function isdTownName(n,opt,ent,c){
  const taken=new Set(cityList(n).map(x=>cityLabel(n,x).toLowerCase())),tidy=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,30),t=fill(opt&&opt.tn||'',n,ent);
  for(const s of [t,cityNameIdea(c),t+' Island'].map(tidy))if(s.length>=2&&!taken.has(s.toLowerCase()))return s;
  return tidy('Island Town '+(cityList(n).length+1));
}
function isdCityId(n,now){let id='c'+now.toString(36);while(cityList(n).some(c=>c.id===id))id+='i';return id.slice(0,16);}
/* the next of the three this nation has earned and not yet seen, in order, or null */
function isdNext(n){
  if(!n||n.npc||!(n.founded>0))return null;
  const seen=issLast(n),dec=decisions(n);
  for(const is of ISD_ISSUES){if(seen.has(is.id))continue;return dec>=is.isa?is:null;}
  return null;
}
/* due: the next one, dated at the nation's latest decision, when it is not on the desk and the nation holds an island */
function isdDue(n,now){
  if(OBS||!islMine(n)||!Array.isArray(n.inbox))return [];
  const is=isdNext(n);if(!is||n.inbox.some(x=>x.id===is.id))return [];
  const M=isdCtx(n);if(!M||!M.own.size)return [];
  const last=(n.answered||[]).reduce((m,a)=>Math.max(m,+a.t||0),0);
  return [{id:is.id,at:Math.min(now,Math.max(n.founded,last))||now}];
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=[];try{due=isdDue(m,now);}catch(e){console.warn('islands',e);}if(!due.length)return m;
  const out=m===n?clone(m):m;for(const x of due)if(deskN(out.inbox)<EDICT_KEEP)out.inbox.push(x);return out;
})(syncInbox);
/* the island, the shore and the bridge's length in the texts, for the edict on the desk (x) */
fill=(f=>function(t,n,x){
  if(typeof t==='string'&&(t.indexOf('{ISLE}')>=0||t.indexOf('{ISHORE}')>=0||t.indexOf('{BRN}')>=0)){
    const is=x&&ISSUE_BY_ID[x.id],P=is&&is.isd&&n?isdPick(n,is.isd):null,len=P&&P.cells&&is.isd==='bridge'?P.cells.length:0;
    t=t.replace(/\{ISLE\}/g,()=>isdIsle(n,P&&P.k)).replace(/\{ISHORE\}/g,()=>P&&P.shore||'the mainland').replace(/\{BRN\}/g,()=>len?(len===1?'one hex':ISD_WORDS[len]+' hexes'):'a few hexes');
  }
  return f.call(this,t,n,x);})(fill);
/* the answer: the town is founded, the bridge or the new land rises (or the land office pays) */
geoAfter=(f=>function(n,opt,ent,now,prior){
  const notes=f.apply(this,arguments)||[],is=ent&&ISSUE_BY_ID[ent.id];
  if(!opt||!is||!is.isd||!n||n.npc)return notes;
  try{
    const P=isdPick(n,is.isd),log=e=>{n.log=n.log||[];n.log.unshift(e);n.log=n.log.slice(0,60);};
    const pay=why=>{const add=addBonusCredits(n,ISD_PAY);notes.push(['Land office',add?`${why}, so the land office paid ${add===1?'a bonus land credit':add+' bonus land credits'} instead.`:`${why}, and you already hold the most bonus land credits allowed.`]);};
    const D=Object.assign({},n.isw&&typeof n.isw==='object'?n.isw:{});
    if(is.isd==='town'){
      if(cityList(n).filter(c=>!c.cq).length>=MAX_CITIES)pay(`${n.name} already has every city a nation may found`);
      else if(!P){D.ti=0;notes.push(['Town charter',`No hex on your islands was free for a town (cities stand ${CITY_MIN_DIST} hexes apart, ${CITY_MIN_DIST-1} across the water from your own). The charter stands all the same: you may found one more city, anywhere you hold land.`]);}
      else{
        ensureCities(n);const nm=isdTownName(n,opt,ent,P.c),id=isdCityId(n,now),isle=isdIsle(n,P.k);
        n.cities.push({id,c:P.c,nm,t:now,b:[]});D.ti=P.k;D.tc=id;
        log({t:now,k:'city',a:nm,fx:landName(P.c)});
        notes.push(['Town',`${nm} is founded on ${isle}, free: a city on top of those ${n.name} may found.`]);
      }
    }else if(is.isd==='bridge'){
      if(!P)pay('No way across free sea was left from your islands to your other land');
      else{
        n.isx=(Array.isArray(n.isx)?n.isx:[]).filter(x=>x&&x.k!=='b');P.cells.forEach((c,j)=>n.isx.push({c,t:now+j,i:P.k,k:'b'}));
        const bn=islClean(fill(opt.bn||'',n,ent))||ISD_BRIDGE,isle=isdIsle(n,P.k),L=P.cells.length;D.bn=bn;
        log({t:now,k:'isb',a:String(L),b:bn,fx:isle});
        notes.push(['Land bridge',`${isdCap1(bn)}, ${L===1?'a hex':ISD_WORDS[L]+' hexes'} of land from the sea, joins ${isle} to ${P.shore}. It is yours already, without a land credit.`]);
      }
    }else if(is.isd==='grow'){
      if(!P)pay('No free sea was left beside your islands');
      else{
        n.isx=(Array.isArray(n.isx)?n.isx:[]).filter(x=>x&&x.k!=='g');P.cells.forEach((c,j)=>n.isx.push({c,t:now+j,i:P.k,k:'g'}));
        const isle=isdIsle(n,P.k);log({t:now,k:'isg',a:String(P.cells.length),b:isle});
        notes.push(['Island',`${isle} has grown by ${ISD_WORDS[P.cells.length]} hexes of land from the sea. They are yours already, without a land credit.`]);
      }
    }
    if(Object.keys(D).length)n.isw=D;
  }catch(err){console.warn('islands',err);}
  return notes;
})(geoAfter);
/* the town's charter: one more city than the nation's people, land and buildings bring */
const isdCharter=n=>!!(n&&n.isw&&Number.isInteger(n.isw.ti));
maxCities=(f=>function(T,i){const v=f.apply(this,arguments);return isdCharter(S.nation)?Math.min(MAX_CITIES,v+1):v;})(maxCities);
/* the bridge's hexes take the bridge's name (they have no landmass of their own) */
function isdBridgeAt(c){
  if(!RECL.isb||!RECL.isb.has(c))return '';
  const id=RECL.owner.get(c),n=id===myId()?S.nation:((findNation(id)||{}).n);
  return islClean(n&&n.isw&&n.isw.bn)||ISD_BRIDGE;
}
landName=(f=>function(i){if(i>=0&&RECL.isb&&RECL.isb.has(i)){const nm=isdBridgeAt(i);if(nm)return nm;}return f.apply(this,arguments);})(landName);
placePhrase=(f=>function(i){if(i>=0&&RECL.isb&&RECL.isb.has(i)){const nm=isdBridgeAt(i);if(nm)return 'on '+nm;}return f.apply(this,arguments);})(placePhrase);
/* the bridge's and the new land's hexes: sea as the map was made, on this map (cv), each once, a bridge no longer than
   ISL_REACH and ISD_GROW new hexes */
NORM_HOOKS.push((n,d)=>{const a=d&&d.isx;if(!Array.isArray(a)||!(d.cv===undefined||d.cv===MAP_VER))return;const seen=new Set(),per={g:0,b:0},o=[];
  for(const e of a){if(!e||!Number.isInteger(e.c)||e.c<0||e.c>=MAP.N||MAP_T0[e.c]>=2||seen.has(e.c)||![1,2,3].includes(e.i)||!(e.k==='g'||e.k==='b')||typeof e.t!=='number'||!isFinite(e.t)||per[e.k]>=(e.k==='g'?ISD_GROW:ISL_REACH))continue;seen.add(e.c);per[e.k]++;o.push({c:e.c,t:e.t,i:e.i,k:e.k});}
  if(o.length)n.isx=o;});
/* the town (its island ti, 0 for a charter with no town, and its city tc) and the bridge's name (bn) */
NORM_HOOKS.push((n,d)=>{const s=d&&d.isw;if(!s||typeof s!=='object')return;const o={};
  if([0,1,2,3].includes(s.ti))o.ti=s.ti;if(typeof s.tc==='string'&&s.tc&&s.tc.length<=16)o.tc=s.tc;const b=islClean(s.bn);if(b)o.bn=b;
  if(Object.keys(o).length)n.isw=o;});
/* on the desk: what each answer does, and where, under its speech */
gmbOdds=(f=>function(o,n,x){
  const h=f.apply(this,arguments);
  try{const is=x&&ISSUE_BY_ID[x.id];if(!is||!is.isd||!o)return h;
    const P=isdPick(n,is.isd),pay=`the land office would pay ${ISD_PAY} bonus land credits instead`;let t='';
    if(is.isd==='town')t=cityList(n).filter(c=>!c.cq).length>=MAX_CITIES?`<b>Every city a nation may found stands already</b>: ${pay}.`:P?`<b>Founds ${esc(isdTownName(n,o,x,P.c))} on ${esc(isdIsle(n,P.k))}</b>, free: a city on top of those you may found.`:`<b>No hex on your islands is free for a town</b> just now: the charter would let you found one more city anywhere you hold land.`;
    else if(is.isd==='bridge')t=P?`<b>Joins ${esc(isdIsle(n,P.k))} to ${esc(P.shore)}</b> with a land bridge of ${P.cells.length===1?'one hex':ISD_WORDS[P.cells.length]+' hexes'}, yours at once without a land credit.`:`<b>No way across</b> free sea lies between your islands and your other land just now: ${pay}.`;
    else t=P?`<b>Adds ${ISD_WORDS[ISD_GROW]} hexes of land</b> to ${esc(isdIsle(n,P.k))}, yours at once without a land credit.`:`<b>No free sea</b> lies beside your islands just now: ${pay}.`;
    return h+`<p class="opt-isl">${t}</p>`;
  }catch(e){return h;}
})(gmbOdds);
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.isd&&ISD_BADGE[is.isd]?`<span class="edict-isl">${ISD_BADGE[is.isd]}</span>`:'');})(edictTopicBadge);
logLine=(f=>function(l,n,id){
  if(l&&l.k==='isb')return `${isdCap1(islClean(l.b))||'A land bridge'}, ${l.a==='1'?'a hex':(ISD_WORDS[+l.a]||l.a)+' hexes'} of land from the sea, joined ${islClean(l.fx)||'an island'} to the mainland.`;
  if(l&&l.k==='isg')return `${islClean(l.b)||'An island'} grew by ${ISD_WORDS[+l.a]||l.a} hexes of land from the sea.`;
  return f.apply(this,arguments);})(logLine);
DSP_LOG.isb={sec:'business',w:5,kick:'Land',go:'map',h:['{N} builds a land bridge to {FX}','{B} joins {FX} to the mainland'],b:'Engineers from {N} have poured {AN} of sand and stone across the water to {FX} and named the result {B}. The ferry company says it is considering its options.'};
DSP_LOG.isg={sec:'business',w:4,kick:'Land',go:'map',h:['{B} grows into the sea','{N} adds {AN} to {B}'],b:'The dredging fleet of {N} has come out of retirement to add {AN} of new land to {B}. The terns have already complained.'};
/* the browser tests' window into the three (EDICTUM_PROBE.isd) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.isd={ISSUES:ISD_ISSUES,AT:ISD_AT,GROW:ISD_GROW,PAY:ISD_PAY,pick:isdPick,next:isdNext,due:isdDue,isle:isdIsle,charter:isdCharter,townName:isdTownName,bridgeAt:isdBridgeAt,hexOf:isdHexOf,maxCities:()=>{const T=territory();return maxCities(T,T.byId[myId()]);}};}catch(e){}

