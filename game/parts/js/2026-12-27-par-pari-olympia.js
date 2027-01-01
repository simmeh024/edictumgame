/*@eager: the pieces of Season II must be in UNLOCKS and with their cleaners from the first commit, as those of 2026-12-26-par-pari-rankups.js*/
/* ───────── Olympia: the rewards of Season II of Par Pari (23 December 2026; docs/par-pari.md › A reward at every rank-up) ─────────
   The second games go back to where games began: the sacred truce, the road to Olympia, the foot races, the chariots, the
   temple with the golden statue, and an olive branch for whoever wins. Twenty-one ranks, twenty-one rewards. The seven ranks
   that start a group each give a small crate, a chest of painted clay that opens in the rank-up's own pop-up; what is in
   it is the nation's at once, so the only thing kept is the rank (n.pprk[2], PRU_SEASONS in the part before this one).
   The word for the modern games and their five rings are protected marks: neither is used anywhere here.
     t-pilgrim; ps-truce, the disc the truce was written on; The Road to Olympia: lp-i-papyrus, a-olivegrey, lg-s-runner;
     ls-s-olive; s-marks; The Stadium: tb-startline, the stone sill the runners started from, c-discus and e-discus, the
     thrower, hx-kiln; pi-terracotta; fp-runwave, the Greek running wave; The Athletes: sh-boeotian, the shield with a bite
     out of either side, p-runners, t-swift; m-stele, a motto carved on a stone slab; cf-runner; The Temple: f-doric,
     cn-temple, in-olympia, the bearer travels under the truce; px-fluted; te-groves; The Full Moon, for the
     games were held at one: te-moonlit, c-wrestlers and e-wrestlers, t-unbeaten; po-moons, the moon's phases; pw-gamesdial,
     a dial that counts the games' years (these five drawn in game/lazy/pcart.js, PCL_FREE); The Chariot Race: cd-quadriga,
     cm-electrum, t-charioteer; tb-torch, a border a flame runs along; the Red-Figure Vase for the Card Studio (the
     server's); The Olive Crown: pn-zeus, the golden statue beside the capital, t-olivecrown, four pieces for the Card
     Studio and the olive wreath beside the name (the server's), and a secret Obsidian achievement (pp-olive). */
{const U=(id,k,n)=>{UNLOCKS[id]={k,n,src:'pprank'};};
  U('t-pilgrim','title','the Pilgrim');U('ps-truce','ppshape','Truce Disc');U('lp-i-papyrus','paper','Papyrus Roll');U('a-olivegrey','accent','Olive Grey');U('lg-s-runner','sign','By Our Fastest Runner sign-off');U('ls-s-olive','seal','Olive Wax');
  U('s-marks','stamp','On Your Marks');U('tb-startline','boundary','Starting Line');U('c-discus','charge','Discus Thrower');U('e-discus','emblem','Discus Thrower');U('hx-kiln','mapcol','Kiln Clay');U('pi-terracotta','ppink','Terracotta');
  U('fp-runwave','fpat','Running Wave');U('sh-boeotian','shield','Boeotian shield');U('p-runners','pattern','Black-Figure Runners');U('t-swift','title','the Swift');U('m-stele','motto','Carved Stone');U('cf-runner','cuface','Runner');
  U('f-doric','frame','Doric Temple');U('cn-temple','cunote','Temple Front');U('in-olympia','inscription','Sacred Truce inscription');U('px-fluted','pptex','Fluted Marble');U('te-groves','territory','Olive Groves');U('te-moonlit','territory','Moonlit Sanctuary');U('c-wrestlers','charge','Wrestlers');U('e-wrestlers','emblem','Wrestlers');U('t-unbeaten','title','the Unbeaten');U('po-moons','pporn','Phases of the Moon');U('pw-gamesdial','ppwm','The Games Dial');U('cd-quadriga','card','Four-Horse Chariot');
  U('cm-electrum','cumetal','Electrum');U('t-charioteer','title','the Charioteer');U('tb-torch','boundary','Torch Race');U('pn-zeus','pin','the Golden Statue');U('t-olivecrown','title','of the Olive Crown');}
FINERY_MORE.push('tb-startline','tb-torch','te-groves','te-moonlit','cd-quadriga','in-olympia');
achDef('pp','pp-olive','o','Crowned at Olympia','Reach Porphyry in Season II of Par Pari.',1,x=>achYes(pruRanks(x.n.pprk)[2]>=PRU_TOP),
  {fm:'bool',sec:'At the second games nobody wins gold. Climb past it anyway: a boy with a sickle has already been sent to the oldest tree.'});
const PRO_CLAY='#c8643a',PRO_GLAZE='#1c1310',PRO_LEAF='#66752c';
/* the olive wreath beside a name (oc, the server's word): one branch bent round and open at the top, its leaves in pairs */
const PRO_LEAFD=(x,y,a,L,w)=>{const c=Math.cos(a),s=Math.sin(a),p=(u,v)=>PRU_Q(x+u*c-v*s)+','+PRU_Q(y+u*s+v*c);return `M${p(0,0)}Q${p(L*.5,-w)} ${p(L,0)}Q${p(L*.5,w)} ${p(0,0)}Z`;};
const PRO_WREATH=(cx,cy,R,n,L,w)=>{let d='';for(let i=0;i<n;i++){const th=(112+i*125/(n-1))*Math.PI/180,x=cx+R*Math.cos(th),y=cy+R*Math.sin(th),t=th+Math.PI/2;
  for(const k of [.55,-.62]){d+=PRO_LEAFD(x,y,t+k,L,w)+PRO_LEAFD(2*cx-x,y,Math.PI-t-k,L,w);}}return d;};
