/* ───────── the Valentine's Pack: twelve pieces of a February sale, on sale 1–14 February 2027 ─────────
   The owner chose the Sweetheart shield from the heraldry sheet (16 December 2026) for a Valentine's Pack in the Shop and
   asked for the pack to be built with it (17 December 2026). The catalogue's from and until (UTC) bound the sale, as
   the Winter Pack's do: the server refuses a checkout outside them (not_yet, sale_ended) and shopSells (shopWin) keeps
   the card off the shelf, so before 1 February it shows only to a nation that holds it. Here each piece is registered
   (src 'valpack', SHOP_IDS.valpack), drawn and put in its place:
     the arms    sh-heart, the Sweetheart shield (its outline in the heraldry file, with the others of that day), and
                 c-lovebirds, two doves billing, a heart over them
     the flag    e-lovebirds (the same pair) and f-lace, a paper-lace frame, scalloped and pierced, a heart at each corner
     the banner  p-hearts, rows of small hearts
     decrees     s-swak, "Sealed with a Kiss" in rose ink
     the map     pn-lovebridge, a footbridge hung with love locks beside the capital
     finery      cd-valentine, rose paper scattered with hearts on the nation card
     letters     lp-i-love (Love Letter paper) and ls-v-heart (red wax pressed with a heart)
     colour      a-rosered, Rose Red; and the epithet t-beloved, "the Beloved" */
const VP_Q=v=>(Math.round(v*10)/10).toString();
/* a heart centred on (cx, cy), s across from its middle to either side */
function vpHeart(cx,cy,s){const P=(x,y)=>VP_Q(cx+x*s)+','+VP_Q(cy+y*s);
  return `M${P(0,-.45)}C${P(0,-.85)} ${P(-.35,-1)} ${P(-.6,-1)}C${P(-.95,-1)} ${P(-1.1,-.7)} ${P(-1.1,-.45)}C${P(-1.1,.1)} ${P(-.45,.5)} ${P(0,.95)}C${P(.45,.5)} ${P(1.1,.1)} ${P(1.1,-.45)}C${P(1.1,-.7)} ${P(.95,-1)} ${P(.6,-1)}C${P(.35,-1)} ${P(0,-.85)} ${P(0,-.45)}Z`;}

/* ── the pieces sit with the other packs' (UNLOCKS through add(), SHOP_IDS, SHOP_PRODUCTS, in the Shop's own part), so a
   basket kept on this device still holds the pack when the page loads ── */
EMBLEMS['e-lovebirds']='Lovebirds';if(!CZ_EMBS.includes('e-lovebirds'))CZ_EMBS.push('e-lovebirds');CZ_CHB.lovebirds='two doves respectant billing, a heart in chief';
/* the sale's window, from the catalogue (UTC), as the Winter Pack's is */
function shopVpFrom(){const c=shopCat(),v=c&&c.products&&c.products.valpack&&Date.parse(c.products.valpack.from);return isFinite(v)?v:Date.UTC(2027,1,1);}
function shopVpUntil(){const c=shopCat(),v=c&&c.products&&c.products.valpack&&Date.parse(c.products.valpack.until);return isFinite(v)?v:Date.UTC(2027,1,15);}

/* ── Lovebirds: two of the game's doves turned to face each other, beak to beak, and a heart over them ── */
czCharge=(f=>function(k,c,d,flat){
  if(k!=='lovebirds')return f.apply(this,arguments);
  const dove=f.call(this,'dove',c,d,flat);
  return `<g transform="translate(2 22) scale(.56)">${dove}</g><g transform="translate(98 22) scale(-.56 .56)">${dove}</g>`+czSil([[vpHeart(50,22,10),0]],c,d,flat);
})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-lovebirds')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('lovebirds',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);

/* ── Paper Lace, a frame round the flag: a doily's scalloped edge with a rose line, a ring of pierced holes, a rose rule
   at the flag's edge and a heart in each corner ── */
