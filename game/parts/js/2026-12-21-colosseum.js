/*@eager: the crates opened (n.ppc) must outlive the first read and save, their pieces must be in cz.u from the first commit, and the cleaners drop a shield, emblem or pattern they do not know*/
/* ───────── Par Pari's Season I crates: thirty pieces of the Colosseum (21 December 2026; docs/par-pari.md › The Season I crates) ─────────
   The owner asked (20 December 2026) for a crate full of customisations at every rank-up, for the first season only for
   now, on the theme of the Roman Colosseum, the highest rank unlocking something special and the obsidian achievement.
   Six crates, one for each group from Parchment to Porphyry, each opened on the Par Pari page (game/lazy/parpari.js)
   once the nation's ladder record says it stood in that group in a match of Season I (c1, the server's; the crates
   and their ids are functions/parpari-core.js PP_CRATES, and test/colosseum.test.mjs keeps this copy the same). The
   nation keeps the crates it has opened in n.ppc (bit g - 1 for the crate of group g), public like n.m1000, so others
   see what it wears; the save holds n.ppc, and the crate pieces in cz.u, to what the ladder record has earned
   (ppCrateKeep, functions/civic.js). One or more piece for every part of Customise that takes pieces:
     I   Parchment, the Tessera (the ticket in): t-spectator, "the Spectator"; ps-tessera, the entry stamp as the bone
         token a spectator showed at the gate; lp-i-libellus, letter paper whitewashed and painted like the notice of
         the games on a wall; a-sand, Arena Sand
     II  Vellum, the Procession: s-ludi, "LET THE GAMES BEGIN" in an oval like the arena; ls-s-laurel, gold wax pressed
         with a wreath; lm-lion, the Venatio postage (a lion of the morning hunts); lg-s-ave, the gladiators' salute
     III Bronze, the Gladiators: sh-parmula, the thraex's small shield, its top and foot bowed; c-murmillo and
         e-murmillo, the murmillo's helmet with its fin crest, broad brim and grille; p-retiarius, the net and the
         trident as a banner pattern; tb-podium, the border as the marble wall of the arena with the net's posts on it
     IV  Marble, the Arena: te-sand, raked sand over the land, a trapdoor here and there; f-arcade, travertine arches
         round the flag; p-arcades, the storeys of arches as a banner pattern; hx-travertine, a map colour; in-ludi,
         "Bread and games" on the last page of the passport
     V   Gold, the Emperor's Games: fp-velarium, the awning seen from the sand as a flag pattern; cd-colosseum, the
         Flavian Amphitheatre card; cn-arcade, the arcades as a banknote engraving; cm-aureus, gold for the coin;
         lp-i-marmor, the emperor's box in white marble and porphyry, as letter paper; t-favourite, "the Crowd's
         Favourite"
     VI  Porphyry, the Victor: pn-colosseum, the Colosseum itself beside the capital on the map; c-vpalm and e-vpalm, the
         palm given to the winner on the sand; a-laurel, Victor's Laurel; hx-porphyry, a map colour; t-victor, "of the
         First Games". With it the Victor's pieces in the Card Studio, the laurel beside the nation's name in Par Pari
         (both the server's, from c1) and the obsidian achievement Victor of the First Games (odd-ppvictor). */
const PPC_CRATES=[
  [1,'parchment','The Tessera',['t-spectator','ps-tessera','lp-i-libellus','a-sand']],
  [2,'vellum','The Procession',['s-ludi','ls-s-laurel','lm-lion','lg-s-ave']],
  [3,'bronze','The Gladiators',['sh-parmula','c-murmillo','e-murmillo','p-retiarius','tb-podium']],
  [4,'marble','The Arena',['te-sand','f-arcade','p-arcades','hx-travertine','in-ludi']],
  [5,'gold','The Emperor’s Games',['fp-velarium','cd-colosseum','cn-arcade','cm-aureus','lp-i-marmor','t-favourite']],
  [6,'porphyry','The Victor',['pn-colosseum','c-vpalm','e-vpalm','a-laurel','hx-porphyry','t-victor']]];