const PRO_OLIVE=`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" d="M12,20.7C7.4,20.7 3.7,17 3.7,12.4C3.7,9.4 5.2,6.8 7.5,5.3M12,20.7C16.6,20.7 20.3,17 20.3,12.4C20.3,9.4 18.8,6.8 16.5,5.3"/><path fill="currentColor" d="${PRO_WREATH(12,12.4,8.3,6,4.2,1.15)}"/></svg>`;

/* ── the Boeotian shield: an oval with a bite out of either side, a bronze rim, studs round it ── */
const PRO_BOE='M50,3C75,3 92,20 95,47A13,13 0 0 0 95,73C92,100 75,117 50,117C25,117 8,100 5,73A13,13 0 0 0 5,47C8,20 25,3 50,3Z';
const PRO_BOE_IN=(k,q)=>`d="${PRO_BOE}" transform="translate(50 60) scale(${k} ${q}) translate(-50 -60)"`;
const PRO_BOE_FACE=(()=>{let st='',hi='';for(let i=0;i<40;i++){const a=i*Math.PI/20,x=50+41.4*Math.cos(a),y=60+53.4*Math.sin(a);if(Math.abs(y-60)<19)continue;st+=`M${PRU_Q(x)},${PRU_Q(y)}h.01`;hi+=`M${PRU_Q(x-.5)},${PRU_Q(y-.6)}h.01`;}
  return `<g fill="none" stroke-linejoin="round"><path ${PRO_BOE_IN(.935,.948)} stroke="#6b4410" stroke-width="8.6"/><path ${PRO_BOE_IN(.94,.952)} stroke="#c08a3e" stroke-width="6.6"/><path ${PRO_BOE_IN(.965,.973)} stroke="#f3cf8a" stroke-width="1.5"/><path ${PRO_BOE_IN(.85,.876)} stroke="#f0c878" stroke-width="1"/><path ${PRO_BOE_IN(.81,.842)} stroke="#000" stroke-width="1" stroke-opacity=".28"/></g>`
    +`<g fill="none" stroke-linecap="round"><path d="${st}" stroke="#5e3b0b" stroke-width="3.2"/><path d="${hi}" stroke="#ffe9b8" stroke-width="1.1"/><path d="M19,33Q28,15.6 47,12.6" stroke="#fff" stroke-width="3.4" stroke-opacity=".34"/><path d="M81,90Q73,103 57,107" stroke="#fff" stroke-width="2" stroke-opacity=".16"/></g>`;})();
