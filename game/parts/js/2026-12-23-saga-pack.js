/* ───────── the Saga Pack: thirty Norse pieces, €1.99 (23 December 2026; docs/shop.md › The Saga Pack) ─────────
   The owner chose the Norse pack from a list ("lets go with the norse style, for 1,99"), asked for "the best design work
   you have done so far", saw every piece on a design sheet and said "Build it as drawn". The pieces and where they live:
     the arms    sh-linden, a round lindenwood shield (planks, a stitched hide rim, eight iron clamps); c-raven, the raven
     the flag    e-raven (the same bird as an emblem), fp-ravenbanner, f-stave (tarred posts, a carved plait, two dragons)
     the banner  p-knotwork
     the map     pn-stave (a stave church), te-birch, tb-shields, hx-ember, pl-runestone (the poster as a rune stone)
     the name    t-fartravelled, cd-longship, s-thing, a-lichen (CSS)
     passport    in-saga (a line of the Hávamál, in runes), ps-longship
     letters     lp-i-saga, ls-sg-raven, lg-sg-witness, lm-longship
     money       cn-interlace, cm-hacksilver, cs-halfcut
     portraits   rp-wolf (detail 31, a wolf-fur cloak and its ring brooch)
     newer parts np-runestone (CSS), mo-worldtree, pb-ravens (functions/parpari-core.js)
     and the first office and anthem style the Shop has sold: of-meadhall (src/office/decor.json, 1130) and
                 an-skald (src/anthem.js, 1140)
   What must be there the moment a nation is drawn is here, made from numbers by a small kit (SGK). The large pictures (the
   longships of the card, the stamp and the scene, the wax, the stave church, the World Tree) are the lazy page
   game/lazy/sagaart.js, asked for the first time one is about to show (sgArt); until then each has a plain stand-in.
   The runes are strokes, not a font, in the short-twig row of the Viking age. The signs that extremists have taken are left
   out on purpose: no valknut, no othala, no algiz, no sowilo, no sun wheel and no shield with curved spokes. */
const SGK=(()=>{
  const q=v=>Math.round(v*100)/100,q1=v=>Math.round(v*10)/10;
  const rnd=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  const P=(d,f,x)=>`<path d="${d}" fill="${f}"${x?' '+x:''}/>`,L=(d,s,w,x)=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"${x?' '+x:''}/>`;
  const C=(x,y,r,f,x2)=>`<circle cx="${q(x)}" cy="${q(y)}" r="${q(r)}" fill="${f}"${x2?' '+x2:''}/>`,G=(t,b,x)=>`<g transform="${t}"${x?' '+x:''}>${b}</g>`;
  const RL='stroke-linecap="round" stroke-linejoin="round"',S=(d,k,w,x)=>L(d,k,w,RL+(x?' '+x:''));
  const memo=new Map(),keep=(k,f)=>{let v=memo.get(k);if(v===undefined)memo.set(k,v=f());return v;};
  /* interlace: n strands, each a sine a step behind the last, cut where it passes under another. The crossings are where
     two sines meet, worked out, not looked for. Returns each strand's path with its gaps */
  function braid(o){
    const {n=2,x0=0,x1=300,p=40,a=5,y=0,w=3,gap=1.2,step=p/18,d=1}=o,T=2*Math.PI,k10=Math.pow(10,d),r=v=>Math.round(v*k10)/k10;
    return keep('b'+[n,x0,x1,p,a,y,w,gap,step,d],()=>{
      const f=(k,x)=>y+a*Math.sin(T*(x/p+k/n)),z=(k,x)=>n===2?Math.cos(T*(x/p+k/n)):Math.sin(2*T*(x/p+k/n)+.6),cuts=Array.from({length:n},()=>[]);
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const b=p*(.25-(i+j)/(2*n));
        for(let m=Math.floor(2*(x0-p-b)/p),x;(x=b+m*p/2)<=x1+p;m++){const sl=2*a*T/p*Math.abs(Math.cos(T*(x/p+i/n))),h=Math.min(p*.16,(w+gap*2)/Math.max(.35,sl)*.72);(z(i,x)>z(j,x)?cuts[j]:cuts[i]).push([x-h,x+h]);}}
      return cuts.map((cs,k)=>{let out='',at=x0;const run=(s,e)=>{if(e-s<.05)return;const m=Math.max(1,Math.ceil((e-s)/step)),pt=[];for(let i=0;i<=m;i++){const x=s+(e-s)*i/m;pt.push(r(x)+','+r(f(k,x)));}out+='M'+pt.join(' ');};
        for(const [s,e] of cs.sort((u,v)=>u[0]-v[0])){if(e<=at)continue;if(s>=x1)break;if(s>at)run(at,s);at=e;}if(at<x1)run(at,x1);return out;});});
  }
  /* runes, short-twig, as strokes in a 10 × 16 box, and the line they write: the end of the 76th verse of the Hávamál,
     "in orþstir taur altrigi" ("but renown never dies") */
  const RU={u:'M2.5,16V1Q8.5,3 8.5,16',th:'M3,0V16M3,4.5L8.5,8L3,11.5',r:'M2.5,16V0L8,4L3,8.5L8.5,16',k:'M3,0V16M3,9.5Q8.5,8 8.5,2',n:'M5,0V16M5,7L9,10.5',i:'M5,0V16',a:'M5,0V16M1,10.5L5,7',s:'M5,0V8',t:'M5,0V16M5,0L1,5',l:'M4,16V0L9,5','.':'M5,6V6.2M5,10V10.2'};
  const RENOWN=['i','n','.','u','r','th','s','t','i','r','.','t','a','u','r','.','a','l','t','r','i','k','i'];
  const runes=(list,x,y,h,col,w,gap)=>{const k=h/16,adv=(10*k+(gap==null?1:gap))/k;return `<g fill="none" stroke="${col}" stroke-width="${q(w/k)}" ${RL} transform="translate(${q(x)} ${q(y)}) scale(${q(k)})">${list.map((c,i)=>`<path d="${RU[c]}" transform="translate(${q(i*adv)} 0)"/>`).join('')}</g>`;};
  /* a feather, a tuft, a curl: a blade along a cubic, w wide, that rounds off over its last tip */
  function blade(p,w,tip,n){
    const b=(u,i)=>(1-u)**3*p[0][i]+3*(1-u)**2*u*p[1][i]+3*(1-u)*u*u*p[2][i]+u**3*p[3][i],dd=(u,i)=>3*(1-u)**2*(p[1][i]-p[0][i])+6*(1-u)*u*(p[2][i]-p[1][i])+3*u*u*(p[3][i]-p[2][i]),A=[],B=[];
    for(let k=0;k<=n;k++){const u=k/n,m=Math.hypot(dd(u,0),dd(u,1))||1,nx=-dd(u,1)/m,ny=dd(u,0)/m,h=w/2*Math.min(1,.55+u*1.1)*Math.min(1,Math.sqrt((1-u)/tip));A.push(q1(b(u,0)+nx*h)+','+q1(b(u,1)+ny*h));B.unshift(q1(b(u,0)-nx*h)+','+q1(b(u,1)-ny*h));}
    return 'M'+A.concat(B).join(' ')+'Z';
  }
  /* the raven, after the carvers of the Viking age: ribbon feathers swept back from a spiral shoulder, a round eye in a
     ring, a collar of pellets, a spiral hip. About 100 × 116, its middle at 51,58. c the bird, d its lines; flat without
     the dark rim round it (on a flag, a coin, a card) */
  const spiral=(x,y,r,dir,n)=>{let s='';for(let i=0;i<=n;i++){const a=i/n*Math.PI*3.4,k=r*(1-i/n*.895);s+=(i?' ':'M')+q1(x+dir*k*Math.cos(a-.6))+','+q1(y+k*Math.sin(a-.6));}return s;};
  const RV=()=>keep('rv',()=>{
    const wing=[[[53,60],[50,40],[55,19],[70,1]],[[55,60],[57,42],[67,21],[86,8]],[[58,61],[65,46],[79,30],[98,20]],[[60,63],[71,52],[87,42],[105,36]],[[61,67],[73,61],[89,55],[106,53]],[[60,71],[72,70],[86,69],[101,70]]].map((p,i)=>blade(p,[12.5,13,13,12,11,9][i],.3,14));
    const tail=[[[62,78],[73,85],[85,93],[98,99]],[[60,82],[69,91],[80,100],[92,108]],[[56,86],[62,96],[70,105],[80,114]]].map(p=>blade(p,10.5,.28,12));
    return {f:[...tail,...wing.reverse()],
      b:'M7,44.5C7.5,37 13,31 21.5,28.5C25,27.4 26.5,25.5 28.5,22.5C32.5,16.5 40,14 47,17C54.5,20.5 57.5,29.5 58.5,39C60,49 66,58 71,68C76,78 74,88 65.5,92C54,97 40,92.5 34,81C28,69 30.5,57 32.5,50C33.5,46.5 32,43.5 28.5,42.2C22,40.2 15.5,39.6 11.5,41.2C9.8,42 8.8,43.4 7,44.5Z',
      l:'M50,90C49,97 47,101 45,105M45,105C41,105 37,107 34.5,111M45,105C44,108 43.5,110 44,113.5M45,105C49,105 52,107 53.5,110.5M61,91C61.5,97 61,100 60,104M60,104C56,104.5 53.5,107.5 52.5,111.5M60,104C60,107.5 60.5,110 61.5,113.5M60,104C64,104 67,106 69,109.5',
      v:'M53.5,48C53.5,34 58.5,19 67.5,6.5M60,47C64,34 72,22 83,11.5M66,50C73,40 83,30.5 94,23.5M69,56C78,48 89,42 100.5,38.5M70,63C80,58.5 91,55.5 101.5,54.3M70,70.5C78,69.8 88,69.5 96.5,70M66,81.5C76,86 85,91.5 93,96M63,86C71,92 79,99 86,104.5M59.5,90C65,97 70,103 75,109'};});
  const RAVEN=flat=>keep('raven'+(flat?1:0),()=>{const R=RV(),c='\u0001',d='\u0002',ol=`stroke="${d}" stroke-width="1.7" stroke-linejoin="round"`;
    return (flat?'':P([...R.f,R.b].join(''),d,`stroke="${d}" stroke-width="4.2" stroke-linejoin="round"`)+S(R.l,d,7))
      +S(R.l,c,3.8)+R.f.map(p=>P(p,c,ol)).join('')+P(R.b,c,ol)+S(R.v,d,.9)
      +C(54.5,62,12.2,c,`stroke="${d}" stroke-width="1.7"`)+S(spiral(54.5,62,8.6,1,30),d,2)
      +S('M9.5,42.8C16,37.2 23,35.6 30.5,36.2',d,1.6)+S('M24,27.6C28,29 30.7,32 30.5,36.2M15.5,35.2l3,-.9M44.5,28.5C48,30 50,32.5 51,36',d,1.2)
      +C(39.5,27,4.7,'none',`stroke="${d}" stroke-width="1.4"`)+C(39.2,27,2.1,d)
      +S('M31.5,49.5C38,53 46,51 52,44.5M33,45C39,48 46,46 51.5,39.5M32.5,60C31,68 33,76 38,82M37.5,62.5C36.5,69 38,75 42,80',d,1.3)
      +[[36.5,48.7],[41.5,48.5],[46.2,46.3],[50,43]].map(([x,y])=>C(x,y,1,d)).join('')+S(spiral(56,82.5,6.2,-1,24),d,1.7);});
  const raven=(c,d,flat)=>RAVEN(flat).split('\u0001').join(c).split('\u0002').join(d);
  const ravenAt=(x,y,s,c,d,flat,flip)=>G(`translate(${q(x)} ${q(y)}) scale(${flip?-s:s} ${s}) translate(-51 -58)`,raven(c,d,flat));
  /* a dragon's head for a post or a stem, facing right, the foot of its neck at 11,64 */
  const dragon=(c,d,g,sw)=>{const s=`stroke="${d}" stroke-width="${sw}" stroke-linejoin="round"`;
    return [[[14,22],[4,20],[-5,12],[-3,3]],[[7,34],[-3,33],[-11,26],[-10,17]],[[4,47],[-5,47],[-13,41],[-13,32]]].map(p=>P(blade(p,7,.3,12),c,s)).join('')+P(blade([[24,13],[17,6],[12,-3],[18,-11]],7.5,.3,12),c,s)
      +P('M1,64C-3,42 3,23 18,13C27,7 38,7 47,11.5C53,14 58,12 60.5,7.5C62,4.5 60,2 57.5,3.2C55.8,4.2 56.2,6.2 57.8,6.4C54.5,8.2 51,4.8 53,1.2C55.5,-3 63,-2.5 65.5,3C68.5,10 63.5,18.5 54,20C50,20.6 46,20.4 42.5,21.5L58,25.5C57,31 51,33.5 44,31.5C37,29.5 30,31 27,37C22.5,46 21.5,55 22,64Z',c,s)
      +P('M46.5,22.6l2.2,3.9 1.9,-2.8zM52.5,24.2l1.7,3 1.8,-2.2zM50,20.4l1.7,0 -1,2.6z','#f3ead4')+C(33.5,17,5.2,g,s)+C(34.2,17,2,d)+S('M42.5,21.5C38,22.8 32,24 28,26.5',d,q(sw*.8))
      +S('M7,62C4,44 9,29 20,21M14,62.5C12.5,48 15,37 22,30',g,q(sw*.9))+[[6.8,53],[7.3,45],[9.3,37.5],[13,31]].map(([x,y])=>C(x+3.6,y+1.5,1,g)).join('');};
  return {q,q1,rnd,P,L,C,G,S,RL,keep,braid,RU,RENOWN,runes,blade,raven,ravenAt,dragon};
})();

