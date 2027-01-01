/*@eager: the crates opened (n.ppc) must outlive the first read and save, their pieces must be in cz.u from the first commit, and the cleaners drop a shield, emblem or pattern they do not know*/
/* ───────── Par Pari's Season I crates: thirty-six pieces of the Colosseum (21 December 2026; docs/par-pari.md › The Season I crates) ─────────
   The owner asked (20 December 2026) for a crate full of customisations at every rank-up, for the first season only for
   now, on the theme of the Roman Colosseum, the highest rank unlocking something special and the obsidian achievement.
   Seven crates, one for each group from Parchment to Porphyry, each opened on the Par Pari page (game/lazy/parpari.js)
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
     V   Lapis, the Sea Battle (24 December 2026, with the rank): sh-ram, a round shield behind a warship's bronze ram;
         c-trident and e-trident; p-warships, two galleys at sea as a banner pattern; tb-rollwater, the border as a
         rolling wave; t-admiral. Their drawings are in the lazy page game/lazy/pcart.js, beside the Club's
         (2026-12-30-par-pari-club.js, PCL_FREE)
     VI  Gold, the Emperor's Games: fp-velarium, the awning seen from the sand as a flag pattern; cd-colosseum, the
         Flavian Amphitheatre card; cn-arcade, the arcades as a banknote engraving; cm-aureus, gold for the coin;
         lp-i-marmor, the emperor's box in white marble and porphyry, as letter paper; t-favourite, "the Crowd's
         Favourite"
     VII Porphyry, the Victor: pn-colosseum, the Colosseum itself beside the capital on the map; c-vpalm and e-vpalm, the
         palm given to the winner on the sand; a-laurel, Victor's Laurel; hx-porphyry, a map colour; t-victor, "of the
         First Games". With it the Victor's pieces in the Card Studio, the laurel beside the nation's name in Par Pari
         (both the server's, from c1) and the obsidian achievement Victor of the First Games (odd-ppvictor). */
const PPC_CRATES=[
  [1,'parchment','The Tessera',['t-spectator','ps-tessera','lp-i-libellus','a-sand']],
  [2,'vellum','The Procession',['s-ludi','ls-s-laurel','lm-lion','lg-s-ave']],
  [3,'bronze','The Gladiators',['sh-parmula','c-murmillo','e-murmillo','p-retiarius','tb-podium']],
  [4,'marble','The Arena',['te-sand','f-arcade','p-arcades','hx-travertine','in-ludi']],
  [5,'lapis','The Sea Battle',['sh-ram','c-trident','e-trident','p-warships','tb-rollwater','t-admiral']],
  [6,'gold','The Emperor’s Games',['fp-velarium','cd-colosseum','cn-arcade','cm-aureus','lp-i-marmor','t-favourite']],
  [7,'porphyry','The Victor',['pn-colosseum','c-vpalm','e-vpalm','a-laurel','hx-porphyry','t-victor']]];
const PPC_ALL=PPC_CRATES.reduce((b,c)=>b|1<<(c[0]-1),0),PPC_GN={parchment:'Parchment',vellum:'Vellum',bronze:'Bronze',marble:'Marble',lapis:'Lapis',gold:'Gold',porphyry:'Porphyry'};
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
  'sh-ram':{k:'shield',n:'Bronze Ram shield',src:'ppcrate'},'c-trident':{k:'charge',n:'Trident',src:'ppcrate'},'e-trident':{k:'emblem',n:'Trident',src:'ppcrate'},'p-warships':{k:'pattern',n:'Warships',src:'ppcrate'},'tb-rollwater':{k:'boundary',n:'Rolling Water',src:'ppcrate'},'t-admiral':{k:'title',n:'Admiral of the Arena',src:'ppcrate'},
  'fp-velarium':{k:'fpat',n:'Velarium',src:'ppcrate'},'cd-colosseum':{k:'card',n:'Flavian Amphitheatre',src:'ppcrate'},'cn-arcade':{k:'cunote',n:'Colosseum Arcades',src:'ppcrate'},'cm-aureus':{k:'cumetal',n:'Aureus gold',src:'ppcrate'},'lp-i-marmor':{k:'paper',n:'Emperor’s Box',src:'ppcrate'},'t-favourite':{k:'title',n:'the Crowd’s Favourite',src:'ppcrate'},
  'pn-colosseum':{k:'pin',n:'the Colosseum',src:'ppcrate'},'c-vpalm':{k:'charge',n:'Palm of Victory',src:'ppcrate'},'e-vpalm':{k:'emblem',n:'Palm of Victory',src:'ppcrate'},'a-laurel':{k:'accent',n:'Victor’s Laurel',src:'ppcrate'},'hx-porphyry':{k:'mapcol',n:'Imperial Porphyry',src:'ppcrate'},'t-victor':{k:'title',n:'of the First Games',src:'ppcrate'}});
/* the finery Customise has no other row for: worn from Finery's own rows (0670, shopFineryHTML) */
FINERY_MORE.push('te-sand','tb-podium','tb-rollwater','cd-colosseum','in-ludi');
UNLOCK_SOURCES.push({earned:n=>ppcIds(ppcBits(n)),
  how:id=>{const c=ppcOf(id);return c?`From ${c[2]} crate of Par Pari’s Season I, for reaching ${PPC_GN[c[1]]} in it.`.replace('From The ','From the '):null;}});
achDef('odd','odd-ppvictor','o','Victor of the First Games','Reach Porphyry in Season I of Par Pari, and open the Victor’s crate.',1,x=>achYes(ppcBits(x.n)&64),
  {fm:'bool',sec:'The first games are held only once. The honours office keeps a laurel for whoever is left standing on the sand.'});
const PPC_Q=v=>(Math.round(v*10)/10).toString();
const PPC_INK='#9c3b1b',PPC_STONE='#e9dfc8',PPC_SHADE='#6b5233';