CZ_SHIELDS.boeotian='Boeotian';CZ_SH_SHOP.boeotian='sh-boeotian';
czShieldPath=(f=>function(s){return s==='boeotian'?PRO_BOE:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);if(!a||a.s!=='boeotian')return h;return h.replace(/(<path d="[^"]*" class="cz-ol"[^>]*\/>)/,m=>m+PRO_BOE_FACE);})(czArmsSVG);

/* ── the discus thrower, wound up for the throw: a charge for the arms and an emblem for the flag ── */
czCharge=(f=>function(k,c,d,flat){
  return k==='discus'?`<g transform="translate(1,1)">${pzThrower(c,d,c,{sw:flat?.9:1.5})}</g>`:f.apply(this,arguments);
})(czCharge);
CZ_CHB.discus='a discus thrower';
EMBLEMS['e-discus']='Discus Thrower';if(!CZ_EMBS.includes('e-discus'))CZ_EMBS.push('e-discus');FG_EU.add('e-discus');
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-discus')return f.apply(this,arguments);
  const s=r/44;return `<g transform="translate(${(x-46*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('discus',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);

/* ── the Running Wave, a flag pattern: curling waves rolling over the foot of the flag, a line of foam under them ── */
FG_PAT.runwave=(a,b,c,d,R)=>{let w='';for(let i=-1;i<7;i++){const x=i*50+6;w+=`M${x-8},150C${x+12},150 ${x+15},132 ${x+18},124C${x+23},110 ${x+45},110 ${x+45},125C${x+45},136 ${x+30},137 ${x+30},127`;}
  return [R(0,0,300,200,a)+R(0,146,300,54,b)+`<path d="${w}" fill="none" stroke="${b}" stroke-width="8.4" stroke-linecap="round" stroke-linejoin="round"/>`+R(0,162,300,6,c||a)+R(0,176,300,6,c||a),150,60,.62];};
PATTERNS.runwave=['Running Wave',3];FG_PU.runwave='fp-runwave';FG_PFB.runwave='bi-h';FG_UNDER.runwave=0;

/* ── Black-Figure Runners, a banner pattern: the foot race round a vase, bearded men and a youth in turn, a key pattern over
   and under it. The scratched lines are the card's own ground ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-runners')return f.apply(this,arguments);
  const id='czp'+(++czSeq),R=(x,o)=>`<g transform="translate(${x},58) scale(2.02)">${pzRunner('currentColor','var(--sheet,#fff)','currentColor',{sw:1.2,...o})}</g>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="400" height="320" patternUnits="userSpaceOnUse"><g class="pz-s"><g opacity=".62">${R(0)+R(200,{hd:'youth'})}</g>`
    +`<path d="M0,16H400M0,52H400M0,254H400M0,290H400" stroke="currentColor" stroke-width="3" stroke-opacity=".6"/><path d="${pzKey(4,23,16,20)}${pzKey(4,261,16,20)}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-opacity=".6"/></g></pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);

/* ── the Doric Temple round the flag: painted as temples were, a gilt shield and two lions on red in the gable, blue
   triglyphs with a gold disc between each two, two fluted columns either side in the round, three steps under it all ── */
CZ_FR['f-doric']=[37,60,226,22];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-doric')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(1),B=H-20,ln='#7c6c50';let col='',sh='',fl='',cap='',tri='',mut='',disc='',gut='';
  for(const x of [10.8,27.6,272.4,289.2]){col+=`M${q(x-5.4)},68H${q(x+5.4)}L${q(x+6.8)},${q(B)}H${q(x-6.8)}Z`;sh+=`<path d="M${q(x-5.4)},68H${q(x+5.4)}L${q(x+6.8)},${q(B)}H${q(x-6.8)}Z" fill="url(#${id}c)"/>`;
    cap+=`M${q(x-8.4)},58.6H${q(x+8.4)}V62.8H${q(x-8.4)}ZM${q(x-7.8)},62.8H${q(x+7.8)}Q${q(x+7)},66 ${q(x+5.4)},68H${q(x-5.4)}Q${q(x-7)},66 ${q(x-7.8)},62.8Z`;for(const k of [-3.9,-1.4,1.4,3.9])fl+=`M${q(x+k)},69L${q(x+k*1.24)},${q(B)}`;}
  for(let i=0;i<14;i++){const x=6+i*21.4;tri+=`M${q(x)},45.6h9v8.6h-9Z`;mut+=`M${q(x+3)},45.6v8.6M${q(x+6)},45.6v8.6`;gut+=`M${q(x+1.4)},56.4h.01M${q(x+4.5)},56.4h.01M${q(x+7.6)},56.4h.01`;if(i<13)disc+=`M${q(x+13.2)},49.9a2,2 0 1 0 4,0a2,2 0 1 0 -4,0Z`;}
  const ak=(x,y,s)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0C-6,-1 -8,-6 -5,-8.6C-5.4,-11.6 -2.4,-14 0,-17C2.4,-14 5.4,-11.6 5,-8.6C8,-6 6,-1 0,0Z" fill="#e0ae36" stroke="#6b4806" stroke-width=".9"/><path d="M0,-1.6V-14M-3.4,-3C-4,-6 -2.4,-9 0,-11.6M3.4,-3C4,-6 2.4,-9 0,-11.6" fill="none" stroke="#6b4806" stroke-width=".7"/></g>`,
    lion=m=>`<g transform="translate(${m>0?170:130},23) scale(${m>0?.27:-.27},.27)">${pzLion('#f0d8a0','#5e1c0e','#d9a040',2.2)}</g>`;
  return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbf0"/><stop offset="1" stop-color="#dfd4ba"/></linearGradient><linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b5a3c" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a4a30" stop-opacity=".62"/></linearGradient><linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c1a12"/><stop offset="1" stop-color="#6b4632"/></linearGradient></defs><rect x="4" y="56" width="292" height="${q(B-56)}" fill="url(#${id}d)"/>`
    +`<path d="${col}" fill="#f3ecdb" stroke="${ln}" stroke-width=".7"/>${sh}<path d="${fl}" stroke="#6b5a3c" stroke-width=".7" stroke-opacity=".6"/><path d="${cap}" fill="#fbf6e8" stroke="${ln}" stroke-width=".7"/><path d="M4,68.8H17.6M20.8,68.8H34.4M265.6,68.8H279.2M282.4,68.8H296" stroke="#b4432b" stroke-width="1.2"/>`
    +`<path d="M2,43H298V58.6H2Z" fill="url(#${id})" stroke="${ln}" stroke-width=".8"/><path d="${tri}" fill="#2c5f92"/><path d="${mut}" stroke="#12304c" stroke-width=".8"/><path d="${disc}" fill="#e0ae36" stroke="#8a5f0c" stroke-width=".4"/><path d="M2,55H298" stroke="#b4432b" stroke-width="1.3"/><path d="${gut}" stroke="#2c5f92" stroke-width="1.3" stroke-linecap="round"/>`
    +`<path d="M150,6L299,43H1Z" fill="url(#${id})" stroke="${ln}" stroke-width=".9" stroke-linejoin="round"/><path d="M150,11.6L262,39.6H38Z" fill="#a83c26" stroke="#6e2416" stroke-width=".8"/><path d="M150,14.4L250,39.6" stroke="#000" stroke-opacity=".12" stroke-width="2"/>${lion(1)+lion(-1)}<circle cx="150" cy="29.6" r="8.4" fill="#e0ae36" stroke="#6b4806" stroke-width=".9"/><circle cx="150" cy="29.6" r="6" fill="none" stroke="#6b4806" stroke-width=".6"/><path d="${czStarPts(150,29.6,8,4.8,1.9,-90)}" fill="#6b4806"/><path d="M4.4,41.4H295.6" stroke="#b4432b" stroke-width="1"/>`
    +`${ak(150,8,.5)}${ak(6.6,42.6,.62)}${ak(293.4,42.6,.62)}<path d="M2,${q(B)}H298V${q(B+6.4)}H2Z" fill="#fbf6e8" stroke="${ln}" stroke-width=".7"/><path d="M1,${q(B+6.4)}H299V${q(B+13)}H1Z" fill="#ece3cd" stroke="${ln}" stroke-width=".7"/><path d="M.4,${q(B+13)}H299.6V${q(H-.4)}H.4Z" fill="#d8ccb0" stroke="${ln}" stroke-width=".7"/><rect x="35.2" y="58.8" width="229.6" height="${q(B-58.8)}" fill="none" stroke="#6b4806" stroke-width="2.6"/><rect x="35.2" y="58.8" width="229.6" height="${q(B-58.8)}" fill="none" stroke="#f0c850" stroke-width="1.3"/>`,''];
})(czFrameArt);

/* ── the Golden Statue beside the capital: the seated god of the temple in ivory and gold, a winged Victory on one hand,
   the sceptre with its eagle in the other. In Customise as SVG (the marker's box, its foot at y 47), on the map from the
   same paths ── */