/* ── the large pictures: a lazy page of the pack's own, asked for once, the first time a piece that uses it is drawn. They
   come as CSS variables (the card, the wax, the postage), so nothing has to be drawn again; the marker and the dome go
   through pkImg as every pack's do (2026-12-22-pack-pieces.js asks sgArt for the ones that are ours) ── */
LZ_API.sagaart=()=>({SGK});
const SG_ART={ask:false};
function sgArt(){
  try{const m=LZ.mods.sagaart;if(m)return m;
    if(!SG_ART.ask&&!LZ.bad.sagaart){SG_ART.ask=true;lzLoad('sagaart').then(sgCome,()=>{SG_ART.ask=false;});}
  }catch(e){}
  return null;
}
function sgCome(){
  if(!LZ.mods.sagaart)return;SHOP_PIN['pn-stave']=LZ.mods.sagaart.pin('pn-stave')||SHOP_PIN['pn-stave'];
  try{const el=document.createElement('style');el.id='sg-art';el.textContent=':root{'+[['ship','card','longship'],['wax','wax','raven'],['post','post','longship']].map(([v,k,id])=>`--sg-${v}:url("${pkUrl(k,id)}")`).join(';')+'}';document.head.appendChild(el);}catch(e){}
  try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}
}

/* ── 1. the Lindenwood shield. Its outline is the round board with eight iron clamps biting over the rim. Under the charge:
   the joints of the planks, a ring of iron with twelve rivets (its middle in the field's own tincture, so a charge stands
   clear of a parted field), and the hide rim with its stitches ── */
const SG_SH=(()=>{let d='';const pt=(r,t)=>`${SGK.q(50+r*Math.cos(t))},${SGK.q(60+r*Math.sin(t))}`;
  for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,b=(i+1)*Math.PI/4-Math.PI/2;d+=`${i?'L':'M'}${pt(46,a-.13)}L${pt(49,a-.13)}A49,49 0 0 1 ${pt(49,a+.13)}L${pt(46,a+.13)}A46,46 0 0 1 ${pt(46,b-.13)}`;}return d+'Z';})();
