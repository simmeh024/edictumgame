
/*@eager: the ranks' rewards kept (n.pprk) must outlive the first read and save, their pieces must be in cz.u from the first commit, and the cleaners drop a shield, emblem, coin face or pattern they do not know*/
/* ───────── A reward at every rank-up in Par Pari (22 December 2026; docs/par-pari.md › A reward at every rank-up) ─────────
   The owner asked (22 December 2026) for a customisation at every rank-up, Paper III to Paper II included, in the
   preseason and in every season after it, told in a pop-up the moment it is won, and never lost again when a rank is.
   The preseason is the Training School, the yard beside the Colosseum where the gladiators learned; Season I keeps its
   seven crates (2026-12-21-colosseum.js) and gets a piece at each of the fourteen rank-ups between them. The ranks count up
   from Paper III (0) to Porphyry (21); the three of Lapis (15 to 17) are new since 24 December 2026,
   and what they give is drawn in the lazy page game/lazy/pcart.js (PCL_FREE, 2026-12-30-par-pari-club.js). The lists and the ids are functions/parpari-core.js PP_RUNGS, and
   test/par-pari-rankups.test.mjs keeps this copy the same.
   The server notes the highest rank a nation has stood at in each season (rr on its ladder record); the Par Pari page
   hands it over each time it is read (pruSync) and the nation keeps it in n.pprk, one number a season, public like
   n.ppc, so others see what it wears. It only ever goes up; the save holds it to the record (ppRungKeep).
     The preseason: t-recruit; lp-i-tabula, a wax tablet in its wooden frame; sh-wicker, the wicker shield of the first
     lessons; pi-ochre; s-practice; c-rudis and e-rudis, the wooden sword; lg-s-training; ls-s-beeswax; pn-palus, the
     post every recruit struck at, beside the capital; m-graffiti, a motto scratched on a painted wall; p-stakes, the
     ropes round the yard; f-timber, the wooden stand; hx-yard, trodden earth; cn-ludus, the school seen from above;
     the school's baths for Lapis: p-dolphins, px-bathtiles, te-bathfloor;
     cd-scaffold, the Colosseum at dawn, not finished yet; cm-orichalcum, the golden brass of Roman coins; tb-palisade;
     t-firstgate, with the Gate of Life for the Card Studio and the wooden sword beside the name (both the server's).
     Season I: t-earlyriser; px-basalt, the paving outside; m-numbered, a motto over one of the numbered gates;
     po-petals, the flowers thrown from the stands; e-cornu, the curved horn; Purple and brass for the Card Studio (the
     server's); c-sica, the curved blade; s-missus, "Stans missus", an honourable draw; cf-lion, a roaring lion on the
     coin; pw-hypogeum, the tunnels under the sand as a watermark; te-flood, the arena under water for the sea fights
     (Lapis II since that rank came); pi-lapis; s-verdict, the turned thumb; f-torchlit, an arcade by torchlight.
     Season II, Olympia, has a file of its own: 2026-12-27-par-pari-olympia.js. Only its list is here, as n.pprk is as long
     as the list of seasons from the first read. */
const PRU_SEASONS=[
  ['The Training School','Par Pari’s preseason',[[1,['t-recruit']],[2,['lp-i-tabula']],[3,['sh-wicker']],[4,['pi-ochre']],[5,['s-practice']],[6,['c-rudis','e-rudis']],[7,['lg-s-training']],[8,['ls-s-beeswax']],[9,['pn-palus']],
    [10,['m-graffiti']],[11,['p-stakes']],[12,['f-timber']],[13,['hx-yard']],[14,['cn-ludus']],[15,['p-dolphins']],[16,['px-bathtiles']],[17,['te-bathfloor']],[18,['cd-scaffold']],[19,['cm-orichalcum']],[20,['tb-palisade']],[21,['t-firstgate']]]],
  ['The Colosseum','Season I of Par Pari',[[1,['t-earlyriser']],[2,['px-basalt']],[4,['m-numbered']],[5,['po-petals']],[7,['e-cornu']],[8,[]],[10,['c-sica']],[11,['s-missus']],[13,['cf-lion']],[14,['pw-hypogeum']],[16,['te-flood']],[17,['pi-lapis']],[19,['s-verdict']],[20,['f-torchlit']]]],
  ['Olympia','Season II of Par Pari',[[1,['t-pilgrim']],[2,['ps-truce']],[3,['lp-i-papyrus','a-olivegrey','lg-s-runner']],[4,['ls-s-olive']],[5,['s-marks']],[6,['tb-startline','c-discus','e-discus','hx-kiln']],[7,['pi-terracotta']],[8,['fp-runwave']],[9,['sh-boeotian','p-runners','t-swift']],
    [10,['m-stele']],[11,['cf-runner']],[12,['f-doric','cn-temple','in-olympia']],[13,['px-fluted']],[14,['te-groves']],[15,['te-moonlit','c-wrestlers','e-wrestlers','t-unbeaten']],[16,['po-moons']],[17,['pw-gamesdial']],[18,['cd-quadriga','cm-electrum','t-charioteer']],[19,['tb-torch']],[20,[]],[21,['pn-zeus','t-olivecrown']]]]];
/* when each season is played, for the line that says how a piece is won */
const PRU_WHEN=['until 27 January 2027','28 January to 27 February 2027','28 February to 27 March 2027'];
const PRU_TOP=21,PRU_IDS=PRU_SEASONS.flatMap(s=>s[2].flatMap(x=>x[1]));
/* the ranks a nation reached, a number a season, always four of them: a shorter list was kept before Lapis came, when the ranks
   from Gold III on were three lower (ppRungs, functions/parpari-core.js) */
const pruRanks=v=>{const a=Array.isArray(v)?v:[];return [0,1,2,3].map(i=>{const x=PRU_SEASONS[i]&&Number.isFinite(+a[i])?Math.max(0,Math.floor(+a[i])):0;return Math.min(PRU_TOP,a.length<4&&x>14?x+3:x);});};
const pruIds=v=>{const r=pruRanks(v);return PRU_SEASONS.flatMap((s,i)=>s[2].filter(x=>x[0]<=r[i]).flatMap(x=>x[1]));};
const pruName=r=>r>=PRU_TOP?'Porphyry':['Paper','Parchment','Vellum','Bronze','Marble','Lapis','Gold'][Math.floor(r/3)]+' '+['III','II','I'][r%3];
NORM_HOOKS.push((n,d)=>{const r=pruRanks(d&&d.pprk);if(r.some(Boolean))n.pprk=r;else delete n.pprk;});
{const U=(id,k,n)=>{UNLOCKS[id]={k,n,src:'pprank'};};
  U('t-recruit','title','the Recruit');U('lp-i-tabula','paper','Wax Tablet');U('sh-wicker','shield','Wicker shield');U('pi-ochre','ppink','Ochre');U('s-practice','stamp','Practice Makes Law');
  U('c-rudis','charge','Wooden Sword');U('e-rudis','emblem','Wooden Sword');U('lg-s-training','sign','Still in Training sign-off');U('ls-s-beeswax','seal','Beeswax');U('pn-palus','pin','the Training Post');
  U('m-graffiti','motto','Scratched on a Wall');U('p-stakes','pattern','Rope and Stakes');U('f-timber','frame','Timber Stand');U('hx-yard','mapcol','Training Yard');U('cn-ludus','cunote','The Training School');
  U('cd-scaffold','card','The Yard at Dawn');U('cm-orichalcum','cumetal','Orichalcum');U('tb-palisade','boundary','Wooden Palisade');U('p-dolphins','pattern','Dolphins');U('px-bathtiles','pptex','Bath-House Tiles');U('te-bathfloor','territory','Bath-House Floor');U('t-firstgate','title','first through the Gate');
  U('t-earlyriser','title','the Early Riser');U('px-basalt','pptex','Basalt Paving');U('m-numbered','motto','Numbered Gate');U('po-petals','pporn','Falling Petals');U('e-cornu','emblem','Cornu');
  U('c-sica','charge','Curved Blade');U('s-missus','stamp','Stans Missus');U('cf-lion','cuface','Roaring Lion');U('pw-hypogeum','ppwm','Hypogeum');U('te-flood','territory','Flooded Arena');U('pi-lapis','ppink','Lapis Blue');U('s-verdict','stamp','The Verdict');U('f-torchlit','frame','Torchlit Arcade');}