const PRO_ZEUS=[['M40.6,47.8V44.6H79.4V47.8Z','#3b3742'],['M42.6,44.6V41.6H77.4V44.6Z','#d9a62e'],['M48,41.6V14.6C48,11.4 50.4,9.8 53,9.8H67C69.6,9.8 72,11.4 72,14.6V41.6Z','#6e3a18'],['M73.5,41.6V11.6H75.3V41.6Z','#d9a62e'],
  ['M53.4,21C55.6,18.6 64.4,18.6 66.6,21L66,31H54Z','#fbf1dc'],['M54.2,20.8C51,21.8 47.4,24.6 45,27L46.8,29.6C49.6,28.2 53,26.8 55.4,26ZM65.8,20.8C69,21.4 73,23.4 76,25.4L74.8,28.2C71.6,27.4 67.4,26.8 64.6,26Z','#fbf1dc'],['M52,30C56,27.6 64,27.6 68,30L69.4,36L70.6,41.6H49.4L50.6,36Z','#e7b93f'],
  ['M55.8,13C55.4,7.4 64.6,7.4 64.2,13C64.4,18 61.8,21.4 60,21.4C58.2,21.4 55.6,18 55.8,13Z','#9a6418'],['M43.2,19.4C39.6,19.6 37.4,16 37,11C40.4,12.4 42.6,14.4 43.4,16.2A1.8,1.8 0 1 1 45.8,16.2C46.6,14.4 48.8,12.4 52.2,11C51.8,16 49.6,19.6 46,19.4L47.8,28H41.4Z','#ffe08a'],['M74.4,5C75.6,5 76.2,5.8 76,7C78.4,6 81.4,7.4 82.6,12C80.6,10.8 79.8,11 79,12C78.2,11 77.2,11.2 76,12.2L76.8,15.6H72L72.8,12.2C71.6,11.2 70.6,11 69.8,12C69,11 68.2,10.8 66.2,12C67.4,7.4 70.4,6 72.8,7C72.6,5.8 73.2,5 74.4,5Z','#ffe08a'],
  ['M57,12.4C57,9.8 63,9.8 63,12.4C63,14.8 61.6,16.2 60,16.2C58.4,16.2 57,14.8 57,12.4Z','#fbf1dc'],['M55.6,11.4Q60,6.2 64.4,11.4L63.6,12.6Q60,9 56.4,12.6Z','#5f6f28'],['M61.6,19.6L67,21.4L66.8,31.4L62.6,30Z','#e7b93f'],
  ['M50,41.6L51.8,31.6L53,31.2L51.8,41.6ZM55.4,41.6L56,30.2H57.2L57,41.6ZM62.8,41.6L62.4,30.2H63.6L64.6,41.6ZM68,41.6L66.8,31.2L68,31.6L70,41.6Z','#a8720f'],['M49.6,13.6H51.2V40H49.6ZM68.8,13.6H70.4V40H68.8ZM42.6,42.6H77.4V43.4H42.6Z','#ffe9a8'],['M56.6,24.6Q60,27 63,24.8L62.8,25.8Q60,28 56.8,25.6ZM58.4,13H59.2V14H58.4ZM60.8,13H61.6V14H60.8Z','#8a5a2b'],['M41.4,45.6H78.6V46.4H41.4Z','#6e6878']];
SHOP_PIN['pn-zeus']=PRO_ZEUS.map(([d,c],i)=>`<path d="${d}" fill="${c}"${i<10?' stroke="currentColor" stroke-width=".7" stroke-linejoin="round"':''}/>`).join('');
let PRO_ZEUSP=null;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.9+0.1*M.s,0.95,1.6),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-zeus')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-24*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+21*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    if(!PRO_ZEUSP)PRO_ZEUSP=PRO_ZEUS.map(([d,c])=>[new Path2D(d),c]);
    const k=0.58*u;g.save();g.translate(bx-42*k,by-48*k);g.scale(k,k);g.lineJoin='round';
    g.strokeStyle=M.col.sheet;g.lineWidth=3.6;for(const [p] of PRO_ZEUSP.slice(0,10))g.stroke(p);
    PRO_ZEUSP.forEach(([p,c],j)=>{g.fillStyle=c;g.fill(p);if(j<10){g.strokeStyle=M.col.ink;g.lineWidth=.8;g.stroke(p);}});g.restore();});
}});