const SG_PLANK=[17,28.5,39.5,50.5,61.5,72,83];
const sgStitch=()=>SGK.keep('st',()=>{let d='';for(let i=0;i<56;i++){const a=i*Math.PI/28;d+=`M${SGK.q1(50+41*Math.cos(a))},${SGK.q1(60+41*Math.sin(a))}L${SGK.q1(50+44.5*Math.cos(a+.045))},${SGK.q1(60+44.5*Math.sin(a+.045))}`;}return d;});
function sgLinden(a,F){
  const {L,C}=SGK,on=!!a.c&&!a.or&&!CZ_ORD[a.d],disc=on?F(a.d!=='plain'&&a.ct===a.t[0]?a.t[1]:a.t[0]):'none';let rv='';
  for(let i=0;i<12;i++){const t=i*Math.PI/6+Math.PI/12;rv+=C(50+31*Math.cos(t),60+31*Math.sin(t),1.5,'#cfd6d8','stroke="#20262a" stroke-width=".6"');}
  return L(SG_PLANK.map(x=>`M${x},8V112`).join(''),'#000',.8,'stroke-opacity=".4"')+L(SG_PLANK.map(x=>`M${x+.9},8V112`).join(''),'#fff',.5,'stroke-opacity=".22"')
    +C(50,60,31,'none','stroke="#000" stroke-opacity=".35" stroke-width="4.4"')+C(50,60,31,disc,'fill-opacity=".96" stroke="#7d888d" stroke-width="3"')+rv
    +C(50,60,43,'none','stroke="#c9a877" stroke-width="5.5"')+L(sgStitch(),'#6b4527',1)+C(50,60,40.2,'none','stroke="#000" stroke-opacity=".4" stroke-width=".9"');
}
const SG_CLAMP=Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45} 50 60)"><rect x="45" y="9.5" width="10" height="13" rx="1.5" fill="#5c666c" stroke="#151515" stroke-width="1.2"/><rect x="46.4" y="10.6" width="7.2" height="2.2" rx="1" fill="#aab4b8"/><circle cx="50" cy="18.8" r="1.5" fill="#20262a"/></g>`).join('');
CZ_SHIELDS.linden='Lindenwood';CZ_SH_SHOP.linden='sh-linden';
czShieldPath=(f=>function(s){return s==='linden'?SG_SH:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);return a&&a.s==='linden'?h.replace(/<path d="[^"]*" class="cz-ol"/,m=>SG_CLAMP+m):h;})(czArmsSVG);
czChargePos=(f=>function(a){
  if(!a||a.s!=='linden')return f.apply(this,arguments);
  let y=60,s=.5;if(a.d==='chief'){y+=11;s*=.82;}else if(a.d==='bordure')s*=.85;return {x:50,y,s};
})(czChargePos);

/* ── 2 and 3. the Raven, a charge for the arms and, in one colour with its lines cut through to the field, an emblem for
   the flag ── */
czCharge=(f=>function(k,c,d,flat){return k==='raven'?`<g transform="translate(50 50) scale(.86) translate(-51 -58)">${SGK.raven(c,d,flat)}</g>`:f.apply(this,arguments);})(czCharge);
CZ_CHB.raven='a raven';EMBLEMS['e-raven']='Raven';if(!CZ_EMBS.includes('e-raven'))CZ_EMBS.push('e-raven');FG_EU.add('e-raven');
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-raven')return f.apply(this,arguments);
  const s=r/56,id='sgr'+(++czSeq);
  return `<g transform="translate(${SGK.q(x-51*s)},${SGK.q(y-58*s)}) scale(${s.toFixed(4)})"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="-6" width="112" height="126">${SGK.raven('#fff','#000',true)}</mask><rect x="0" y="-6" width="112" height="126" fill="${col}" mask="url(#${id})"/></g>`;})(czEmblemSVG);

/* ── 4. the Raven Banner, a flag pattern: the field, and at the hoist a banner cut to a quarter round, its curved edge
   bordered and hung with tassels, the raven on it in whichever of dark and pale reads on the second colour ── */
FG_PAT.ravenbanner=(a,b,c,d,R)=>{const {q,P,L}=SGK,e=c||'#f1e7d0',rx=236,ry=166;let tas='',bor='';
  for(let i=0;i<=15;i++){const t=(3+i*5.6)*Math.PI/180,x=rx*Math.cos(t),y=ry*Math.sin(t),m=Math.hypot(Math.cos(t)/rx,Math.sin(t)/ry),ux=Math.cos(t)/rx/m,uy=Math.sin(t)/ry/m,l=20+(i%2)*5;tas+=`M${q(x-uy*4.2)},${q(y+ux*4.2)}L${q(x+ux*l)},${q(y+uy*l)}L${q(x+uy*4.2)},${q(y-ux*4.2)}Z`;}
  for(let i=0;i<24;i++){const t=(2.5+i*3.7)*Math.PI/180;bor+=`M${q(rx*.938*Math.cos(t)-3)},${q(ry*.938*Math.sin(t))}l3,-3.4 3,3.4 -3,3.4z`;}
  return [R(0,0,300,200,a)+P(tas,e)+P(`M0,0H${rx}A${rx},${ry} 0 0 1 0,${ry}Z`,e)+P(`M0,0H${rx-28}A${rx-28},${ry-20} 0 0 1 0,${ry-20}Z`,b)+P(bor,b)+L(`M${rx-32},0A${rx-32},${ry-24} 0 0 1 0,${ry-24}`,e,1.4)
    +SGK.ravenAt(80,62,1.02,cuLum(b)>.18?ctgMix(a,-.6):'#f4ead2',b,true),238,142,.6];};
PATTERNS.ravenbanner=['Raven Banner',3];FG_PU.ravenbanner='fp-ravenbanner';FG_PFB.ravenbanner='bi-h';FG_UNDER.ravenbanner=0;

/* ── 5. Stave Carving, a frame round the flag: tarred posts with a carved plait, a knot in each corner and a dragon's head
   on each upper one. Drawn 300 wide and set at .86, so that the heads keep inside the frame's own box ── */
CZ_FR['f-stave']=[36.5,47.5,227,15.5];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-stave')return f.apply(this,arguments);
  const {P,L,C,G}=SGK,h=212,B=17,col='#e2b169',dk='#2a1a0f',rect=(x,y,w,z,fl,x2)=>`<rect x="${x}" y="${y}" width="${w}" height="${z}" fill="${fl}"${x2?' '+x2:''}/>`;
  const art=SGK.keep('frame',()=>{
    const run=(k,len)=>`<g id="\u0001${k}" fill="none">${SGK.braid({x1:len,p:26,a:3.9,y:B/2,w:3.1,gap:.9}).map(d=>`<path d="${d}"/>`).join('')}</g>`,use=(k,t)=>`<g transform="${t}"><use href="#\u0001${k}" stroke="${dk}" stroke-width="4.7"/><use href="#\u0001${k}" stroke="${col}" stroke-width="3.1"/></g>`;
    let dot='';for(let x=32.5;x<270;x+=13)dot+=C(x,B/2,.9,col)+C(x,h-B/2,.9,col);const kn='M-6,0C-6,-6 6,-6 6,0C6,6 -6,6 -6,0M0,-6C6,-6 6,6 0,6C-6,6 -6,-6 0,-6',head=(x,flip,c)=>G(`translate(${x} 2) scale(${flip?-.49:.49} .49) translate(-12 -62)`,SGK.dragon(c,dk,col,1.9));
    return `<defs><linearGradient id="\u0001p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a4f2b"/><stop offset=".5" stop-color="#54341c"/><stop offset="1" stop-color="#6b4425"/></linearGradient>${run('h',260)+run('v',h-40)}</defs>`
      +rect(0,0,300,h,'url(#\u0001p)')+L(`M0,3.2H300M0,${h-3.2}H300M3.2,0V${h}M296.8,0V${h}`,'#000',.7,'stroke-opacity=".4"')+use('h','translate(20 0)')+use('h',`translate(20 ${h-B})`)+use('v',`translate(${B} 20) rotate(90)`)+use('v','translate(300 20) rotate(90)')+dot
      +[[0,0],[280,0],[0,h-20],[280,h-20]].map(([x,y])=>rect(x,y,20,20,'#6b4425',`stroke="${dk}" stroke-width="1.2"`)+G(`translate(${x+10} ${y+10})`,L(kn,dk,3.2)+L(kn,col,1.7))).join('')
      +rect(B,B,300-2*B,h-2*B,'none',`stroke="${col}" stroke-width="1.4"`)+rect(B-1.4,B-1.4,302.8-2*B,h+2.8-2*B,'none',`stroke="${dk}" stroke-width="1.2"`)
      +head(297,0,'#8a5a31')+head(3,1,'#7a4f2b')+rect(290,-2,13,7,'#54341c',`stroke="${dk}" stroke-width="1.2"`)+rect(-3,-2,13,7,'#54341c',`stroke="${dk}" stroke-width="1.2"`);});
  return [G('translate(21 32) scale(.86)',art.split('\u0001').join(id)),''];
})(czFrameArt);