const PPC_ALL=63,PPC_GN={parchment:'Parchment',vellum:'Vellum',bronze:'Bronze',marble:'Marble',gold:'Gold',porphyry:'Porphyry'};
const PPC_IDS=PPC_CRATES.flatMap(c=>c[3]);
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.ppc)?d.ppc&PPC_ALL:0;if(v)n.ppc=v;else delete n.ppc;});
const ppcBits=n=>n&&Number.isInteger(n.ppc)?n.ppc&PPC_ALL:0;
const ppcIds=b=>PPC_CRATES.filter(c=>(b>>(c[0]-1))&1).flatMap(c=>c[3]);
const ppcOf=id=>PPC_CRATES.find(c=>c[3].includes(id))||null;
Object.assign(UNLOCKS,{
  't-spectator':{k:'title',n:'the Spectator',src:'ppcrate'},'ps-tessera':{k:'ppshape',n:'Tessera',src:'ppcrate'},'lp-i-libellus':{k:'paper',n:'Notice of the Games',src:'ppcrate'},'a-sand':{k:'accent',n:'Arena Sand',src:'ppcrate'},
  's-ludi':{k:'stamp',n:'Let the Games Begin',src:'ppcrate'},'ls-s-laurel':{k:'seal',n:'Laurel Seal',src:'ppcrate'},'lm-lion':{k:'postmark',n:'Venatio Post',src:'ppcrate'},'lg-s-ave':{k:'sign',n:'Ave sign-off',src:'ppcrate'},
  'sh-parmula':{k:'shield',n:'Parmula shield',src:'ppcrate'},'c-murmillo':{k:'charge',n:'Murmillo Helmet',src:'ppcrate'},'e-murmillo':{k:'emblem',n:'Murmillo Helmet',src:'ppcrate'},'p-retiarius':{k:'pattern',n:'Retiarius Net',src:'ppcrate'},'tb-podium':{k:'boundary',n:'Podium Wall',src:'ppcrate'},
  'te-sand':{k:'territory',n:'Raked Sand',src:'ppcrate'},'f-arcade':{k:'frame',n:'Travertine Arcade',src:'ppcrate'},'p-arcades':{k:'pattern',n:'Arcades',src:'ppcrate'},'hx-travertine':{k:'mapcol',n:'Travertine',src:'ppcrate'},'in-ludi':{k:'inscription',n:'Bread and Games inscription',src:'ppcrate'},
  'fp-velarium':{k:'fpat',n:'Velarium',src:'ppcrate'},'cd-colosseum':{k:'card',n:'Flavian Amphitheatre',src:'ppcrate'},'cn-arcade':{k:'cunote',n:'Colosseum Arcades',src:'ppcrate'},'cm-aureus':{k:'cumetal',n:'Aureus gold',src:'ppcrate'},'lp-i-marmor':{k:'paper',n:'Emperor’s Box',src:'ppcrate'},'t-favourite':{k:'title',n:'the Crowd’s Favourite',src:'ppcrate'},
  'pn-colosseum':{k:'pin',n:'the Colosseum',src:'ppcrate'},'c-vpalm':{k:'charge',n:'Palm of Victory',src:'ppcrate'},'e-vpalm':{k:'emblem',n:'Palm of Victory',src:'ppcrate'},'a-laurel':{k:'accent',n:'Victor’s Laurel',src:'ppcrate'},'hx-porphyry':{k:'mapcol',n:'Imperial Porphyry',src:'ppcrate'},'t-victor':{k:'title',n:'of the First Games',src:'ppcrate'}});
/* the finery Customise has no other row for: worn from Finery's own rows (0670, shopFineryHTML) */
FINERY_MORE.push('te-sand','tb-podium','cd-colosseum','in-ludi');
UNLOCK_SOURCES.push({earned:n=>ppcIds(ppcBits(n)),
  how:id=>{const c=ppcOf(id);return c?`From ${c[2]} crate of Par Pari’s Season I, for reaching ${PPC_GN[c[1]]} in it.`.replace('From The ','From the '):null;}});
achDef('odd','odd-ppvictor','o','Victor of the First Games','Reach Porphyry in Season I of Par Pari, and open the Victor’s crate.',1,x=>achYes((ppcBits(x.n)&32)===32),
  {fm:'bool',sec:'The first games are held only once. The honours office keeps a laurel for whoever is left standing on the sand.'});
const PPC_Q=v=>(Math.round(v*10)/10).toString();
const PPC_INK='#9c3b1b',PPC_STONE='#e9dfc8',PPC_SHADE='#6b5233';

/* ── the Parmula: the thraex's small shield, its top and foot bowed, a bronze rim and four rivets ── */
const PPC_PARM='M7,16Q50,2 93,16V104Q50,118 7,104Z';
const PPC_PARM_RIM='<g fill="none" stroke="#b5873f" stroke-opacity=".9"><path d="M12.5,19.6Q50,7.4 87.5,19.6V100.4Q50,112.6 12.5,100.4Z" stroke-width="3.6"/><path d="M16.6,22.6Q50,11.6 83.4,22.6V97.4Q50,108.4 16.6,97.4Z" stroke-width=".9" stroke-opacity=".55"/></g>'
  +'<g fill="#b5873f" fill-opacity=".95"><circle cx="13" cy="20" r="2.1"/><circle cx="87" cy="20" r="2.1"/><circle cx="13" cy="100" r="2.1"/><circle cx="87" cy="100" r="2.1"/></g><path d="M20,24Q40,16 58,15" fill="none" stroke="#fff" stroke-width="2.2" stroke-opacity=".28" stroke-linecap="round"/>';