FINERY_MORE.push('tb-palisade','cd-scaffold','te-flood','te-bathfloor');
UNLOCK_SOURCES.push({earned:n=>pruIds(n&&n.pprk),how:id=>{
  for(let i=0;i<PRU_SEASONS.length;i++){const x=PRU_SEASONS[i][2].find(e=>e[1].includes(id));if(x)return `Reach ${pruName(x[0])} in ${PRU_SEASONS[i][1]} (${PRU_WHEN[i]}).`;}
  return null;}});
/* a coin's face is a kind of its own: how it is named, and who writes about it */
achUnlockWords=(f=>u=>{const U=UNLOCKS[u];return U&&U.k==='cuface'?`the ${U.n} for the face of your coins`:f(u);})(achUnlockWords);
if(typeof UL_NOTE==='object'&&!UL_NOTE.cuface)UL_NOTE.cuface=['Central Bank','the Note Studio'];
const PRU_Q=v=>(Math.round(v*10)/10).toString(),PRU_OCH='#8a5a1e',PRU_WOOD='#a9743f',PRU_BARK='#5d3b1d';

/* ── the Wicker shield of the first lessons: tall, its face woven, the rim lashed ── */
const PRU_WICK='M50,3C70,3 86,7 90,14C95,40 95,80 90,106C86,113 70,117 50,117C30,117 14,113 10,106C5,80 5,40 10,14C14,7 30,3 50,3Z';
const PRU_WICK_FACE=(()=>{const hw=y=>38.4+4.2*Math.sin(Math.PI*(y-12)/96),R='M50,6.4C69,6.4 83.6,10 87,16C91.6,41 91.6,79 87,104C83.6,110 69,113.6 50,113.6C31,113.6 16.4,110 13,104C8.4,79 8.4,41 13,16C16.4,10 31,6.4 50,6.4Z';let a='',b='',hi='';
  /* every withy a little cushion over its stake: dark under it, the light along its top */
  for(let y=13,r=0;y<=108;y+=6.1,r++){const w=hw(y),n=9,st=2*w/n;for(let i=r%2;i<=n;i+=2){const x=50-w+st*i,L=st*.98,x0=Math.max(50-w-1,x-L),x1=Math.min(50+w+1,x+L),m=(x0+x1)/2;
    a+=`M${PRU_Q(x0)},${PRU_Q(y)}Q${PRU_Q(m)},${PRU_Q(y-5)} ${PRU_Q(x1)},${PRU_Q(y)}Q${PRU_Q(m)},${PRU_Q(y+5.6)} ${PRU_Q(x0)},${PRU_Q(y)}Z`;hi+=`M${PRU_Q(x0+2.4)},${PRU_Q(y-1)}Q${PRU_Q(m)},${PRU_Q(y-3.3)} ${PRU_Q(x1-2.4)},${PRU_Q(y-1)}`;b+=`M${PRU_Q(x0+2)},${PRU_Q(y+1.6)}Q${PRU_Q(m)},${PRU_Q(y+4.2)} ${PRU_Q(x1-2)},${PRU_Q(y+1.6)}`;}}
  return `<g fill="none" stroke-linecap="round"><path d="${a}" fill="#5a3713" fill-opacity=".12" stroke="#2c1a08" stroke-width="1" stroke-opacity=".55"/><path d="${b}" stroke="#2c1a08" stroke-width="1.5" stroke-opacity=".28"/><path d="${hi}" stroke="#fff3cf" stroke-width="1.2" stroke-opacity=".6"/>`
    +`<path d="${R}" stroke="#3f2812" stroke-width="7.4"/><path d="${R}" stroke="#a9743f" stroke-width="5.6"/><path d="${R}" stroke="#e6bd84" stroke-width="1.7" transform="translate(-.5,-.9)"/><path d="${R}" stroke="#3f2812" stroke-width="6.6" stroke-linecap="butt" stroke-dasharray="1.3 5.2"/><path d="${R}" stroke="#d9a566" stroke-width="6" stroke-linecap="butt" stroke-dasharray="2.6 23.4" stroke-dashoffset="-1.4"/></g>`;})();
