
/*@eager: the ranks' rewards kept (n.pprk) must outlive the first read and save, their pieces must be in cz.u from the first commit, and the cleaners drop a shield, emblem, coin face or pattern they do not know*/
/* ───────── A reward at every rank-up in Par Pari (22 December 2026; docs/par-pari.md › A reward at every rank-up) ─────────
   The owner asked (22 December 2026) for a customisation at every rank-up, Paper III to Paper II included, in the
   preseason and in every season after it, told in a pop-up the moment it is won, and never lost again when a rank is.
   The preseason is the Training School, the yard beside the Colosseum where the gladiators learned; Season I keeps its
   six crates (2026-12-21-colosseum.js) and gets a piece at each of the twelve rank-ups between them. The ranks count up
   from Paper III (0) to Porphyry (18). The lists and the ids are functions/parpari-core.js PP_RUNGS, and
   test/par-pari-rankups.test.mjs keeps this copy the same.
   The server notes the highest rank a nation has stood at in each season (rr on its ladder record); the Par Pari page
   hands it over each time it is read (pruSync) and the nation keeps it in n.pprk, [the preseason, Season I], public like
   n.ppc, so others see what it wears. It only ever goes up; the save holds it to the record (ppRungKeep).
     The preseason: t-recruit; lp-i-tabula, a wax tablet in its wooden frame; sh-wicker, the wicker shield of the first
     lessons; pi-ochre; s-practice; c-rudis and e-rudis, the wooden sword; lg-s-training; ls-s-beeswax; pn-palus, the
     post every recruit struck at, beside the capital; m-graffiti, a motto scratched on a painted wall; p-stakes, the
     ropes round the yard; f-timber, the wooden stand; hx-yard, trodden earth; cn-ludus, the school seen from above;
     cd-scaffold, the Colosseum at dawn, not finished yet; cm-orichalcum, the golden brass of Roman coins; tb-palisade;
     t-firstgate, with the Gate of Life for the Card Studio and the wooden sword beside the name (both the server's).
     Season I: t-earlyriser; px-basalt, the paving outside; m-numbered, a motto over one of the numbered gates;
     po-petals, the flowers thrown from the stands; e-cornu, the curved horn; Purple and brass for the Card Studio (the
     server's); c-sica, the curved blade; s-missus, "Stans missus", an honourable draw; cf-lion, a roaring lion on the
     coin; pw-hypogeum, the tunnels under the sand as a watermark; te-flood, the arena under water for the sea fights;
     f-torchlit, an arcade by torchlight. */
const PRU_SEASONS=[
  ['The Training School','Par Pari’s preseason',[[1,['t-recruit']],[2,['lp-i-tabula']],[3,['sh-wicker']],[4,['pi-ochre']],[5,['s-practice']],[6,['c-rudis','e-rudis']],[7,['lg-s-training']],[8,['ls-s-beeswax']],[9,['pn-palus']],
    [10,['m-graffiti']],[11,['p-stakes']],[12,['f-timber']],[13,['hx-yard']],[14,['cn-ludus']],[15,['cd-scaffold']],[16,['cm-orichalcum']],[17,['tb-palisade']],[18,['t-firstgate']]]],
  ['The Colosseum','Season I of Par Pari',[[1,['t-earlyriser']],[2,['px-basalt']],[4,['m-numbered']],[5,['po-petals']],[7,['e-cornu']],[8,[]],[10,['c-sica']],[11,['s-missus']],[13,['cf-lion']],[14,['pw-hypogeum']],[16,['te-flood']],[17,['f-torchlit']]]]];