CZ_SHIELDS.parmula='Parmula';CZ_SH_SHOP.parmula='sh-parmula';
czShieldPath=(f=>function(s){return s==='parmula'?PPC_PARM:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);if(!a||a.s!=='parmula')return h;return h.replace(/(<path d="[^"]*" class="cz-ol"[^>]*\/>)/,m=>m+PPC_PARM_RIM);})(czArmsSVG);

/* ── the Murmillo's helmet, side on and facing the hoist: the fin crest, the dome, the broad brim, the grille over
   the face (its holes cut through, so the field shows) and the neck guard; and the Palm of Victory, a frond on a curved
   stem, its leaflets narrowing to the tip. Charges for the arms and, through czEmblemSVG, emblems for the flag ── */
const PPC_MUR=(()=>{
  let holes='';for(let y=68;y<=90;y+=5.6)for(let x=24;x<=45;x+=5.4){if(y>86&&(x<26||x>42))continue;holes+=czCirc(x,y,1.6);}
  return {crest:'M41,29C40,14 52,4 70,5C80,5.6 87,10 89,17C81,14 73,16 69,23C67,26 64,28 61,29Z',dome:'M29,53C29,35 40,25 56,25C72,25 83,35 83,53Z',
    brim:'M11,58.6C11,54.6 19,52.6 27,53H85C92,52.6 97,54.6 97,58.6C97,61.8 92,63 86,63H23C16,63 11,61.8 11,58.6Z',
    visor:'M18,63H51V85C51,93 45,98 37,98H29C22,98 18,93 18,86Z'+holes,neck:'M63,63H89C90,73 87,83 79,89L65,87Z'};})();
const PPC_PALM=(()=>{
  const P=t=>[(1-t)*(1-t)*44+2*(1-t)*t*38+t*t*63,(1-t)*(1-t)*98+2*(1-t)*t*50+t*t*5],D=t=>{const a=P(t+.001),b=P(t);const l=Math.hypot(a[0]-b[0],a[1]-b[1]);return [(a[0]-b[0])/l,(a[1]-b[1])/l];};
  let d='',rib='';
  for(let i=0;i<12;i++){const t=.14+i*.072,[x,y]=P(t),[ux,uy]=D(t),L=30*(1-t)+9,w=3.1*(1-t*.4);
    for(const sg of [1,-1]){const an=sg*(.95-t*.45),cx=Math.cos(an),sx=Math.sin(an),vx=ux*cx-uy*sx,vy=ux*sx+uy*cx,px=-vy,py=vx;
      const tx=x+vx*L,ty=y+vy*L,mx=x+vx*L*.5,my=y+vy*L*.5;
      d+=`M${PPC_Q(x)},${PPC_Q(y)}Q${PPC_Q(mx+px*w)},${PPC_Q(my+py*w)} ${PPC_Q(tx)},${PPC_Q(ty)}Q${PPC_Q(mx-px*w)},${PPC_Q(my-py*w)} ${PPC_Q(x)},${PPC_Q(y)}Z`;
      rib+=`M${PPC_Q(x)},${PPC_Q(y)}L${PPC_Q(x+vx*L*.86)},${PPC_Q(y+vy*L*.86)}`;}}
  return {leaves:d,stem:'M42.6,99C39.6,74 39.6,40 62.4,4.6L64.2,5.6C42.4,40 42.6,74 45.4,99Z',rib};})();
czCharge=(f=>function(k,c,d,flat){
  if(k!=='murmillo'&&k!=='vpalm')return f.apply(this,arguments);
  if(k==='vpalm')return czSil([[PPC_PALM.leaves+PPC_PALM.stem,0]],c,d,flat)+`<path d="${PPC_PALM.rib}" fill="none" stroke="${d}" stroke-width=".7" stroke-linecap="round" stroke-opacity=".75"/>`;
  const M=PPC_MUR;
  return czSil([[M.crest,0],[M.neck,0],[M.dome,0],[M.brim,0],[M.visor,0,'fill-rule="evenodd"']],c,d,flat)
    +`<path d="M45,26C49,18 57,12 67,11M52,25C55,19 61,15 69,14" fill="none" stroke="${d}" stroke-width="1" stroke-linecap="round" stroke-opacity=".8"/>`
    +`<path d="M14,58.4H94M33,46H80" fill="none" stroke="${d}" stroke-width="1.1" stroke-linecap="round" stroke-opacity=".7"/><circle cx="60" cy="39" r="2" fill="${d}" fill-opacity=".7"/>`;
})(czCharge);
CZ_CHB.murmillo='a murmillo’s helmet';CZ_CHB.vpalm='a palm of victory';
for(const [e,n] of [['e-murmillo','Murmillo Helmet'],['e-vpalm','Palm of Victory']]){EMBLEMS[e]=n;if(!CZ_EMBS.includes(e))CZ_EMBS.push(e);FG_EU.add(e);}
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-murmillo'&&e!=='e-vpalm')return f.apply(this,arguments);
  const s=r/(e==='e-vpalm'?52:50);
  return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-(e==='e-vpalm'?52:56)*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge(e.slice(2),col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);

/* ── the Velarium, a flag pattern: the awning over the stands seen from the sand, its canvas in bands round the open sky
   in the middle, the ropes running out to the masts, in the flag's own colours (the emblem sits in the sky) ── */
FG_PAT.velarium=(a,b,c,d,R)=>{const c2=c||b;let w='',rp='';
  for(let i=0;i<36;i+=2){const t0=i/36*2*Math.PI,t1=(i+1)/36*2*Math.PI;w+=`M150,100L${PPC_Q(150+420*Math.cos(t0))},${PPC_Q(100+420*Math.sin(t0))}L${PPC_Q(150+420*Math.cos(t1))},${PPC_Q(100+420*Math.sin(t1))}Z`;}
  for(let i=0;i<18;i++){const t=(i+.5)/18*2*Math.PI;rp+=`M${PPC_Q(150+58*Math.cos(t))},${PPC_Q(100+39*Math.sin(t))}L${PPC_Q(150+420*Math.cos(t))},${PPC_Q(100+420*Math.sin(t))}`;}
  return [R(0,0,300,200,a)+`<path d="${w}" fill="${b}"/><path d="${rp}" stroke="${c2}" stroke-width="1.3" stroke-opacity=".55"/>`
    +`<ellipse cx="150" cy="100" rx="58" ry="39" fill="${c2}" stroke="${b}" stroke-width="3.4"/><ellipse cx="150" cy="100" rx="51" ry="32.4" fill="none" stroke="${a}" stroke-width="1.3" stroke-dasharray="2.6 3.4" stroke-opacity=".8"/>`,150,100,.26];};
PATTERNS.velarium=['Velarium',3];FG_PU.velarium='fp-velarium';FG_PFB.velarium='bi-h';FG_UNDER.velarium=0;

/* ── the Travertine Arcade, a frame round the flag: the stone of the Colosseum's outer wall, a row of arches along the
   head and the foot, pilasters down the sides, a rule inside and out ── */
CZ_FR['f-arcade']=[22,22,256];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-arcade')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(1);let ar='',pl='';
  for(let x=5.2;x<292;x+=18.2){ar+=`M${q(x)},19V11.2a4.4,4.4 0 0 1 8.8,0V19Z`;ar+=`M${q(x)},${q(H-3)}V${q(H-10.8)}a4.4,4.4 0 0 1 8.8,0V${q(H-3)}Z`;}
  for(let y=30;y<H-28;y+=16)pl+=`M3.5,${q(y)}H18.5M281.5,${q(y)}H296.5`;
  return [`<rect width="300" height="${q(H)}" fill="${PPC_STONE}"/><path d="${ar}" fill="${PPC_SHADE}" fill-opacity=".8"/><path d="M0,21.4H300M0,${q(H-21.4)}H300M0,4.6H300M0,${q(H-4.6)}H300" stroke="#b9a37a" stroke-width="1.4"/>`
    +`<path d="${pl}" stroke="#b9a37a" stroke-width="1"/><rect x="1" y="1" width="298" height="${q(H-2)}" fill="none" stroke="#8a7350" stroke-width="1.4"/><rect x="21" y="21" width="258" height="${q(H-42)}" fill="none" stroke="#8a7350" stroke-width="1.2"/>`,''];
})(czFrameArt);