CZ_FR['f-lace']=[16,16,268];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-lace')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(2),n=Math.round((290+H-10)*2/11),edge=czPerim(5,5,290,H-10,n),holes=czPerim(10.5,10.5,279,H-21,Math.round((279+H-21)*2/7));
  const C=(pts,r,fill)=>pts.map(([x,y])=>`<circle cx="${q(x)}" cy="${q(y)}" r="${r}" fill="${fill}"/>`).join('');
  return [`${C(edge,6.2,'#e7a3b6')}<rect x="5" y="5" width="290" height="${q(H-10)}" fill="#fffafb"/>${C(edge,5.2,'#fffafb')}${C(holes,1.5,'#efc3cf')}`,
    `<rect x="15.2" y="15.2" width="269.6" height="${q(H-30.4)}" fill="none" stroke="#d6336c" stroke-width="1.2"/>`
    +[[9,9],[291,9],[9,H-9],[291,H-9]].map(([x,y])=>`<path d="${vpHeart(x,y+.4,4.6)}" fill="#d6336c"/>`).join('')];
})(czFrameArt);

/* ── Hearts, a banner pattern: staggered rows, every heart outlined and faintly filled ── */
const VP_HEARTS=(()=>{let d='';for(let r=0;r<7;r++)for(let x=(r%2?35:0);x<1040;x+=70)d+=vpHeart(x,r*56+8,15);return d;})();
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-hearts')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path d="${VP_HEARTS}" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="2" stroke-opacity=".5" stroke-linejoin="round"/></svg>`;
})(czPatSVG);

/* ── Sealed with a Kiss, the stamp on every decree: rose ink in a double frame, a heart either side ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-swak')return f.apply(this,arguments);
  return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-5 88 48)"><g fill="none" stroke="#c2255c"><rect x="4" y="4" width="168" height="88" rx="10" stroke-width="3"/><rect x="10" y="10" width="156" height="76" rx="6" stroke-width="1.1"/></g>
<path d="${vpHeart(28,62,9)+vpHeart(148,62,9)}" fill="#c2255c"/>
<g fill="#c2255c" text-anchor="middle"><text x="88" y="27" font-family="'IBM Plex Mono',monospace" font-weight="600" font-size="8.4" letter-spacing="2.2">ENACTED BY DECREE</text><text x="88" y="50" class="cz-st-big" font-size="15" letter-spacing="1.5">SEALED WITH</text><text x="88" y="77" class="cz-st-big" font-size="25" letter-spacing="3">A KISS</text></g></g></svg>`;
})(czStampArt);

/* ── the Lovers' Bridge beside the capital: a stone footbridge over the water, its rail hung with padlocks in red, gold
   and rose, and a heart over the crown of the arch. In the Shop as SVG (the capital marker's box, its foot at y 46),
   on the map drawn from the same paths ── */
const VP_BR=[['M41,46V38.5Q60,26.5 79,38.5V46H73V44.5Q60,33.5 47,44.5V46Z','#d9b48c'],['M41,38.5V35Q60,23 79,35V38.5Q60,26.5 41,38.5Z','#9a6a46'],
  ['M48.6,31.6H51V34.2H48.6Z','#c2255c'],['M55,29.4H57.4V32H55Z','#e2b13c'],['M62.6,29.4H65V32H62.6Z','#e07aaa'],['M69,31.6H71.4V34.2H69Z','#c2255c'],
  [vpHeart(60,20.5,4.6),'#d6336c']];
SHOP_PIN['pn-lovebridge']=VP_BR.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/>`).join('')
  +'<path d="M38,47.2Q44,45.6 50,47.2T62,47.2T74,47.2T82,47.2" fill="none" stroke="#6fa8dc" stroke-width="1.1" stroke-linecap="round"/>';
let VP_BRP=null;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-lovebridge')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    if(!VP_BRP)VP_BRP=VP_BR.map(([d,c])=>[new Path2D(d),c]);
    const k=0.52*u;g.save();g.translate(bx-44*k,by-46*k);g.scale(k,k);g.lineJoin='round';
    g.strokeStyle=M.col.sheet;g.lineWidth=3.6;for(const [p] of VP_BRP)g.stroke(p);
    for(const [p,c] of VP_BRP){g.fillStyle=c;g.fill(p);}
    g.strokeStyle=M.col.ink;g.lineWidth=1;for(const [p] of VP_BRP)g.stroke(p);g.restore();});
}});

/* ── the Valentine card: rose paper scattered with hearts (CSS, with the hearts as one SVG set here as --vp-hearts) ── */
{const r=rng(214);let h='';for(let i=0;i<34;i++){const x=r()*640,y=r()*200,s=3+r()*7,c=['#d6336c','#e07aaa','#f3a6bf'][i%3];h+=`<path d='${vpHeart(x,y,s)}' fill='${c}' fill-opacity='${VP_Q(.25+r()*.4)}'/>`;}
  const svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 200' preserveAspectRatio='xMidYMid slice'>${h}</svg>`;
  try{const el=document.createElement('style');el.id='vp-hearts';el.textContent=`:root{--vp-hearts:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`;document.head.appendChild(el);}catch(e){}}