/* ── the Parmula: the thraex's small shield, its top and foot bowed, a bronze rim and four rivets ── */
const PPC_PARM='M7,16Q50,2 93,16V104Q50,118 7,104Z';
const PPC_PARM_RIM=(()=>{const at=(k,q)=>`d="${PPC_PARM}" transform="translate(50 60) scale(${k} ${q}) translate(-50 -60)"`;let rv='',rh='';
  for(const [x,y] of [[24,16.4],[37,12.8],[50,11.6],[63,12.8],[76,16.4],[11.6,34],[11.6,51],[11.6,69],[11.6,86],[88.4,34],[88.4,51],[88.4,69],[88.4,86],[24,103.6],[37,107.2],[50,108.4],[63,107.2],[76,103.6]]){rv+=`M${x},${y}h.01`;rh+=`M${PPC_Q(x-.5)},${PPC_Q(y-.6)}h.01`;}
  let pa='';for(const [x,y,a] of [[17,23,.8],[83,23,2.34],[17,97,-.8],[83,97,-2.34]])for(const [k,l] of [[-.75,9],[-.38,12.6],[0,15],[.38,12.6],[.75,9]])pa+=pzLeaf(x,y,a+k,l,2.1);
  return `<g fill="none" stroke-linejoin="round"><path ${at(.905,.92)} stroke="#5e3b0b" stroke-width="8.4"/><path ${at(.91,.924)} stroke="#b9823a" stroke-width="6.6"/><path ${at(.95,.957)} stroke="#f3cf8a" stroke-width="1.5"/><path ${at(.83,.858)} stroke="#f0c878" stroke-width="1"/><path ${at(.79,.824)} stroke="#000" stroke-width="1" stroke-opacity=".26"/></g>`
    +`<path d="${pa}" fill="#5e3b0b" stroke="#5e3b0b" stroke-width="1.4" stroke-linejoin="round"/><path d="${pa}" fill="#e3b264"/><g fill="none" stroke-linecap="round"><path d="${rv}" stroke="#5e3b0b" stroke-width="3.2"/><path d="${rh}" stroke="#ffe9b8" stroke-width="1.1"/><path d="M20,17.6Q38,10.4 56,10.4" stroke="#fff" stroke-width="2.6" stroke-opacity=".4"/></g>`;})();