const PRU_TOP=18,PRU_IDS=PRU_SEASONS.flatMap(s=>s[2].flatMap(x=>x[1]));
const pruRanks=v=>PRU_SEASONS.map((_,i)=>{const x=Array.isArray(v)&&Number.isFinite(+v[i])?Math.floor(+v[i]):0;return Math.max(0,Math.min(PRU_TOP,x));});
const pruIds=v=>{const r=pruRanks(v);return PRU_SEASONS.flatMap((s,i)=>s[2].filter(x=>x[0]<=r[i]).flatMap(x=>x[1]));};
const pruName=r=>r>=PRU_TOP?'Porphyry':['Paper','Parchment','Vellum','Bronze','Marble','Gold'][Math.floor(r/3)]+' '+['III','II','I'][r%3];
NORM_HOOKS.push((n,d)=>{const r=pruRanks(d&&d.pprk);if(r.some(Boolean))n.pprk=r;else delete n.pprk;});
{const U=(id,k,n)=>{UNLOCKS[id]={k,n,src:'pprank'};};
  U('t-recruit','title','the Recruit');U('lp-i-tabula','paper','Wax Tablet');U('sh-wicker','shield','Wicker shield');U('pi-ochre','ppink','Ochre');U('s-practice','stamp','Practice Makes Law');
  U('c-rudis','charge','Wooden Sword');U('e-rudis','emblem','Wooden Sword');U('lg-s-training','sign','Still in Training sign-off');U('ls-s-beeswax','seal','Beeswax');U('pn-palus','pin','the Training Post');
  U('m-graffiti','motto','Scratched on a Wall');U('p-stakes','pattern','Rope and Stakes');U('f-timber','frame','Timber Stand');U('hx-yard','mapcol','Training Yard');U('cn-ludus','cunote','The Training School');
  U('cd-scaffold','card','The Yard at Dawn');U('cm-orichalcum','cumetal','Orichalcum');U('tb-palisade','boundary','Wooden Palisade');U('t-firstgate','title','first through the Gate');
  U('t-earlyriser','title','the Early Riser');U('px-basalt','pptex','Basalt Paving');U('m-numbered','motto','Numbered Gate');U('po-petals','pporn','Falling Petals');U('e-cornu','emblem','Cornu');
  U('c-sica','charge','Curved Blade');U('s-missus','stamp','Stans Missus');U('cf-lion','cuface','Roaring Lion');U('pw-hypogeum','ppwm','Hypogeum');U('te-flood','territory','Flooded Arena');U('f-torchlit','frame','Torchlit Arcade');}
FINERY_MORE.push('tb-palisade','cd-scaffold','te-flood');
UNLOCK_SOURCES.push({earned:n=>pruIds(n&&n.pprk),how:id=>{
  for(let i=0;i<PRU_SEASONS.length;i++){const x=PRU_SEASONS[i][2].find(e=>e[1].includes(id));if(x)return `Reach ${pruName(x[0])} in ${PRU_SEASONS[i][1]} (${i?'28 January to 27 February 2027':'until 27 January 2027'}).`;}
  return null;}});
/* a coin's face is a kind of its own: how it is named, and who writes about it */
achUnlockWords=(f=>u=>{const U=UNLOCKS[u];return U&&U.k==='cuface'?`the ${U.n} for the face of your coins`:f(u);})(achUnlockWords);
if(typeof UL_NOTE==='object'&&!UL_NOTE.cuface)UL_NOTE.cuface=['Central Bank','the Note Studio'];
const PRU_Q=v=>(Math.round(v*10)/10).toString(),PRU_OCH='#8a5a1e',PRU_WOOD='#a9743f',PRU_BARK='#5d3b1d';

/* ── the Wicker shield of the first lessons: tall, its face woven, the rim lashed ── */
const PRU_WICK='M50,3C70,3 86,7 90,14C95,40 95,80 90,106C86,113 70,117 50,117C30,117 14,113 10,106C5,80 5,40 10,14C14,7 30,3 50,3Z';
const PRU_WICK_FACE=(()=>{const hw=y=>38.4+4.2*Math.sin(Math.PI*(y-12)/96);let st='',a='',b='';
  for(let k=-3;k<=3;k++){let d='';for(let y=10;y<=110;y+=10)d+=(y===10?'M':'L')+PRU_Q(50+k*hw(y)/3.3)+','+y;st+=d;}
  for(let y=14,r=0;y<=108;y+=5.2,r++){const w=hw(y),n=8,s=2*w/n;let d=`M${PRU_Q(50-w)},${PRU_Q(y)}`;for(let i=0;i<n;i++)d+=`q${PRU_Q(s/2)},${(i+r)%2?-3:3} ${PRU_Q(s)},0`;if(r%2)a+=d;else b+=d;}
  return `<g fill="none" stroke-linecap="round"><path d="${st}" stroke="#3f2812" stroke-width="1.6" stroke-opacity=".34"/><path d="${a}" stroke="#3f2812" stroke-width="1.5" stroke-opacity=".4"/><path d="${b}" stroke="#f3dcae" stroke-width="1.5" stroke-opacity=".38"/>`
    +`<path d="M50,6.4C69,6.4 83.6,10 87,16C91.6,41 91.6,79 87,104C83.6,110 69,113.6 50,113.6C31,113.6 16.4,110 13,104C8.4,79 8.4,41 13,16C16.4,10 31,6.4 50,6.4Z" stroke="${PRU_WOOD}" stroke-width="5"/>`
    +`<path d="M50,6.4C69,6.4 83.6,10 87,16C91.6,41 91.6,79 87,104C83.6,110 69,113.6 50,113.6C31,113.6 16.4,110 13,104C8.4,79 8.4,41 13,16C16.4,10 31,6.4 50,6.4Z" stroke="#3f2812" stroke-width="5" stroke-linecap="butt" stroke-dasharray="1.5 6.4"/></g>`;})();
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

