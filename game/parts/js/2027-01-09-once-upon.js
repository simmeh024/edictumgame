/*@eager: the cleaners of a nation's save drop a shield, charge, pattern, engraving, coin or portrait piece they do not know, so the pack's must be known before the first nation is read*/
/* ───────── the Once Upon a Nation Pack: thirty-five pieces out of the old tales, €1.99 (1 January 2027; docs/shop.md › The Once Upon a Nation Pack) ─────────
   The owner chose the theme from a list ("1 and do the paddle work"), saw every piece on a design sheet and said "build it as drawn".
   The patron is a frog, the Prince in Waiting: a crown, a little ermine and a numbered ticket. The tales are old and belong to nobody
   (Grimm, Perrault, Andersen, Collodi, nursery rhymes); every drawing is the pack's own. The pieces and where they live:
     the arms    sh-storybook, an open book; c-frogprince
     the flag    e-glassslipper, fp-mattresses, f-mirrormirror
     the banner  p-breadcrumbs
     the map     pn-beanstalk, te-toadstool, tb-briar, hx-fairyglass, pl-popbook (the poster as a pop-up book)
     the name    t-everafter, cd-faraway, s-happily, a-witchbrew (CSS), m-braid
     passport    in-midnight, ps-pumpkin
     letters     lp-i-chapter, ls-ou-apple, lg-ou-theend, lm-wolfpost
     money       cn-spinwheel, cm-strawgold, cs-magicbean
     portraits   rp-bonnet (headwear 72), rp-redhood (73), rp-growingnose (detail 56)
     newer parts np-covers, mo-cowcame, pb-redwolf, pb-twelve, pb-threebears (functions/parpari-core.js)
     an office   of-gingerbread (src/office/decor.json, 1130), and the music: an-galop (src/anthem.js)
   What a flag or arms need the moment they are drawn is here, in full. Everything else is the lazy page game/lazy/ouart.js, asked for
   the first time a piece of the pack is about to show (ouArt): until it is here a piece has a plain stand-in, or the game's own. Every
   lazy page that arrives has the page drawn again (1250), so nothing here has to wait for it or fill anything in */