/* ── 6. Knotwork, a banner pattern: two broad plaits of three between their rules, and a narrow plait of two along the
   middle and both edges ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-knotwork')return f.apply(this,arguments);
  const id='czp'+(++czSeq),g=(k,o,w)=>`<g id="${id}${k}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round">${SGK.braid({x0:-20,x1:1020,w,gap:w*.32,...o}).map(d=>`<path d="${d}"/>`).join('')}</g>`,use=(k,y)=>`<use href="#${id}${k}" y="${y}"/>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs>${g('a',{n:3,p:176,a:38,step:7,d:0},13)+g('b',{n:2,p:60,a:9,step:4},5)}</defs>`
    +use('a',80)+use('a',240)+use('b',0)+use('b',160)+use('b',320)+'<path d="M0,20H1000M0,140H1000M0,180H1000M0,300H1000" stroke="currentColor" stroke-width="2.2" stroke-opacity=".55"/></svg>';
})(czPatSVG);

/* ── 7. the Stave Church beside the capital. The plain church below stands in the Shop and on the map until the one with
   its shingles and dragons has come (pkPin) ── */
const SG_CHURCH=[['M49.5,46H74.5V40.5H49.5Z','#8b5e36'],['M47.4,41H76.6L70.8,35H53.2Z','#5b3a21'],['M54.4,35H69.6V32H54.4Z','#8b5e36'],['M52.6,32H71.4L66,24.6H58Z','#5b3a21'],['M58.4,24.6H65.6V21.6H58.4Z','#8b5e36'],['M57,21.8L62,16.6L67,21.8Z','#8b5e36'],['M59,14.2L61.1,11.4L62,3.4L62.9,11.4L65,14.2V16.6H59Z','#5b3a21'],['M60,46V42.6A2,2 0 0 1 64,42.6V46Z','#ffb65c']];
SHOP_PIN['pn-stave']=SG_CHURCH.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/>`).join('');
/* a pack's marker beside the capital: its picture once it is here (pkPin), its plain shapes until then */
function sgPinLayer(id,parts){let PS=null;MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!==id)return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-26*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+18*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const im=pkPin(pin,M.col),k=.62*u;if(im){g.drawImage(im,bx-7*k,by-43*k,44*k,44*k);return;}
    if(!PS)PS=parts.map(([d,c])=>[new Path2D(d),c]);
    g.save();g.translate(bx-47*k,by-46*k);g.scale(k,k);g.lineJoin='round';g.strokeStyle=M.col.sheet;g.lineWidth=3.6;for(const [p] of PS)g.stroke(p);
    for(const [p,c] of PS){g.fillStyle=c;g.fill(p);}g.strokeStyle=M.col.ink;g.lineWidth=.8;for(const [p] of PS)g.stroke(p);g.restore();});
}});}
sgPinLayer('pn-stave',SG_CHURCH);

/* ── 8. Birch Forest, the land on the map: four birches to a hex, white bark with its dark marks, leaves turning gold. Far
   out only the leaves are drawn, and farther still nothing: the land keeps its colour. Drawn a row of hexes at a time, the
   far trees first, so a near one stands in front ── */
const SG_TREE=[[.28,-.42],[-.42,-.26],[-.08,.2],[.53,.24]];
const sgTree=(i,k)=>{const h=(Math.imul(i+1,2654435761)>>>(k*7))&127,[x,y]=SG_TREE[k];return [x+(h%12-5.5)/80,y+.32+((h>>3)%12-5.5)/80,.105+(h%17)/850];};
CTG_TE.push('te-birch');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-birch')return f.apply(this,arguments);
  const px=M.s*HEX_W,R=HEX_R;if(M.draft||px<8)return;g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  const rows=new Map(),far=px<17;for(const i of cells){const y=Math.round(MAP.cy[i]);if(!rows.has(y))rows.set(y,[]);rows.get(y).push(i);}
  const el=(x,y,a,b)=>{g.moveTo(x+a,y);g.ellipse(x,y,a,b,0,0,Math.PI*2);},paint=(T,al,c,fn)=>{g.beginPath();for(const t of T)fn(t);g.globalAlpha=al;g.fillStyle=c;g.fill();};
  for(const y of [...rows.keys()].sort((a,b)=>a-b))for(const ks of [[0,1],[2,3]]){
    const T=[];for(const i of rows.get(y))for(const k of ks){const [dx,dy,s]=sgTree(i,k);T.push([MAP.cx[i]+dx*R,y+dy*R,s*R]);}
    if(!far)paint(T,.24,'#000',([x,y1,s])=>el(x,y1+.3*s,1.7*s,.5*s));
    paint(T,1,'#fbf8ee',([x,y1,s])=>g.rect(x-.5*s,y1-6.8*s,s,6.8*s));
    if(!far)paint(T,1,'#23282b',([x,y1,s])=>{g.rect(x-.5*s,y1-1.6*s,.6*s,.42*s);g.rect(x-.05*s,y1-3.1*s,.5*s,.42*s);g.rect(x-.5*s,y1-4.4*s,.5*s,.42*s);});
    paint(T,1,'#dcc455',([x,y1,s])=>el(x,y1-6.8*s,2*s,2.7*s));
    if(!far)paint(T,1,'#f2e08a',([x,y1,s])=>el(x-.5*s,y1-7.5*s,1.1*s,1.5*s));}
  g.globalAlpha=1;
})(ctgFinish);
/* the same trees for the Shop's and Customise's picture of the land (ctgLandSVG) */
function sgBirchSVG(own){
  const {q,P,L}=SGK,R=HEX_R,T=[];own.forEach((c,i)=>{for(let k=0;k<4;k++){const [x,y,s]=sgTree(i,k);T.push([c.x+x*R,c.y+y*R,s*R]);}});T.sort((a,b)=>a[1]-b[1]);
  return T.map(([x,y,s])=>`<g transform="translate(${q(x)} ${q(y)}) scale(${q(s)})"><ellipse cy=".3" rx="1.7" ry=".5" opacity=".24"/>${P('M-.55,0L-.4,-6.8H.4L.55,0Z','#fbf8ee')+L('M-.5,-1.4H.05M0,-2.9H.45M-.45,-4.2H0','#23282b',.4)}<ellipse cy="-6.8" rx="2" ry="2.7" fill="#dcc455"/><ellipse cx="-.5" cy="-7.5" rx="1.1" ry="1.5" fill="#f2e08a"/></g>`).join('');
}

/* ── 9. the Shield Row, the border on the map: a tarred rail with round shields hung along it, two to a side of a hex, in
   four paints, halved or barred, an iron boss on each. Far out it is the rail with a row of beads ── */
const SG_PAINT=[['#a3322a','#efe6d3'],['#efe6d3','#1d3a4a'],['#e0a53c','#2a1a0f'],['#1d3a4a','#e0a53c']];
/* the shields along border sides [x0,y0,x1,y1]: [x, y, paint], a side's own paints from where it lies, so they keep still */
const sgHang=segs=>segs.flatMap(([a,b,c,d])=>{const h=(Math.round((a+c)*2)*7+Math.round((b+d)*2)*13)&3;return [[a+(c-a)*.25,b+(d-b)*.25,h],[a+(c-a)*.75,b+(d-b)*.75,(h+1)&3]];});
CTG_TB.push('tb-shields');
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-shields')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R,seg=[],TAU=Math.PI*2;let px=0,py=0;edgeList({moveTo(x,y){px=x;py=y;},lineTo(x,y){seg.push([px,py,x,y]);}},cells,(i,j)=>j<0||T.owner[j]!==o);
  const rail=(c,w,a)=>{g.globalAlpha=a||1;g.strokeStyle=c;g.lineWidth=w;g.stroke();};g.lineJoin='round';g.lineCap='round';g.beginPath();for(const [a,b,c,d] of seg){g.moveTo(a,b);g.lineTo(c,d);}
  rail(M.col.sheet,Math.max(R*.42,(mine?5.4:4.6)/s),.75);rail('#2a1a0f',Math.max(R*.3,(mine?3.6:3)/s));rail('#8a5d35',Math.max(R*.16,(mine?1.7:1.4)/s));
  const r=R*(mine?.25:.235),near=r*s,hang=sgHang(seg);
  if(near<1.9){const b=Math.max(r,1.5/s);SG_PAINT.forEach(([c],k)=>{g.beginPath();for(const [x,y,p] of hang)if(p===k){g.moveTo(x+b,y);g.arc(x,y,b,0,TAU);}g.fillStyle=c;g.fill();});return;}
  const disc=(z,k,c)=>{g.beginPath();for(const [x,y,p] of hang)if(k<0||p===k){g.moveTo(x+z,y);g.arc(x,y,z,0,TAU);}g.fillStyle=c;g.fill();};
  disc(r,-1,'#1b120b');SG_PAINT.forEach(([a,b],k)=>{const z=r*.85;disc(z,k,a);g.beginPath();for(const [x,y,p] of hang)if(p===k){if(k%2){g.moveTo(x,y);g.arc(x,y,z,-Math.PI/2,0);g.closePath();g.moveTo(x,y);g.arc(x,y,z,Math.PI/2,Math.PI);g.closePath();}else g.rect(x-z*.95,y-z*.2,z*1.9,z*.4);}g.fillStyle=b;g.fill();});
  if(near>=3){disc(r*.38,-1,'#1b120b');disc(r*.26,-1,'#c4ccd0');}
})(ctgBorder);
/* the same shields for the picture of the land: sides as [[x,y],[x,y]] */
function sgShieldsSVG(sides){
  const {q,C,P,L}=SGK,r=HEX_R*.235,z=r*.85;
  return sgHang(sides.map(([a,b])=>[a[0],a[1],b[0],b[1]])).map(([x,y,k])=>{const [a,b]=SG_PAINT[k];x=q(x);y=q(y);
    return C(x,y,r,'#1b120b')+C(x,y,z,a)+(k%2?P(`M${x},${y}V${q(y-z)}A${q(z)},${q(z)} 0 0 1 ${q(x+z)},${y}ZM${x},${y}V${q(y+z)}A${q(z)},${q(z)} 0 0 1 ${q(x-z)},${y}Z`,b):L(`M${q(x-z*.95)},${y}H${q(x+z*.95)}`,b,q(z*.4)))+C(x,y,r*.32,'#c4ccd0','stroke="#1b120b" stroke-width=".3"');}).join('');
}
/* ── 10. Hearth Ember, for the territory on the world map ── */
CTG_MC['#E23C12']=['hx-ember','Hearth Ember'];

/* ── 11. Runestone, a look of the nation poster: the sheet is a standing stone with the grass at its foot, everything on it
   cut and painted red, and round it the serpent whose ribbon carries the runes, its head and tail crossed below ── */
PST_LOOKS.runestone={n:'Runestone',lock:'pl-runestone',pack:'sagapack',paper:'#b3b7b0',ink:'#5a1610',ink2:'#542d26',accent:'#93220f',veil:0.45,ol:'#5a1610',frame:'runestone',
  pal:{'--sea':'#868f8b','--sea-2':'#929b96','--land':'#b7bbb3','--hill':'#aaaea6','--mount':'#989d96','--forest':'#a9b2a2','--marsh':'#a2ada5','--arid':'#bdbcac','--polder':'#b5bba7','--coast':'#59625e','--terr-a':'.4','--ink':'#5a1610','--sheet':'#b7bbb3','--stamp':'#93220f','--down':'#93220f','--accent':'#93220f'}};
pstFrame=(f=>function(g,W,H,L){
  if(L.frame!=='runestone')return f.apply(this,arguments);
  const r=SGK.rnd(19),slab=(i,a,b)=>{g.beginPath();g.moveTo(i,H-b);g.lineTo(i,i+a);g.arcTo(i,i,i+a,i,a);g.lineTo(W-i-a,i);g.arcTo(W-i,i,W-i,i+a,a);g.lineTo(W-i,H-b);};
  g.fillStyle='#23302f';g.fillRect(0,0,W,H);g.fillStyle='#3f5434';g.beginPath();g.moveTo(0,H);g.lineTo(0,H-9);for(let x=0;x<=W;x+=9){g.lineTo(x,H-7-r()*3);g.lineTo(x+4,H-12-r()*5);}g.lineTo(W,H);g.fill();
  const gr=g.createLinearGradient(0,0,W*.45,H);gr.addColorStop(0,'#c0c4bd');gr.addColorStop(.55,'#b0b4ad');gr.addColorStop(1,'#a2a7a0');slab(5,42,7);g.closePath();g.fillStyle=gr;g.fill();g.strokeStyle='#2c3331';g.lineWidth=1.6;g.stroke();
  g.save();g.clip();g.strokeStyle='#4c5351';g.globalAlpha=.34;g.lineWidth=.8;g.beginPath();for(let i=0;i<W*H/420;i++){const x=r()*W,y=r()*H;g.moveTo(x,y);g.lineTo(x+.6+r()*1.6,y);}g.stroke();
  g.globalAlpha=.3;g.beginPath();for(let i=0;i<8;i++){let x=r()*W,y=r()*H;g.moveTo(x,y);for(let k=0;k<6;k++){x+=r()*16-8;y+=r()*14-3;g.lineTo(x,y);}}g.stroke();
  for(const [x,y,z] of [[.02,.13,17],[.05,.1,9],[.985,.78,20],[.955,.81,10],[.03,.9,13]])for(const [k,c] of [[1,'#8f9c33'],[.55,'#b9c35a']]){g.globalAlpha=.3;g.fillStyle=c;g.beginPath();g.arc(x*W,y*H,z*k,0,Math.PI*2);g.fill();}
  g.restore();
  /* the serpent: the middle of its ribbon as points, from the foot on the left round to the foot on the right */
  const i=18.5,a=30,b=16,gap=30,bed=new Path2D(`M${W/2-gap},${H-i}H${i+b}A${b},${b} 0 0 1 ${i},${H-i-b}V${i+a}A${a},${a} 0 0 1 ${i+a},${i}H${W-i-a}A${a},${a} 0 0 1 ${W-i},${i+a}V${H-i-b}A${b},${b} 0 0 1 ${W-i-b},${H-i}H${W/2+gap}`);
  g.lineCap='round';for(const [c,w] of [['#5a1610',19],['#a02a16',17.4],['#b7bbb3',13.6]]){g.strokeStyle=c;g.lineWidth=w;g.stroke(bed);}
  const m=W/2,y0=H-i;for(const [c,w] of [['#5a1610',5],['#a02a16',3]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(m-gap,y0-5);g.bezierCurveTo(m-8,y0-5,m+6,y0+6,m+22,y0+6);g.moveTo(m+gap,y0-5);g.bezierCurveTo(m+8,y0-5,m-6,y0+6,m-22,y0+6);g.stroke();}
  g.fillStyle='#a02a16';for(const s of [-1,1]){g.beginPath();g.arc(m+s*23.5,y0+5.4,2.6,0,Math.PI*2);g.fill();}
  const el=document.createElementNS('http://www.w3.org/2000/svg','path');el.setAttribute('d',`M${W/2-gap-10},${H-i}H${i+b}A${b},${b} 0 0 1 ${i},${H-i-b}V${i+a}A${a},${a} 0 0 1 ${i+a},${i}H${W-i-a}A${a},${a} 0 0 1 ${W-i},${i+a}V${H-i-b}A${b},${b} 0 0 1 ${W-i-b},${H-i}H${W/2+gap+10}`);
  const len=el.getTotalLength(),txt=[...SGK.RENOWN,'.'],n=Math.round(len/10.6),cut=Object.fromEntries(Object.entries(SGK.RU).map(([k,d])=>[k,new Path2D(d)]));
  g.strokeStyle='#8c2212';g.lineWidth=2.3;g.lineJoin='round';
  for(let k=0;k<n;k++){const p=el.getPointAtLength((k+.5)*len/n),e=el.getPointAtLength((k+.5)*len/n+.6);g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(e.y-p.y,e.x-p.x));g.scale(.56,.56);g.translate(-5,-8);g.stroke(cut[txt[k%txt.length]]);g.restore();}
  g.lineCap='butt';g.globalAlpha=1;
})(pstFrame);
/* the poster, small, for the Shop: the stone, the serpent, the raven, a patch of the nation's land and its name */
function sgPosterMini(n){
  const {q,P,L,C,G,S}=SGK,rib='M118,372C70,372 52,352 50,318C44,240 42,170 52,116C62,62 104,38 150,38C196,38 238,62 248,116C258,170 256,240 250,318C248,352 230,372 182,372',cut='#5e1812',red='#a8281c';
  const pts=[[50,318],[44,240],[42,170],[52,116],[62,62],[104,38],[150,38],[196,38],[238,62],[248,116],[258,170],[256,240],[250,318]],txt=[...SGK.RENOWN,'.'];let ru='',land='';
  for(let i=0;i<44;i++){const t=(i+.5)/44,[o,u]=t<.3?[0,t/.3]:t<.5?[3,(t-.3)/.2]:t<.7?[6,(t-.5)/.2]:[9,(t-.7)/.3],p=pts.slice(o,o+4),b=k=>(1-u)**3*p[0][k]+3*(1-u)**2*u*p[1][k]+3*(1-u)*u*u*p[2][k]+u**3*p[3][k],d=k=>3*(1-u)**2*(p[1][k]-p[0][k])+6*(1-u)*u*(p[2][k]-p[1][k])+3*u*u*(p[3][k]-p[2][k]);
    ru+=G(`translate(${q(b(0))} ${q(b(1))}) rotate(${q(Math.atan2(d(1),d(0))*180/Math.PI)}) scale(.82) translate(-5 -8)`,`<path d="${SGK.RU[txt[i%txt.length]]}"/>`);}
  for(const [c,r] of CTG_PATCH)land+='M'+[0,1,2,3,4,5].map(j=>q(122+(c+(r%2?.5:0))*HEX_W*1.6+HCX[j]*16)+','+q(152+r*24+HCY[j]*16)).join('L')+'Z';
  const nm=String(n&&n.name||'Your nation').toUpperCase().slice(0,16),id='sgp'+(++czSeq);
  return `<svg class="ctg-pst sg-pst" viewBox="0 0 300 420" aria-hidden="true"><defs><linearGradient id="${id}" x2=".4" y2="1"><stop offset="0" stop-color="#a7aca6"/><stop offset=".5" stop-color="#8b918d"/><stop offset="1" stop-color="#6f7673"/></linearGradient></defs><rect width="300" height="420" fill="#23302f"/>${P('M0,392q20,-12 44,-4t52,-2 60,0 60,-3 52,2 32,-2V420H0Z','#3f5434')}`
    +P('M26,404C20,300 14,180 26,92C36,40 88,12 150,12C214,12 262,40 274,94C286,184 282,300 274,404Z',`url(#${id})`,'stroke="#2c3331" stroke-width="2"')+[[32,64,9],[262,330,11],[36,372,7]].map(([x,y,r])=>C(x,y,r,'#a9b545','opacity=".34"')).join('')
    +S(rib,cut,27)+S(rib,red,25)+S(rib,'#a9aea8',21)+`<g fill="none" stroke="${red}" stroke-width="2.2" ${SGK.RL}>${ru}</g>`+['M112,372C140,372 158,356 186,352','M188,372C160,372 142,356 114,352'].map(d=>S(d,cut,7)+S(d,red,4.5)).join('')
    +SGK.ravenAt(150,92,.42,red,'#a3a8a2',true)+P(land,'#b94a33',`fill-opacity=".3" stroke="${cut}" stroke-width="2" stroke-linejoin="round"`)
    +`<g text-anchor="middle" fill="${cut}"><text x="150" y="284" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="${q(Math.min(24,250/(nm.length+1)))}" letter-spacing="1">${esc(nm)}</text><text x="150" y="312" font-family="'IBM Plex Mono',monospace" font-weight="600" font-size="9" letter-spacing="1.2">A MAP OF THE NATION</text></g></svg>`;
}