/* ── Rope and Stakes, a banner pattern: pointed stakes in a row, two ropes sagging from one to the next ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-stakes')return f.apply(this,arguments);
  const id='czp'+(++czSeq),rope=(y,s)=>`M-120,${y}Q-40,${y+s} 40,${y}Q120,${y+s} 200,${y}`,knot=y=>`<path d="M27,${y-7}H53M27,${y}H53M27,${y+7}H53" stroke-width="5"/>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="160" height="320" patternUnits="userSpaceOnUse">`
    +`<path d="M29,320V78L40,54L51,78V320Z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M36,92V312M44,104V300" stroke="currentColor" stroke-width="1.4" stroke-opacity=".5"/>`
    +`<g fill="none" stroke="currentColor"><path d="${rope(128,44)}${rope(210,44)}" stroke-width="8" stroke-opacity=".35"/><path d="${rope(128,44)}${rope(210,44)}" stroke-width="7" stroke-dasharray="3 6"/>${knot(128)}${knot(210)}</g></pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);

/* ── two frames round the flag: the Timber Stand, beams and braces with the nails showing; and the Torchlit Arcade, the
   Colosseum's arches at night, a torch on every other pier, its flame moving (still for whoever asked for less motion) ── */
CZ_FR['f-timber']=[20,20,260];CZ_FR['f-torchlit']=[24,24,252];
const PRU_FLAME=(x,y,s,i)=>`<g transform="translate(${PRU_Q(x)},${PRU_Q(y)}) scale(${s})"><circle r="9" cy="-5" fill="#ff9d2e" fill-opacity=".2"/><circle r="5.4" cy="-4.4" fill="#ffc861" fill-opacity=".28"/><path d="M-1.5,0H1.5L.9,8H-.9Z" fill="#8a5a2e"/><path d="M-2.4,-.6H2.4V1H-2.4Z" fill="#c9a227"/><g class="pru-fl" style="--d:${PRU_Q(-(i*.37)%1.6)}s"><path d="M0,-11C3.4,-7.4 3.6,-4.4 2.4,-.6H-2.4C-3.8,-3.8 -2.6,-6.2 -1.2,-7.4C-1,-6.4 -.6,-6 -.2,-5.8C.5,-7.4 .5,-9 0,-11Z" fill="#ff8a1f"/><path d="M.2,-6.6C1.8,-4.4 1.6,-2.4 1,-.6H-1.2C-1.8,-2.6 -.8,-4 .2,-6.6Z" fill="#ffe28a"/></g></g>`;
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-timber'&&fr!=='f-torchlit')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(1);
  if(fr==='f-timber'){
    const beam=(x,y,w,h)=>`<rect x="${q(x)}" y="${q(y)}" width="${q(w)}" height="${q(h)}" fill="${PRU_WOOD}" stroke="#4a2e16" stroke-width=".7"/>`;let br='',gr='',nl='';
    for(let x=6,i=0;x<290;x+=16,i++){br+=`M${x},${i%2?14:6}L${x+16},${i%2?6:14}M${x},${q(H-(i%2?14:6))}L${x+16},${q(H-(i%2?6:14))}`;nl+=`M${x},3.6h.01M${x},16.6h.01M${x},${q(H-3.6)}h.01M${x},${q(H-16.6)}h.01`;}
    for(let y=22,i=0;y<H-24;y+=15,i++){br+=`M${i%2?14:6},${q(y)}L${i%2?6:14},${q(y+15)}M${i%2?286:294},${q(y)}L${i%2?294:286},${q(y+15)}`;nl+=`M3.6,${q(y)}h.01M296.4,${q(y)}h.01`;}
    for(const y of [2.4,4.6,15.6,17.8])gr+=`M8,${y}H292M8,${q(H-y)}H292`;
    return [`<rect width="300" height="${q(H)}" fill="${PRU_BARK}"/><path d="${br}" stroke="#4a2e16" stroke-width="4.6" stroke-linecap="square"/><path d="${br}" stroke="#bb8650" stroke-width="3.2" stroke-linecap="square"/>`
      +beam(.6,.6,298.8,5.8)+beam(.6,13.8,298.8,5.6)+beam(.6,H-6.4,298.8,5.8)+beam(.6,H-19.4,298.8,5.6)+beam(.6,.6,5.8,H-1.2)+beam(13.8,13.8,5.6,H-27.6)+beam(293.6,.6,5.8,H-1.2)+beam(280.6,13.8,5.6,H-27.6)
      +`<path d="${gr}" stroke="#6b4423" stroke-width=".5" stroke-opacity=".7"/><path d="${nl}" stroke="#2e2a26" stroke-width="1.9" stroke-linecap="round"/>`,''];}
  let ar='',st='',fl='',k=0;const w=300/14;
  for(let i=0;i<14;i++){const x=i*w+w*.22,a=w*.56;ar+=`M${q(x)},21V${q(9+a/2)}a${q(a/2)},${q(a/2)} 0 0 1 ${q(a)},0V21ZM${q(x)},${q(H-3)}V${q(H-15+a/2-3)}a${q(a/2)},${q(a/2)} 0 0 1 ${q(a)},0V${q(H-3)}Z`;}
  for(let y=24;y<H-22;y+=11)st+=`M2,${q(y)}H22M278,${q(y)}H298`;
  for(let i=0;i<=14;i+=2){const x=Math.max(5,Math.min(295,i*w));fl+=PRU_FLAME(x,14.4,.95,k++)+PRU_FLAME(x,H-8,.95,k++);}
  for(let y=62;y<H-40;y+=46)fl+=PRU_FLAME(11.4,y,1.1,k++)+PRU_FLAME(288.6,y,1.1,k++);
  return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a52"/><stop offset=".5" stop-color="#33283f"/><stop offset="1" stop-color="#4a3a52"/></linearGradient></defs><rect width="300" height="${q(H)}" fill="url(#${id})"/><path d="${ar}" fill="#140f1c"/><path d="${ar}" fill="none" stroke="#8d6f8a" stroke-width=".8"/>`
    +`<path d="${st}M0,22.6H300M0,${q(H-22.6)}H300M0,4H300M0,${q(H-2.4)}H300" stroke="#6d5670" stroke-width=".9"/><rect x="1" y="1" width="298" height="${q(H-2)}" fill="none" stroke="#1d1526" stroke-width="1.6"/><rect x="23" y="23" width="254" height="${q(H-46)}" fill="none" stroke="#c9a227" stroke-width="1"/>${fl}`,''];
})(czFrameArt);