/* ── On Your Marks, a stamp for the decrees: the runners along the stone sill of the stadium, the words over them ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-marks')return f.apply(this,arguments);
  const mono=`font-family="'IBM Plex Mono',monospace"`,c='#9c4424';let ru='';for(let i=0;i<6;i++)ru+=`<g transform="translate(${PRU_Q(13+i*25.4)},48.2) scale(.262)">${pzRunner(c,'var(--sheet,#fff)',c,{sw:2.2,hd:i%2?'youth':'beard'})}</g>`;
  return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-2 88 48)"><g fill="none" stroke="${c}" stroke-linejoin="round"><path d="M10,8H166V71H10Z" stroke-width="2.8"/><path d="M14.4,12.4H161.6V71" stroke-width=".9"/><path d="M14.4,12.4V71" stroke-width=".9"/><path d="M4,71H172L168,87H8Z" stroke-width="2.6"/><path d="M7.4,76H168.6M8.6,81.4H167.4" stroke-width="1.2"/></g>`
    +`<path d="M20,72.4h4v13.4h-4ZM86,72.4h4v13.4h-4ZM152,72.4h4v13.4h-4Z" fill="${c}"/>${ru}<g fill="${c}" text-anchor="middle"><text x="88" y="23.6" ${mono} font-weight="600" font-size="6.2" letter-spacing="1.4">THE LAW TOES THE LINE</text><text x="88" y="43" class="cz-st-big" font-size="14" letter-spacing=".2">ON YOUR MARKS</text></g></g></svg>`;
})(czStampArt);

/* ── the Four-Horse Chariot, a nation card: red figures on black glaze along its foot, four horses abreast at the
   gallop, the driver leaning into the reins, the post they turn round; a key pattern under them (--pro-quadriga) ── */
{const sv=(()=>{
  const c='#e08a54',d='#1c1310',post=`<path d='M12,86V34H26V86ZM7,86H31V91H7ZM8,29H30V34H8ZM11,24L19,13L27,24Z' fill='${c}'/><path d='M16.4,36V84M21.6,36V84' stroke='${d}' stroke-width='1.2'/>`;
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 330 112'>${post}<g transform='translate(22,-1)'>${pzQuadriga(c,d,'#f6e4cc',1.2).replace(/"/g,"'")}</g><g transform='translate(306,91) scale(1.5)'>${pzTree(c,d).replace(/"/g,"'")}</g><path d='M0,92.6H330M0,110.6H330' stroke='${c}' stroke-width='1.8'/><path d='${pzKey(2,96.4,23,11.4)}' fill='none' stroke='${c}' stroke-width='2'/></svg>`;})();
  /* and the olive spray in two corners of a Par Pari card's olive frame (--pro-sprig, and --pro-sprig2 for the corner across) */
  let lf='';for(let i=0;i<5;i++){const t=(200+i*14)*Math.PI/180,x=40+34*Math.cos(t),y=40+34*Math.sin(t);for(const k of [.6,-.6])lf+=PRO_LEAFD(x,y,t+Math.PI/2+k,8.4,1.9);}
  const spr=r=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><g transform='rotate(${r} 20 20)'><path d='M7,32A34,34 0 0 1 32,7' fill='none' stroke='#66752c' stroke-width='1.4'/><path d='${lf}' fill='#66752c'/><circle cx='15' cy='22' r='1.9' fill='#c9a227'/><circle cx='22' cy='15' r='1.9' fill='#c9a227'/></g></svg>`)}")`;
  try{const el=document.createElement('style');el.id='pro-quadriga';el.textContent=`:root{--pro-quadriga:url("data:image/svg+xml,${encodeURIComponent(sv)}");--pro-sprig:${spr(0)};--pro-sprig2:${spr(180)}}`;document.head.appendChild(el);}catch(e){}}

/* ── the land on the map: Olive Groves, rows of silver-green trees over every hex. And two borders: the Starting Line, the
   stone sill with its two grooves and the sockets for the posts; and the Torch Race, a bronze line with a torch at every
   corner, along which a flame runs (it stands still for whoever asked for less motion) ── */
CTG_TE.push('te-groves');MLK_TE.push('te-groves');CTG_TB.push('tb-startline','tb-torch');
const PRO_TREES=[[-.44,-.42,1],[.14,-.54,.86],[.54,-.06,1.06],[-.06,.02,1.1],[-.54,.36,.9],[.18,.5,1]],PRO_CROWN=[[0,0,1],[-.8,.24,.72],[.78,.3,.76],[.1,-.62,.7]];
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-groves')return f.apply(this,arguments);
  const R=HEX_R;g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  g.globalAlpha=.34;g.fillStyle='#cdbf85';g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.fill();
  if(M.draft||M.s*HEX_W<7){g.globalAlpha=1;return;}
  /* a tree: its shadow, a crown of four lobes, the light on its silver leaves; close by, the trunk and an olive or two */
  const r=R*.135,near=M.s*HEX_W>=12,all=(dx,dy,z)=>{g.beginPath();for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];for(const [a,b,k] of PRO_TREES)for(const [p,q,w] of near?PRO_CROWN:PRO_CROWN.slice(0,1)){const X=x+a*R+(p*r+dx)*k,Y=y+b*R+(q*r+dy)*k,m=z*w*k*(near?1:1.3);g.moveTo(X+m,Y);g.arc(X,Y,m,0,Math.PI*2);}}};
  g.globalAlpha=.32;g.fillStyle='#33300f';all(r*.6,r*.95,r);g.fill();
  if(near){g.globalAlpha=1;g.fillStyle='#5b4326';g.beginPath();for(const i of cells)for(const [a,b,k] of PRO_TREES)g.rect(MAP.cx[i]+a*R-r*.2*k,MAP.cy[i]+b*R+r*.6*k,r*.4*k,r*1.1*k);g.fill();}
  g.globalAlpha=1;g.fillStyle='#4c5f33';all(0,0,r*1.06);g.fill();
  if(near){g.fillStyle='#7d9358';all(-r*.2,-r*.26,r*.72);g.fill();g.fillStyle='#b9c795';all(-r*.36,-r*.46,r*.34);g.fill();}
  g.globalAlpha=1;
})(ctgFinish);
/* the border of a nation as lines that go all the way round (T: the map's owners), each with its length: kept while the
   land is the same, so a flame keeps its place on the line while the map is moved. A corner is named by its place on the
   grid of half hexes: MAP.cx is kept in 32 bits, so two hexes put their shared corner a hair apart, and rounded to an
   eighth of a unit the two names differed on four lines down the map, where the border fell into open pieces */