/* ── 13. the Longships at Dawn card, its picture --sg-ship (CSS); asked for when a card or a letter in the pack's stationery
   is drawn ── */
czHeroCls=(f=>function(n){try{if(cz(n).cd==='cd-longship')sgArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);
shopCardMini=(f=>function(n,cd){if(cd==='cd-longship')sgArt();return f.apply(this,arguments);})(shopCardMini);

/* ── 14. Settled at the Thing, the stamp on every decree: a rune stone either side ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-thing')return f.apply(this,arguments);
  const {S,G}=SGK,k='#8c2f1f',st=x=>G(`translate(${x} 46) scale(.76)`,S('M-9,14C-11,2 -11,-10 -6,-16C-3,-19.5 4,-19.5 7,-15C11,-9 10.5,4 9,14ZM-12,14H12',k,1.8)+S('M-5,11C-6.5,2 -6.5,-7 -3.5,-11.5C-1.5,-14 2.5,-14 4.5,-11C7,-6 6.5,3 5,11',k,.9)+S('M0,-7V-.4M0,-4L1.8,-2.6M-1.8,2.2H1.8',k,1.1));
  return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-4 88 48)"><g fill="none" stroke="${k}"><rect x="4" y="4" width="168" height="88" rx="10" stroke-width="3"/><rect x="10" y="10" width="156" height="76" rx="6" stroke-width="1.1"/></g>${st(27)+st(149)}
<g fill="${k}" text-anchor="middle"><text x="88" y="27" font-family="'IBM Plex Mono',monospace" font-weight="600" font-size="8.4" letter-spacing="2.2">ENACTED BY DECREE</text><text x="88" y="48" class="cz-st-big" font-size="13" letter-spacing="1.2">SETTLED AT</text><text x="88" y="76" class="cz-st-big" font-size="22" letter-spacing="1.2">THE THING</text></g></g></svg>`;
})(czStampArt);

/* ── 15. Lichen (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-lichen')CZ.disp.acc='a-lichen';}catch(e){}

/* ── 16. the passport's inscription: the line of the Hávamál in runes, and what it says ── */
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-saga')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=d&&d.g&&d.g.tc?ppTintOf(d.g.tc):PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],red=dark?'#f0a48f':'#8c2f1f',lt=dark?'#b58a72':'#b98a5a',txt=dark?'#efe3d4':'#3a2413';
  const box=`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".94" stroke="${red}" stroke-width="1.4"/><rect x="26" y="131.5" width="248" height="59" fill="none" stroke="${lt}" stroke-width=".6"/>
${SGK.runes(SGK.RENOWN,37.5,139,15,red,1.5,.4)}<path d="M60,161.5H240" stroke="${lt}" stroke-width=".6"/><text x="150" y="176" text-anchor="middle" font-family="'Bodoni Moda',Georgia,serif" font-style="italic" font-weight="600" font-size="12.5" fill="${txt}">But renown never dies.</text><text x="150" y="186.5" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="6" letter-spacing=".8" fill="${txt}">HÁVAMÁL, 76</text></g>`;
  return h.replace(/(<svg x="168" y="300")/,()=>box+'<svg x="168" y="300"');
})(ppObsSVG);