/* ── the Training Post beside the capital: the post in the yard, straw bound round it, a shield on its arm and the wooden
   sword leaning on it. In Customise as SVG (the marker's box, its foot at y 46), on the map from the same paths ── */
const PRU_POST=[['M44,46.8Q60,41.8 76,46.8Q60,50.2 44,46.8Z','#d9b77e'],['M47.6,24H72.4V27.6H47.6Z','#8a5a2b'],['M57.2,46.8V15.8L60,12.6L62.8,15.8V46.8Z','#a9743f'],
  ['M55,20.4H65V33.6H55Z','#e0bb62'],['M42.6,28.6a5.6,6.4 0 1 0 11.2,0a5.6,6.4 0 1 0 -11.2,0Z','#9c3b1b'],['M69.6,47L73,27.4Q74.6,24.4 76,27.8L72.8,47.4Z','#c98f55'],
  ['M55,22.6H65V24H55ZM55,26.4H65V27.8H55ZM55,30.2H65V31.6H55Z','#8a5a2b'],['M46.6,28.6a1.6,1.8 0 1 0 3.2,0a1.6,1.8 0 1 0 -3.2,0Z','#e3c27e'],['M68.4,41.4L74.6,42.4L74.4,43.8L68.2,42.8Z','#6b4423']];