/* ── Love Letter paper: blush pink, a garland of hearts in the top corner and the bottom one, a heart over the letter ── */
function vpLoveURI(par,cx,cy){let d='';for(let i=0;i<5;i++){const a=i*Math.PI/8+(cx?Math.PI:0),R=40+i*14;d+=vpHeart(cx+Math.cos(a+Math.PI/16)*R*(cx?-1:1)*(cx?-1:1),cy+Math.sin(a+Math.PI/16)*R*(cy?-1:1)*(cy?-1:1),7+i);}
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' preserveAspectRatio='${par} meet'><path d='${d}' fill='#e07aaa' fill-opacity='.28' stroke='#c2255c' stroke-opacity='.35' stroke-width='1'/></svg>`);}
LP_X['lp-i-love']={n:'Love Letter',bg:'#fdf1f4',ink:'#3a1220',bd:'#e7a3b6',acc:'#c2255c',g:'♥',ff:'Georgia,serif',
  pat:`url("${vpLoveURI('xMinYMin',0,0)}"),url("${vpLoveURI('xMaxYMax',200,200)}"),linear-gradient(180deg,rgba(194,37,92,.05),transparent 45%)`,ps:'100% 100%,100% 100%,auto',pr:'no-repeat,no-repeat,no-repeat'};
{const v=LP_X['lp-i-love'];try{const el=document.createElement('style');el.id='lp-papers-vp';el.textContent=`.lp-i-love{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff}}`;document.head.appendChild(el);}catch(e){}}
/* ── the Heart Seal: red wax (CSS), a heart pressed into it ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-v-heart'||!n)return f.apply(this,arguments);
  return `<span class="dm-wax ls-v-heart" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${vpHeart(12,12.6,7.4)}" fill="none" stroke="#6e0f22" stroke-width="1.4" stroke-linejoin="round"/></svg></span>`;})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-v-heart']='#B3203F';
/* ── Rose Red (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-rosered')CZ.disp.acc='a-rosered';}catch(e){}

/* what of the pack the nation wears: the shield, charge and emblem, and its Customise slots */
function shopVpWorn(n,c){const f=n.flag||{};
  return [...new Set([c.a&&c.a.s==='heart'?'sh-heart':'',c.a&&c.a.c==='c-lovebirds'?'c-lovebirds':'',f.e==='e-lovebirds'?'e-lovebirds':'',
    ...SHOP_IDS.valpack.filter(id=>Object.values(c).includes(id))].filter(Boolean))];}
/* the browser check's window into the pack (EDICTUM_PROBE set before the page loads); each a call to the binding as it is
   when called, so wrappers made later are included */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.vp={arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),
  stamp:(id,n)=>czStampArt(id,n),card:(n,cd)=>shopCardMini(n,cd),wax:(n,ls)=>dmWaxN(n,ls),letter:(n,x)=>shopEmbLetter(n,'lp-i-love','ls-v-heart','lg-name','lm-flag',x),
  drawer:(n,t)=>shpPackView('valpack',n,t),cards:(n,t)=>shopCards(n,t),worn:n=>shopVpWorn(n,cz(n)),how:id=>unlockHow(id),held:n=>shopHeld(n),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},
  defArms:n=>czDefaultArms(n),ids:()=>SHOP_IDS.valpack.slice(),from:()=>shopVpFrom(),until:()=>shopVpUntil(),czShOk:(n,s)=>czShOk(n,s),czShHow:s=>czShHow(s)};}catch(e){}