/* ── 18. Saga Leaf, a letter paper: goatskin with its hairs, a red plait across the head, and the letter's first letter
   painted as an initial (CSS, css/2026-12-23-saga-pack.css) ── */
{const {q,rnd,S}=SGK,r=rnd(8);let h='';for(let i=0;i<70;i++){const x=r()*400,y=r()*240,a=r()*3.14,l=3+r()*7;h+=`M${q(x)},${q(y)}q${q(l*.5*Math.cos(a)+1)},${q(l*.5*Math.sin(a)-1)} ${q(l*Math.cos(a))},${q(l*Math.sin(a))}`;}
  const uri=(vb,b,x)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${x||''}>${b}</svg>`)}")`;
  const plait=SGK.braid({n:3,x0:-6,x1:132,p:42,a:5,y:7,w:2.4,gap:.7}).map(d=>S(d,'#7a1e14',3.2)+S(d,'#c0452f',1.9)).join('');
  const v=LP_X['lp-i-saga']={n:'Saga Leaf',bg:'#e6cf9e',ink:'#2c1d13',bd:'#a98048',acc:'#a3322a',ff:"'Bodoni Moda',Georgia,serif",
    pat:`${uri('0 0 126 14',plait,' width="126" height="14"')},${uri('0 0 400 240',S(h,'#8a5d35',.8,'stroke-opacity=".5"'),' width="400" height="240"')},radial-gradient(130% 120% at 50% 45%,rgba(255,244,214,.55),transparent 55%,rgba(122,78,30,.34))`,ps:'94.5px 10.5px,300px 180px,100% 100%',pr:'repeat-x,repeat,no-repeat',po:'12px 8px,0 0,0 0'};
  try{const el=document.createElement('style');el.id='lp-papers-sg';el.textContent=`.lp-i-saga{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff};background-position:${v.po}}`;document.head.appendChild(el);}catch(e){}}