CZ_SHIELDS.wicker='Wicker';CZ_SH_SHOP.wicker='sh-wicker';
czShieldPath=(f=>function(s){return s==='wicker'?PRU_WICK:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);if(!a||a.s!=='wicker')return h;return h.replace(/(<path d="[^"]*" class="cz-ol"[^>]*\/>)/,m=>m+PRU_WICK_FACE);})(czArmsSVG);

/* ── the wooden sword (the rudis), the sica and the cornu: charges for the arms and emblems for the flag ── */
const PRU_CORNU=(()=>{
  /* the horn as a ribbon round a circle, thin at the mouthpiece (lower left) and wide at the bell (upper left) */
  const out=[],inn=[],N=60,A=158,B=-136;
  for(let i=0;i<=N;i++){const t=i/N,th=(A+(B-A)*t)*Math.PI/180,w=2.8+5*t+(t>.8?Math.pow((t-.8)/.2,1.7)*9.4:0),R=35+(t>.8?(t-.8)*12:0);
    out.push(PRU_Q(51+(R+w)*Math.cos(th))+','+PRU_Q(50+(R+w)*Math.sin(th)));inn.push(PRU_Q(51+(R-w)*Math.cos(th))+','+PRU_Q(50+(R-w)*Math.sin(th)));}
  return 'M'+out.join('L')+'L'+inn.reverse().join('L')+'Z';})();
czCharge=(f=>function(k,c,d,flat){
  const L=(p,w,o)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${o}"/>`;
  if(k==='rudis')return '<g transform="rotate(36 50 50)">'+czSil([['M42.6,65L41.4,21C41.4,12.6 45.4,6.4 50,2.6C54.6,6.4 58.6,12.6 58.6,21L57.4,65Z',0],['M30.6,64.6Q30.6,62.4 33,62.4H67Q69.4,62.4 69.4,64.6V69.4Q69.4,71.6 67,71.6H33Q30.6,71.6 30.6,69.4Z',0],['M45,71H55V88H45Z',0],[czCirc(50,92,6.4),0]],c,d,flat)
    +L('M47,61C46,46 48.4,32 47.4,15M52.8,61C54,48 51.6,36 53,17M50,58C49.6,52 50.2,47 50,43',.9,.65)+`<ellipse cx="50" cy="37" rx="1.9" ry="3.4" fill="none" stroke="${d}" stroke-width=".9" stroke-opacity=".65"/>`+L('M45,76.4L55,73.6M45,80.8L55,78M45,85.2L55,82.4',1.3,.6)+'</g>';
  if(k==='sica')return czSil([['M42.4,66.6C40.6,52 43.4,40 51,31C58.6,22 70,14.6 86,9.6C76.4,20.4 69.6,29.6 65.4,40C62,48.6 60.2,58 59.4,70.8Z',0],['M43.6,72L37.4,90',9],['M31.4,62.6L63.4,73.2',7],[czCirc(35.6,94,5.6),0]],c,d,flat)
    +L('M50.4,63C49.6,52 52,43.4 57.6,35.4C62.6,28.4 69.4,22.4 77,17.4',1.2,.65)+L('M45.6,76L39.6,74M44.2,80.4L38.2,78.4M42.8,84.8L36.8,82.8',1.2,.55);
  if(k==='cornu')return czSil([['M59.4,12L45.4,90',4],[PRU_CORNU,0],[czCirc(18.4,63.4,4.2),0]],c,d,flat)
    +L('M74.6,19.4L67.4,28M91,45L79.6,46.6M75.4,80L68.4,71.4M46.6,89.6L47.6,79.6',1.6,.6);
  return f.apply(this,arguments);
})(czCharge);
CZ_CHB.rudis='a wooden sword';CZ_CHB.sica='a curved blade';
for(const [e,n] of [['e-rudis','Wooden Sword'],['e-cornu','Cornu']]){EMBLEMS[e]=n;if(!CZ_EMBS.includes(e))CZ_EMBS.push(e);FG_EU.add(e);}
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-rudis'&&e!=='e-cornu')return f.apply(this,arguments);
  const s=r/42;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge(e.slice(2),col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);

/* ── Rope and Stakes, a banner pattern: the ropes round the yard, and behind them a recruit going at the post with his
   wooden sword ── */
const PRU_REC=(c,d,o)=>pzMan(PZ_POSE.fight,{c,d,x:c,m:c,wear:'cloth',hd:'youth',sw:1.2,hand:`<path d="M31,47.6L62,36.4Q66,36 66.4,38.4L34.4,51.6ZM33,43L38,54L35.4,55.2L30.6,44Z" fill="${c}" stroke="${d}" stroke-width="1.1"/>`,far:`<path d="M70,24C80,22 88,26 89,33C90,42 90,50 88,57C82,61 75,60 70,57C72,46 72,34 70,24Z" fill="${c}" stroke="${d}" stroke-width="1.2"/><path d="M71.4,31H88.6M72.4,38H89.4M72.4,45H89.4M71.6,52H88.6M76,25V58.4M82.6,25V59" stroke="${d}" stroke-width=".9"/>`,...o});
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-stakes')return f.apply(this,arguments);
  const id='czp'+(++czSeq),C='currentColor',D='var(--sheet,#fff)',rope=(y,s)=>`M0,${y}Q100,${y+s} 200,${y}T400,${y}`.replace('T400,'+y,`Q300,${y+s} 400,${y}`),knot=(x,y)=>`<path d="M${x-15},${y-8}H${x+15}M${x-15},${y}H${x+15}M${x-15},${y+8}H${x+15}" stroke="${D}" stroke-width="7"/><path d="M${x-15},${y-8}H${x+15}M${x-15},${y}H${x+15}M${x-15},${y+8}H${x+15}" stroke-width="5"/>`,
    stake=x=>`<path d="M${x-12},322V104L${x},76L${x+12},104V322Z" fill="${C}" stroke="${D}" stroke-width="2.4" stroke-linejoin="round"/><path d="M${x-4.6},112V310M${x+3},124V304M${x},84V96" stroke="${D}" stroke-width="1.4"/>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="400" height="320" patternUnits="userSpaceOnUse" patternTransform="translate(180,0)"><g class="pz-s" opacity=".6"><path d="M0,298H400" stroke="${C}" stroke-width="3"/><path d="M34,307H90M130,311H176M230,306H300M330,312H384" stroke="${C}" stroke-width="2.4" stroke-linecap="round"/>`
    +`<g transform="translate(34,28) scale(2.96)">${PRU_REC(C,D)}</g><path d="M318,298V58L329,40L340,58V298Z" fill="${C}" stroke="${D}" stroke-width="2.4" stroke-linejoin="round"/><path d="M311,92H347M311,101H347M311,110H347M311,119H347" stroke="${D}" stroke-width="8.6"/><path d="M311,92H347M311,101H347M311,110H347M311,119H347" stroke="${C}" stroke-width="6.4" stroke-linecap="round"/><path d="M322,140L336,150M320,156L333,163M324,128L331,133" stroke="${D}" stroke-width="2"/>`
    +`${stake(0)+stake(200)+stake(400)}<g fill="none" stroke="${C}"><path d="${rope(168,54)}${rope(244,44)}" stroke="${D}" stroke-width="13"/><path d="${rope(168,54)}${rope(244,44)}" stroke-width="9" stroke-opacity=".45"/><path d="${rope(168,54)}${rope(244,44)}" stroke-width="8.4" stroke-dasharray="4 6"/>${[0,200,400].map(x=>knot(x,168)+knot(x,244)).join('')}</g></g></pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);

/* ── two frames round the flag: the Timber Stand, round logs lashed with rope, a wicker shield and two wooden swords over
   it, and the fence of the yard at its foot; and the Torchlit Arcade, the Colosseum's wall by night, a light in every
   arch and torches along it, their flames moving (still for whoever asked for less motion) ── */
CZ_FR['f-timber']=[36,44,228,34];CZ_FR['f-torchlit']=[42,54,216,20];
const PRU_NIGHT={ln:'#1d1526',a:'#6a5876',b:'#3d3049',e:'#8f7a98',c:'#5d4c69',h0:'#ffb347',h1:'#8a2f14',m:'#1d1020',md:'#1d1020',mx:'#1d1020',p:'#2a1a2c',po:'#241a2c',fe:'#7a3a52',w:'#ffc861',s1:'#4d3e59',s2:'#382c44',sh:'#0d0814'};
const PRU_FLAME=(x,y,s,i)=>`<g transform="translate(${PRU_Q(x)},${PRU_Q(y)}) scale(${s})"><circle r="13" cy="-5" fill="#ff9d2e" fill-opacity=".16"/><circle r="8" cy="-5" fill="#ffb24a" fill-opacity=".24"/><circle r="4.6" cy="-4.4" fill="#ffd98a" fill-opacity=".34"/><path d="M-1.6,0H1.6L.9,11H-.9Z" fill="#8a5a2e" stroke="#2a1608" stroke-width=".4"/><path d="M-2.8,-1H2.8L2.2,1.6H-2.2Z" fill="#e0ae36" stroke="#5e3b0b" stroke-width=".4"/><g class="pru-fl" style="--d:${PRU_Q(-(i*.37)%1.6)}s"><path d="M0,-13C3.8,-8.8 4.2,-5 2.8,-.8H-2.8C-4.4,-4.4 -3,-7.2 -1.4,-8.8C-1.2,-7.6 -.7,-7 -.2,-6.8C.6,-8.8 .6,-10.6 0,-13Z" fill="#ff8a1f"/><path d="M.2,-8C2.2,-5.2 2,-2.8 1.2,-.8H-1.4C-2.2,-3 -1,-4.8 .2,-8Z" fill="#ffe89a"/></g></g>`;
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-timber'&&fr!=='f-torchlit')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(1);
  if(fr==='f-torchlit'){const w=ppcWall(H,id,PRU_NIGHT),B=H-18,n=Math.max(2,Math.round((B-50)/52)),h=(B-50)/n;let fl='',st='',k=0;
    for(let i=0;i<7;i++)fl+=PRU_FLAME(12+i*46,17.4,.86,k++);for(let i=0;i<n;i++)for(const x of [40,260])fl+=PRU_FLAME(x,50+i*h+h*.55,1.1,k++);
    for(let i=0;i<26;i++)st+=`M${q((i*47.3)%298)},${q((i*7.9)%15)}h.01`;return [`<rect width="300" height="22" fill="#191226"/><path d="${st}" stroke="#fff" stroke-width=".9" stroke-linecap="round" stroke-opacity=".7"/>${w[0]}${fl}`,''];}
  /* logs: one shade across the pile, one along it; a rope round every crossing */
  const L='#3f2812',log=(x,y,w,h)=>{const v=h>w,r=(v?w:h)/2;let g='';for(let i=0;i<3;i++){const t=(i+1)/4;g+=v?`M${q(x+w*t)},${q(y+6+i*9)}V${q(y+h-8-i*14)}`:`M${q(x+7+i*12)},${q(y+h*t)}H${q(x+w-9-i*17)}`;}
    return `<rect x="${q(x)}" y="${q(y)}" width="${q(w)}" height="${q(h)}" rx="${q(r*.5)}" fill="url(#${id}${v?'v':'h'})" stroke="${L}" stroke-width=".9"/><path d="${g}" stroke="${L}" stroke-width=".6" stroke-opacity=".5"/>${v?`<ellipse cx="${q(x+r)}" cy="${q(y+1.6)}" rx="${q(r)}" ry="2.6" fill="#e2b57c" stroke="${L}" stroke-width=".8"/><ellipse cx="${q(x+r)}" cy="${q(y+1.6)}" rx="${q(r*.5)}" ry="1.2" fill="none" stroke="${L}" stroke-width=".5"/>`:[x+1.8,x+w-1.8].map(X=>`<ellipse cx="${q(X)}" cy="${q(y+r)}" rx="2.6" ry="${q(r)}" fill="#e2b57c" stroke="${L}" stroke-width=".8"/><ellipse cx="${q(X)}" cy="${q(y+r)}" rx="1.2" ry="${q(r*.5)}" fill="none" stroke="${L}" stroke-width=".5"/>`).join('')}`;},
    rope=(x,y)=>`<g transform="translate(${q(x)},${q(y)}) scale(.72)"><path d="M-7.4,-7.4L7.4,7.4M-5,-8.6L8.6,5M-8.6,-5L5,8.6M7.4,-7.4L-7.4,7.4M5,-8.6L-8.6,5M8.6,-5L-5,8.6" stroke="#4a3012" stroke-width="3.2" stroke-linecap="round"/><path d="M-7.4,-7.4L7.4,7.4M-5,-8.6L8.6,5M-8.6,-5L5,8.6M7.4,-7.4L-7.4,7.4M5,-8.6L-8.6,5M8.6,-5L-5,8.6" stroke="#cfae72" stroke-width="1.9" stroke-linecap="round"/></g>`;
  let br='',fe='',fl='';for(let x=36,i=0;x<262;x+=19,i++)br+=`M${q(x)},${i%2?18:34}L${q(x+19)},${i%2?34:18}`;for(let y=52,i=0;y<H-44;y+=19,i++)for(const x of [12,288])br+=`M${q(x-5)},${q(y+(i%2?19:0))}L${q(x+5)},${q(y+(i%2?0:19))}`;
  for(let x=1.4;x<297;x+=12.4){fe+=`M${q(x)},${q(H-.6)}V${q(H-25)}L${q(x+5.6)},${q(H-31)}L${q(x+11.2)},${q(H-25)}V${q(H-.6)}Z`;fl+=`M${q(x+3.4)},${q(H-22)}V${q(H-4)}M${q(x+7.6)},${q(H-24)}V${q(H-7)}`;}
  const sword=m=>`<g transform="translate(150,25) rotate(${m*66}) scale(.52,.86) translate(-50,-54)">${czCharge('rudis','#d9a566',L,0).replace('rotate(36 50 50)','rotate(0)')}</g>`,sh=`<g transform="translate(133.2,2.6) scale(.336,.36)"><path d="${PRU_WICK}" fill="#c98f4e"/>${PRU_WICK_FACE}<circle cx="50" cy="60" r="11" fill="#8a5a2b" stroke="${L}" stroke-width="2"/><circle cx="47" cy="57" r="3.4" fill="#e6bd84"/></g>`;
  return [`<defs><linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a2e"/><stop offset=".3" stop-color="#d9a566"/><stop offset=".6" stop-color="#a9743f"/><stop offset="1" stop-color="#5a3716"/></linearGradient><linearGradient id="${id}v" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a2e"/><stop offset=".3" stop-color="#d9a566"/><stop offset=".6" stop-color="#a9743f"/><stop offset="1" stop-color="#5a3716"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2411"/><stop offset="1" stop-color="#5d3b1d"/></linearGradient></defs>`
    +`<path d="M6,14H294V${q(H-4)}H6Z" fill="url(#${id}b)"/><path d="${br}" stroke="${L}" stroke-width="5.4" stroke-linecap="round"/><path d="${br}" stroke="#b5824a" stroke-width="3.6" stroke-linecap="round"/><path d="${br}" stroke="#e2b57c" stroke-width="1" stroke-linecap="round" transform="translate(-.6,-.8)"/>`
    +log(.8,9,298.4,9.6)+log(10,34,280,9.6)+log(3,3,10.4,H-6)+log(286.6,3,10.4,H-6)+log(25,12,9.6,H-26)+log(265.4,12,9.6,H-26)+[[8.2,13.8],[291.8,13.8],[29.8,13.8],[270.2,13.8],[29.8,38.8],[270.2,38.8],[8.2,38.8],[291.8,38.8]].map(p=>rope(...p)).join('')
    +sword(1)+sword(-1)+sh+`<path d="${fe}" fill="url(#${id}h)" stroke="${L}" stroke-width=".9" stroke-linejoin="round"/><path d="${fl}" stroke="${L}" stroke-width=".6" stroke-opacity=".6"/>`+log(.8,H-20,298.4,7)+`<path d="M34.6,42.6H265.4V${q(H-32)}H34.6Z" fill="none" stroke="${L}" stroke-width="1.6"/>`,''];
})(czFrameArt);