/* ── the Retiarius Net and the Arcades, two banner patterns: the net knotted in diamonds with the trident over it, and
   the storeys of arches, cornice over cornice ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-retiarius'&&p!=='p-arcades')return f.apply(this,arguments);
  const id='czp'+(++czSeq),head=`<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">`;
  if(p==='p-arcades')return head+`<defs><pattern id="${id}" width="84" height="108" patternUnits="userSpaceOnUse"><path d="M12,102V48a30,30 0 0 1 60,0V102" fill="none" stroke="currentColor" stroke-width="4.4"/>`
    +`<path d="M0,104.6H84M0,18H84M0,12.4H84" stroke="currentColor" stroke-width="2.6"/><path d="M38,20.6H46L45,25H39Z" fill="currentColor"/><path d="M5,24V100M79,24V100" stroke="currentColor" stroke-width="1.6" stroke-opacity=".6"/></pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
  const k=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.6" fill="currentColor"/>`;
  const tri='<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M880,312V96" stroke-width="10"/><path d="M840,58V96Q840,118 880,118Q920,118 920,96V58" stroke-width="9"/><path d="M880,118V38" stroke-width="9"/></g>'
    +'<g fill="currentColor"><path d="M880,18L892,44H868Z"/><path d="M840,38L851,62H829Z"/><path d="M920,38L931,62H909Z"/><path d="M866,236H894V252H866Z"/></g>';
  return head+`<defs><pattern id="${id}" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M0,0Q34,26 60,60M60,0Q26,34 0,60" fill="none" stroke="currentColor" stroke-width="2.2" stroke-opacity=".7"/>${k(0,0)+k(60,0)+k(0,60)+k(60,60)+k(30,30)}</pattern></defs>`
    +`<rect width="1000" height="320" fill="url(#${id})"/>${tri}</svg>`;
})(czPatSVG);

/* ── the Colosseum beside the capital: the drum of the outer wall, its three storeys of arches and the attic, broken
   down on one side as it stands today, the far side of the bowl showing over it, and a porphyry pennant for the Victor.
   In the Customise box as SVG (the marker's box, its foot at y 46), on the map from the same paths ── */
const PPC_COL=(()=>{const out=[['M41,46.4Q60,50.4 79,46.4L78.6,44.6Q60,48.4 41.4,44.6Z','#a8916a'],
  ['M41.6,29.4Q41.6,21.4 60,21.4Q78.4,21.4 78.4,29.4Q60,33 41.6,29.4Z','#cdb68a'],
  ['M41.6,29.4Q60,33 70,31.6V33.4L74,33V35L78.4,34.2V44.4Q60,48.4 41.6,44.4Z','#e6d6b2']];
  for(const [y0,y1,n,x0,x1] of [[34.4,37.6,8,43,77.4],[38.6,41.8,8,43,77.4],[30.8,33.2,5,43,67.4]]){const w=(x1-x0)/n;
    for(let i=0;i<n;i++){const x=x0+i*w+w*.24,aw=w*.52;out.push([`M${PPC_Q(x)},${PPC_Q(y1)}V${PPC_Q(y0+aw/2)}A${PPC_Q(aw/2)},${PPC_Q(aw/2)} 0 0 1 ${PPC_Q(x+aw)},${PPC_Q(y0+aw/2)}V${PPC_Q(y1)}Z`,'#7a6242']);}}
  return out;})();
SHOP_PIN['pn-colosseum']=PPC_COL.map(([d,c],i)=>`<path d="${d}" fill="${c}"${i<3?' stroke="currentColor" stroke-width=".8" stroke-linejoin="round"':''}/>`).join('')
  +'<path d="M41.6,33.6Q60,37.4 70,36M41.6,38.2Q60,42 78.4,38.6" fill="none" stroke="#a8916a" stroke-width=".55"/><path d="M52,24.4V15.6" stroke="currentColor" stroke-width=".8"/><path d="M52.4,15.6L58.4,17.4L52.4,19.2Z" fill="#6e1f45"/>';