const OUK=(()=>{
  const {q,P,L,C,G,R,ln,uid,pol,pt}=VTK,INK='#2b2138',st=(w=2,c=INK)=>VTK.st(q(w),c);
  const el=(x,y,a,b,f,z='')=>`<ellipse cx="${q(x)}" cy="${q(y)}" rx="${q(a)}" ry="${q(b)}" fill="${f}" ${z}/>`,at=(x,y,s,b,r=0,f=1)=>G(`translate(${q(x)} ${q(y)})${r?` rotate(${r})`:''} scale(${q(s*f*1000)/1000} ${s})`,b),two=b=>b+G('translate(200 0) scale(-1 1)',b);
  const HEART='M0,8C-10,1 -12,-7 -6.5,-10C-3,-11.5 -.8,-9.5 0,-7C.8,-9.5 3,-11.5 6.5,-10C12,-7 10,1 0,8Z';
  const spark=(x,y,r,c)=>P(`M${q(x)},${q(y-r)}Q${q(x+r*.16)},${q(y-r*.16)} ${q(x+r)},${q(y)}Q${q(x+r*.16)},${q(y+r*.16)} ${q(x)},${q(y+r)}Q${q(x-r*.16)},${q(y+r*.16)} ${q(x-r)},${q(y)}Q${q(x-r*.16)},${q(y-r*.16)} ${q(x)},${q(y-r)}Z`,c);
  const crown=(c,d,w)=>P('M-26,11L-33,-16C-27,-12 -20,-7 -15,-6C-9,-11 -4,-18 0,-26C4,-18 9,-11 15,-6C20,-7 27,-12 33,-16L26,11C9,15 -9,15 -26,11Z',c,st(w,d))+ln('M-27,4.5C-9,9 9,9 27,4.5',d,w*.6)+[[-15,8.5,2],[0,10,2.4],[15,8.5,2]].map(a=>C(...a,d)).join('')+[-33,0,33].map(x=>C(x,x?-18.5:-28.5,4.3,c,st(w*.75,d))).join('');
  /* ── the Prince in Waiting (200 × 290) in two colours, c and d: what is lighter on him is c, his skin and his cape c with more and more of d over
     it. In his own colours he is in the lazy page ── */
  const FH='M100,66C110,66 115,63 119,57C124,43 136,38 147,40C163,43 172,57 168,74C181,87 186,104 179,121C169,147 136,157 100,157C64,157 31,147 21,121C14,104 19,87 32,74C28,57 37,43 53,40C64,38 76,43 81,57C85,63 90,66 100,66Z';
  function frog({c='#fff',d=INK,sw=3.4}={}){
    const w=sw,F=(p,o=0,W=w)=>P(p,c)+P(p,o?d:'none',`fill-opacity="${o}" `+st(W,d)),SK=.15,leg=F('M58,190C28,184 9,208 13,237C16,258 36,266 60,262C72,240 72,210 58,190Z',SK)+F('M62,250C44,245 22,252 7,266C1,272 9,281 19,277C22,275 25,273 28,271C23,279 33,287 42,281C44,279 46,277 47,275C48,284 60,284 63,275C74,272 75,257 62,250Z')+ln('M28,271L41,262M47,275L54,263',d,w*.6),
      eye=C(55,66,18.5,c,st(w,d))+el(57,69,8.5,8,d)+C(53.5,65.5,2.8,c)+F('M35.5,65C36,41 74,41 74.5,65C62,58 48,58 35.5,65Z',SK*2,w*.8),arm=F('M58,164C38,172 31,196 44,211C50,219 58,221 65,219C74,221 77,211 71,207.5C75,203 72,196 65,197.5C58,199 56,192 64,181Z',SK);
    return F('M56,150C26,164 2,208 -2,262C12,274 38,276 54,268H146C162,276 188,274 202,262C198,208 174,164 144,150Z',.45)+two(P('M-2,262C12,274 38,276 54,268L55,257C38,263 14,262 -1,250Z',c,st(w*.7,d))+P('M18,262l2.5,7h-5ZM37,265l2.5,7h-5Z',d))+F('M62,146C44,176 40,222 54,264H146C160,222 156,176 138,146Z',SK)+F('M76,150C62,182 62,232 76,264H124C138,232 138,182 124,150Z',0,w*.6)+two(leg)
      +F('M50,146C60,139 140,139 150,146C160,153 160,165 151,169C141,177 129,171 122,178C114,184 106,178 100,182C94,178 86,184 78,178C71,171 59,177 49,169C40,165 40,153 50,146Z')+P([[58,159],[79,166],[100,169],[121,166],[142,159]].map(([x,y])=>`M${x},${y-6}l3,10l-3,-1.5l-3,1.5Z`).join(''),d)
      +F(FH,SK)+P('M25,113C50,135 150,135 175,113C172,140 138,154 100,154C62,154 28,140 25,113Z',c)+ln('M25,112C50,134 150,134 175,112M25,112C20,110 18,105 21,101M175,112C180,110 182,105 179,101',d,w)+C(93,97,1+w*.4,d)+C(107,97,1+w*.4,d)+two(eye)+at(100,54,1.08,crown(c,d,w))
      +G('translate(100 210) rotate(-5)',F('M-37,-24H37V-9A7,7 0 0 0 37,5V20H-37V5A7,7 0 0 0 -37,-9Z')+ln('M-5,-11L-12,1H-1M-5,-11V7M4,-11H12L6,7',d,w*.9))+two(arm);
  }
  const frogAt=(x,y,s,o)=>G(`translate(${q(x)} ${q(y)}) scale(${s}) translate(-100 -290)`,frog(o));/* x, y: the middle of his foot */
  /* ── the Glass Slipper on its cushion (100 × 100), one path in one colour: the shoe with its glints cut out of it, the cushion with its
     seam and its tassels. The lazy page takes the path apart again at every ZM: shoe, its opening, two glints, cushion, seam, and the four tassels ── */
  const SLIP='M10,66C9,59 17,55.5 29,51.5C44,46.5 54,37 61,24C64.5,17 73,11 81,14C88,17 89.5,24 87,32C83.5,43 83,53 84.5,64L86,77H79.5L76.5,58C69,56.5 63,61 56,66.5C48,72.5 36,75 24,75C15,75 11,72 10,66ZM39,55C51,50.5 62,40 68.5,28C72,22.5 80,20 82.5,23.5C77,37 65,49 50.5,55.5C46,57.5 41,57.5 39,55ZM17,66C20.5,61.5 27,59.5 33.5,59C31,63 24.5,67.5 19,69ZM80.5,38C79,44 78.7,50 79.3,55.5C81.3,50 81.7,44 81.7,38ZM14,81C34,76.5 66,76.5 86,81C91,84 93.5,87 93.5,90.5C93.5,94.5 91,97.5 86,100C66,104 34,104 14,100C9,97.5 6.5,94.5 6.5,90.5C6.5,87 9,84 14,81ZM7,90C34,94 66,94 93,90V92.2C66,96.2 34,96.2 7,92.2ZM10,82.5C6.5,82 3.5,79.5 2,76C-1.5,79 -1,84.5 3.5,85.8C6.5,86.5 9,85 10,82.5ZM90,82.5C93.5,82 96.5,79.5 98,76C101.5,79 101,84.5 96.5,85.8C93.5,86.5 91,85 90,82.5ZM10,98.5C6.5,99 3.5,101.5 2,105C-1.5,102 -1,96.5 3.5,95.2C6.5,94.5 9,96 10,98.5ZM90,98.5C93.5,99 96.5,101.5 98,105C101.5,102 101,96.5 96.5,95.2C93.5,94.5 91,96 90,98.5Z';
  const slipper=(c,x,y,s)=>G(`translate(${q(x)} ${q(y)}) scale(${q(s*1000)/1000}) translate(-50 -52)`,P(SLIP,c,'fill-rule="evenodd"')+spark(30,27,15,c)+spark(49,12,8,c)+spark(12,42,6.5,c));
  return {...VTK,INK,st,el,at,HEART,spark,crown,frog,frogAt,SLIP,slipper};
})();