/* ── the Training Post beside the capital: the post as the recruits dressed it, a straw body bound with rope, an old helmet
   on top, a wicker shield on one arm and a wooden sword on the other. In Customise as SVG (the marker's box, its foot at
   y 46), on the map from the same paths; the first PRU_POSTN have a line round them ── */
const PRU_POSTN=9,PRU_POST=[['M42,46.6Q60,40.6 78,46.6Q60,50.8 42,46.6Z','#d9b77e'],['M57,47V20H63V47Z','#8a5a2b'],['M44,23.4L76,21.6V25.4L44,27.2Z','#a9743f'],
  ['M53.4,20.4C56,18.6 64,18.6 66.6,20.4C68.8,26 68,32 66.4,38.6L68,43.4L63.6,41.6L60,44.4L56.4,41.6L52,43.4L53.6,38.6C52,32 51.2,26 53.4,20.4Z','#e3bf66'],
  ['M74.6,27.6L72.2,24.8L74.6,22.8L73.4,9.4Q74.4,5.4 76.6,5L79,9.4L78.8,22.4L81.4,24L79.4,27.2L79,32.4H75.4Z','#d9a566'],['M39.6,16C42.6,13.4 49,13.4 52,16C53.4,24 53.4,31 52,38.4C49,41 42.6,41 39.6,38.4C38.2,31 38.2,24 39.6,16Z','#b5371f'],
  ['M52.6,16.4Q51.4,7.4 60,7C67.4,7 68.6,12.4 68,16.4L72.4,18.2Q72.6,19.6 71,19.8H50Q48.4,19.4 48.8,18Z','#b9823a'],['M55,8.6C54,2.4 62,.4 68.4,4.4C71,6.2 71.8,9 71,11.4C68,8.4 64.4,7.6 60.4,8.4Z','#8e2a1c'],['M60.6,19.8H69.4V24.4C68.4,26.6 65,27.4 62,26.4Z','#b9823a'],
  ['M52.8,26.6Q60,28.8 67.2,26.6V28.4Q60,30.6 52.8,28.4ZM53,34Q60,36.2 67,34V35.8Q60,38 53,35.8Z','#8a5a2b'],['M56,22L57,25M60,22.4V26M64,22L63,25M56,31L56.6,33.4M60,31.4V34M64,31L63.4,33.4M56.6,38.4L56,41M60,38.8V42M63.4,38.4L64,41','S#a87b2a'],
  ['M39.8,20.4Q45.8,22.4 51.8,20.4M39.2,25.6Q45.8,27.6 52.4,25.6M39.2,30.8Q45.8,32.8 52.4,30.8M39.8,35.6Q45.8,37.6 51.8,35.6M43,14.8V39.8M48.6,14.8V39.8','S#5e1a0e'],['M45.8,24.6a2.8,2.8 0 1 0 .01,0Z','#e6bd62'],['M62.4,21.4H68.4M62.4,23.2H68.2M62.6,25H67.6M54,13.4Q60,11.4 67,13.4','S#5e3b0b']];
SHOP_PIN['pn-palus']=PRU_POST.map(([d,c],i)=>c[0]==='S'?`<path d="${d}" fill="none" stroke="${c.slice(1)}" stroke-width=".7" stroke-linecap="round"/>`:`<path d="${d}" fill="${c}"${i<PRU_POSTN?' stroke="currentColor" stroke-width=".8" stroke-linejoin="round"':''}/>`).join('');
let PRU_POSTP=null;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-palus')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-20*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+18*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    if(!PRU_POSTP)PRU_POSTP=PRU_POST.map(([d,c])=>[new Path2D(d),c]);
    const k=0.52*u;g.save();g.translate(bx-44*k,by-48*k);g.scale(k,k);g.lineJoin='round';
    g.strokeStyle=M.col.sheet;g.lineWidth=3.6;for(const [p] of PRU_POSTP.slice(0,PRU_POSTN))g.stroke(p);
    PRU_POSTP.forEach(([p,c],j)=>{if(c[0]==='S'){g.strokeStyle=c.slice(1);g.lineWidth=.7;g.stroke(p);return;}g.fillStyle=c;g.fill(p);if(j<PRU_POSTN){g.strokeStyle=M.col.ink;g.lineWidth=.9;g.stroke(p);}});g.restore();});
}});