let PPC_COLP=null;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-colosseum')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+22*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    if(!PPC_COLP)PPC_COLP={parts:PPC_COL.map(([d,c])=>[new Path2D(d),c]),flag:new Path2D('M52.4,15.6L58.4,17.4L52.4,19.2Z')};
    const k=0.52*u;g.save();g.translate(bx-41*k,by-48*k);g.scale(k,k);g.lineJoin='round';
    g.strokeStyle=M.col.sheet;g.lineWidth=3.6;for(const [p] of PPC_COLP.parts.slice(0,3))g.stroke(p);
    for(const [p,c] of PPC_COLP.parts){g.fillStyle=c;g.fill(p);}
    g.strokeStyle=M.col.ink;g.lineWidth=.9;for(const [p] of PPC_COLP.parts.slice(0,3))g.stroke(p);
    g.beginPath();g.moveTo(52,24.4);g.lineTo(52,15.6);g.lineWidth=.8;g.stroke();g.fillStyle='#6e1f45';g.fill(PPC_COLP.flag);g.restore();});
}});

/* ── Let the Games Begin, the stamp on every decree: an oval like the arena, in the red of the painted notices ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-ludi')return f.apply(this,arguments);
  return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-3 88 48)"><g fill="none" stroke="${PPC_INK}"><ellipse cx="88" cy="48" rx="83" ry="43" stroke-width="3"/><ellipse cx="88" cy="48" rx="76.6" ry="36.6" stroke-width="1.1"/>`
    +`<path d="M36,59.6H60M116,59.6H140" stroke-width="1.2"/><path d="M36,62.4H60M116,62.4H140" stroke-width=".6"/></g><g fill="${PPC_INK}" text-anchor="middle"><text x="88" y="28.4" font-family="'IBM Plex Mono',monospace" font-weight="600" font-size="6" letter-spacing="1.2">BY ORDER OF THE EDITOR</text>`
    +`<text x="88" y="47" class="cz-st-big" font-size="13.4" letter-spacing="1.2">LET THE GAMES</text><text x="88" y="64" class="cz-st-big" font-size="13.4" letter-spacing="2.6">BEGIN</text>`
    +`<text x="88" y="78.4" font-family="'IBM Plex Mono',monospace" font-size="5.8" letter-spacing="1.4">PANEM ET CIRCENSES</text></g></g></svg>`;
})(czStampArt);

/* ── the Flavian Amphitheatre card: travertine, with the Colosseum's wall along its foot (--prc-colosseum): eight bays
   that repeat across the card, the attic's windows over three storeys of arches, pale enough to read the card over ── */
{const sv=(()=>{let ar='',at='';
  for(const [y0,h] of [[22,20],[46,22],[72,22]])for(let x=0;x<216;x+=27)ar+=`M${x+6},${y0+h}V${y0+9}a7.5,7.5 0 0 1 15,0V${y0+h}Z`;
  for(let x=0;x<216;x+=27)at+=`M${x+11},7h5v7h-5z`;
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 216 96'>`
    +`<path d='M0,0H216V96H0Z' fill='#cdb68a' fill-opacity='.5'/><path d='M0,1H216M0,20H216M0,44H216M0,70H216' stroke='#8a7350' stroke-opacity='.75' stroke-width='2' fill='none'/>`
    +`<path d='${ar}' fill='#5b4630' fill-opacity='.4'/><path d='${at}' fill='#5b4630' fill-opacity='.34'/><path d='M0,94H216V96H0Z' fill='#8a7350'/></svg>`;})();
  try{const el=document.createElement('style');el.id='prc-colosseum';el.textContent=`:root{--prc-colosseum:url("data:image/svg+xml,${encodeURIComponent(sv)}")}`;document.head.appendChild(el);}catch(e){}}

/* ── Raked Sand, the land on the map: the arena's sand over every hex, raked in arcs, with a trapdoor of the
   hypogeum here and there when the map is close ── */
CTG_TE.push('te-sand');MLK_TE.push('te-sand'); /* and among the map's own finishes, for a nation that holds it */
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-sand')return f.apply(this,arguments);
  const R=HEX_R;g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  g.globalAlpha=0.34;g.fillStyle='#e3c27e';g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.fill();
  if(M.draft||M.s*HEX_W<7){g.globalAlpha=1;return;}
  g.lineCap='round';g.beginPath();
  for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];for(const k of [-.4,0,.4]){g.moveTo(x-.62*R,y+k*R);g.quadraticCurveTo(x,y+k*R-.2*R,x+.62*R,y+k*R);}}
  g.globalAlpha=.42;g.strokeStyle='#a8834a';g.lineWidth=Math.max(R*.05,.8/M.s);g.stroke();
  if(M.s*HEX_W>=11){g.beginPath();const z=R*.26;for(const i of cells){if(((i*2654435761)>>>0)%7)continue;const x=MAP.cx[i]+R*.18,y=MAP.cy[i]-R*.18;g.rect(x-z/2,y-z/2,z,z);g.moveTo(x-z/2,y);g.lineTo(x+z/2,y);}
    g.globalAlpha=.7;g.strokeStyle='#5b4630';g.lineWidth=Math.max(R*.04,.7/M.s);g.stroke();}
  g.globalAlpha=1;
})(ctgFinish);
/* ── the Podium Wall, the border on the map: the marble face of the arena's wall, its coping in the nation's colour and
   the posts of the net along the top ── */