CZ_SHIELDS.parmula='Parmula';CZ_SH_SHOP.parmula='sh-parmula';
czShieldPath=(f=>function(s){return s==='parmula'?PPC_PARM:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);if(!a||a.s!=='parmula')return h;return h.replace(/(<path d="[^"]*" class="cz-ol"[^>]*\/>)/,m=>m+PPC_PARM_RIM);})(czArmsSVG);

/* ── the Murmillo's helmet, side on and facing the hoist: the fin crest, the dome, the broad brim, the grille over
   the face (its holes cut through, so the field shows) and the neck guard; and the Palm of Victory, a frond on a curved
   stem, its leaflets narrowing to the tip. Charges for the arms and, through czEmblemSVG, emblems for the flag ── */
const PPC_MUR=(()=>{
  let holes='';for(let r=0;r<6;r++)for(let i=0;i<5;i++){const x=22.6+i*6+(r%2?3:0),y=69.4+r*4.7;if(x>50||(r>3&&(x<26||x>47))||(r>4&&(x<30||x>43)))continue;holes+=czCirc(x,y,1.75);}
  return {plume:'M22,36C15,21 22,8 38,4C58,-1.4 82,4 95,21C99,27 99.6,35 96,42C93.4,34 88,29 81,27C84,33 83,38 80,41C76,33 70,28 62,26C47,23.6 33,28 22,36Z',crest:'M23,40C23,30 33,22 48,20.6C64,19.4 78,26 83,38L78,43C72,33 62,28.6 50,29.4C38,30.2 31,35 28,43Z',dome:'M25,57C23,40 34,28 53,28C73,28 86,40 86,57Z',
    brim:'M2,62C10,53.6 20,52.4 31,54.4H80C89,54.4 97,57.6 100,65.6C92,63.4 86,64 79,64.6H29C19,64.6 10,66 2,62Z',
    visor:'M17,64H54.4V84C54.4,93 47,100 36,101.6C25,100 17,93 17,83Z'+holes,neck:'M60,64H86C87,76 90,84 98,90.6C88,95.6 74,94.6 64.4,88Z'};})();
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
  if(k==='vpalm')return czSil([[PPC_PALM.leaves+PPC_PALM.stem,0],['M42,76C34,69 24,70 22,77C28,83 37,82 42,78C36,85 31,92 24,95L31,96L32,102C38,96 42,88 43.6,80C46,88 51,95 58,99L58,93L65,91C56,89 49,84 45,78C52,82 60,81 65,75C62,69 51,69 45,75.6Z',0]],c,d,flat)+`<path d="${PPC_PALM.rib}M42.6,74.6h2.6v5h-2.6ZM39,77Q31,74.6 25.6,77M48,77Q55,74 61.6,75.4" fill="none" stroke="${d}" stroke-width=".8" stroke-linecap="round" stroke-opacity=".8"/>`;
  const M=PPC_MUR;let fe='';for(let i=0;i<12;i++){const a=(-168+i*13)*Math.PI/180;fe+=`M${PPC_Q(56+27*Math.cos(a))},${PPC_Q(38+17*Math.sin(a))}Q${PPC_Q(57+34*Math.cos(a-.06))},${PPC_Q(37+26*Math.sin(a-.06))} ${PPC_Q(58+38*Math.cos(a-.02))},${PPC_Q(37+31*Math.sin(a-.02))}`;}
  return czSil([[M.plume,0],[M.neck,0],[M.dome,0],[M.crest,0],[M.brim,0],[M.visor,0,'fill-rule="evenodd"']],c,d,flat)
    +`<g fill="none" stroke="${d}" stroke-linecap="round"><path d="${fe}" stroke-width="1"/><path d="M23,40C23,30 33,22 48,20.6C64,19.4 78,26 83,38M28,43C31,35 38,30.2 50,29.4C62,28.6 72,33 78,43" stroke-width="1.2"/><path d="M4.6,61.4C14,57.6 22,58.4 31,59H80C88,59 94,60.6 98.4,64.6" stroke-width="1.1"/><path d="M26.4,52.6H84.8M17,64H54.4M35.8,65V68M60,64L64.4,88M64,70H86.6M65,76.6H88.4M66,83H92" stroke-width="1.1" stroke-opacity=".85"/></g>`
    +`<path d="${czStarPts(56,43.4,8,6.4,2.6,-90)}" fill="${d}"/><circle cx="56" cy="43.4" r="1.7" fill="${c}"/>`;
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

/* ── the Travertine Arcade, a frame round the flag: the Colosseum's outer wall. Under the poles of the awning the attic
   with its bronze shields; storey under storey of arches down both sides, a marble statue in each and a half column
   between; the flag hangs in the great gate, over three steps ── */
CZ_FR['f-arcade']=[42,54,216,20];
const PPC_DAY={ln:'#8a7350',a:'#f6ecd4',b:'#d8c497',e:'#fbf4e2',c:'#efe2c2',h0:'#2c1a0f',h1:'#7a5a38',m:'#f6eedb',md:'#5b4630',mx:'#e3d3ae',p:'#cdb68a',po:'#6b4a26',fe:'#a9472f',w:'#3a2718',s1:'#e9dcbc',s2:'#d3bf92',sh:'#5b4630'};
function ppcWall(H,id,P){
  const q=v=>(+v).toFixed(1),B=H-18,ln=P.ln;let ar='',ed='',co='',cl='',st='',po='',win='',sh='',jo='';
  const n=Math.max(2,Math.round((B-50)/52)),h=(B-50)/n,man=`<g id="${id}m">${pzMan(PZ_POSE.win,{c:P.m,d:P.md,x:P.mx,wear:'robe',hd:'beard',sw:3})}</g>`;
  for(let i=0;i<n;i++){const y0=50+i*h,y1=y0+h,b=y1-6;co+=`M0,${q(y1-5)}H40V${q(y1-1.6)}H0ZM260,${q(y1-5)}H300V${q(y1-1.6)}H260Z`;
    for(const x of [20,280]){ar+=`M${x-9.6},${q(b)}V${q(y0+14)}a9.6,9.6 0 0 1 19.2,0V${q(b)}Z`;ed+=`M${q(x-11.4)},${q(b)}V${q(y0+14)}a11.4,11.4 0 0 1 22.8,0V${q(b)}`;st+=`<use href="#${id}m" transform="translate(${q(x-13.4)},${q(b-31)}) scale(.27)"/><path d="M${x-6},${q(b-6.4)}h12v6.4h-12Z" fill="${P.p}" stroke="${P.md}" stroke-width=".5"/>`;
      for(const m of [-15.8,15.8])cl+=`M${q(x+m-1.7)},${q(b)}V${q(y0+6)}h3.4V${q(b)}ZM${q(x+m-2.9)},${q(y0+2.6)}h5.8v3.4h-5.8Z`;}}
  for(let i=0;i<13;i++){const x=12+i*23;if(i%2)win+=`M${q(x-3)},25h6v9h-6Z`;else sh+=`<circle cx="${q(x)}" cy="29.4" r="5.4" fill="#b9823a" stroke="#5e3b0b" stroke-width=".8"/><circle cx="${q(x)}" cy="29.4" r="3.6" fill="none" stroke="#f3cf8a" stroke-width=".7"/><circle cx="${q(x)}" cy="29.4" r="1.3" fill="#f3cf8a"/>`;
    po+=`M${q(x-.8)},19V${i%2?6:2.4}h1.6V19Z`;jo+=`M${q(x+11.5)},22V37`;}
  let fe='';for(let i=0;i<12;i++){const a=12+i*23,y=i%2?6:2.4,z=i%2?2.4:6;fe+=`M${a},${y}Q${q(a+11.5)},${q(Math.max(y,z)+7)} ${a+23},${z}`;}
  return [`<defs>${man}<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.a}"/><stop offset="1" stop-color="${P.b}"/></linearGradient><linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.h0}"/><stop offset="1" stop-color="${P.h1}"/></linearGradient><linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${P.sh}" stop-opacity=".34"/><stop offset=".08" stop-color="${P.sh}" stop-opacity="0"/><stop offset=".92" stop-color="${P.sh}" stop-opacity="0"/><stop offset="1" stop-color="${P.sh}" stop-opacity=".4"/></linearGradient></defs>`
    +`<path d="${po}" fill="${P.po}"/><path d="${fe}" fill="none" stroke="${P.fe}" stroke-width="1.1"/><path d="M0,18H300V${q(B)}H0Z" fill="url(#${id}s)" stroke="${ln}" stroke-width=".8"/><path d="${jo}" stroke="${ln}" stroke-width=".5" stroke-opacity=".6"/>`
    +`<path d="${ar}" fill="url(#${id}h)"/>${st}<path d="${ed}" fill="none" stroke="${P.e}" stroke-width="2"/><path d="${ed}" fill="none" stroke="${ln}" stroke-width=".6"/><path d="${cl}" fill="${P.e}" stroke="${ln}" stroke-width=".6"/><path d="${co}" fill="${P.c}" stroke="${ln}" stroke-width=".6"/><path d="${win}" fill="${P.w}"/>${sh}`
    +`<path d="M-.6,17H300.6V21.4H-.6ZM-.6,37.4H300.6V42H-.6ZM0,44.4H300V48.6H0Z" fill="${P.e}" stroke="${ln}" stroke-width=".7"/><path d="M1,42.8H299" stroke="${ln}" stroke-width="1.6" stroke-dasharray="2.4 2.4"/><rect width="300" height="${q(B-18)}" y="18" fill="url(#${id}c)"/>`
    +`<path d="M0,${q(B)}H300V${q(B+6)}H0Z" fill="${P.e}" stroke="${ln}" stroke-width=".7"/><path d="M0,${q(B+6)}H300V${q(B+12)}H0Z" fill="${P.s1}" stroke="${ln}" stroke-width=".7"/><path d="M0,${q(B+12)}H300V${q(H-.4)}H0Z" fill="${P.s2}" stroke="${ln}" stroke-width=".7"/><rect x="40" y="52" width="220" height="${q(B-52)}" fill="none" stroke="#5e3b0b" stroke-width="3.4"/><rect x="40" y="52" width="220" height="${q(B-52)}" fill="none" stroke="#e3b264" stroke-width="1.5"/>`,''];
}
czFrameArt=(f=>function(fr,H,id){return fr==='f-arcade'?ppcWall(H,id,PPC_DAY):f.apply(this,arguments);})(czFrameArt);

/* ── the Retiarius Net and the Arcades, two banner patterns: the net man on the sand, his net flung out over the
   murmillo who comes at him behind the great shield; and the storeys of arches, a statue in every other one ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-retiarius'&&p!=='p-arcades')return f.apply(this,arguments);
  const id='czp'+(++czSeq),head=`<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">`,C='currentColor',D='var(--sheet,#fff)';
  if(p==='p-arcades'){const man=x=>`<g transform="translate(${x},33) scale(.72)">${pzMan(PZ_POSE.win,{c:C,d:D,x:C,wear:'robe',hd:'beard',sw:1.6})}</g><path d="M${x+20},98h32v6h-32Z" fill="${C}"/>`;
    return head+`<defs><pattern id="${id}" width="168" height="122" patternUnits="userSpaceOnUse" patternTransform="translate(0,-22)"><g class="pz-s" opacity=".58">${man(6)}<g fill="none" stroke="${C}"><path d="M14,110V54a28,28 0 0 1 56,0V110M98,110V54a28,28 0 0 1 56,0V110" stroke-width="4.6"/><path d="M20.6,110V54a21.4,21.4 0 0 1 42.8,0V110M104.6,110V54a21.4,21.4 0 0 1 42.8,0V110" stroke-width="1.4"/><path d="M0,113H168M0,119H168M0,10H168" stroke-width="2.8"/><path d="M0,14.6H168" stroke-width="3.4" stroke-dasharray="4 4"/></g>`
      +`<path d="M37,19H47L45.4,29H38.6ZM121,19H131L129.4,29H122.6ZM-4,28H4V110H-4ZM164,28H172V110H164ZM80,28H88V110H80ZM-7,20H7V27H-7ZM161,20H175V27H161ZM77,20H91V27H77Z" fill="${C}"/><path d="M0,32V108M84,32V108M168,32V108" stroke="${D}" stroke-width="1.4"/></g></pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;}
  const net=(()=>{let r='',k='';const P=(u,v)=>{const a=(-34+v*68)*Math.PI/180,R=u*(272+20*Math.sin(v*9));return [712-R*Math.cos(a)*1.04,104+R*Math.sin(a)+u*u*54];};
    for(let i=0;i<=9;i+=mini?3:1){let a='';for(let j=0;j<=8;j++){const [x,y]=P(j/8,i/9);a+=(j?'L':'M')+PPC_Q(x)+','+PPC_Q(y);if(j>2)k+=`M${PPC_Q(x)},${PPC_Q(y)}h.01`;}r+=a;}
    for(let j=2;j<=8;j+=mini?2:1){let a='';for(let i=0;i<=9;i++){const [x,y]=P(j/8,i/9),[x0,y0]=P((j-.35)/8,(i-.5)/9);a+=i?`Q${PPC_Q(x0)},${PPC_Q(y0)} ${PPC_Q(x)},${PPC_Q(y)}`:`M${PPC_Q(x)},${PPC_Q(y)}`;}r+=a;}
    return `<path d="${r}" fill="none" stroke="${C}" stroke-width="2.6"/><path d="${k}" stroke="${C}" stroke-width="8.6" stroke-linecap="round"/>`;})();
  const tri=`<path d="M-26,34L82,-2" stroke="${C}" stroke-width="3"/><path d="M74,-8Q76,2 82,-2Q88,-5 82,-12M82,-2L98,-8M74,-8L88,-15M82,-2Q86,8 100,2M98,-8L93,-9.6M98,-8L95,-3.6" fill="none" stroke="${C}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const scu=`<path d="M66,20C78,17 88,22 89,30C90.6,44 90.6,56 88,66C81,71 72,70 66,66C69,50 69,36 66,20Z" fill="${C}" stroke="${D}" stroke-width="1.3"/><path d="M70,23.4C78,21.4 85,25 85.8,31.4C87,44 87,54 85.2,63.4C80,66.8 74,66.4 70,63.8M78.6,24V66M70,44H87" fill="none" stroke="${D}" stroke-width="1"/><circle cx="78.6" cy="44" r="4.6" fill="${C}" stroke="${D}" stroke-width="1.2"/>`;
  let crowd='';for(let r=0;r<3;r++)for(let i=0;i<46;i++)crowd+=`M${PPC_Q(11+i*22+(r%2)*11+((i*7+r*3)%5-2))},${PPC_Q(13+r*17+((i*5+r)%3))}h.01`;
  return head+`<g class="pz-s" opacity=".62"><path d="${crowd}" stroke="${C}" stroke-width="12" stroke-linecap="round" stroke-opacity=".42"/><path d="M0,60H1000M0,68H1000" stroke="${C}" stroke-width="3"/><path d="M0,303H1000" stroke="${C}" stroke-width="3.4"/><path d="M20,312H90M150,311H260M330,313H380M450,311H560M640,313H720M800,311H930" stroke="${C}" stroke-width="2.4" stroke-linecap="round" stroke-opacity=".7"/>`
    +`<g transform="translate(290,82) scale(2.44)">${pzMan(PZ_POSE.fight,{c:C,d:D,x:C,hd:'murmillo',wear:'belt',m:C,sw:1.2,hand:`<path d="M34,45L62,33L65,37L36,51Z" fill="${C}" stroke="${D}" stroke-width="1.1"/>`,far:scu})}</g>`
    +`<g transform="translate(924,82) scale(-2.44,2.44)">${pzMan(PZ_POSE.throwNet,{c:C,d:D,x:C,hd:'youth',wear:'belt',m:C,band:1,sw:1.2,back:tri})}</g>${net}</g></svg>`;
})(czPatSVG);

/* ── the Colosseum beside the capital, as it stands: four storeys of the outer wall on one side, broken off in steps, the
   two storeys of the inner ring going on round, the seats showing over them, and a porphyry pennant for the Victor. The
   arches follow the curve of the wall: th an angle round it, x = 60 + 20 sin th. In the Customise box as SVG (the
   marker's box, its foot at y 46), on the map from the same paths; the first three are the ones with a line round them ── */
const PPC_COLN=3,PPC_COL=(()=>{
  const X=a=>60+20*Math.sin(a*Math.PI/180),Y=a=>4.4*Math.cos(a*Math.PI/180),F=43.4,Z=5.9;
  const run=(a0,a1,y)=>{let d='';for(let i=0;i<=8;i++){const a=a0+(a1-a0)*i/8;d+=`${i?'L':''}${PPC_Q(X(a))},${PPC_Q(y+Y(a))}`;}return d;};
  const T=y=>F-y*Z,far=(()=>{let d='';for(let i=0;i<=10;i++){const a=-90+i*18;d+=`L${PPC_Q(X(a))},${PPC_Q(T(3.75)-Y(a)+(a>18?Math.min(11,(a-18)*.17):0))}`;}return d;})();
  const out=[[`M40,${PPC_Q(T(3.75))}${far}V${PPC_Q(T(1))}H40Z`,'#a98a5c'],[`M${run(-90,90,T(2))}L${run(90,-90,F)}Z`,'#e2cfa4'],
    [`M${run(-90,14,T(3.75))}L${run(14,14,T(3.2))}L${run(14,25,T(3.2))}L${run(25,25,T(2.5))}L${run(25,36,T(2.5))}L${run(36,36,T(2))}L${run(36,-90,F)}Z`,'#f1e3c2']];
  let seat='';for(const [k,r] of [[.86,1.6],[.7,3.2],[.54,4.8]])seat+=`M${PPC_Q(60-20*k)},${PPC_Q(T(3.75)+r*.7)}A${PPC_Q(20*k)},${PPC_Q(4.4*k)} 0 0 1 ${PPC_Q(60+17*k)},${PPC_Q(T(3.75)+r+1.4)}l0,.7A${PPC_Q(20*k)},${PPC_Q(4.4*k)} 0 0 0 ${PPC_Q(60-20*k)},${PPC_Q(T(3.75)+r*.7+.7)}Z`;out.push([seat,'#d8c091']);
  let ar='',wi='',co='';const arch=(a,y,h)=>{const w=3.1*Math.cos(a*Math.PI/180),x=X(a)-w/2,y1=y+Y(a);ar+=`M${PPC_Q(x)},${PPC_Q(y1)}V${PPC_Q(y1-h+w/2)}A${PPC_Q(w/2)},${PPC_Q(w/2)} 0 0 1 ${PPC_Q(x+w)},${PPC_Q(y1-h+w/2)}V${PPC_Q(y1)}Z`;};
  for(let a=-72;a<=73;a+=12.1)for(const s of [0,1])arch(a,F-s*Z-.7,4.1);for(let a=-72;a<=12;a+=12.1)arch(a,F-2*Z-.7,4.1);
  for(let a=-66;a<=8;a+=12.1){const x=X(a),y=T(3.2)+Y(a);wi+=`M${PPC_Q(x-.6*Math.cos(a/57))},${PPC_Q(y-.8)}h${PPC_Q(1.2*Math.cos(a/57))}v1.6h${PPC_Q(-1.2*Math.cos(a/57))}Z`;}
  for(const [y,b] of [[1,88],[2,34],[3,13]])co+=`M${run(-88,b,T(y)-.35)}L${run(b,-88,T(y)+.35)}Z`;
  out.push([ar,'#5b3f24'],[wi,'#5b3f24'],[co,'#b99a66'],[`M${run(20,88,F-.2)}L${run(88,20,T(2)+.4)}Z`,'rgba(91,63,36,.16)']);return out;})();
SHOP_PIN['pn-colosseum']=PPC_COL.map(([d,c],i)=>`<path d="${d}" fill="${c}"${i<PPC_COLN?' stroke="currentColor" stroke-width=".8" stroke-linejoin="round"':''}/>`).join('')
  +'<path d="M48,20.6V8.6" stroke="currentColor" stroke-width=".9" stroke-linecap="round"/><path d="M48.4,8.6Q52,7.4 55,9.4T61,9.6L58.6,11.8L61,14Q58,15 55,13.4T48.4,13.6Z" fill="#6e1f45" stroke="currentColor" stroke-width=".5"/>';
let PPC_COLP=null;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-colosseum')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+22*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    if(!PPC_COLP)PPC_COLP={parts:PPC_COL.map(([d,c])=>[new Path2D(d),c]),flag:new Path2D('M48.4,8.6Q52,7.4 55,9.4T61,9.6L58.6,11.8L61,14Q58,15 55,13.4T48.4,13.6Z')};
    const k=0.52*u;g.save();g.translate(bx-41*k,by-48*k);g.scale(k,k);g.lineJoin='round';
    g.strokeStyle=M.col.sheet;g.lineWidth=3.6;for(const [p] of PPC_COLP.parts.slice(0,PPC_COLN))g.stroke(p);
    for(const [p,c] of PPC_COLP.parts){g.fillStyle=c;g.fill(p);}
    g.strokeStyle=M.col.ink;g.lineWidth=.9;for(const [p] of PPC_COLP.parts.slice(0,PPC_COLN))g.stroke(p);
    g.beginPath();g.moveTo(48,20.6);g.lineTo(48,8.6);g.lineWidth=.8;g.stroke();g.fillStyle='#6e1f45';g.fill(PPC_COLP.flag);g.restore();});
}});