/* ── two stamps for the decrees: Practice Makes Law, burnt into a nailed plank with a recruit at his post; and Stans
   Missus, the editor's word that both leave the sand standing: the two of them, arms up, on a tablet with its handles ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-practice'&&s!=='s-missus')return f.apply(this,arguments);
  const mono=`font-family="'IBM Plex Mono',monospace"`,D='var(--sheet,#fff)';
  if(s==='s-practice'){const c=PRU_OCH;return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-2 88 48)"><g fill="none" stroke="${c}"><path d="M6,10H170L167,23L171,38L168,56L171,72L169,86H7L9,73L5,57L8,40L5,24Z" stroke-width="2.8" stroke-linejoin="round"/>`
      +`<path d="M78,17.6C104,15 124,20 160,17.6M80,79.4C108,82 130,76.6 158,79.4" stroke-width=".9" stroke-opacity=".7"/><path d="M14,79H72" stroke-width="1.6"/></g><g fill="${c}"><path d="M13,15.4a2.1,2.1 0 1 0 .1,0ZM163,15.4a2.1,2.1 0 1 0 .1,0ZM13,76.4a2.1,2.1 0 1 0 .1,0ZM163,76.4a2.1,2.1 0 1 0 .1,0Z"/>`
      +`<g transform="translate(9,19) scale(.665)">${PRU_REC(c,D,{sw:1.8})}</g><path d="M64.6,79V27L68,21L71.4,27V79Z"/><path d="M62,37.6H74M62,41.4H74M62,45.2H74" stroke="${c}" stroke-width="2.6"/><path d="M63,39.5H73M63,43.3H73" stroke="${D}" stroke-width=".9"/><path d="M66,50L70,53M66.4,56L69.6,58" stroke="${D}" stroke-width="1"/>`
      +`<g text-anchor="middle"><text x="120" y="30.6" ${mono} font-weight="600" font-size="4.9" letter-spacing=".5">TRIED ON THE POST FIRST</text><text x="121" y="49" class="cz-st-big" font-size="12.8" letter-spacing=".2">PRACTICE</text><text x="121" y="66" class="cz-st-big" font-size="11.8">MAKES LAW</text></g></g></g></svg>`;}
  const c='#8a2f5c',O={c,d:D,x:c,m:c,wear:'belt',sw:2},P=PZ_POSE.win;
  return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-3 88 48)"><g fill="none" stroke="${c}" stroke-linejoin="round"><path d="M20,9H156V87H20Z" stroke-width="2.8"/><path d="M24.2,13.2H151.8V82.8H24.2Z" stroke-width=".9"/><path d="M20,36L5,24V72L20,60M156,36L171,24V72L156,60" stroke-width="2.4"/><path d="M28,77.4H60M116,77.4H148" stroke-width="1.4"/></g>`
    +`<g transform="translate(75,21) scale(-.62,.62)">${pzMan(P,{...O,hd:'murmillo'})}</g><g transform="translate(101,21) scale(.62)">${pzMan(P,{...O,hd:'thraex'})}</g>`
    +`<g fill="${c}"><circle cx="12" cy="48" r="2"/><circle cx="164" cy="48" r="2"/><g text-anchor="middle"><text x="88" y="24.4" ${mono} font-weight="600" font-size="4.8" letter-spacing=".5">THE EDITOR RULES</text><text x="88" y="43" class="cz-st-big" font-size="15" letter-spacing=".4">STANS</text><text x="88" y="60" class="cz-st-big" font-size="15">MISSUS</text><path d="M66,64.6H110M66,66.6H110" stroke="${c}" stroke-width=".8"/><text x="88" y="73.4" ${mono} font-size="4.4">BOTH LEAVE THE</text><text x="88" y="79" ${mono} font-size="4.4">SAND STANDING</text></g></g></g></svg>`;
})(czStampArt);

/* ── the Yard at Dawn, a nation card: the Colosseum going up against the first light, half its arches standing, the rest
   poles and planks, two men with their loads on the boards and a treadwheel crane lifting the next block
   (--pru-scaffold). It repeats across the card ── */
{const sv=(()=>{let ar='',ed='',cl='',co='',po='',pk='',br='';const st=[2,2,1,1,0,1];
  st.forEach((k,b)=>{const x=b*58;for(let r=0;r<k;r++){const y=150-r*52;ar+=`M${x},${y-52}h58v52h-58ZM${x+14},${y}V${y-22}a15,15 0 0 1 30,0V${y}Z`;ed+=`M${x+14},${y}V${y-22}a15,15 0 0 1 30,0V${y}`;cl+=`M${x-2.6},${y}v-44h5.2v44ZM${x-4.6},${y-48.4}h9.2v4.4h-9.2Z`;co+=`M${x},${y-52}h58v4h-58Z`;}
    if(k&&(st[b+1]==null?2:st[b+1])<k){const y=150-k*52;cl+=`M${x+58},${y}l-7,0l3,-5l-6,-4l2,-5h8Z`;}});
  for(let b=2;b<=6;b++){const x=b*58-1;po+=`M${x-1.5},150V${b===2?28:b===6?34:18}h3V150Z`;if(b<6){for(const y of [98,60])pk+=`M${x-5},${y-3}h66v4h-66Z`;br+=`M${x},${b%2?96:58}L${x+58},${b%2?58:96}`;if(st[b]<1)br+=`M${x},150L${x+58},100`;}}
  const c='#5b2f1c',one=h=>h.replace(/"/g,"'"),O={c,d:'#f7cf9c',x:c,m:c,wear:'cloth',hd:'youth',sw:1.6},man=(x,y,o)=>`<g transform='translate(${x},${y}) scale(.4)'>${one(pzMan(PZ_POSE.walk,{...O,...o}))}</g>`;
  const crane=`<path d='M196,58L262,-30L266,-28L204,58ZM262,-30L240,58L236,58L259,-30Z' fill='${c}'/><path d='M264,-28V12M210,42L262,-26M222,30L236,58' stroke='${c}' stroke-width='1.6' fill='none'/><circle cx='222' cy='40' r='17' fill='none' stroke='${c}' stroke-width='3.4'/><circle cx='222' cy='40' r='12.6' fill='none' stroke='${c}' stroke-width='1.2'/><path d='M222,23V57M205,40H239M210,28L234,52M234,28L210,52' stroke='${c}' stroke-width='1.6'/><path d='M255,12h18v13h-18ZM259,12L264,5L269,12' fill='#c9895a' stroke='${c}' stroke-width='1.6'/>`;
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 -36 348 186'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#d98f68'/><stop offset='1' stop-color='#9a4f36'/></linearGradient></defs>${crane}<path d='${po}' fill='#6b3a1e'/><path d='${br}' stroke='#6b3a1e' stroke-width='1.8' fill='none'/><path d='${ar}' fill='url(#g)' fill-rule='evenodd'/><path d='${ed}' fill='none' stroke='#f6c795' stroke-width='2.4'/><path d='${ed}' fill='none' stroke='#6e3422' stroke-width='.8'/>`
    +`<path d='${cl}${co}' fill='#e6a679' stroke='#7e4029' stroke-width='.8' stroke-linejoin='round'/><path d='${pk}' fill='#8a5430' stroke='#4a2412' stroke-width='.7'/>${man(122,57.6,{hand:`<path d="M34,2h24v14h-24Z" fill="${c}"/>`})}${man(306,19.6,{far:`<path d="M66,-10L78,96" stroke="${c}" stroke-width="3"/>`})}${man(240,112,{hand:`<path d="M30,-2h26v15h-26Z" fill="${c}"/>`})}<path d='M0,147H348V150H0Z' fill='#5b2f1c'/></svg>`;})();
  try{const el=document.createElement('style');el.id='pru-scaffold';el.textContent=`:root{--pru-scaffold:url("data:image/svg+xml,${encodeURIComponent(sv)}");--pru-graf:url("data:image/svg+xml,${encodeURIComponent(pruGraf())}")}`;document.head.appendChild(el);}catch(e){}}
/* the gladiator someone scratched beside the motto on the wall: only his outline, twice where the nail slipped */
function pruGraf(){const m=pzMan(PZ_POSE.fight,{c:'#0000',d:'#f6e3c6',x:'#0000',m:'#0000',wear:'belt',hd:'murmillo',sw:1.5,hand:'<path d="M34,45L62,33L65,37L36,51Z" fill="#8f2c21" stroke="#f6e3c6" stroke-width="1.5"/>',far:'<path d="M66,22C78,19 87,24 88,32C89.4,44 89.4,54 87,64C80,69 72,68 66,64C69,50 69,36 66,22ZM78,23V66M69,44H88" fill="#8f2c21" stroke="#f6e3c6" stroke-width="1.6"/>'}).replace(/fill="#0000"/g,'fill="#97301f"').replace(/"/g,"'");
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='4 -4 92 100'><g opacity='.85'>${m}</g></svg>`;}

/* ── the Flooded Arena, the land on the map: the arena under water for a sea fight, waves over every hex and a small
   galley here and there when the map is close; and the Wooden Palisade, the border as a row of logs, a rail along it ── */
/* the galley of the sea fights, 20 a hex's side: oars, hull, ram, the stern curled up, the sail with its red bars */
const PRU_SHIP=[['M-9,5L-12,10M-5.4,5.6L-8,11M-1.8,6L-4,11.4M1.8,6L0,11.4M5.4,5.6L4,11','#3a2110',.9],['M-.4,1V-14','#3a2110',1.1],['M-8,-12.4H8C9,-8 8.6,-4 7,-.6Q0,1.4 -7,-.6C-8.6,-4 -9,-8 -8,-12.4Z','#f7ead0'],['M-3.6,-12.4H-.8L-1,.5L-3.4,.2ZM3,-12.4H5.6L5,0L2.6,.4Z','#b5371f'],['M-8,-12.4H8C9,-8 8.6,-4 7,-.6Q0,1.4 -7,-.6C-8.6,-4 -9,-8 -8,-12.4Z','#3a2110',.7],
  ['M-14,-6C-17,-5.4 -17.4,-1 -14.4,1C-12,5 -8,7 -3,7H6C10,7 12.6,5 14,3L19,2.4L14.4,.6L12,1.4H-10C-13,.8 -14.6,-1.4 -13.4,-3.6Z','#7a4320'],['M-11,3.4H12','#f0c46a',.9]];let PRU_SHIPP=null;
CTG_TE.push('te-flood');MLK_TE.push('te-flood');CTG_TB.push('tb-palisade');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-flood')return f.apply(this,arguments);
  const R=HEX_R;g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  g.globalAlpha=.62;g.fillStyle='#2b7fa3';g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.fill();
  if(M.draft||M.s*HEX_W<7){g.globalAlpha=1;return;}
  g.lineCap='round';const wave=dy=>{g.beginPath();for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i]+dy;for(const [a,k] of [[-.18,-.46],[.12,0],[-.1,.46]])for(const z of [-.42,0,.42]){g.moveTo(x+(a+z-.2)*R,y+k*R);g.quadraticCurveTo(x+(a+z)*R,y+(k-.24)*R,x+(a+z+.2)*R,y+k*R);}}};
  wave(R*.09);g.globalAlpha=.5;g.strokeStyle='#154e6b';g.lineWidth=Math.max(R*.07,.8/M.s);g.stroke();wave(0);g.globalAlpha=.75;g.strokeStyle='#e3f6fb';g.lineWidth=Math.max(R*.05,.8/M.s);g.stroke();
  if(M.s*HEX_W>=11)for(const i of cells){if(((i*2654435761)>>>0)%9)continue;g.save();g.translate(MAP.cx[i],MAP.cy[i]);g.scale(R/20,R/20);g.globalAlpha=1;g.lineJoin='round';
    if(!PRU_SHIPP)PRU_SHIPP=PRU_SHIP.map(([d,c,w])=>[new Path2D(d),c,w]);for(const [p,c,w] of PRU_SHIPP){if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke(p);}else{g.fillStyle=c;g.fill(p);}}g.restore();}
  g.globalAlpha=1;
})(ctgFinish);
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-palisade')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R,W=Math.max(R*.42,(mine?5.4:4.6)/s);
  g.lineJoin='round';g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.lineCap='butt';
  g.strokeStyle=M.col.sheet;g.globalAlpha=.85;g.lineWidth=W+2/s;g.stroke();g.globalAlpha=1;
  g.strokeStyle='#4a2e16';g.lineWidth=W;g.stroke();
  g.setLineDash([Math.max(R*.15,1.8/s),Math.max(R*.05,.7/s)]);g.strokeStyle='#a9743f';g.lineWidth=W*.86;g.stroke();g.strokeStyle='#e2b57c';g.lineWidth=W*.4;g.stroke();g.setLineDash([]);
  g.strokeStyle=ctgMix(col,ctgDark(M.col.sheet)?0.3:-0.45);g.lineWidth=Math.max(R*.08,1/s);g.stroke();
})(ctgBorder);
/* ── the Training Yard, a colour for the territory: earth trodden hard ── */
CTG_MC['#B5825A']=['hx-yard','Training Yard'];