CTG_TB.push('tb-podium');
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-podium')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R;
  g.lineJoin='round';g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.lineCap='butt';
  g.strokeStyle=M.col.sheet;g.globalAlpha=.85;g.lineWidth=Math.max(R*.5,(mine?6.4:5.4)/s);g.stroke();g.globalAlpha=1;
  g.strokeStyle='#efe6d2';g.lineWidth=Math.max(R*.36,(mine?4.6:4)/s);g.stroke();
  g.strokeStyle=ctgMix(col,ctgDark(M.col.sheet)?0.4:-0.35);g.lineWidth=Math.max(R*.1,(mine?1.4:1.1)/s);g.stroke();
  g.setLineDash([Math.max(R*.05,.8/s),Math.max(R*.26,3.6/s)]);g.strokeStyle='#5b4a3a';g.lineWidth=Math.max(R*.44,(mine?5.4:4.6)/s);g.stroke();g.setLineDash([]);
})(ctgBorder);
/* ── two colours for the territory on the world map ── */
CTG_MC['#D9C9A3']=['hx-travertine','Travertine'];CTG_MC['#6E1F45']=['hx-porphyry','Imperial Porphyry'];

/* ── two letter papers: the Notice of the Games, whitewashed plaster with the red painted border of a notice on a
   wall; and the Emperor's Box, white marble veined in grey under a band of porphyry ── */