/* ── 19. the Raven Seal: amber wax, the raven in a ring of runes pressed into it (--sg-wax) ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-sg-raven'||!n)return f.apply(this,arguments);sgArt();return '<span class="dm-wax ls-sg-raven" aria-hidden="true"></span>';})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-sg-raven']='#C98427';
/* ── 20. Before Witnesses, the sign-off: the marks of the three who stood by ── */
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-sg-witness')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc sg-wit"><span class="dm-sig-c">Said before witnesses,</span><svg viewBox="0 0 132 30" width="99" height="22" aria-hidden="true">${SGK.S('M8,26C10,18 9,10 12,4M4,12C10,13 15,11 19,7M7,20L17,19M58,5L56,26M58,5C66,4 70,9 66,13C63,16 59,15 57,15L70,26M106,8C104,14 105,20 104,27M116,5C115,13 116,19 114,26M102,17C108,15 113,15 119,16M125,8C130,13 128,21 122,25','currentColor',1.9)}</svg>${who}</span>`;})(dmSignN);
/* ── 21. Longship Post: a stamp of the ship at dawn (--sg-post), cancelled as the flag's is ── */
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-longship')return f.apply(this,arguments);
  sgArt();return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-longship').replace(/<span class="dm-pm-st"><span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span><\/span>/,()=>'<span class="dm-pm-st"></span>');})(dmStampN);

/* ── 22. the wolf-fur cloak (detail 31): the pelt over the shoulders, tuft on tuft from the outer row in, and the ring
   brooch that holds it. The tufts of a row are drawn in two turns, every other one, so each still lies over its
   neighbour ── */
const SG_X=31;
if(PT_ROW_BY.x&&Array.isArray(PT_ROW_BY.x[2])&&PT_ROW_BY.x[2].length===SG_X)PT_ROW_BY.x[2].push('Wolf-fur cloak');
PT_SHOP['x'+SG_X]='rp-wolf';PT_SHOP_BY['rp-wolf']='x'+SG_X;
const sgCloak=()=>SGK.keep('cloak',()=>{
  const {q1,rnd}=SGK,r=rnd(31),bz=(p,u)=>[0,1].map(i=>(1-u)**3*p[0][i]+3*(1-u)**2*u*p[1][i]+3*(1-u)*u*u*p[2][i]+u**3*p[3][i]),F=d=>`<path class="F" d="${d}"/>`;
  const tuft=(x,y,a,l,w)=>{const j=()=>(r()-.5)*.16,c=Math.cos(a),s=Math.sin(a),at=(u,v)=>`${q1(x+c*u-s*v)},${q1(y+s*u+c*v+u*u*.012)}`,A=l*(1+j()),B=l*(1.18+j()),D=l*(.96+j());
    return [`M${at(0,-w*.4)}Q${at(l*.4,-w*.62)} ${at(A,-w*.42)}L${at(l*.66,-w*.16)}Q${at(l*.9,-w*.1)} ${at(B,w*.04)}L${at(l*.7,w*.16)}Q${at(l*.86,w*.28)} ${at(D,w*.5)}Q${at(l*.4,w*.6)} ${at(0,w*.4)}Z`,`M${at(l*.22,-w*.22)}L${at(l*.58,-w*.3)}M${at(l*.24,w*.24)}L${at(l*.56,w*.3)}`];};
  const row=(p,n,l,w,ang)=>{const o=[['',''],['','']];for(let i=0;i<=n;i++){const u=i/n,[x,y]=bz(p,u),[a,b]=tuft(x,y,ang(u),l*(.8+r()*.45),w);o[i%2][0]+=a;o[i%2][1]+=b;}return o.map(([a,b])=>ptK(a)+ptL(a,.42,1)+ptL(b,.3,.8)).join('');};
  let h=ptK('M30,55C21,57 14,64 11,72L-6,86V110H106V90C94,86 82,80 73,76C67,73.5 62,72 58.5,70C51,76 40,77.5 34.5,71.5C31.5,67 30.5,61 30,55Z');
  for(const [p,n,l,w,a0,a1] of [[[[21,57],[8,68],[10,92],[46,96]],17,12.5,6.2,1.3,.56],[[[24.5,57],[15,67],[20,86],[50,88]],15,11.5,5.8,1.28,.5],[[[28,57],[22,67],[28,81],[53,81]],13,10.5,5.4,1.25,.44],[[[30,57.5],[28,67],[34,75.5],[56,74]],11,9,5,1.22,.4]])h+=row(p,n,l,w,u=>Math.PI*(a0+(a1-a0)*u)+(r()-.5)*.5);
  for(const [p,n,l,w] of [[[[60,84],[68,84],[76,86],[92,94]],7,11,6],[[[59,76],[66,77],[74,80],[86,87]],7,10.5,5.6],[[[58,70.5],[63,72],[69,74.5],[76,78.5]],6,9,5]])h+=row(p,n,l,w,u=>.95-u*.5+(r()-.5)*.45);
  const c=(z)=>ptC(57,76.5,z);
  return h+F(c(5.6))+ptK(c(4.7))+F(c(3.2))+ptK(c(2.1))+ptL('M49.7,81.2L64.8,71.6',2.1,1)+`<path class="n" d="M49.7,81.2L64.8,71.6" fill="none" stroke-width="1"/>`+F(ptC(64.8,71.6,1.9))+ptK(ptC(64.8,71.6,1.4))+[0,1,2,3,4,5,6,7].map(i=>F(ptC(q1(57+4*Math.cos(i*Math.PI/4)),q1(76.5+4*Math.sin(i*Math.PI/4)),.36))).join('');});
ptBust=(f=>function(seed,look,old){
  const L=look||{};if(L.x!==SG_X)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,x:0},old),add=sgCloak();return {...o,lay:o.lay+add,list:[...o.list,add]};
})(ptBust);

/* ── 23. Interlace, a banknote engraving: rows of plait, a small beast looking out of every other loop ── */
CU_PATS.interlace='Interlace';CU_LOCK.pat.interlace='cn-interlace';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='interlace')return f.apply(this,arguments);
  const row=y=>SGK.braid({x0:-10,x1:50,p:20,a:4.6,y,w:1.9,gap:.45,step:.8,d:2}).join(''),d=row(8.5)+row(25.5),beast=(x,y)=>`<g transform="translate(${x} ${y})"><circle r=".75"/><path d="M-2.6,1.7C-2.6,-.8 -1.2,-2.3 .8,-2.3C2.8,-2.3 4.2,-1.3 5.4,-.3C4.2,.6 3,.6 2,1.3M-1.4,-1.9C-2,-3.3 -3.3,-3.9 -4.6,-3.5"/></g>`;
  return `<pattern id="${id}" width="40" height="34" patternUnits="userSpaceOnUse"><g fill="none" stroke="${ink}"><path d="M0 17H40M0 0H40" stroke-width=".3" stroke-opacity=".7"/><path d="${d}" stroke-width="1.7" stroke-opacity=".5"/><path d="${d}" stroke-width=".28"/><g stroke-width=".55" stroke-linecap="round">${beast(5,8.5)+beast(25,8.5)+beast(15,25.5)+beast(35,25.5)}</g></g></pattern>`;
})(cuPattern);
/* ── 24 and 25. Hacksilver, a coin's metal (pale silver, its edge hammered uneven, with the nicks and pecks where it was
   tested), and Half-cut, a shape in any metal: the coin cut in two, as change was made ── */