/* ── the Wax Tablet, a letter paper: dark wax in its wooden frame, the letters scratched pale into it ── */
function pruTabURI(){const r=rng(hash('tabula'));let g='',o='';for(let i=0;i<16;i++){const y=(i%2?192:1)+r()*7,x=r()*300;g+=`M${PRU_Q(x)},${PRU_Q(y)}q${PRU_Q(20+r()*30)},${PRU_Q(-1.4+r()*2.8)} ${PRU_Q(50+r()*60)},0`;}
  for(let y=34;y<180;y+=24)for(let x=30;x<360;x+=8+r()*9)if(r()>.35)o+=`M${PRU_Q(x)},${PRU_Q(y)}l${PRU_Q(-3+r()*7)},${PRU_Q(8+r()*5)}`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200' preserveAspectRatio='none'><path d='${g}' fill='none' stroke='#3a2110' stroke-width='.8' stroke-opacity='.6'/><path d='${o}' stroke='#f3e6c8' stroke-width='1' stroke-opacity='.07' stroke-linecap='round'/></svg>`)}")`;}
LP_X['lp-i-tabula']={n:'Wax Tablet',bg:'#332b25',ink:'#f3e6c8',bd:'#8a5a2e',acc:'#e0ac68',g:'T',ff:'Georgia,serif',
  pat:pruTabURI()+',linear-gradient(90deg,#9a6a38 0,#7a4f26 8px,#2a1a0c 8px,transparent 11px),linear-gradient(270deg,#9a6a38 0,#7a4f26 8px,#2a1a0c 8px,transparent 11px),linear-gradient(180deg,#a9743f 0,#7a4f26 8px,#2a1a0c 8px,transparent 11px),linear-gradient(0deg,#8a5a2e 0,#6b4423 8px,#2a1a0c 8px,transparent 11px),radial-gradient(90% 70% at 30% 20%,rgba(255,226,170,.12),transparent 70%)',
  ps:'100% 100%,auto,auto,auto,auto,auto',pr:'no-repeat'};
{const v=LP_X['lp-i-tabula'];try{const el=document.createElement('style');el.id='lp-papers-pru';el.textContent=`.lp-i-tabula{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff}}`;document.head.appendChild(el);}catch(e){}}
/* ── Beeswax, a letter seal: honey-coloured wax, a bee pressed into it; and the sign-off of whoever is still learning ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-s-beeswax'||!n)return f.apply(this,arguments);
  return `<span class="dm-wax ls-s-beeswax" aria-hidden="true"><svg viewBox="0 0 24 24"><g fill="#fff3c4" fill-opacity=".85" stroke="#6b4410" stroke-width=".6"><ellipse cx="7.4" cy="10.4" rx="4.4" ry="2.5" transform="rotate(24 7.4 10.4)"/><ellipse cx="16.6" cy="10.4" rx="4.4" ry="2.5" transform="rotate(-24 16.6 10.4)"/></g>`
    +`<g fill="#6b4410"><circle cx="12" cy="7" r="1.9"/><ellipse cx="12" cy="13.6" rx="3" ry="5"/></g><path d="M9.4,11.6H14.6M9.1,14H14.9M9.8,16.4H14.2" stroke="#f3cf6b" stroke-width="1"/><path d="M11.2,5.4L10,3.6M12.8,5.4L14,3.6" stroke="#6b4410" stroke-width=".7" stroke-linecap="round"/></svg></span>`;})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-s-beeswax']='#D69A22';
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-s-training')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc"><span class="dm-sig-c">Yours, still in training,</span>${who}</span>`;})(dmSignN);

/* ── money: the training school seen from above (its cells round the yard, the practice arena in the middle) as a
   banknote engraving; orichalcum for the coin; and a roaring lion for the coin's face ── */
CU_PATS.ludus='The Training School';CU_LOCK.pat.ludus='cn-ludus';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='ludus')return f.apply(this,arguments);
  let c='';for(let x=5;x<44;x+=4.75)c+=`M${PRU_Q(x)} 1V4.4M${PRU_Q(x)} 27.6V31`;for(let y=8;y<28;y+=4)c+=`M1 ${y}H4.4M43.6 ${y}H47`;
  return `<pattern id="${id}" width="48" height="32" patternUnits="userSpaceOnUse"><path d="M1 1H47V31H1ZM4.4 4.4H43.6V27.6H4.4Z" fill="none" stroke="${ink}" stroke-width=".55"/><path d="${c}" stroke="${ink}" stroke-width=".4"/><path d="M6.8 6.8H41.2V25.2H6.8Z" fill="none" stroke="${ink}" stroke-width=".8" stroke-dasharray=".5 1.5"/>`
    +`<g fill="none" stroke="${ink}" stroke-width=".5"><ellipse cx="24" cy="16" rx="14" ry="7.8"/><ellipse cx="24" cy="16" rx="12" ry="6.3"/><ellipse cx="24" cy="16" rx="8.4" ry="3.9" stroke-width=".35"/></g><path d="M10 16H12M36 16H38M24 8.2V9.7M24 22.3V23.8" stroke="${ink}" stroke-width=".7"/><g fill="${ink}"><circle cx="9.2" cy="9.2" r=".8"/><circle cx="38.8" cy="9.2" r=".8"/><circle cx="9.2" cy="22.8" r=".8"/><circle cx="38.8" cy="22.8" r=".8"/></g></pattern>`;
})(cuPattern);
CU_METALS.orichalcum=['Orichalcum','#CDB04B','#6B5A1C'];CU_LOCK.met.orichalcum='cm-orichalcum';
CU_CEMB.lion='Roaring lion';CU_LOCK.emb.lion='cf-lion';
/* the lion from the front, its mane in points round it, the jaws wide open (dev the device's colour, field the coin's) */
CU_FACE.lion=(dev,field,deep)=>{const pale=cuMix(dev,field,.42);let hair='';
  for(let i=0;i<22;i++){const a=i*Math.PI/11+.14,r=11.4+(i%2);hair+=`M${PRU_Q(60+r*Math.cos(a))} ${PRU_Q(46+r*Math.sin(a))}L${PRU_Q(60+(r+3.6)*Math.cos(a+.12))} ${PRU_Q(46+(r+3.6)*Math.sin(a+.12))}`;}
  return `<path d="${czStarPts(60,46,15,18,13.8,-90)}" fill="${dev}" stroke="${dev}" stroke-width=".8" stroke-linejoin="round"/><path d="${hair}" stroke="${field}" stroke-width=".7" stroke-opacity=".65" stroke-linecap="round"/><g fill="${dev}" stroke="${field}" stroke-width=".7"><circle cx="51.4" cy="37" r="2.8"/><circle cx="68.6" cy="37" r="2.8"/></g>`
    +`<path d="M60 34.6C65.6 34.6 69.8 37.6 69.8 42.4C69.8 46 68.4 47.8 68 51C67.4 56.4 64.2 59.6 60 59.6C55.8 59.6 52.6 56.4 52 51C51.6 47.8 50.2 46 50.2 42.4C50.2 37.6 54.4 34.6 60 34.6Z" fill="${pale}" stroke="${dev}" stroke-width=".6"/>`
    +`<path d="M52.4 39.6L58 42.2M67.6 39.6L62 42.2" stroke="${deep}" stroke-width="1.3" stroke-linecap="round"/><path d="M53.6 42.6q2 -1 3.6 .6q-2 1 -3.6 -.6ZM66.4 42.6q-2 -1 -3.6 .6q2 1 3.6 -.6Z" fill="${deep}"/><path d="M58.6 41.6V46M61.4 41.6V46" stroke="${dev}" stroke-width=".5"/><path d="M57 46H63L61.4 48.6H58.6Z" fill="${deep}"/>`
    +`<path d="M54.8 50.4C57 48.8 63 48.8 65.2 50.4C65.4 55 63 57.8 60 57.8C57 57.8 54.6 55 54.8 50.4Z" fill="${deep}"/><path d="M56 50L57 53L58 49.6ZM62 49.6L63 53L64 50ZM57.2 57L58 54.6L58.9 57.4ZM61.1 57.4L62 54.6L62.8 57Z" fill="${field}"/><path d="M54 48.6L48.6 47.6M54 50.4L48.8 51M66 48.6L71.4 47.6M66 50.4L71.2 51" stroke="${field}" stroke-width=".45" stroke-linecap="round"/>`;};