function ppcLibURI(){const r=rng(hash('libellus'));let sp='';
  for(let i=0;i<110;i++)sp+=`<circle cx='${PPC_Q(r()*400)}' cy='${PPC_Q(r()*200)}' r='${PPC_Q(.5+r()*1.2)}' fill='#8a7a5a' fill-opacity='${PPC_Q(.06+r()*.12)}'/>`;
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200' preserveAspectRatio='none'>${sp}<path d='M8,8H392V192H8Z' fill='none' stroke='#b33a22' stroke-width='2.4' stroke-opacity='.5'/><path d='M8,8L-4,20L8,32M392,8L404,20L392,32' fill='none' stroke='#b33a22' stroke-width='2' stroke-opacity='.45'/></svg>`);}
function ppcMarURI(){const r=rng(hash('marmor'));let d='';
  for(let i=0;i<9;i++){let x=r()*400,y=r()*200;d+=`M${PPC_Q(x)},${PPC_Q(y)}`;for(let j=0;j<5;j++){x+=20+r()*40;y+=-14+r()*28;d+=`q${PPC_Q(-8+r()*16)},${PPC_Q(-8+r()*16)} ${PPC_Q(20+r()*30)},${PPC_Q(-10+r()*20)}`;}}
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200' preserveAspectRatio='none'><path d='${d}' fill='none' stroke='#8c8f96' stroke-width='.9' stroke-opacity='.35'/></svg>`);}
LP_X['lp-i-libellus']={n:'Notice of the Games',bg:'#f4efe3',ink:'#2a1d12',bd:'#b33a22',acc:'#b33a22',g:'M',ff:'Georgia,serif',
  pat:`url("${ppcLibURI()}"),linear-gradient(180deg,rgba(179,58,34,.06),transparent 30%)`,ps:'100% 100%,auto',pr:'no-repeat,no-repeat'};
LP_X['lp-i-marmor']={n:'Emperor’s Box',bg:'#f6f4ef',ink:'#2b2420',bd:'#6e1f45',acc:'#6e1f45',g:'P',ff:'Georgia,serif',
  pat:`linear-gradient(180deg,#6e1f45 0,#6e1f45 7px,#c9a227 7px,#c9a227 9px,transparent 9px),url("${ppcMarURI()}")`,ps:'auto,100% 100%',pr:'no-repeat,no-repeat'};
{let css='';for(const id of ['lp-i-libellus','lp-i-marmor']){const v=LP_X[id];css+=`.${id}{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff}}`;}
  try{const el=document.createElement('style');el.id='lp-papers-ppc';el.textContent=css;document.head.appendChild(el);}catch(e){}}
/* ── the Laurel Seal: gold wax with a victor's wreath pressed into it ── */
const PPC_WREATH=(()=>{let d='';for(let i=0;i<7;i++){const th=(112+i*21)*Math.PI/180,x=12+7.4*Math.cos(th),y=12.6+7.4*Math.sin(th),a=112+i*21+68;
  d+=`<ellipse cx="${PPC_Q(x)}" cy="${PPC_Q(y)}" rx="2" ry=".9" transform="rotate(${PPC_Q(a)} ${PPC_Q(x)} ${PPC_Q(y)})"/><ellipse cx="${PPC_Q(24-x)}" cy="${PPC_Q(y)}" rx="2" ry=".9" transform="rotate(${PPC_Q(-a)} ${PPC_Q(24-x)} ${PPC_Q(y)})"/>`;}return d;})();
dmWaxN=(f=>function(n,ls){if(ls!=='ls-s-laurel'||!n)return f.apply(this,arguments);
  return `<span class="dm-wax ls-s-laurel" aria-hidden="true"><svg viewBox="0 0 24 24"><g fill="#fff4cf" fill-opacity=".9">${PPC_WREATH}</g></svg></span>`;})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-s-laurel']='#B8901F';
/* ── the Venatio postage: a lion of the morning hunts, on the sand ── */
const PPC_LION=`<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="${PPC_INK}"/><rect x="3" y="3" width="54" height="34" fill="#e3c27e"/><path d="M3,31H57V37H3Z" fill="#c9a25a"/>`
  +'<g fill="#2a1a0c"><path d="M17,12.4L19.4,10.6L21.6,12.2L24,11.8L24.6,14.4L26.6,16L25.4,18.4L26,21L23.6,22.2L22.6,24.6L20,24.2L17.6,25.6L15.8,23.8L13.2,23.4L13,20.8L11,19L12.4,16.6L12,14L14.6,13.2Z"/>'
  +'<path d="M22,16.6H42C46,16.6 48.4,18.6 48.6,21.6V26.4C48.6,28.4 47.2,29.6 45.4,29.6H23Z"/><path d="M23,28H26.4V33.6H23ZM28,28H31.4V33.6H28ZM40,28H43.4V33.6H40ZM44.6,28H48V33.6H44.6Z"/><circle cx="54.6" cy="12" r="1.7"/></g>'
  +'<path d="M48.2,20.4C52.4,19.6 53.4,15.6 54.6,12.4" fill="none" stroke="#2a1a0c" stroke-width="1.3" stroke-linecap="round"/><circle cx="16.6" cy="17.4" r=".9" fill="#e3c27e"/></svg>';
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-lion')return f.apply(this,arguments);
  return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-lion').replace(/<span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span>/,()=>`<span class="dm-pm-in">${PPC_LION}<small>VENATIO</small></span>`);})(dmStampN);
/* ── the Ave sign-off: the salute of the arena, turned to the business of the letter ── */
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-s-ave')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc"><span class="dm-sig-c">Ave! Those about to govern salute you.</span>${who}</span>`;})(dmSignN);
/* ── Colosseum Arcades, a banknote engraving: the arches of the outer wall, storey over storey, in fine line ── */
CU_PATS.arcade='Colosseum Arcades';CU_LOCK.pat.arcade='cn-arcade';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='arcade')return f.apply(this,arguments);
  return `<pattern id="${id}" width="24" height="26" patternUnits="userSpaceOnUse"><path d="M0 1h24M0 24.6h24" stroke="${ink}" stroke-width=".5" stroke-opacity=".8"/><path d="M2.6 24.6V11.6a4.5 4.5 0 0 1 9 0V24.6M14.6 24.6V11.6a4.5 4.5 0 0 1 9 0V24.6" fill="none" stroke="${ink}" stroke-width=".6"/><path d="M0 4.4h24" stroke="${ink}" stroke-width=".35" stroke-opacity=".7"/></pattern>`;
})(cuPattern);
/* ── Aureus gold, for the coin ── */
CU_METALS.aureus=['Aureus gold','#D9A62E','#7A5410'];CU_LOCK.met.aureus='cm-aureus';
/* ── the two accents (CSS), kept on this device like every colour: read again now that they are known ── */
try{const a=JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc;if(a==='a-sand'||a==='a-laurel')CZ.disp.acc=a;}catch(e){}
/* ── Bread and Games, the passport's inscription: on the last page, in travertine under a row of arches ── */
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-ludi')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],br=dark?'#e0b877':PPC_INK,lt=dark?'#b59a6a':'#b9a37a',txt=dark?'#e6dad0':'#4d4038';
  let ar='';for(let i=0;i<9;i++){const x=104+i*10.6;ar+=`M${PPC_Q(x)},166V160.4a3.1,3.1 0 0 1 6.2,0V166Z`;}
  const box=`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".94" stroke="${br}" stroke-width="1.6"/><rect x="26.5" y="132.5" width="247" height="57" fill="none" stroke="${lt}" stroke-width=".6" stroke-dasharray="1 1.5"/>
<text x="150" y="151" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="7.8" letter-spacing="1.4" fill="${br}">BREAD AND GAMES</text><path d="${ar}" fill="${lt}"/><path d="M100,167H200" stroke="${lt}" stroke-width=".7"/>
<text x="150" y="182" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-style="italic" font-size="11" fill="${txt}">The bearer has a seat at every game of ${esc(String(n&&n.name||'the nation').slice(0,22))}.</text></g>`;
  return h.replace(/(<svg x="168" y="300")/,()=>box+'<svg x="168" y="300"');
})(ppObsSVG);

/* ── each piece as the crate shows it when it opens (the Par Pari page asks through LZ_API.parpari's ppc), with a
   line saying what it is and where it goes ── */
const PPC_TXT={'t-spectator':'an epithet after your nation’s name','ps-tessera':'the entry stamp your visitors get in their passports, as the bone token shown at the gate',
  'lp-i-libellus':'letter paper whitewashed and painted like the notice of the games','a-sand':'an accent colour for the whole game',
  's-ludi':'stamped on every edict you sign','ls-s-laurel':'gold wax for your letters, pressed with a wreath','lm-lion':'postage for your letters: a lion of the morning hunts','lg-s-ave':'the salute of the arena under your letters',
  'sh-parmula':'the thraex’s small shield, for your arms','c-murmillo':'a charge for your arms: the fin crest, the brim and the grille','e-murmillo':'the same helmet as a flag emblem','p-retiarius':'a banner pattern: the net, with the trident over it','tb-podium':'your border as the marble wall of the arena',
  'te-sand':'raked sand over all your land on the map','f-arcade':'travertine arches round your flag','p-arcades':'a banner pattern of the Colosseum’s storeys','hx-travertine':'your territory in travertine on the world map','in-ludi':'“Bread and games” on the last page of your passport',
  'fp-velarium':'a flag pattern: the awning seen from the sand, the sky open in the middle','cd-colosseum':'a nation card in travertine, the Colosseum along its foot','cn-arcade':'a banknote engraving of the arcades','cm-aureus':'gold for your coin, as the emperors struck it','lp-i-marmor':'letter paper in white marble under a band of porphyry','t-favourite':'an epithet after your nation’s name',
  'pn-colosseum':'the Colosseum itself, beside your capital on the map, a porphyry pennant over it','c-vpalm':'the palm given to the winner, as a charge for your arms','e-vpalm':'the same palm as a flag emblem','a-laurel':'an accent colour for the whole game','hx-porphyry':'your territory in imperial porphyry on the world map','t-victor':'an epithet after your nation’s name'};