/* ── the pictures: a lazy page of the pack's own. It is asked for by the piece that needs it, and hands over its drawings once ── */
LZ_API.ouart=()=>({OUK,BOOK:OU_BOOK,mattresses:ouMat,hexFill,edgeList,ctgDark,ctgMix,ctgLook,HEX_R,HEX_W,mdLoops,SHAPES:PST_SHAPES,cuMix,cuShapePath,ptPush,ptK,ptL,ptN,ptC,W:OU_W,X:OU_X,redraw:()=>redrawMaps(),ctgFinish:(...a)=>ctgFinish(...a),cityState,MAP:()=>MAP,MAP_PW:()=>MAP_PW});
let ouOn=false;
const ouSet=m=>{ouOn=true;SHOP_PIN['pn-beanstalk']=m.pin('pn-beanstalk');ptHookAdd(m.draw);PT_BUSTS.clear();
  try{const el=document.createElement('style');el.id='ou-art';el.textContent=':root{'+[['far','card','far'],['apple','wax','apple'],['post','post','wolf'],...['page','chap','wood','braid','night','tower','moon','plate'].map(k=>[k,'paper',k])].map(([v,k,id])=>`--ou-${v}:url("${pkUrl(k,id)}")`).join(';')+'}';document.head.appendChild(el);}catch(e){}
  try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}};
function ouArt(){const m=lzMod('ouart');if(m){if(!ouOn)ouSet(m);}else if(LZ.ld.ouart&&!LZ.ld.ouart.ou){LZ.ld.ouart.ou=1;LZ.ld.ouart.then(ouArt,()=>{});}return m;}
/* a hook of the pack's: what the page draws when it is for a piece of ours and the page is here, and otherwise what was there */
const ouOr=(mine,draw,was)=>{const m=mine&&ouArt();return m?draw(m):was();};

/* ── 1. the Open Storybook, a shield: the field is the open book itself, its pages and the red binding round it. Charges stand a
   little smaller and higher than on the plain one, so they keep to the pages ── */
const OU_BOOK='M50,19C39,9 20,8 7,15V90C22,86 39,90 50,112C61,90 78,86 93,90V15C80,8 61,9 50,19Z',OU_IN='M50,26.5C40,17.5 24.5,16 13.5,20.5V82.5C27,79.5 41,83.5 50,99.5C59,83.5 73,79.5 86.5,82.5V20.5C75.5,16 60,17.5 50,26.5Z';
const ouCover=()=>VTK.keep('oucover',()=>{const {P,ln,st,lg,INK}=OUK,C0='M50,13C38,4 17,3 2,10V97C20,92 38,95 50,118C62,95 80,92 98,97V10C83,3 62,4 50,13Z',O='fill-rule="evenodd"',E='M50,17C38,7 18,6 5,13V93C21,88.5 38.5,92 50,115C61.5,92 79,88.5 95,93V13C82,6 62,7 50,17Z',two=b=>b+`<g transform="translate(100 0) scale(-1 1)">${b}</g>`;
  return `<defs>${lg('oucl',[[0,'#fff',.26],[.3,'#fff',.1],[.8,'#fff',0],[1,'#000',.28]],1,0)+lg('oucr',[[0,'#000',.28],[.16,'#fff',.08],[.55,'#fff',.14],[1,'#000',.14]],1,0)}</defs>`+P(C0+OU_BOOK,'#9c2231',O)+P('M2,90C20,85 39,89 50,111C61,89 80,85 98,90V97C80,92 62,95 50,118C38,95 20,92 2,97Z','#6e1524')+ln('M3.6,11.5C18,5.6 37,6.6 50,15.400C63,6.6 82,5.6 96.4,11.5','#d23b36',1)
    /* gilt corners; the leaves one on the other along the foot; the pages' own shade, and a printed rule inside their edge */
    +two(P('M2,10V25L5,21V13C9,10.9 13,9.5 17.5,8.900L20,5.300C13.500,5.500 7.500,7.200 2,10Z','#efb93f',st(.8))+P('M2,97V81.500L5,85.500V93C9,91.800 13,91.100 17.5,91L20.5,93.600C14,93.600 8,94.900 2,97Z','#efb93f',st(.8))+ln('M3.400,20.500V11.200C7,9.500 11,8.200 15,7.500M3.400,86V93.800','#fff0b8',.7))
    +P(E+OU_BOOK,'#f3e3be',O+' '+st(1))+ln('M6,92C21,87.800 38.700,91.200 50,113.500C61.3,91.200 79,87.800 94,92M6,91C21,86.800 38.9,90.200 50,112.300C61.1,90.200 79,86.800 94,91M6,15V90.500M94,15V90.500','#c9a568',.55)
    +P('M50,19C39,9 20,8 7,15V90C22,86 39,90 50,112Z','url(#oucl)')+P('M50,19C61,9 80,8 93,15V90C78,86 61,90 50,112Z','url(#oucr)')+ln('M47,20.500C37,12.500 21,12 10,17V86C23,83 38,86.500 47,100.500M53,20.500C63,12.500 79,12 90,17V86C77,83 62,86.500 53,100.500','#fff',.6,'opacity=".38"')+ln(OU_BOOK,INK,1.2)+ln('M50,19V112',INK,.8,'opacity=".5"')
    +P('M70.5,9.4H78.5V31L74.5,27L70.5,31Z','#d23b36',st(.9))+P('M75,9.800H78V29.700L75,26.800Z','#9c2231')+ln('M72.300,11V27','#f0827a',.8)+ln(C0,INK,1.6);});