/* ── the passport: ochre for the entry stamp; Basalt Paving, the irregular black stones of a Roman street, for the
   cover; Falling Petals, the flowers thrown from the stands, round the cover's edge, a few of them drifting down; and
   the Hypogeum, the tunnels and lifts under the arena from above, as the pages' watermark ── */
PP_INK['pi-ochre']='#b5741a';PP_INK['pi-lapis']='#24499f';
let PRU_BASALT=null;
function pruBasalt(){
  if(PRU_BASALT)return PRU_BASALT;
  /* hexagons with every corner pushed about, the same way for each stone that shares it */
  const W=46,H=40,jit=(x,y)=>{const h=hash(Math.round(x)+'b'+Math.round(y));return [x+((h%1000)/1000-.5)*17,y+((Math.floor(h/1000)%1000)/1000-.5)*15];};let joint='',tone=['','',''];
  for(let r=-1;r<13;r++)for(let c=-1;c<8;c++){const cx=c*W+(r%2?W/2:0),cy=r*H*.86,p=[];
    for(let k=0;k<6;k++){const a=(k*60-90)*Math.PI/180;p.push(jit(cx+W/Math.sqrt(3)*Math.cos(a),cy+W/Math.sqrt(3)*Math.sin(a)).map(PRU_Q).join(','));}
    const d='M'+p.join('L')+'Z';joint+=d;tone[hash('t'+r+','+c)%3]+=d;}
  return PRU_BASALT={joint,tone};
}
ppTexture=(f=>function(x,id,col){
  if(x!=='px-basalt')return f.apply(this,arguments);
  const B=pruBasalt();
  return [`<filter id="${id}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .7 0"/></filter><linearGradient id="${id}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>`,
    `<path d="${B.tone[0]}" fill="#000" fill-opacity=".26"/><path d="${B.tone[1]}" fill="#000" fill-opacity=".12"/><path d="${B.tone[2]}" fill="#fff" fill-opacity=".06"/><rect width="300" height="420" filter="url(#${id}t)" opacity=".36"/><path d="${B.joint}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="3.6" stroke-linejoin="round"/><path d="${B.joint}" transform="translate(1.3,1.6)" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="1" stroke-linejoin="round"/><rect width="300" height="420" fill="url(#${id}p)"/>`];
})(ppTexture);
const PRU_PETAL='M0-5C1-8 5-6 5-2 5 3 2 6 0 7-2 6-5 3-5-2-5-6-1-8 0-5Z';
const PRU_PETALS=(()=>{const r=rng(hash('petals')),o=[];
  for(let i=0;i<30;i++)o.push([16+i*9.3+r()*5,14+r()*r()*40,r()*360,.7+r()*.6]);
  for(let i=0;i<13;i++)for(const s of [0,1])o.push([s?270+r()*18:12+r()*18,58+i*24+r()*12,r()*360,.6+r()*.5]);
  for(let i=0;i<26;i++)o.push([16+i*10.8+r()*5,392+r()*16,r()*360,.65+r()*.5]);return o;})();