SHOP_PIN['pn-palus']=PRU_POST.map(([d,c],i)=>`<path d="${d}" fill="${c}"${i<6?' stroke="currentColor" stroke-width=".8" stroke-linejoin="round"':''}/>`).join('');
let PRU_POSTP=null;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-palus')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-20*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+18*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    if(!PRU_POSTP)PRU_POSTP=PRU_POST.map(([d,c])=>[new Path2D(d),c]);
    const k=0.52*u;g.save();g.translate(bx-44*k,by-48*k);g.scale(k,k);g.lineJoin='round';
    g.strokeStyle=M.col.sheet;g.lineWidth=3.6;for(const [p] of PRU_POSTP.slice(0,6))g.stroke(p);
    PRU_POSTP.forEach(([p,c],j)=>{g.fillStyle=c;g.fill(p);if(j<6){g.strokeStyle=M.col.ink;g.lineWidth=.9;g.stroke(p);}});g.restore();});
}});

/* ── two stamps for the decrees: Practice Makes Law, burnt into a nailed plank; and Stans Missus, the editor's word that
   both leave the sand standing, on a tablet with its two handles ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-practice'&&s!=='s-missus')return f.apply(this,arguments);
  const mono=`font-family="'IBM Plex Mono',monospace"`;
  if(s==='s-practice')return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-2 88 48)"><g fill="none" stroke="${PRU_OCH}"><path d="M8,14H168L165,26L169,40L166,56L169,70L167,82H9L11,70L7,56L10,40L7,26Z" stroke-width="2.8" stroke-linejoin="round"/>`
    +`<path d="M16,24C50,21 70,27 104,24S150,22 160,25M16,73C46,76 84,70 116,73S150,75 160,72M14,48C18,46 24,46 28,48M148,49C152,47 158,47 162,49" stroke-width=".9" stroke-opacity=".7"/></g><g fill="${PRU_OCH}"><circle cx="17" cy="19.6" r="2.1"/><circle cx="159" cy="19.6" r="2.1"/><circle cx="17" cy="76.6" r="2.1"/><circle cx="159" cy="76.6" r="2.1"/>`
    +`<g text-anchor="middle"><text x="88" y="34" ${mono} font-weight="600" font-size="6" letter-spacing="1.2">TRIED ON THE POST FIRST</text><text x="88" y="51" class="cz-st-big" font-size="15" letter-spacing="2">PRACTICE</text><text x="88" y="67" class="cz-st-big" font-size="15" letter-spacing="1.4">MAKES LAW</text></g></g></g></svg>`;
  const c='#8a2f5c';return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-3 88 48)"><g fill="none" stroke="${c}" stroke-linejoin="round"><path d="M22,16H154V80H22Z" stroke-width="3"/><path d="M26.4,20.4H149.6V75.6H26.4Z" stroke-width="1"/><path d="M22,36L6,24V72L22,60M154,36L170,24V72L154,60" stroke-width="2.4"/><path d="M52,57.4H124M52,59.8H124" stroke-width=".9"/></g>`
    +`<g fill="${c}"><circle cx="13" cy="48" r="2"/><circle cx="163" cy="48" r="2"/><g text-anchor="middle"><text x="88" y="32.4" ${mono} font-weight="600" font-size="6" letter-spacing="1.3">THE EDITOR RULES</text><text x="88" y="51" class="cz-st-big" font-size="13" letter-spacing=".6">STANS MISSUS</text><text x="88" y="69.6" ${mono} font-size="5.4" letter-spacing=".5">BOTH LEAVE THE SAND STANDING</text></g></g></g></svg>`;
})(czStampArt);

/* ── the Yard at Dawn, a nation card: the Colosseum along its foot as it went up, half the arches still missing, poles,
   planks and a crane against the first light (--pru-scaffold) ── */
{const sv=(()=>{let ar='',pl='',pk='';const bays=[3,3,3,3,2,2,1,1];
  bays.forEach((k,b)=>{for(let r=0;r<k;r++){const y=96-(r+1)*24,x=b*27;ar+=`M${x},${y}H${x+27}V${y+24}H${x}ZM${x+7},${y+24}V${y+12}a6.5,6.5 0 0 1 13,0V${y+24}Z`;}
    if(k<3)for(let r=k;r<3;r++){const y=96-(r+1)*24,x=b*27;pk+=`M${x-1},${y+3}H${x+28}`;pl+=`M${x},${y+27}L${x+27},${y+3}`;}});
  for(let b=4;b<=8;b++)pl+=`M${b*27-.5},96V18`;
  const crane='M170,18L196,2M196,2V22M196,2L166,8M166,8L170,18V24';
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 216 96'><path d='${ar}' fill='#7a4433' fill-opacity='.72' fill-rule='evenodd'/><path d='M0,24H108M0,48H162M0,72H216' stroke='#5b3226' stroke-opacity='.5' stroke-width='1.6'/>`
    +`<path d='${pl}' stroke='#5b3a1c' stroke-opacity='.6' stroke-width='1.3' fill='none'/><path d='${pk}' stroke='#5b3a1c' stroke-opacity='.75' stroke-width='2.6'/><path d='${crane}' stroke='#5b3a1c' stroke-opacity='.75' stroke-width='1.6' fill='none'/><path d='M192.6,22h6.8v5h-6.8z' fill='#7a4a3a' fill-opacity='.8'/><path d='M0,94H216V96H0Z' fill='#5b3226' fill-opacity='.7'/></svg>`;})();
  try{const el=document.createElement('style');el.id='pru-scaffold';el.textContent=`:root{--pru-scaffold:url("data:image/svg+xml,${encodeURIComponent(sv)}")}`;document.head.appendChild(el);}catch(e){}}