/* ── Let the Games Begin, the stamp on every decree: an oval like the arena, two gladiators either side of the words, in
   the red of the painted notices ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-ludi')return f.apply(this,arguments);
  const c=PPC_INK,D='var(--sheet,#fff)',mono=`font-family="'IBM Plex Mono',monospace"`,O={c,d:D,x:c,m:c,wear:'belt',sw:2};let be='';for(let i=0;i<64;i++){const a=i*Math.PI/32;be+=`M${PPC_Q(88+79.6*Math.cos(a))},${PPC_Q(48+39.6*Math.sin(a))}h.01`;}
  const L=pzMan(PZ_POSE.fight,{...O,hd:'murmillo',hand:`<path d="M34,45L60,33L63,37L36,51Z" fill="${c}" stroke="${D}" stroke-width="1.8"/>`,far:`<path d="M66,22C78,19 87,24 88,32C89.4,44 89.4,54 87,64C80,69 72,68 66,64C69,50 69,36 66,22Z" fill="${c}" stroke="${D}" stroke-width="2"/><path d="M78,24V66M69,44H88" stroke="${D}" stroke-width="1.8"/>`}),
    R=pzMan(PZ_POSE.fight,{...O,hd:'thraex',hand:`<path d="M34,45L46,38L60,40L48,43L37,51Z" fill="${c}" stroke="${D}" stroke-width="1.8"/>`,far:`<circle cx="78" cy="40" r="13" fill="${c}" stroke="${D}" stroke-width="2"/><circle cx="78" cy="40" r="8" fill="none" stroke="${D}" stroke-width="1.8"/>`});
  return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-3 88 48)"><g fill="none" stroke="${c}"><ellipse cx="88" cy="48" rx="84" ry="44" stroke-width="2.8"/><ellipse cx="88" cy="48" rx="75.4" ry="35.4" stroke-width="1"/><path d="${be}" stroke-width="2.6" stroke-linecap="round"/><path d="M24,70.4H60M116,70.4H152" stroke-width="1.3"/></g>`
    +`<g transform="translate(17,30.6) scale(.44)">${L}</g><g transform="translate(159,30.6) scale(-.44,.44)">${R}</g><g fill="${c}" text-anchor="middle"><text x="88" y="24.4" ${mono} font-weight="600" font-size="5" letter-spacing=".7">BY ORDER OF THE EDITOR</text>`
    +`<text x="88" y="38.4" class="cz-st-big" font-size="11.4" letter-spacing="1">LET THE</text><text x="88" y="54" class="cz-st-big" font-size="15.4" letter-spacing=".4">GAMES</text><text x="88" y="67" class="cz-st-big" font-size="11.4" letter-spacing="1.6">BEGIN</text><text x="88" y="77.4" ${mono} font-size="4.8" letter-spacing=".8">PANEM ET CIRCENSES</text></g></g></svg>`;
})(czStampArt);

/* ── the Flavian Amphitheatre card: travertine in the evening sun, along its foot the Colosseum's outer wall
   (--prc-colosseum): the poles and ropes of the awning, the attic with its bronze shields, two storeys of arches with a
   statue in each. Four bays that repeat across the card ── */
{const sv=(()=>{let ar='',ed='',at='',cl='',sh='',po='',ro='',us='';
  for(let i=0;i<4;i++){const x=i*62;for(const y of [86,142]){ar+=`M${x+15},${y}V${y-24}a16,16 0 0 1 32,0V${y}Z`;us+=`<use href='#m' transform='translate(${x+10},${y-38}) scale(.4)'/>`;cl+=`M${x-3.4},${y}V${y-38}h6.8V${y}ZM${x-5.4},${y-43}h10.8v5h-10.8Z`;}
    at+=`M${x+25},22h12v12h-12Z`;sh+=`M${x-8},28a8,8 0 1 0 16,0a8,8 0 1 0 -16,0Z`;po+=`M${x-1.4},14V-14h2.8V14Z`;ro+=`M${x},-12Q${x+31},8 ${x+62},-12`;}
  cl+=['86','142'].map(y=>`M244.6,${y}V${y-38}h6.8V${y}ZM242.6,${y-43}h10.8v5h-10.8Z`).join('');sh+='M240,28a8,8 0 1 0 16,0a8,8 0 1 0 -16,0Z';
  const man=pzMan(PZ_POSE.win,{c:'#fbf4e2',d:'#6b5233',x:'#efe2c2',wear:'robe',hd:'beard',sw:2}).replace(/"/g,"'");
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 -16 248 166'><defs><g id='m'>${man}</g><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f3e5c4'/><stop offset='1' stop-color='#d3bb8a'/></linearGradient><linearGradient id='h' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#6b4a2c'/><stop offset='1' stop-color='#a98458'/></linearGradient></defs>`
    +`<path d='${po}' fill='#8a6a42'/><path d='${ro}' fill='none' stroke='#b0553a' stroke-width='1.6'/><path d='M0,12H248V150H0Z' fill='url(#g)'/><path d='${ar}' fill='url(#h)'/>${us}<path d='${ar}' fill='none' stroke='#fbf4e2' stroke-width='3'/><path d='${ar}' fill='none' stroke='#8a7350' stroke-width='1'/><path d='${at}' fill='#6b4a2c'/>`
    +`<path d='${cl}' fill='#f8efd8' stroke='#a98f62' stroke-width='1'/><path d='M0,11H248V16H0ZM0,38H248V44H0ZM0,87H248V98H0ZM0,142H248V150H0Z' fill='#efe0bb' stroke='#a98f62' stroke-width='1'/><path d='M0,46H248' stroke='#a98f62' stroke-width='3' stroke-dasharray='4 4'/><path d='${sh}' fill='#b9823a' stroke='#6b4410' stroke-width='1'/></svg>`;})();
  try{const el=document.createElement('style');el.id='prc-colosseum';el.textContent=`:root{--prc-colosseum:url("data:image/svg+xml,${encodeURIComponent(sv)}")}`;document.head.appendChild(el);}catch(e){}}

/* ── Raked Sand, the land on the map: the arena's sand over every hex, raked in arcs, with a trapdoor of the
   hypogeum here and there when the map is close ── */
CTG_TE.push('te-sand');MLK_TE.push('te-sand'); /* and among the map's own finishes, for a nation that holds it */
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-sand')return f.apply(this,arguments);
  const R=HEX_R;g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  g.globalAlpha=0.62;g.fillStyle='#e6c684';g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.fill();
  if(M.draft||M.s*HEX_W<7){g.globalAlpha=1;return;}
  /* the rake's rings, each its own hex's; close by, a line of light over each, and a trapdoor with its iron ring */
  g.lineCap='round';const ring=dy=>{g.beginPath();for(const i of cells){const x=MAP.cx[i]+(i%2?.5:-.5)*R,y=MAP.cy[i]+R*.9;for(const k of [.55,.9,1.25,1.6]){g.moveTo(x+k*R*Math.cos(-2.5),y+dy+k*R*Math.sin(-2.5));g.arc(x,y+dy,k*R,-2.5,-.64);}}};
  ring(0);g.globalAlpha=.5;g.strokeStyle='#a87b36';g.lineWidth=Math.max(R*.06,.8/M.s);g.stroke();
  if(M.s*HEX_W>=11){ring(R*.07);g.globalAlpha=.55;g.strokeStyle='#fff1cf';g.lineWidth=R*.045;g.stroke();
    const z=R*.34;for(const i of cells){if(((i*2654435761)>>>0)%7)continue;const x=MAP.cx[i]+R*.18,y=MAP.cy[i]-R*.18;g.globalAlpha=.95;g.fillStyle='#7a5a34';g.fillRect(x-z/2,y-z/2,z,z);g.strokeStyle='#3a2718';g.lineWidth=Math.max(R*.04,.7/M.s);g.beginPath();g.rect(x-z/2,y-z/2,z,z);g.moveTo(x-z/6,y-z/2);g.lineTo(x-z/6,y+z/2);g.moveTo(x+z/6,y-z/2);g.lineTo(x+z/6,y+z/2);g.stroke();g.beginPath();g.arc(x,y,z*.12,0,Math.PI*2);g.strokeStyle='#e3b264';g.stroke();}}
  g.globalAlpha=1;
})(ctgFinish);
/* ── the Podium Wall, the border on the map: the marble face of the arena's wall, its coping in the nation's colour and
   the posts of the net along the top ── */