const PRO_LOOPS=new WeakMap();
function proLoops(T,o){
  let by=PRO_LOOPS.get(T);if(!by)PRO_LOOPS.set(T,by=new Map());if(by.has(o))return by.get(o);
  const cells=[],own=T.owner;for(let i=0;i<own.length;i++)if(own[i]===o)cells.push(i);
  const nx=new Map(),into=new Set(),key=p=>Math.round(p[0]*2/HEX_W)+','+Math.round(p[1]*2/HEX_R);let a=null;
  edgeList({moveTo:(x,y)=>{a=[x,y];},lineTo:(x,y)=>{const b=[x,y],k=key(b);nx.set(key(a),[a,b,k]);into.add(k);}},cells,(i,j)=>j<0||own[j]!==o);
  const out=[],walk=k=>{const pts=[nx.get(k)[0]],at=[0];let L=0;for(let e;(e=nx.get(k));k=e[2]){nx.delete(k);L+=Math.hypot(e[1][0]-e[0][0],e[1][1]-e[0][1]);pts.push(e[1]);at.push(L);}out.push({pts,at,L});};
  for(const k of [...nx.keys()])if(!into.has(k)&&nx.has(k))walk(k);
  for(const k of [...nx.keys()])if(nx.has(k))walk(k);
  by.set(o,out);return out;
}
const proAt=(l,d)=>{let a=0,b=l.at.length-1;while(b-a>1){const m=(a+b)>>1;if(l.at[m]<=d)a=m;else b=m;}const k=(d-l.at[a])/((l.at[b]-l.at[a])||1),p=l.pts[a],q=l.pts[b];return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];};
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-startline'&&tb!=='tb-torch')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R,ln=(c,w,dash)=>{g.setLineDash(dash||[]);g.strokeStyle=c;g.lineWidth=w;g.stroke();};
  g.lineJoin='round';g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);
  if(tb==='tb-startline'){const W=Math.max(R*.42,(mine?5.6:4.8)/s);g.lineCap='round';
    g.globalAlpha=.85;ln(M.col.sheet,W+2/s);g.globalAlpha=1;ln('#7a6242',W);ln('#efe6d0',W*.86);ln('#7a6242',W*.5);ln('#efe6d0',W*.26);
    g.lineCap='butt';ln(ctgMix(col,-0.45),W*.9,[Math.max(R*.1,1.2/s),Math.max(R*.9,4/s)]);g.setLineDash([]);return;}
  const W=Math.max(R*.3,(mine?4.4:3.7)/s);g.lineCap='round';g.globalAlpha=.85;ln(M.col.sheet,W+2/s);g.globalAlpha=1;ln('#2a150c',W);ln('#c25a26',W*.5);
  if(s*HEX_W>=7)ln('#f7c64a',W*.95,[.01,R*1.0001]);g.setLineDash([]);
})(ctgBorder);
/* the flame, in map units: a glow, sparks behind it, the flame itself always upright */
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  const T=M.T,lead=M.first!==false;if(lead)M.cv._torch=null;if(M.draft&&M.s*HEX_W<4)return;let all=lead?null:M.cv._torch;
  for(const [o,cells] of M.byO){const x=T.list[o];if(!x||x.npc||!cells.length)continue;let tb='';try{tb=cz(x.me&&S.nation?S.nation:x.n).tb;}catch(e){}if(tb!=='tb-torch')continue;
    const L=proLoops(T,o);if(!all)all=[];for(const l of L)if(l.L>HEX_R*5&&!all.includes(l))all.push(l);}
  M.cv._torch=all&&all.length?all:null;
}});
function proFlame(g,x,y,z,t){
  const w=Math.sin(t*9+x)*.12,k=1+Math.sin(t*13+y)*.08;
  g.globalAlpha=.3;g.fillStyle='#ff9d2e';g.beginPath();g.arc(x,y-z*.5,z*1.5,0,Math.PI*2);g.fill();g.globalAlpha=1;
  for(const [c,q] of [['#ff7a1a',1],['#ffd25e',.62],['#fff4cf',.3]]){const a=z*q*.62,h=z*q*1.9*k;g.fillStyle=c;g.beginPath();g.moveTo(x+w*h,y-h);g.quadraticCurveTo(x+a*1.5,y-h*.36,x+a,y+a*.2);g.arc(x,y+a*.2,a,0,Math.PI);g.quadraticCurveTo(x-a*1.5,y-h*.36,x+w*h,y-h);g.fill();}
}
MFX_LAYERS.push({
  busy:(f,rm)=>!rm&&!!f.cv._torch,
  draw:(f,g,t,rm)=>{const all=f.cv._torch;if(!all)return;
    g.setTransform(f.dpr*f.s,0,0,f.dpr*f.s,f.dpr*f.ox,f.dpr*f.oy);
    const R=HEX_R,z=Math.max(R*.42,4.4/f.s),tt=rm?0:t;
    for(const l of all){const n=Math.max(1,Math.round(l.L/(R*70)));for(let i=0;i<n;i++){const d=(tt*R*2.4+i*l.L/n)%l.L;
      if(!rm)for(let j=7;j>0;j--){const [x,y]=proAt(l,(d-j*z*.62+l.L)%l.L);g.globalAlpha=.5*(1-j/8);g.fillStyle=j<3?'#ffd25e':'#ff8a1f';g.beginPath();g.arc(x,y,z*.5*(1-j/10),0,Math.PI*2);g.fill();}
      const [x,y]=proAt(l,d);proFlame(g,x,y,z,tt);}}
    g.globalAlpha=1;}
});
/* the two borders and the groves in a picture of land (ctgLandSVG): edge the border's path, own the nation's hexes */
function proLandSVG(k,own,edge,ownD,col,u,sides){
  const R=HEX_R,q=v=>(+v).toFixed(2),L=(c,w,x)=>`<path d="${edge}" fill="none" stroke="${c}" stroke-width="${q(w)}"${x||' stroke-linejoin="round" stroke-linecap="round"'}/>`;
  if(k==='te-groves'){const r=R*.135,all=(dx,dy,z)=>{let d='';for(const c of own)for(const [a,b,t] of PRO_TREES)for(const [p,s,w] of PRO_CROWN){const m=z*w*t;d+=`M${q(c.x+a*R+(p*r+dx)*t-m)},${q(c.y+b*R+(s*r+dy)*t)}a${q(m)},${q(m)} 0 1 0 ${q(2*m)},0a${q(m)},${q(m)} 0 1 0 ${q(-2*m)},0`;}return d;};
    return `<path d="${ownD}" fill="#cdbf85" fill-opacity=".5"/><path d="${all(r*.6,r*.95,r)}" fill="#33300f" fill-opacity=".32"/><path d="${all(0,0,r*1.06)}" fill="#4c5f33"/><path d="${all(-r*.2,-r*.26,r*.72)}" fill="#7d9358"/><path d="${all(-r*.36,-r*.46,r*.34)}" fill="#b9c795"/>`;}
  if(k==='tb-startline'){const W=Math.max(R*.42,4.8*u);return L('var(--sheet)',W+2*u)+L('#7a6242',W)+L('#efe6d0',W*.86)+L('#7a6242',W*.5)+L('#efe6d0',W*.26)+L(ctgMix(col,-0.45),W*.9,` stroke-dasharray="${q(Math.max(R*.1,1.2*u))} ${q(Math.max(R*.9,4*u))}"`);}
  const W=Math.max(R*.3,3.7*u),z=Math.max(R*.5,5*u)/9;let fl='';sides.forEach(([a],i)=>{if(i%7===2&&i<sides.length-2)fl+=PRU_FLAME(a[0],a[1],z,i);});
  return L('var(--sheet)',W+2*u)+L('#2a150c',W)+L('#c25a26',W*.5)+L('#f7c64a',W*.95,` stroke-linecap="round" stroke-dasharray=".01 ${q(R)}"`)+fl;
}
/* ── Kiln Clay, a colour for the territory: a vase just out of the fire ── */
CTG_MC['#B4532F']=['hx-kiln','Kiln Clay'];
/* ── Olive Grey, an accent (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-olivegrey')CZ.disp.acc='a-olivegrey';}catch(e){}

/* ── letters: the Papyrus Roll, its strips laid crosswise, rolled at the head and the foot; Olive Wax, a sprig pressed
   into green wax; and the sign-off of whoever had the letter run over ── */