/* ── the Flooded Arena, the land on the map: the arena under water for a sea fight, waves over every hex and a small
   galley here and there when the map is close; and the Wooden Palisade, the border as a row of logs, a rail along it ── */
CTG_TE.push('te-flood');MLK_TE.push('te-flood');CTG_TB.push('tb-palisade');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-flood')return f.apply(this,arguments);
  const R=HEX_R;g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  g.globalAlpha=.42;g.fillStyle='#2f86a8';g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.fill();
  if(M.draft||M.s*HEX_W<7){g.globalAlpha=1;return;}
  g.lineCap='round';g.beginPath();
  for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];for(const [a,k] of [[-.18,-.46],[.12,0],[-.1,.46]])for(const z of [-.42,0,.42]){g.moveTo(x+(a+z-.2)*R,y+k*R);g.quadraticCurveTo(x+(a+z)*R,y+(k-.2)*R,x+(a+z+.2)*R,y+k*R);}}
  g.globalAlpha=.6;g.strokeStyle='#d6f0f7';g.lineWidth=Math.max(R*.05,.8/M.s);g.stroke();
  if(M.s*HEX_W>=11)for(const i of cells){if(((i*2654435761)>>>0)%9)continue;const x=MAP.cx[i],y=MAP.cy[i]+R*.1;g.globalAlpha=.9;
    g.beginPath();g.moveTo(x-.42*R,y);g.lineTo(x+.46*R,y-.06*R);g.quadraticCurveTo(x+.3*R,y+.24*R,x,y+.24*R);g.quadraticCurveTo(x-.32*R,y+.24*R,x-.42*R,y);g.fillStyle='#5b3a1c';g.fill();
    g.beginPath();g.moveTo(x-.02*R,y-.02*R);g.lineTo(x-.02*R,y-.52*R);g.lineTo(x+.3*R,y-.14*R);g.closePath();g.fillStyle='#f4e6cf';g.fill();}
  g.globalAlpha=1;
})(ctgFinish);
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-palisade')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R,W=Math.max(R*.42,(mine?5.4:4.6)/s);
  g.lineJoin='round';g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.lineCap='butt';
  g.strokeStyle=M.col.sheet;g.globalAlpha=.85;g.lineWidth=W+2/s;g.stroke();g.globalAlpha=1;
  g.strokeStyle='#4a2e16';g.lineWidth=W;g.stroke();
  g.setLineDash([Math.max(R*.13,1.7/s),Math.max(R*.05,.7/s)]);g.strokeStyle='#bb8650';g.lineWidth=W*.84;g.stroke();g.setLineDash([]);
  g.strokeStyle=ctgMix(col,ctgDark(M.col.sheet)?0.3:-0.45);g.lineWidth=Math.max(R*.08,1/s);g.stroke();
})(ctgBorder);
/* ── the Training Yard, a colour for the territory: earth trodden hard ── */
CTG_MC['#B5825A']=['hx-yard','Training Yard'];