ppOrnament=(f=>function(o,paint){
  if(o!=='po-petals')return f.apply(this,arguments);
  const P=([x,y,a,s])=>`<path d="${PRU_PETAL}" transform="translate(${PRU_Q(x)},${PRU_Q(y)}) rotate(${Math.round(a)}) scale(${PRU_Q(s)})"/>`;
  /* and a whole rose in each corner: the petals folded round one another, two leaves behind them */
  const rose=(x,y,a)=>{let d=pzLeaf(4,9,.9,19,5.4)+pzLeaf(-4,9,2.24,19,5.4);for(let i=0;i<5;i++){const t=(i*72-90)*Math.PI/180,p=(r,o)=>PRU_Q(r*Math.cos(t+o))+','+PRU_Q(r*Math.sin(t+o));d+=`M${p(5,-.36)}C${p(8,-.7)} ${p(14,-.62)} ${p(14.4,-.2)}Q${p(13.6,-.04)} ${p(12.6,0)}Q${p(13.6,.04)} ${p(14.4,.2)}C${p(14,.62)} ${p(8,.7)} ${p(5,.36)}Q${p(5.4,0)} ${p(5,-.36)}Z`;}return `<g transform="translate(${x},${y}) rotate(${a})"><path d="${d}M0,-3.5a3.5,3.5 0 1 0 .01,0Z"/></g>`;};
  let s=`<g fill="${paint}">${PRU_PETALS.map(P).join('')}${rose(28,28,-45)}${rose(272,28,45)}${rose(28,390,-135)}${rose(272,390,135)}</g>`;
  /* the drifting ones only on the foil itself, not on its shadow or its highlight */
  if(!/^(#fff|rgba\()/i.test(String(paint)))s+=`<g class="pru-pets" fill="${paint}">${[[46,0],[96,3.1],[214,1.5],[256,4.4],[138,5.6]].map(([x,d],i)=>`<g transform="translate(${x},0)"><g class="pru-pet" style="--d:${-d}s;--t:${7+i%3}s"><path d="${PRU_PETAL}"/></g></g>`).join('')}</g>`;
  return s;
})(ppOrnament);
ppWmBld=(f=>function(w,n,ink){
  if(w!=='pw-hypogeum')return f.apply(this,arguments);
  const E=(rx,ry,sw,x)=>`<ellipse cx="150" cy="215" rx="${rx}" ry="${ry}" stroke-width="${sw}"${x||''}/>`;let cells='';
  for(let i=0;i<44;i++){const a=i*Math.PI/22,c=Math.cos(a),s=Math.sin(a);if(Math.abs(c)<.16||Math.abs(s)<.1)continue;cells+=`M${PRU_Q(150+58*c)},${PRU_Q(215+84*s)}L${PRU_Q(150+68*c)},${PRU_Q(215+96*s)}`;}
  return `<g opacity=".15" fill="none" stroke="${ink}">${E(76,106,3)}${E(68,96,1.4)}${E(58,84,1.4)}${E(44,74,2,' stroke-dasharray="17 5"')}${E(31,66,2,' stroke-dasharray="13 5"')}<path d="${cells}" stroke-width="1.2"/><path d="M142,133V206H134M142,297V224H134M158,133V206H166M158,297V224H166" stroke-width="2.4"/><path d="M146,142H154V152H146ZM146,162H154V172H146ZM146,182H154V192H146ZM146,238H154V248H146ZM146,258H154V268H146ZM146,278H154V288H146Z" stroke-width="1.2"/><path d="M92,210H128M92,220H128M172,210H208M172,220H208" stroke-width="1.6"/></g>`;
})(ppWmBld);

/* ── each piece as the pop-up and the road on the Par Pari page show it, with a line saying what it is ── */
function pruFig(id,n){
  const u=UNLOCKS[id];if(!u||!n)return '';const k=u.k,of=m=>Object.keys(m).find(x=>m[x]===id);
  try{
    if(k==='shield')return czArmsSVG({...Object.assign({d:'plain',t:['gules','argent'],c:'',ct:'argent',m:0,on:1},cz(n).a||{}),s:of(CZ_SH_SHOP)});
    if(k==='card')return `<span class="pru-card shop-cm ${id}"></span>`;
    if(k==='ppink')return `<svg class="prc-ps" viewBox="0 0 122 66" aria-hidden="true">${ppStampBody({sh:'ps-round',bd:'pb-single',ink:id,ic:'',t1:n.name,t2:'ADMITTED',nm:n.name},Date.now(),'pruink'+(++czSeq),false)}</svg>`;
    if(k==='motto')return `<span class="cz-mf mf-${id.slice(2)} pru-mf">${esc(String(n.motto||'Your motto').slice(0,40))}</span>`;
    if(k==='pptex'||k==='pporn'){const d=ppDesign(n);return `<span class="pru-pass">${ppCoverSVG(n,{...d.c,...(k==='pptex'?{tex:id}:{orn:id})},{})}</span>`;}
    if(k==='ppwm')return `<svg class="pru-wm" viewBox="60 95 180 240" aria-hidden="true"><rect x="60" y="95" width="180" height="240" fill="#f6efdf"/><g opacity="3">${ppWmBld(id,n,'#5b2a4a').replace('opacity=".15"','opacity=".6"')}</g></svg>`;
    if(k==='cunote')return cuNoteSVG(n,shopCbCur(n,{pat:of(CU_LOCK.pat)},{}),{cls:'prc-note',label:`A banknote in the ${u.n} engraving`});
    if(k==='cumetal')return cuCoinSVG(n,shopCbCur(n,{},{met:of(CU_LOCK.met)}),{label:`A coin in ${u.n.toLowerCase()}`});
    if(k==='cuface')return cuCoinSVG(n,shopCbCur(n,{},{emb:of(CU_LOCK.emb)}),{label:`A coin with a ${u.n.toLowerCase()} on its face`});
    if(k==='fpat')return `<span class="prc-flag">${flagSVG(Object.assign({},n.flag||{},{p:of(FG_PU)}),'')}</span>`;
    if(k==='inscription'&&id!=='in-ludi')return '<span class="prc-ins pro-ins"><b>UNDER THE SACRED TRUCE</b><i>Let the bearer pass: on its way to the games.</i></span>';
  }catch(e){return '';}
  return ppcFig(id,n);
}
/* the ladder record's ranks (rr) as the page read them: what is higher is kept for good, and what came with it goes back
   to the page for its pop-up, [{k: the season, a: the rank before, b: the rank now}]. The pop-up tells of the pieces, so
   the usual toast of a save that unlocks something leaves them out.
   Nothing before the nation's own save has been read (S.ownIn, connect), here and in pptSync and ppoSync: this browser's
   copy can be older than that save (a page left while saving never hears that it landed), and the save then replaces it,
   with whatever was put in it meanwhile. The page asks again when it is drawn (keep, game/lazy/parpari.js). And nothing
   is told that was not taken: a tab that let another play, or a closed region, commits nothing */
function pruSync(rr){
  const n=S.nation;if(!n||n.npc||OBS||!S.ownIn||!Array.isArray(rr))return [];
  const was=pruRanks(n.pprk),now=pruRanks(rr),out=now.map((v,k)=>({k,a:was[k],b:v})).filter(x=>x.b>x.a);
  if(!out.length)return [];
  const m=clone(n);m.pprk=was.map((v,i)=>Math.max(v,now[i]));commit(m);if(S.nation!==m)return [];
  try{ULK.ids=ULK.ids.filter(id=>!PRU_IDS.includes(id));if(!ULK.ids.length)clearTimeout(ULK.t);}catch(e){}
  return out;
}
/* what the Par Pari page is lent for the ranks' rewards (2026-12-20-par-pari.js puts it in the page's lend as rungs) */
function pruLend(){return {seasons:PRU_SEASONS,top:PRU_TOP,ranks:()=>pruRanks(S.nation&&S.nation.pprk),sync:rr=>pruSync(rr),fig:id=>pruFig(id,S.nation),
  name:id=>(UNLOCKS[id]||{}).n||id,show:id=>unlockShow(id),customise:()=>go('customise'),olive:PRO_OLIVE,pz:PZ_KIT,
  /* the secret achievement of a season's last rank, once it is won: by season */
  medal:{2:()=>({n:'Crowned at Olympia',d:`${ACH_TIER.o.n} achievement · ${ACH_TIER.o.p} prestige`})}};}
/* the browser check's window into the rewards (test/par-pari-rankups-e2e.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.pru={PRU_SEASONS,PRU_IDS,pruRanks,pruIds,pruName,pruFig:(id,n)=>pruFig(id,n),pruSync,unlocksOf,unlockHow,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),
  pat:(p,s)=>czPatSVG(p,s),stamp:(id,n)=>czStampArt(id,n),land:(n,o)=>ctgLandSVG(n,o),coin:(n,c)=>cuCoinSVG(n,shopCbCur(n,{},c),{label:''}),note:(n,c)=>cuNoteSVG(n,shopCbCur(n,c,{}),{label:''}),cover:(n,d)=>ppCoverSVG(n,d,{}),design:n=>ppDesign(n),wm:(id,n,ink)=>ppWmBld(id,n,ink),
  czShOk,ctgMcOk,cz:n=>cz(n),cuOf:n=>cuOf(n)};}catch(e){}