CTG_TB.push('tb-podium');
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-podium')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R;
  g.lineJoin='round';g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.lineCap='butt';
  const L=(c,w,m,d)=>{g.setLineDash(d||[]);g.strokeStyle=c;g.lineWidth=Math.max(R*w,m/s);g.stroke();},k=mine?1.16:1;
  L('#4a3826',.46,5.8*k);L('#fbf4e2',.36,4.6*k);L('#cdb68a',.36,4.6*k,[Math.max(R*.03,.6/s),Math.max(R*.2,3/s)]);
  L(ctgMix(col,ctgDark(M.col.sheet)?0.3:-0.3),.15,1.9*k);g.lineCap='round';L('#e3b264',.09,1.2*k,[0,Math.max(R*.23,3.6/s)]);g.setLineDash([]);
})(ctgBorder);
/* ── two colours for the territory on the world map ── */
CTG_MC['#D9C9A3']=['hx-travertine','Travertine'];CTG_MC['#6E1F45']=['hx-porphyry','Imperial Porphyry'];

/* ── two letter papers: the Notice of the Games, whitewashed plaster with the red painted border of a notice on a
   wall; and the Emperor's Box, white marble veined in grey under a band of porphyry ── */
const PPC_SVGU=(w,x)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200' preserveAspectRatio='${w}'>${x}</svg>`),PPC_1Q=h=>h.replace(/"/g,"'");
function ppcLibURI(){const r=rng(hash('libellus'));let sp='',cr='';
  for(let i=0;i<150;i++)sp+=`<circle cx='${PPC_Q(r()*400)}' cy='${PPC_Q(r()*200)}' r='${PPC_Q(.5+r()*1.4)}' fill='#8a7a5a' fill-opacity='${PPC_Q(.08+r()*.14)}'/>`;
  for(let i=0;i<4;i++){let x=r()*380,y=r()*190;cr+=`M${PPC_Q(x)},${PPC_Q(y)}`;for(let j=0;j<4;j++)cr+=`l${PPC_Q(6+r()*18)},${PPC_Q(-9+r()*18)}`;}
  return PPC_SVGU('none',`${sp}<path d='${cr}' fill='none' stroke='#8a7a5a' stroke-width='.7' stroke-opacity='.4'/><path d='M5,7H395V193H5Z' fill='none' stroke='#b33a22' stroke-width='3' stroke-opacity='.62'/><path d='M9,13H391V187H9Z' fill='none' stroke='#b33a22' stroke-width='1' stroke-opacity='.45'/>`);}