/* ── the Wax Tablet, a letter paper: dark wax in its wooden frame, the letters scratched pale into it ── */
LP_X['lp-i-tabula']={n:'Wax Tablet',bg:'#332b25',ink:'#f3e6c8',bd:'#8a5a2e',acc:'#e0ac68',g:'T',ff:'Georgia,serif',
  pat:'linear-gradient(90deg,#9a6a38 0,#7a4f26 8px,#2a1a0c 8px,transparent 11px),linear-gradient(270deg,#9a6a38 0,#7a4f26 8px,#2a1a0c 8px,transparent 11px),linear-gradient(180deg,#a9743f 0,#7a4f26 8px,#2a1a0c 8px,transparent 11px),linear-gradient(0deg,#8a5a2e 0,#6b4423 8px,#2a1a0c 8px,transparent 11px),radial-gradient(90% 70% at 30% 20%,rgba(255,226,170,.12),transparent 70%)',
  ps:'auto',pr:'no-repeat'};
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
PP_INK['pi-ochre']='#b5741a';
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
  let s=`<g fill="${paint}">${PRU_PETALS.map(P).join('')}</g>`;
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
const PRU_TXT={'t-recruit':'an epithet after your nation’s name','lp-i-tabula':'letter paper of dark wax in a wooden frame, your words scratched pale into it','sh-wicker':'the woven shield of the first lessons, for your arms','pi-ochre':'ink for the entry stamp you give your visitors',
  's-practice':'stamped on every edict you sign','c-rudis':'the sword of the training yard, as a charge for your arms','e-rudis':'the same sword as a flag emblem','lg-s-training':'a modest line under your letters','ls-s-beeswax':'honey-coloured wax for your letters, a bee pressed into it','pn-palus':'the post every recruit struck at, beside your capital on the map',
  'm-graffiti':'your motto scratched on a painted wall','p-stakes':'a banner pattern: the ropes round the yard','f-timber':'a frame for your flag, built like the first wooden stands','hx-yard':'your territory in trodden earth on the world map','cn-ludus':'a banknote engraving: the school seen from above','cd-scaffold':'a nation card at first light, the Colosseum still going up along its foot',
  'cm-orichalcum':'the golden brass of Roman coins, for yours','tb-palisade':'your border as a row of logs','t-firstgate':'an epithet after your nation’s name','t-earlyriser':'an epithet for whoever came for the morning hunts','px-basalt':'the black paving of a Roman street, for your passport’s cover','m-numbered':'your motto carved over one of the numbered gates',
  'po-petals':'flowers thrown from the stands, round your passport’s cover','e-cornu':'the curved horn that opened every fight, as a flag emblem','c-sica':'the curved blade of the thraex, as a charge for your arms','s-missus':'an honourable draw, stamped on every edict you sign','cf-lion':'a roaring lion on the face of your coins','pw-hypogeum':'the tunnels under the sand, as the watermark of your passport',
  'te-flood':'your land under water, as the arena was for the sea fights','f-torchlit':'the arches by torchlight round your flag, the flames moving'};