LP_X['lp-i-papyrus']={n:'Papyrus Roll',bg:'#ead7a4',ink:'#3d2c14',bd:'#a07c3c',acc:'#8a4a22',ff:'Georgia,serif',
  pat:'linear-gradient(180deg,#b48a4a 0,#efdcae 4px,#c9a566 8px,#8a6630 9px,rgba(90,60,20,.28) 10px,transparent 15px),linear-gradient(0deg,#8a6630 0,#efdcae 4px,#c9a566 8px,#8a6630 9px,rgba(90,60,20,.28) 10px,transparent 15px),repeating-linear-gradient(90deg,rgba(120,84,30,.16) 0 1px,transparent 1px 5px,rgba(255,244,210,.3) 5px 6px,transparent 6px 13px),repeating-linear-gradient(180deg,rgba(120,84,30,.13) 0 1px,transparent 1px 7px)',ps:'auto',pr:'repeat'};
{const v=LP_X['lp-i-papyrus'];try{const el=document.createElement('style');el.id='lp-papers-pro';el.textContent=`.lp-i-papyrus{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff}}.bub.lp-i-papyrus{padding-top:17px;padding-bottom:17px}`;document.head.appendChild(el);}catch(e){}}
dmWaxN=(f=>function(n,ls){if(ls!=='ls-s-olive'||!n)return f.apply(this,arguments);
  let d='';for(let i=0;i<5;i++){const y=18.6-i*3,x=9.6+i*1.1;d+=PRO_LEAFD(x,y,-2.5+i*.12,6.2-i*.5,1.5)+PRO_LEAFD(x,y,-.36-i*.14,6.2-i*.5,1.5);}
  return `<span class="dm-wax ls-s-olive" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9,21.4C10.4,15 12.6,9.4 15.4,3.6" fill="none" stroke="#2f380f" stroke-width="1"/><path d="${d}" fill="#2f380f"/><circle cx="9" cy="12.6" r="1.6" fill="#dfe3a8"/><circle cx="15.6" cy="13.4" r="1.6" fill="#dfe3a8"/></svg></span>`;})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-s-olive']='#6F7F32';
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-s-runner')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc"><span class="dm-sig-c">By our fastest runner, who would like some water,</span>${who}</span>`;})(dmSignN);

/* ── money: the temple's front, row over row, as a banknote engraving; electrum, the pale gold of the first coins; and
   the runner for the coin's face ── */
CU_PATS.templefront='Temple Front';CU_LOCK.pat.templefront='cn-temple';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='templefront')return f.apply(this,arguments);
  let c='',l='',t='';for(let i=0;i<6;i++){const x=5.4+i*7.44;c+=`M${PRU_Q(x-1.5)} 17.4V29.4M${PRU_Q(x+1.5)} 17.4V29.4M${PRU_Q(x-2.3)} 16.4H${PRU_Q(x+2.3)}M${PRU_Q(x-2.3)} 17.4H${PRU_Q(x+2.3)}`;l+=`M${PRU_Q(x-.5)} 17.6V29.4M${PRU_Q(x+.5)} 17.6V29.4`;}
  for(let x=3.4;x<46;x+=3.72)t+=`M${PRU_Q(x)} 13.6V15.6M${PRU_Q(x+.9)} 13.6V15.6`;
  return `<pattern id="${id}" width="48" height="36" patternUnits="userSpaceOnUse"><g fill="none" stroke="${ink}"><path d="M24 2.4L46 12.4H2ZM24 4.8L38.6 11.4H9.4Z" stroke-width=".55" stroke-linejoin="round"/><circle cx="24" cy="8.9" r="1.4" stroke-width=".4"/><path d="M2 12.4H46V16.2H2Z" stroke-width=".5"/><path d="${t}" stroke-width=".4"/><path d="${c}" stroke-width=".5"/><path d="${l}" stroke-width=".28"/><path d="M2.4 29.6H45.6V31.2H2.4ZM1.4 31.2H46.6V32.9H1.4ZM.4 32.9H47.6V34.6H.4Z" stroke-width=".45"/></g></pattern>`;
})(cuPattern);
CU_METALS.electrum=['Electrum','#D9CB86','#74672F'];CU_LOCK.met.electrum='cm-electrum';
CU_CEMB.runner='Runner';CU_LOCK.emb.runner='cf-runner';
CU_FACE.runner=(dev,field,deep)=>`<path d="M40 64.4H80" stroke="${dev}" stroke-width="1.1"/><path d="${pzKey(40.4,65.8,13,2.5)}" fill="none" stroke="${dev}" stroke-width=".55"/><g transform="translate(38.6 28.4) scale(.45)">${pzRunner(dev,field,dev,{sw:1.3})}</g>`;