/* the two who fight in the foot of the notice, small and pale: the words are written over them */
function ppcLibFig(){const c='#b33a22',o={c,d:'#f4efe3',x:c,m:c,wear:'belt',sw:2},sc=`<path d='M66,22C78,19 87,24 88,32C89.4,44 89.4,54 87,64C80,69 72,68 66,64C69,50 69,36 66,22Z' fill='${c}' stroke='#f4efe3' stroke-width='2'/>`,sw=`<path d='M34,45L60,33L63,37L36,51Z' fill='${c}'/>`;
  return PPC_SVGU('xMaxYMax meet',`<g opacity='.22'><g transform='translate(232,104) scale(.8)'>${PPC_1Q(pzMan(PZ_POSE.fight,{...o,hd:'murmillo',far:sc,hand:sw}))}</g><g transform='translate(384,104) scale(-.8,.8)'>${PPC_1Q(pzMan(PZ_POSE.fight,{...o,hd:'thraex',far:sc,hand:sw}))}</g></g>`);}
function ppcMarURI(){const r=rng(hash('marmor'));let d='',e='';
  for(let i=0;i<13;i++){let x=-30+r()*400,y=r()*200;const s=[`M${PPC_Q(x)},${PPC_Q(y)}`];for(let j=0;j<6;j++)s.push(`q${PPC_Q(8+r()*16)},${PPC_Q(-14+r()*22)} ${PPC_Q(20+r()*34)},${PPC_Q(2+r()*20)}`);if(i%3)e+=s.join('');else d+=s.join('');}
  return PPC_SVGU('none',`<path d='${d}' fill='none' stroke='#8c8f9c' stroke-width='3.4' stroke-opacity='.13'/><path d='${d}' fill='none' stroke='#7f8390' stroke-width='1' stroke-opacity='.42'/><path d='${e}' fill='none' stroke='#8c8f9c' stroke-width='.7' stroke-opacity='.34'/>`);}