function pruFig(id,n){
  const u=UNLOCKS[id];if(!u||!n)return '';const k=u.k;
  try{
    if(k==='shield')return czArmsSVG({...Object.assign({d:'plain',t:['gules','argent'],c:'',ct:'argent',m:0,on:1},cz(n).a||{}),s:'wicker'});
    if(k==='card')return `<span class="pru-card shop-cm ${id}"></span>`;
    if(k==='ppink')return `<svg class="prc-ps" viewBox="0 0 122 66" aria-hidden="true">${ppStampBody({sh:'ps-round',bd:'pb-single',ink:id,ic:'',t1:n.name,t2:'ADMITTED',nm:n.name},Date.now(),'pruink'+(++czSeq),false)}</svg>`;
    if(k==='motto')return `<span class="cz-mf mf-${id.slice(2)} pru-mf">${esc(String(n.motto||'Your motto').slice(0,40))}</span>`;
    if(k==='pptex'||k==='pporn'){const d=ppDesign(n);return `<span class="pru-pass">${ppCoverSVG(n,{...d.c,...(k==='pptex'?{tex:id}:{orn:id})},{})}</span>`;}
    if(k==='ppwm')return `<svg class="pru-wm" viewBox="60 95 180 240" aria-hidden="true"><rect x="60" y="95" width="180" height="240" fill="#f6efdf"/><g opacity="3">${ppWmBld(id,n,'#5b2a4a').replace('opacity=".15"','opacity=".6"')}</g></svg>`;
    if(k==='cunote')return cuNoteSVG(n,shopCbCur(n,{pat:'ludus'},{}),{cls:'prc-note',label:'A banknote in the Training School engraving'});
    if(k==='cumetal')return cuCoinSVG(n,shopCbCur(n,{},{met:'orichalcum'}),{label:'A coin in orichalcum'});
    if(k==='cuface')return cuCoinSVG(n,shopCbCur(n,{},{emb:'lion'}),{label:'A coin with a roaring lion on its face'});
  }catch(e){return '';}
  return ppcFig(id,n);
}
/* the ladder record's ranks (rr) as the page read them: what is higher is kept for good, and what came with it goes back
   to the page for its pop-up, [{k: the season, a: the rank before, b: the rank now}]. The pop-up tells of the pieces, so
   the usual toast of a save that unlocks something leaves them out */
function pruSync(rr){
  const n=S.nation;if(!n||n.npc||OBS||!Array.isArray(rr))return [];
  const was=pruRanks(n.pprk),now=pruRanks(rr),out=now.map((v,k)=>({k,a:was[k],b:v})).filter(x=>x.b>x.a);
  if(!out.length)return [];
  const m=clone(n);m.pprk=was.map((v,i)=>Math.max(v,now[i]));commit(m);
  try{ULK.ids=ULK.ids.filter(id=>!PRU_IDS.includes(id));if(!ULK.ids.length)clearTimeout(ULK.t);}catch(e){}
  return out;
}
/* what the Par Pari page is lent for the ranks' rewards (2026-12-20-par-pari.js puts it in the page's lend as rungs) */
function pruLend(){return {seasons:PRU_SEASONS,top:PRU_TOP,txt:PRU_TXT,ranks:()=>pruRanks(S.nation&&S.nation.pprk),sync:rr=>pruSync(rr),fig:id=>pruFig(id,S.nation),
  name:id=>(UNLOCKS[id]||{}).n||id,show:id=>unlockShow(id),customise:()=>go('customise')};}
/* the browser check's window into the rewards (test/par-pari-rankups-e2e.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.pru={PRU_SEASONS,PRU_IDS,pruRanks,pruIds,pruName,pruFig:(id,n)=>pruFig(id,n),pruSync,unlocksOf,unlockHow,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),
  pat:(p,s)=>czPatSVG(p,s),stamp:(id,n)=>czStampArt(id,n),land:(n,o)=>ctgLandSVG(n,o),coin:(n,c)=>cuCoinSVG(n,shopCbCur(n,{},c),{label:''}),note:(n,c)=>cuNoteSVG(n,shopCbCur(n,c,{}),{label:''}),cover:(n,d)=>ppCoverSVG(n,d,{}),design:n=>ppDesign(n),wm:(id,n,ink)=>ppWmBld(id,n,ink),
  czShOk,ctgMcOk,cz:n=>cz(n),cuOf:n=>cuOf(n)};}catch(e){}