CU_METALS.hacksilver=['Hacksilver','#CBD3D7','#46525A'];CU_LOCK.met.hacksilver='cm-hacksilver';
CU_SHAPES.halfcut='Half-cut';CU_LOCK.shape.halfcut='cs-halfcut';
let sgHammer=false;
/* the coin's edge, hammered: the whole round, or what is left of it west of the cut (x 71) */
const sgEdge=half=>SGK.keep('edge'+(half?1:0),()=>{const r=SGK.rnd(12),pt=[],N=84,rad=a=>55.4+.9*Math.sin(a*4+1)+.66*Math.sin(a*7)+r()*.4;
  for(let i=0;i<=N;i++){const t=half?Math.acos(11/55)+(2*Math.PI-2*Math.acos(11/55))*i/N:i/N*2*Math.PI,z=rad(t)-(half&&(i===0||i===N)?.4:0);pt.push(SGK.q(60+z*Math.cos(t))+' '+SGK.q(60+z*Math.sin(t)));}
  if(half){pt.reverse();for(const [x,y] of [[72.6,104],[69.4,90],[73,74],[70.2,58],[73.4,43],[70.4,28],[72.2,16]])pt.push(x+' '+y);}return 'M'+pt.join('L')+'Z';});
const SG_CUT='M71 114.6L72.6 104L69.4 90L73 74L70.2 58L73.4 43L70.4 28L72.2 16L71 5.4';
cuShapePath=(f=>function(sh){return sh==='halfcut'?sgEdge(true):sgHammer&&(sh==='round'||!sh)?sgEdge(false):f.apply(this,arguments);})(cuShapePath);
cuCoinBase=(f=>function(id,n,c,o){
  const hs=c.coin.met==='hacksilver';sgHammer=hs;let B;try{B=f.apply(this,arguments);}finally{sgHammer=false;}
  if(!hs)return B;
  return {...B,disc:B.disc+SGK.keep('nicks',()=>{const r=SGK.rnd(12);let pk='',nk='';for(let i=0;i<22;i++){const a=r()*6.28,z=r()*46;pk+=`M${SGK.q1(60+z*Math.cos(a))},${SGK.q1(60+z*Math.sin(a))}q1.7,-1.7 2.8,.3`;}
    for(const a of [.35,.62,2.5,3.9,4.15,5.3]){const p=(z,t)=>SGK.q1(60+z*Math.cos(t))+','+SGK.q1(60+z*Math.sin(t));nk+=`M${p(55.4,a-.035)}L${p(47,a)}L${p(55.4,a+.035)}Z`;}
    return SGK.S(pk,'#3f4a50',.6,'stroke-opacity=".45"')+SGK.P(nk,'#3f4a50','fill-opacity=".85"');})};
})(cuCoinBase);
/* everything on a half-cut coin's faces is cut with it, the cut's edge bright, and what is left stands in the middle */
const sgHalve=h=>{const id='sgh'+(++cuSeq),i=h.indexOf('</defs>')+7,j=h.lastIndexOf('</svg>');if(i<7||j<i)return h;
  return h.slice(0,i)+`<g transform="translate(22 0)"><clipPath id="${id}"><path d="${sgEdge(true)}" stroke="#000"/></clipPath><g clip-path="url(#${id})">${h.slice(i,j)}</g>${SGK.L(SG_CUT,'#2b2a26',2.6,'stroke-opacity=".7" stroke-linejoin="round"')+SGK.L(SG_CUT,'#fff',.9,'stroke-opacity=".75" stroke-linejoin="round" transform="translate(-.9 0)"')}</g>`+h.slice(j);};
cuCoinSVG0=(f=>function(n,c){const h=f.apply(this,arguments);return c.coin.shape==='halfcut'?sgHalve(h):h;})(cuCoinSVG0);
cuCoinBackSVG0=(f=>function(n,c){const h=f.apply(this,arguments);return c.coin.shape==='halfcut'?sgHalve(h):h;})(cuCoinBackSVG0);

/* ── the Shop's own pictures of the pack: the inscription, small (its office and anthem style are pictures: shpPicture, 2026-12-22-shop-pages.js) ── */
const sgInsMini=()=>`<span class="shop-ins-mini sg"><svg viewBox="0 0 118 38" aria-hidden="true">${SGK.runes(SGK.RENOWN.slice(0,11),2,1,15,'currentColor',1.5,1.1)+SGK.runes(SGK.RENOWN.slice(11),2,22,15,'currentColor',1.5,1.1)}</svg></span>`;
/* the poster's look and shape were read before this look was known: the device's choice, again */
try{const m=/^runestone\/([a-z]+)(?:\/([a-z]+))?$/.exec(localStorage.getItem('statehood.poster')||'');if(m&&PST_SHAPES[m[1]]){PST.look='runestone';PST.shape=m[1];if(m[2]&&PST_SIZES[m[2]])PST.size=m[2];}}catch(e){}
/* what of the pack the nation wears */
function shopSgWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{},f=n.flag||{},a=c.a||{},d=n.ofc&&n.ofc.d||{},mead=v=>typeof v==='string'&&/(^|_)mead/.test(v);
  return [...new Set([a.s==='linden'?'sh-linden':'',a.c==='c-raven'||a.c2==='c-raven'?'c-raven':'',f.e==='e-raven'?'e-raven':'',f.p==='ravenbanner'?'fp-ravenbanner':'',N.pat==='interlace'?'cn-interlace':'',K.met==='hacksilver'?'cm-hacksilver':'',K.shape==='halfcut'?'cs-halfcut':'',
    (CTG_MC[safeColor(n.mapc,'')]||[])[0]||'',[d.f,d.wp,d.wc,...(Array.isArray(d.p)?d.p.map(q=>q&&q[0]):[])].some(mead)?'of-meadhall':'',n.anth&&n.anth.st==='skald'?'an-skald':'',
    ...Object.values(c),...shopPtWorn(n)].filter(id=>SHOP_IDS.sagapack.includes(id)))];}
/* the browser check's window into the pack (test/saga-pack.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.sg={kit:SGK,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),poster:n=>sgPosterMini(n),
  pass:(s,t)=>ppStampBody(s,t,'sgpv'+(++czSeq),false),page:n=>ppObsSVG(shopPv(n,{ins:'in-saga'}),ppDesign(n)),note:n=>cuNoteSVG(n,shopCbCur(n,{pat:'interlace'},{}),{cls:'sg-note-n',label:'Interlace'}),
  coin:(n,k,back)=>(back?cuCoinBackSVG:cuCoinSVG)(n,shopCbCur(n,{},k),{label:'A coin of the Saga Pack'}),med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,x,lm)=>shopEmbLetter(n,'lp-i-saga','ls-sg-raven','lg-sg-witness',lm===''?'':'lm-longship',x),
  piece:(id,n,big)=>shpPiece(id,n,'sagapack',big),drawer:(n,t)=>shpPackView('sagapack',n,t),worn:n=>shopSgWorn(n,cz(n)),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},ids:()=>SHOP_IDS.sagapack.slice(),art:sgArt,url:pkUrl,
  names:()=>({sh:CZ_SHIELDS.linden,pat:PATTERNS.ravenbanner&&PATTERNS.ravenbanner[0],cu:CU_PATS.interlace,met:CU_METALS.hacksilver&&CU_METALS.hacksilver[0],shape:CU_SHAPES.halfcut,emb:EMBLEMS['e-raven'],x31:PT_ROW_BY.x[2][31],look:PST_LOOKS.runestone&&PST_LOOKS.runestone.n})};}catch(e){}