/* the emperor's eagle, pressed into the corner of the marble */
const ppcMarFig=()=>PPC_SVGU('xMaxYMax meet',`<g opacity='.17' transform='translate(292,92) scale(1.02)'>${PPC_1Q(pzEagle('#6e1f45','#f6f4ef',1.4))}</g>`);
LP_X['lp-i-libellus']={n:'Notice of the Games',bg:'#f4efe3',ink:'#2a1d12',bd:'#b33a22',acc:'#b33a22',g:'M',ff:'Georgia,serif',
  pat:`url("${ppcLibFig()}"),url("${ppcLibURI()}"),linear-gradient(180deg,rgba(179,58,34,.09),transparent 26%,transparent 80%,rgba(120,90,50,.12))`,ps:'100% 100%,100% 100%,auto',pr:'no-repeat,no-repeat,no-repeat'};
LP_X['lp-i-marmor']={n:'Emperor’s Box',bg:'#f6f4ef',ink:'#2b2420',bd:'#6e1f45',acc:'#6e1f45',g:'P',ff:'Georgia,serif',
  pat:`linear-gradient(180deg,#8f3a63 0,#6e1f45 3px,#54142f 8px,#8f6a16 8px,#ecc95c 9.4px,#8f6a16 11px,transparent 11px),url("${ppcMarFig()}"),url("${ppcMarURI()}")`,ps:'auto,100% 100%,100% 100%',pr:'no-repeat,no-repeat,no-repeat'};
{let css='';for(const id of ['lp-i-libellus','lp-i-marmor']){const v=LP_X[id];css+=`.${id}{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff}}`;}
  try{const el=document.createElement('style');el.id='lp-papers-ppc';el.textContent=css;document.head.appendChild(el);}catch(e){}}
/* ── the Laurel Seal: gold wax with a victor's wreath pressed into it ── */
const PPC_WREATH=(()=>{let d='',s='';for(let i=0;i<8;i++){const t=(100+i*20)*Math.PI/180;for(const m of [1,-1]){const x=12+m*6.7*Math.cos(t),y=12.4+6.7*Math.sin(t),a=Math.atan2(-Math.cos(t),m*Math.sin(t))+Math.PI;d+=pzLeaf(x,y,a-.5*m,3.3,1.05)+pzLeaf(x,y,a+.62*m,3,.95);}}
  return `<path d="${d}"/><path d="M10.4,20.2Q12,18.4 13.6,20.2M9.6,21.4L12,19L14.4,21.4" fill="none" stroke="#fff4cf" stroke-width=".7" stroke-linecap="round"/>`;})();
dmWaxN=(f=>function(n,ls){if(ls!=='ls-s-laurel'||!n)return f.apply(this,arguments);
  return `<span class="dm-wax ls-s-laurel" aria-hidden="true"><svg viewBox="0 0 24 24"><g fill="#fff4cf" fill-opacity=".9">${PPC_WREATH}</g></svg></span>`;})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-s-laurel']='#B8901F';