CZ_SHIELDS.storybook='Open storybook';CZ_SH_SHOP.storybook='sh-storybook';
const ouBk=a=>!!a&&a.s==='storybook';
czShieldPath=(f=>function(s){return s==='storybook'?OU_BOOK:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a){const h=f.apply(this,arguments);return ouBk(a)?h.replace(/<path d="[^"]*" class="cz-ol"/,m=>ouCover()+m):h;})(czArmsSVG);
czChargePos=(f=>function(a){
  if(!ouBk(a))return f.apply(this,arguments);
  let y=56,s=.74;if(a.d==='chief'){y=65;s*=.76;}else if(a.d==='bordure')s*=.82;else if(CZ_ORD[a.d])s*=.92;return {x:50,y,s};
})(czChargePos);
czDivBody=(f=>function(d,b,sp){return d==='bordure'&&sp===OU_BOOK?`<path d="${OU_BOOK+OU_IN}" fill="${b}" fill-rule="evenodd"/>`:f.apply(this,arguments);})(czDivBody);
agLayer=(f=>function(key,m){return f.call(this,key,key==='sh|storybook'?`<path d="${OU_IN}"/>`:m);})(agLayer);
czChargeSpots=(f=>function(a){
  const sp=f.apply(this,arguments);if(!ouBk(a)||a.cn!==2&&a.cn!==3||a.ca&&a.ca!=='pale'&&a.ca!=='fess')return sp;
  const p=czChargePos(a);return czArrFit(a,sp,typeof a.px==='number'?a.px:p.x,typeof a.py==='number'?a.py:p.y,a.ps||1);
})(czChargeSpots);

/* ── 2. the Prince in Waiting, a charge; 3. the Glass Slipper, an emblem in one colour ── */
czCharge=(f=>function(k,c,d,flat){return k==='frogprince'?OUK.frogAt(50,98.5,.34,{c,d,sw:flat?4:4.8}):f.apply(this,arguments);})(czCharge);
CZ_CHB.frogprince='a frog with a crown on its head and a numbered ticket in its hands';
EMBLEMS['e-glassslipper']='Glass Slipper';if(!CZ_EMBS.includes('e-glassslipper'))CZ_EMBS.push('e-glassslipper');FG_EU.add('e-glassslipper');
czEmblemSVG=(f=>function(e,x,y,r,col){return e==='e-glassslipper'?OUK.slipper(col,x,y,r/47):f.apply(this,arguments);})(czEmblemSVG);

/* ── 4. Twenty Mattresses, a flag pattern: the first two colours the mattresses, the third their stripes and the pea. Every one of
   them sinks where somebody lies awake, and the emblem sleeps on top. ouMat is the plain stack, without the emblem's place ── */
const ouMat=()=>VTK.mould('oumat',()=>{
  const {q,R,P,L,C,ln}=VTK,[a,b,c,k]=['\u0002','\u0003','\u0004','\u0005'],N=10,Y=(i,x)=>188*i/N-25*(i/N)**2.2*Math.exp(-(((x-150)/(26+62*(1-i/N)))**2)),edge=(i,o=0)=>Array.from({length:31},(_,j)=>[j*10,Y(i,j*10)+o]),D=p=>p.map(v=>q(v[0])+','+q(v[1])).join('L');
  /* four tickings, one after the other: stripes, buttons, lozenges, and dots between two lines; then the light on top of each, its shade, its piping */
  let o=R(0,0,300,200,k),t='',u='',dots='',z='',w='',li='',sh='',e='';
  for(let i=0;i<N;i++){const m=x=>(Y(i,x)+Y(i+1,x))/2;o+=P('M'+D(edge(i))+'L'+D(edge(i+1).reverse())+'Z',i%2?a:b);li+='M'+D(edge(i,3.1));sh+='M'+D(edge(i+1,-2.900));
    if(i%4===0)for(let x=6;x<300;x+=12)t+=`M${x},${q(Y(i,x)+3.5)}L${x},${q(Y(i+1,x)-3.5)}`;
    if(i%4===1)for(let x=18;x<300;x+=33){const y=q(m(x));for(const [f,g] of [[1,1],[1,-1],[-1,1],[-1,-1]])u+=`M${x+f*9},${q(y+g*4.2)}Q${x+f*5},${q(y+g*1.4)} ${x},${y}`;dots+=`M${x},${y}h.01`;}
    if(i%4===2)for(let x=-4;x<300;x+=16)z+=`M${x},${q(m(x))}L${x+8},${q(m(x+8)-4.5)}L${x+16},${q(m(x+16))}L${x+8},${q(m(x+8)+4.5)}Z`;
    if(i%4===3)for(let x=9;x<300;x+=15)w+=`M${x},${q(m(x))}h.01`;}
  for(let i=1;i<=N;i++)e+='M'+D(edge(i));
  return o+ln(t,c,2.6,'opacity=".62"')+ln(z,c,1.3,'opacity=".8"')+ln(w,c,4.4,'opacity=".85"')+ln(u,k,1.1)+ln(dots,b,4.4)+ln(dots,k,1.4)+L(li,'#fff',2.4,'opacity=".26"')+L(sh,k,3.4,'opacity=".2"')+L(e,k,3.2)+L(e,c,1.3,'transform="translate(0 -.5)"')
    /* the bed, and the pea */
    +R(0,189,300,11,c)+R(0,189.800,300,2.200,'#fff','opacity=".3"')+ln('M0,189H300M0,196.500H300',k,1.6)+ln('M24,193h.01M72,193h.01M228,193h.01M276,193h.01',k,2.6)+C(150,180,9.5,c,`stroke="${k}" stroke-width="2"`)+P('M141.500,182A9,9 0 0 0 158.500,182A12,12 0 0 1 141.500,182Z',k,'opacity=".3"')+C(147,177,2.6,'#fff','opacity=".8"');});
/* the emblem has the pillow: two seams and four tassels */
FG_PAT.mattresses=(a,b,c)=>{const P0='M109,45Q150,36 191,45Q199,78 191,111Q150,120 109,111Q101,78 109,45Z';return [VTK.cast(ouMat()+[[106,42],[194,42],[106,114],[194,114]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="\u0004" stroke="\u0005" stroke-width="1.6"/>`).join('')+`<path d="${P0}" fill="\u0002" stroke="\u0005" stroke-width="5.4" stroke-linejoin="round"/><path d="${P0}" fill="none" stroke="\u0004" stroke-width="2.4" stroke-linejoin="round"/><path d="M114,52Q150,44 180,49" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".3"/>`,a,b,c,cuMix(a,'#150f24',.64)),150,78,.68];};
PATTERNS.mattresses=['Twenty Mattresses',3];FG_PU.mattresses='fp-mattresses';FG_PFB.mattresses='stripes';FG_UNDER.mattresses=0;

/* ── 5. Mirror, Mirror, a frame: gilt leaves, and on top the face that answers. Drawn 360 wide with the flag 300 of them; a bare gilt
   edge until the page is here ── */
const OU_FZ=300/360;
CZ_FR['f-mirrormirror']=[30,66,300,30].map(v=>VTK.q(v*OU_FZ));
czFrameArt=(f=>function(fr,H,id){return fr!=='f-mirrormirror'?f.apply(this,arguments):ouOr(1,m=>m.frame(OU_FZ),()=>['','<path d="M15,45H285V231.7H15Z" fill="none" stroke="#efb93f" stroke-width="18"/>']);})(czFrameArt);

/* ── 6. Breadcrumb Trail, a banner pattern in one colour ── */
czPatSVG=(f=>function(p,seed,mini){return p!=='p-breadcrumbs'?f.apply(this,arguments):ouOr(1,m=>m.banner(mini),()=>`<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" aria-hidden="true"></svg>`);})(czPatSVG);

/* ── 7. the Beanstalk beside the capital: a few plain shapes until the drawing has come ── */
const OU_BEAN=[['M53,46Q62,41.5 71,46Z','#b9d67c'],['M60.4,45C58,38 66,34 62,27C59,21 65,17 62,11H64.6C67.6,17 61.6,21 64.6,27C68.6,34 60.6,38 63.4,45Z','#4f9a4a'],['M55,12C51,11 53,6.5 56.5,7.5C58,3.5 66,3.5 67.5,7.5C71,6 73.5,11 69.5,12Z','#fff']];
SHOP_PIN['pn-beanstalk']=OU_BEAN.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/>`).join('');
sgPinLayer('pn-beanstalk',OU_BEAN);

/* ── 8. Toadstool Meadow, the land on the map; 9. Briar Hedge, the border: drawn by the page, which also has them for the picture of
   the land (0660 asks) ── */
CTG_TE.push('te-toadstool');CTG_TB.push('tb-briar');
ctgFinish=(f=>function(g,M,o,cells,te,col){if(te!=='te-toadstool')return f.apply(this,arguments);const m=ouArt();if(m)m.finish(g,M,cells,col);})(ctgFinish);
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){return tb!=='tb-briar'?f.apply(this,arguments):ouOr(1,m=>m.border(g,M,o,cells,col,mine),()=>f.call(this,g,M,o,cells,'tb-survey','#2c6b41',mine));})(ctgBorder);
const ouLandSVG=(te,id,a,col)=>ouOr(1,m=>m.land(te,id,a,col),()=>te==='tb-briar'?a.map(([p,b])=>`<path d="M${p}L${b}" stroke="#2c6b41" stroke-width="3" stroke-linecap="round"/>`).join(''):'');

/* ── 10. Fairy Glass, for the territory on the world map ── */
CTG_MC['#51FBEA']=['hx-fairyglass','Fairy Glass'];

/* ── 11. the Pop-Up Book, a look of the poster: the nation stands up when the book is opened ── */
PST_LOOKS.popbook={n:'Pop-Up Book',lock:'pl-popbook',pack:'talepack',paper:'#fff6e0',ink:'#2b2138',ink2:'#6b5a73',accent:'#b3302f',veil:0,ol:'#2b2138',frame:'popbook',wash:true,
  pal:{'--sea':'#bfe3ea','--sea-2':'#d9eff0','--land':'#f3e7c4','--hill':'#e6d4a8','--mount':'#cfbb97','--forest':'#bcd99a','--marsh':'#bfe0c6','--arid':'#f6dfa6','--polder':'#e2e8a6','--coast':'#4b6f86','--terr-a':'.55','--ink':'#2b2138','--sheet':'#fff6e0','--stamp':'#9c2231','--down':'#b3302f','--accent':'#b3302f'}};
const ouPst=L=>L&&L.frame==='popbook'&&LZ.mods.ouart&&LZ.mods.ouart.pst,ouNow=()=>{const p=LZ.mods.ouart&&LZ.mods.ouart.pst;return p&&p.on?p:null;};
const ouLay=s=>({stage:s,kinds:['visit'],draw:M=>{const R=PST.run,p=R&&ouPst(R.L);if(p)p[s](M,R.mi);}});MAP_LAYERS.unshift(ouLay('land'));MAP_LAYERS.push(ouLay('over'));
pstRender=(f=>async function(look,shape,big){
  if(look!=='popbook')return f.apply(this,arguments);
  let p=null;try{ouArt();await LZ.ld.ouart;p=ouArt().pst;await p.ready(PST_SHAPES[shape]||PST_SHAPES.portrait,big?pstPrintK():pstDensity());p.on=true;}catch(e){}
  try{return await f.apply(this,arguments);}finally{if(p)p.on=false;}
})(pstRender);
pstView=(f=>function(b,w,h){const p=ouNow();return p?p.view(b,w,h):f.apply(this,arguments);})(pstView);
pstPlace=(f=>function(pts,r,w,h){const p=ouNow();return p?p.place(pts,w,h):f.apply(this,arguments);})(pstPlace);
pstFrame=(f=>function(g,W,H,L){const p=ouPst(L);return p?p.frame(g,W,H):f.apply(this,arguments);})(pstFrame);
pstWash=(f=>function(c,k,L){const p=ouPst(L);return p?p.wash(c,k):f.apply(this,arguments);})(pstWash);
pstText=(f=>function(g,t,x,y,o){if(!g||!g.ouPop)return f.apply(this,arguments);const p=ouArt().pst;if(/^A map of\b/.test(t))return p.once(g,x,y,o);
  const big=o.w===600&&o.ls===1,c=big?{...o,fill:'#9c2231'}:o,z=f.call(this,g,t,x,y,c);if(big)p.bold(g,t,x,y,c);return z;})(pstText);
/* the same book in little, for the Shop and Customise */
const ouPosterMini=n=>{let v='';try{v=fmtPop(popNow(n))+' souls';}catch(e){}const nm=String(n&&n.name||'').slice(0,18);return ouOr(1,m=>m.small(nm,v),()=>'<svg class="ctg-pst" viewBox="0 0 300 420" aria-hidden="true"><path d="M0,0H300V420H0Z" fill="#232a5c"/><path d="M24,30H276V392H24Z" fill="#fff6e0" stroke="#9c2231" stroke-width="6"/></svg>');};

/* ── 13. Far, Far Away (a nation card), 15. Witch’s Brew (an accent), 18. the Golden Braid (a motto frame), 19. Chapter One (letter
   paper): CSS with the page's pictures in it (--ou-…), which is asked for when one of them is on the page. The motto stands without
   quotation marks. The accent is kept on this device like every colour: read again now that it is known ── */
const ouAsk=h=>{if(typeof h==='string'&&/lp-i-chapter|mf-braid|np-covers/.test(h))ouArt();return h;};
czHeroCls=(f=>function(n){try{if(cz(n).cd==='cd-faraway')ouArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);
shopCardMini=(f=>function(n,cd){if(cd==='cd-faraway')ouArt();return f.apply(this,arguments);})(shopCardMini);
hero=(f=>function(n){const h=ouAsk(f.apply(this,arguments));return typeof h==='string'&&h.includes('mf-braid')?h.replace(/(<p class="hero-motto mf-braid">)“([\s\S]*?)”(?=<)/,'$1$2'):h;})(hero);
czArt=(f=>function(){return ouAsk(f.apply(this,arguments));})(czArt);
rcUlArt=(f=>function(){return ouAsk(f.apply(this,arguments));})(rcUlArt);
lpClass=(f=>function(){return ouAsk(f.apply(this,arguments));})(lpClass);
rgcLine=(f=>function(){return ouAsk(f.apply(this,arguments));})(rgcLine);
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-witchbrew')CZ.disp.acc='a-witchbrew';}catch(e){}
{const v=LP_X['lp-i-chapter']={n:'Chapter One',bg:'#fffaec',ink:'#2b2138',bd:'#d2b985',acc:'#9c2231',ff:"'Bodoni Moda',Georgia,serif",pat:'var(--ou-page,linear-gradient(90deg,#d9bd8c,#fff6e0 9%,#fffaec))',ps:'100% 100%',pr:'no-repeat'};
  try{const el=document.createElement('style');el.id='lp-papers-ou';el.textContent=`.lp-i-chapter{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff}}`;document.head.appendChild(el);}catch(e){}}

/* ── 14. They Governed Happily, the stamp on every decree; 16. Home by Midnight, the passport's inscription ── */
czStampArt=(f=>function(s){return s!=='s-happily'?f.apply(this,arguments):ouOr(1,m=>m.stamp(),()=>'');})(czStampArt);
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-midnight')return h;
  const g=d&&d.g||{},dark=g.tint==='pt-night',[bg]=g.tc?ppTintOf(g.tc):PP_TINT[g.tint]||PP_TINT['pt-cream'],[rul,ink]=dark?['#efb93f','#fff6e0']:['#9c2231','#2b2138'];
  return h.replace(/(<svg x="168" y="300")/,()=>`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".96" stroke="${ink}" stroke-width="1"/><path d="M22,133.5H278M22,188.5H278" stroke="${rul}" stroke-width="1.6"/><g transform="translate(30.4 139.4) scale(.46)">${ouMidnight(ink)}</g></g><svg x="168" y="300"`);
})(ppObsSVG);
const ouMidnight=ink=>ouOr(1,m=>m.midnight(ink),()=>''),ouInsMini=()=>`<span class="shop-ins-mini ou"><svg viewBox="0 0 520 92" aria-hidden="true">${ouMidnight('currentColor')}</svg></span>`;

/* ── 17. Pumpkin Coach, a passport stamp (0530 asks for both): the day on the coach's door, the nation round its top ── */
const OU_COACH='M61,13C88,6 110,17 110,39C110,59 92,67 61,66C30,67 12,59 12,39C12,17 34,6 61,13Z';
const ouCoach=(id,ink,nm,word,date,dev,fo)=>ouOr(1,m=>m.coach(id,ink,nm,word,date,dev,fo),()=>({defs:'',g:b=>b}));

/* ── 20. the Poisoned Apple instead of a seal (--ou-apple), 21. The End, for Now (a sign-off), 22. Wolf Post (--ou-post), the sender's
   name on its top and the price as the flag stamp has it ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-ou-apple'||!n)return f.apply(this,arguments);ouArt();return '<span class="dm-wax ls-ou-apple" aria-hidden="true"></span>';})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-ou-apple']='#C32B2F';
const ouEnd=()=>ouOr(1,m=>m.theend(),()=>'');
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-ou-theend')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc ou-theend"><svg viewBox="0 0 340 104" width="160" height="49" role="img" aria-label="The End, for now">${ouEnd()}</svg>${who}</span>`;})(dmSignN);
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-wolfpost')return f.apply(this,arguments);
  ouArt();const nm=String(n&&n.name||'').toUpperCase().slice(0,18),w=VTK.q(Math.min(18,196/(Math.max(1,nm.length)*.86)));
  return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-wolfpost').replace(/<span class="dm-pm-st"><span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span><\/span>/,()=>`<span class="dm-pm-st"><svg viewBox="0 0 300 238" aria-hidden="true"><text x="26" y="${VTK.q(29.5+w*.36)}" font-family="'Bodoni Moda',Georgia,serif" font-weight="700" font-size="${w}" letter-spacing="1.4" fill="#fff6e0">${esc(nm)}</text></svg></span>`);})(dmStampN);

/* ── 23. Grandmother’s Bonnet (headwear 72), 24. the Red Hood (73), 25. the Growing Nose (detail 56): drawn by the page (its draw, a
   hook of the portrait's). What the two cover of the hair and the ears is said in ptCovers ── */
const OU_W=72,OU_X=56;
if(PT_ROW_BY.w[2].length===OU_W)PT_ROW_BY.w[2].push('Grandmother’s bonnet','Red hood');else console.warn('once upon: headwear');
if(PT_ROW_BY.x[2].length===OU_X)PT_ROW_BY.x[2].push('Growing nose');else console.warn('once upon: details');
for(const [k,id,z] of [['w'+OU_W,'rp-bonnet',.79],['w'+(OU_W+1),'rp-redhood',.96],['x'+OU_X,'rp-growingnose']]){PT_SHOP[k]=id;PT_SHOP_BY[id]=k;if(z)PT_HAT_S[+k.slice(1)]=z;}
ptBust=(f=>function(seed,look){
  const L=look||{},x=L.x===OU_X;if(!x&&L.w!==OU_W&&L.w!==OU_W+1)return f.apply(this,arguments);
  ouArt();const o=f.apply(this,arguments);return x&&(o.s||1)>.79?{...o,s:.79}:o;
})(ptBust);

/* ── 26. Spinning Wheel, a banknote's engraving; 27. Straw into Gold, a coin's metal: woven straw that turns to gold from one side to the
   other; 28. Magic Bean, a shape in any metal: the rims run along its edge and what is struck on it stands a little smaller ── */
CU_PATS.spinwheel='Spinning Wheel';CU_LOCK.pat.spinwheel='cn-spinwheel';
cuPattern=(f=>function(pat,id,ink){return pat!=='spinwheel'?f.apply(this,arguments):ouOr(1,m=>m.wheels(id,ink),()=>`<pattern id="${id}" width="40" height="34" patternUnits="userSpaceOnUse"></pattern>`);})(cuPattern);
CU_METALS.strawgold=['Straw into Gold','#E8B53A','#6B3F0C'];CU_LOCK.met.strawgold='cm-strawgold';
CU_SHAPES.magicbean='Magic bean';CU_LOCK.shape.magicbean='cs-magicbean';
const OU_BN='M39.7,6.4C71,-3.2 105.9,11.3 113.7,43.7C121,76.2 104.1,111.1 69.8,115.9C40.9,119.6 16.9,105.1 16.9,84.7C16.9,72.6 27.7,69 26.5,58.8C25.3,49.8 8.4,49.8 4.8,36.5C2.4,20.9 19.3,11.3 39.7,6.4Z',OU_BT='translate(68 61) scale(.76) translate(-60 -60)';
cuShapePath=(f=>function(sh){return sh==='magicbean'?OU_BN:f.apply(this,arguments);})(cuShapePath);
cuCoinBase=(f=>function(id,n,c,o){const B=f.apply(this,arguments),K=c.coin;return K.met!=='strawgold'&&K.shape!=='magicbean'?B:ouOr(1,m=>m.coin(B,id,c,o,OU_BT),()=>B);})(cuCoinBase);
/* what is struck on the bean: everything that comes after the blank */
const ouStruck=h=>typeof h==='string'&&h.includes('<!--bean-->')?h.replace('<!--bean-->',`<g transform="${OU_BT}">`).replace(/<\/svg>\s*$/,'</g></svg>'):h;
cuCoinSVG0=(f=>function(){return ouStruck(f.apply(this,arguments));})(cuCoinSVG0);
cuCoinBackSVG0=(f=>function(){return ouStruck(f.apply(this,arguments));})(cuCoinBackSVG0);

/* the poster's look and shape were read before this look was known: the device's choice, again */
try{const m=/^popbook\/([a-z]+)(?:\/([a-z]+))?$/.exec(localStorage.getItem('statehood.poster')||'');if(m&&PST_SHAPES[m[1]]){PST.look='popbook';PST.shape=m[1];if(m[2]&&PST_SIZES[m[2]])PST.size=m[2];}}catch(e){}
/* what of the pack the nation wears */
function shopOuWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{},f=n.flag||{},a=c.a||{},d=n.ofc&&n.ofc.d||{},mine=v=>typeof v==='string'&&/^(._ou|ou(tiles|icing|ginger)$)/.test(v);
  return [...new Set([ouBk(a)?'sh-storybook':'',a.c==='c-frogprince'||a.c2==='c-frogprince'?'c-frogprince':'',f.e==='e-glassslipper'?f.e:'',f.p==='mattresses'?'fp-mattresses':'',N.pat==='spinwheel'?'cn-spinwheel':'',K.met==='strawgold'?'cm-strawgold':'',K.shape==='magicbean'?'cs-magicbean':'',
    (CTG_MC[safeColor(n.mapc,'')]||[])[0]||'',[d.f,d.wp,d.wc,...(Array.isArray(d.p)?d.p.map(q=>q&&q[0]):[])].some(mine)?'of-gingerbread':'',...Object.values(c),...shopPtWorn(n)].filter(id=>SHOP_IDS.talepack.includes(id)))];}

/* the browser check's window into the pack (test/once-upon.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ou={kit:OUK,well:OU_IN,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),poster:ouPosterMini,render:(sh,big)=>pstRender('popbook',sh,!!big),
  pass:(s,t)=>ppStampBody(s,t,'oupv'+(++czSeq),false),page:(n,d)=>ppObsSVG(shopPv(n,{ins:'in-midnight'}),d||ppDesign(n)),note:(n,k,o)=>cuNoteSVG(n,shopCbCur(n,k||{pat:'spinwheel'},{}),{cls:'ou-note-n',label:'A note of the Once Upon a Nation Pack',...(o||{})}),
  coin:(n,k,back)=>(back?cuCoinBackSVG:cuCoinSVG)(n,shopCbCur(n,{},k),{label:'A coin of the Once Upon a Nation Pack'}),med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,x,lm)=>shopEmbLetter(n,'lp-i-chapter','ls-ou-apple','lg-ou-theend',lm===''?'':'lm-wolfpost',x),
  piece:(id,n,big)=>shpPiece(id,n,'talepack',big),drawer:(n,t)=>shpPackView('talepack',n,t),worn:n=>shopOuWorn(n,cz(n)),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},ids:()=>SHOP_IDS.talepack.slice(),art:ouArt,url:pkUrl,
  names:()=>({sh:CZ_SHIELDS.storybook,ch:CZ_CHB.frogprince,pat:PATTERNS.mattresses[0],cu:CU_PATS.spinwheel,met:CU_METALS.strawgold[0],shape:CU_SHAPES.magicbean,emb:EMBLEMS['e-glassslipper'],w72:PT_ROW_BY.w[2][72],w73:PT_ROW_BY.w[2][73],x56:PT_ROW_BY.x[2][56],look:PST_LOOKS.popbook.n})};}catch(e){}