function ppcFig(id,n){
  const u=UNLOCKS[id];if(!u||!n)return '';const k=u.k;
  try{
    if(k==='title')return `<span class="prc-ep">${esc(n.name)} <b>${esc(u.n)}</b></span>`;
    if(k==='ppshape')return `<svg class="prc-ps" viewBox="0 0 122 66" aria-hidden="true">${ppStampBody({sh:id,bd:'pb-single',ink:'pi-red',ic:'',t1:n.name,t2:'ADMITTED',nm:n.name},Date.now(),'ppcps'+(++czSeq),false)}</svg>`;
    if(k==='paper')return `<span class="prc-paper ${id}" aria-hidden="true"><i></i><i></i><i></i></span>`;
    if(k==='accent')return `<span class="cz-asw" data-a="${id.slice(2)}"></span>`;
    if(k==='stamp')return `<span class="prc-stamp">${czStampArt(id,n)}</span>`;
    if(k==='seal')return `<span class="prc-seal">${dmWaxN(n,id)}</span>`;
    if(k==='postmark')return `<span class="prc-post">${dmStampN(n,id,Date.now())}</span>`;
    if(k==='sign')return `<span class="prc-sign">${dmSignN(n,id)}</span>`;
    const a=Object.assign({s:'heater',d:'plain',t:['gules','argent'],c:'',ct:'argent',m:0,on:1},cz(n).a||{});
    if(k==='shield')return czArmsSVG({...a,s:'parmula'});
    if(k==='charge')return czArmsSVG({...a,c:id,t:['sable','or'],d:'plain',ct:'or'});
    if(k==='emblem')return `<span class="prc-flag">${flagSVG(Object.assign({},n.flag||{},{e:id}),'')}</span>`;
    if(k==='fpat')return `<span class="prc-flag">${flagSVG(Object.assign({},n.flag||{},{p:'velarium'}),'')}</span>`;
    if(k==='frame')return `<span class="prc-flag">${czFramed(id,flagSVG(n.flag||{},''))}</span>`;
    if(k==='pattern')return `<span class="cz-pt prc-pt">${czPatSVG(id,hash(n.name||'')%9973,1)}</span>`;
    if(k==='pin')return `<svg class="prc-pin" viewBox="38 6 44 44" aria-hidden="true">${SHOP_PIN[id]}</svg>`;
    if(k==='territory'||k==='boundary')return `<span class="prc-land">${ctgLandSVG(n,k==='territory'?{big:1,te:id}:{big:1,tb:id})}</span>`;
    if(k==='mapcol'){const hx=Object.keys(CTG_MC).find(h=>CTG_MC[h][0]===id);return `<span class="hexchip prc-mc" style="--hx:${hx}"></span>`;}
    if(k==='inscription')return '<span class="prc-ins"><b>BREAD AND GAMES</b><i>The bearer has a seat at every game.</i></span>';
    if(k==='card')return `<span class="prc-card">${shopCardMini(n,id)}</span>`;
    if(k==='cunote')return cuNoteSVG(n,shopCbCur(n,{pat:'arcade'},{}),{cls:'prc-note',label:'A banknote in the Colosseum Arcades engraving'});
    if(k==='cumetal')return cuCoinSVG(n,shopCbCur(n,{},{met:'aureus'}),{label:'A coin in aureus gold'});
  }catch(e){}
  return '';
}
/* a crate opened: its bit kept in the record (the save holds it to the ladder record's c1) */
function ppcOpen(g){const n=S.nation;if(!n||!(g>=1&&g<=6))return false;const b=ppcBits(n),k=1<<(g-1);if(b&k)return true;const m=clone(n);m.ppc=b|k;commit(m);return true;}
/* what the Par Pari page is lent for the crates (2026-12-20-par-pari.js puts it in the page's lend as ppc) */
function ppcLend(){return {crates:PPC_CRATES,gn:PPC_GN,txt:PPC_TXT,bits:()=>ppcBits(S.nation),open:g=>ppcOpen(g),fig:id=>ppcFig(id,S.nation),
  name:id=>(UNLOCKS[id]||{}).n||id,kind:id=>(UNLOCKS[id]||{}).k||'',ach:()=>Object.assign({},ACH_TIER.o),customise:()=>go('customise')};}
/* the browser check's window into the crates (test/colosseum-e2e.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ppc={PPC_CRATES,PPC_IDS,ppcBits,ppcIds,ppcFig:(id,n)=>ppcFig(id,n),ppcOpen,unlocksOf,unlockHow,ACH_BY_ID,
  arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),stamp:(id,n)=>czStampArt(id,n),land:(n,o)=>ctgLandSVG(n,o),
  wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),czShOk,ctgMcOk,cz:n=>cz(n),czMine:()=>[...czMine()]};}catch(e){}