/* ── the Venatio postage: a lion of the morning hunts, on the sand ── */
const PPC_LION=`<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="${PPC_INK}"/><rect x="2.4" y="2.4" width="55.2" height="35.2" fill="#f0d9a4"/><circle cx="44" cy="12" r="6.4" fill="#e39a4a" fill-opacity=".75"/><path d="M2.4,29.4Q20,26.6 34,29T57.6,28.4V37.6H2.4Z" fill="#cf9f55"/><path d="M6,33.4H16M22,34.6H38M44,33H54" stroke="#a87b36" stroke-width=".7" stroke-linecap="round"/><g transform="translate(5,5.4) scale(.44)">${pzLion('#b5712e','#2a1a0c','#6b3514',1.7)}</g><rect x="2.4" y="2.4" width="55.2" height="35.2" fill="none" stroke="#2a1a0c" stroke-width=".7"/></svg>`;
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
  return `<pattern id="${id}" width="24" height="26" patternUnits="userSpaceOnUse"><g fill="none" stroke="${ink}"><path d="M0 .8h24M0 24.8h24" stroke-width=".55" stroke-opacity=".9"/><path d="M0 3.2h24" stroke-width="1.1" stroke-opacity=".6" stroke-dasharray="1 1"/><path d="M2.4 24.6V12a4.6 4.6 0 0 1 9.2 0V24.6M14.4 24.6V12a4.6 4.6 0 0 1 9.2 0V24.6" stroke-width=".7"/><path d="M4 24.6V12.2a3 3 0 0 1 6 0V24.6M16 24.6V12.2a3 3 0 0 1 6 0V24.6" stroke-width=".35"/><path d="M.8 8V24M13 8V24M-.4 6.4H2M11.8 6.4H14.2M23.6 6.4H26" stroke-width=".8" stroke-opacity=".8"/></g><path d="M6.2 5.4H7.8L7.4 7.6H6.6ZM18.2 5.4H19.8L19.4 7.6H18.6Z" fill="${ink}"/></pattern>`;
})(cuPattern);
/* ── Aureus gold, for the coin ── */
CU_METALS.aureus=['Aureus gold','#D9A62E','#7A5410'];CU_LOCK.met.aureus='cm-aureus';
/* ── the two accents (CSS), kept on this device like every colour: read again now that they are known ── */
try{const a=JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc;if(a==='a-sand'||a==='a-laurel')CZ.disp.acc=a;}catch(e){}
/* ── Bread and Games, the passport's inscription: on the last page, in travertine under a row of arches ── */
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-ludi')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=d&&d.g&&d.g.tc?ppTintOf(d.g.tc):PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],br=dark?'#e0b877':PPC_INK,lt=dark?'#b59a6a':'#b9a37a',txt=dark?'#e6dad0':'#4d4038';
  let ar='';for(let i=0;i<9;i++){const x=104+i*10.6;ar+=`M${PPC_Q(x)},166V160.4a3.1,3.1 0 0 1 6.2,0V166Z`;}
  const box=`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".94" stroke="${br}" stroke-width="1.6"/><rect x="26.5" y="132.5" width="247" height="57" fill="none" stroke="${lt}" stroke-width=".6" stroke-dasharray="1 1.5"/>
<text x="150" y="151" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="7.8" letter-spacing="1.4" fill="${br}">BREAD AND GAMES</text><path d="${ar}" fill="${lt}"/><path d="M100,167H200" stroke="${lt}" stroke-width=".7"/>
<text x="150" y="182" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-style="italic" font-size="11" fill="${txt}">The bearer has a seat at every game of ${esc(String(n&&n.name||'the nation').slice(0,22))}.</text></g>`;
  return h.replace(/(<svg x="168" y="300")/,()=>box+'<svg x="168" y="300"');
})(ppObsSVG);

/* ── each piece as the crate shows it when it opens (the Par Pari page asks through LZ_API.parpari's ppc), with a
   line saying what it is and where it goes ── */
function ppcFig(id,n){
  const u=UNLOCKS[id];if(!u||!n)return '';const k=u.k;
  try{
    if(k==='title')return `<span class="prc-ep" data-u="${id}">${esc(n.name)} <b>${esc(u.n)}</b></span>`;
    if(k==='ppshape')return `<svg class="prc-ps" viewBox="0 0 122 66" aria-hidden="true">${ppStampBody({sh:id,bd:'pb-single',ink:'pi-red',ic:'',t1:n.name,t2:'ADMITTED',nm:n.name},Date.now(),'ppcps'+(++czSeq),false)}</svg>`;
    if(k==='paper')return `<span class="prc-paper ${id}" aria-hidden="true"><i></i><i></i><i></i></span>`;
    if(k==='accent')return `<span class="cz-asw" data-a="${id.slice(2)}"></span>`;
    if(k==='stamp')return `<span class="prc-stamp">${czStampArt(id,n)}</span>`;
    if(k==='seal')return `<span class="prc-seal">${dmWaxN(n,id)}</span>`;
    if(k==='postmark')return `<span class="prc-post">${dmStampN(n,id,Date.now())}</span>`;
    if(k==='sign')return `<span class="prc-sign">${dmSignN(n,id)}</span>`;
    const a=Object.assign({s:'heater',d:'plain',t:['gules','argent'],c:'',ct:'argent',m:0,on:1},cz(n).a||{});
    if(k==='shield')return czArmsSVG({...a,s:Object.keys(CZ_SH_SHOP).find(s=>CZ_SH_SHOP[s]===id)});
    if(k==='charge')return czArmsSVG({...a,c:id,t:['sable','or'],d:'plain',ct:'or'});
    if(k==='emblem')return `<span class="prc-flag">${flagSVG(Object.assign({},n.flag||{},{e:id}),'')}</span>`;
    if(k==='fpat')return `<span class="prc-flag">${flagSVG(Object.assign({},n.flag||{},{p:'velarium'}),'')}</span>`;
    if(k==='frame')return `<span class="prc-flag">${czFramed(id,flagSVG(n.flag||{},''))}</span>`;
    if(k==='pattern')return `<span class="cz-pt prc-pt">${czPatSVG(id,hash(n.name||'')%9973,1)}</span>`;
    if(k==='pin')return `<svg class="prc-pin" viewBox="35.5 1.5 49 49" aria-hidden="true">${SHOP_PIN[id]}</svg>`;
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
function ppcOpen(g){const n=S.nation;if(!n||!PPC_CRATES.some(c=>c[0]===g))return false;const b=ppcBits(n),k=1<<(g-1);if(b&k)return true;const m=clone(n);m.ppc=b|k;commit(m);return true;}
/* what the Par Pari page is lent for the crates (2026-12-20-par-pari.js puts it in the page's lend as ppc) */
function ppcLend(){return {crates:PPC_CRATES,gn:PPC_GN,bits:()=>ppcBits(S.nation),open:g=>ppcOpen(g),fig:id=>ppcFig(id,S.nation),
  name:id=>(UNLOCKS[id]||{}).n||id,kind:id=>(UNLOCKS[id]||{}).k||'',ach:()=>Object.assign({},ACH_TIER.o),customise:()=>go('customise')};}
/* the browser check's window into the crates (test/colosseum-e2e.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ppc={PPC_CRATES,PPC_IDS,ppcBits,ppcIds,ppcFig:(id,n)=>ppcFig(id,n),ppcOpen,unlocksOf,unlockHow,ACH_BY_ID,
  arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),stamp:(id,n)=>czStampArt(id,n),land:(n,o)=>ctgLandSVG(n,o),
  wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),czShOk,ctgMcOk,cz:n=>cz(n),czMine:()=>[...czMine()]};}catch(e){}