/* ── the passport: the Truce Disc is drawn with the other shapes of entry stamp (0530, ppStampBody); terracotta for its
   ink; Fluted Marble, a column's flutes from edge to edge, for the cover; and the Sacred Truce on the last page ── */
PP_INK['pi-terracotta']='#b4502b';
/* the olive branch round the disc, inside its edge: a stem all the way round, a leaf out and a leaf in; cx, cy its middle */
const ppTruceRim=(cx,cy)=>{let d='';for(let i=0;i<40;i++){const t=i*9*Math.PI/180;d+=PRO_LEAFD(cx+27.6*Math.cos(t),cy+27.6*Math.sin(t),t+Math.PI/2+(i%2?-.52:.6),4.7,1.35);}return d;};
ppTexture=(f=>function(x,id,col){
  if(x!=='px-fluted')return f.apply(this,arguments);
  let fl='',cs='';for(const x0 of [14,246]){for(let i=0;i<5;i++)fl+=`<rect x="${x0+i*8}" y="66" width="8" height="300" fill="url(#${id}qf)"/>`;cs+=`<rect x="${x0}" y="66" width="40" height="300" fill="url(#${id}qr)"/><path d="M${x0-6},48H${x0+46}V57H${x0-6}ZM${x0-4},57H${x0+44}Q${x0+42},64 ${x0+38},67H${x0+2}Q${x0-2},64 ${x0-4},57ZM${x0-3},366H${x0+43}V373H${x0-3}ZM${x0-6},373H${x0+46}V382H${x0-6}Z" fill="url(#${id}qm)" stroke="#8f8878" stroke-width=".8"/>`;}
  const st=(o,c,a)=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
  return [`<linearGradient id="${id}qf" x1="0" y1="0" x2="1" y2="0">${st(0,'#fffdf6',1)+st(.2,'#d8d0c0',1)+st(.45,'#aea593',1)+st(.8,'#ece5d8',1)+st(1,'#fffdf6',1)}</linearGradient><linearGradient id="${id}qr" x1="0" y1="0" x2="1" y2="0">${st(0,'#3a3224',.5)+st(.3,'#fff',.2)+st(.6,'#fff',0)+st(1,'#3a3224',.55)}</linearGradient><linearGradient id="${id}qm" x1="0" y1="0" x2="0" y2="1">${st(0,'#fffdf6',1)+st(1,'#d6cdbb',1)}</linearGradient>`
    +`<radialGradient id="${id}qp" cx=".5" cy=".4" r=".8">${st(0,'#fff',.14)+st(.6,'#000',0)+st(1,'#000',.42)}</radialGradient><filter id="${id}qv" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency=".014 .006" numOctaves="4" seed="27"/><feColorMatrix type="matrix" values="0 0 0 0 .42  0 0 0 0 .42  0 0 0 0 .46  0 0 0 -4 1.02"/></filter><clipPath id="${id}qk"><path d="M14,66H54V366H14ZM246,66H286V366H246ZM0,382H300V420H0ZM0,0H300V48H0Z"/></clipPath>`,
    `<rect width="300" height="420" fill="url(#${id}qp)"/><path d="M54,57H246V373H54Z" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="3"/><path d="M0,0H300V48H0Z" fill="url(#${id}qm)"/><path d="M0,382H300V420H0Z" fill="url(#${id}qm)"/><path d="M0,394H300M0,406H300" stroke="#8f8878" stroke-width="1"/><path d="M0,47.6H300M0,382H300" stroke="#8f8878" stroke-width="1"/>${fl}${cs}`
      +`<path d="${pzKey(6,26,16,14)}" fill="none" stroke="#b08a2e" stroke-width="2"/><path d="M0,20H300M0,44H300" stroke="#b08a2e" stroke-width="1.1"/><g clip-path="url(#${id}qk)"><rect width="300" height="420" filter="url(#${id}qv)" opacity=".5"/></g>`];
})(ppTexture);
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-olympia')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=d&&d.g&&d.g.tc?ppTintOf(d.g.tc):PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],br=dark?'#c3cf9f':'#55632a',txt=dark?'#e6dad0':'#4d4038';let lv='';
  for(let i=0;i<7;i++)for(const m of [1,-1]){const x=150+m*(12+i*6.4),y=163+Math.sin(i*.6)*1.2;for(const k of [.5,-.5])lv+=PRO_LEAFD(x,y,(m>0?0:Math.PI)+k*m,6,1.3);}
  const box=`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".94" stroke="${br}" stroke-width="1.6"/><rect x="26.5" y="132.5" width="247" height="57" fill="none" stroke="${br}" stroke-width=".6" stroke-opacity=".7"/>
<text x="150" y="152" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="7.8" letter-spacing="1.4" fill="${br}">UNDER THE SACRED TRUCE</text><path d="M104,163Q150,166 196,163" fill="none" stroke="${br}" stroke-width=".7"/><path d="${lv}" fill="${br}"/><circle cx="150" cy="164.2" r="2" fill="${br}"/>
<text x="150" y="182" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-style="italic" font-size="11" fill="${txt}">Let the bearer pass: ${esc(String(n&&n.name||'the nation').slice(0,22))} is on its way to the games.</text><g transform="translate(31,140) scale(.24)">${pzRunner(br,bg,br,{sw:1.4})}</g><g transform="translate(269,140) scale(-.24,.24)">${pzRunner(br,bg,br,{sw:1.4,hd:'youth'})}</g></g>`;
  return h.replace(/(<svg x="168" y="300")/,()=>box+'<svg x="168" y="300"');
})(ppObsSVG);

