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
  const crown=(c,d,w,jew)=>P('M-27,10L-31,-17L-14,-5L0,-24L14,-5L31,-17L27,10C9,14 -9,14 -27,10Z',c,st(w,d))+ln('M-25,3C-8,7 8,7 25,3',d,w*.7)+[[-31,-19],[0,-26],[31,-19]].map(([x,y])=>C(x,y,4.2,jew||c,st(w*.8,d))).join('');
  /* ── the Prince in Waiting (200 × 290): c and d his two colours; F a palette, for him in his own; pad: on his lily leaf ── */
  const FH='M100,66C110,66 115,63 119,57C124,43 136,38 147,40C163,43 172,57 168,74C181,87 186,104 179,121C169,147 136,157 100,157C64,157 31,147 21,121C14,104 19,87 32,74C28,57 37,43 53,40C64,38 76,43 81,57C85,63 90,66 100,66Z';
  function frog({c='#fff',d=INK,F=null,sw=3.4,pad=false,ticket=true}={}){
    const s=st(sw,d),w=sw,k=a=>F?F[a]:c;let o=pad?P('M100,262C146,260 190,266 190,275C190,285 146,290 100,290C54,290 10,285 10,275C10,266 54,260 100,262Z',k('leafd'),s)+ln('M100,276L60,287M100,276L146,287M100,276L172,279M100,276L28,279',d,w*.5):'';
    o+=P('M62,146C46,176 42,222 56,262H144C158,222 154,176 138,146Z',k('frog'),s)+P('M76,150C64,182 64,230 76,262H124C136,230 136,182 124,150Z',k('frogl'),st(w*.7,F?F.frogd:d))
      +two(P('M58,192C30,186 12,208 15,236C17,256 36,264 60,260C70,240 70,212 58,192Z',k('frog'),s)+P('M62,250C44,247 22,254 8,268C12,275 22,274 29,271C28,279 39,281 45,275C48,282 58,282 62,274C72,272 74,258 62,250Z',k('leafl'),s)+ln('M29,271L40,263M45,275L51,264',d,w*.6))
      +P('M50,148C60,142 140,142 150,148C158,154 158,164 150,168C140,176 128,170 122,176C114,182 106,176 100,180C94,176 86,182 78,176C72,170 60,176 50,168C42,164 42,154 50,148Z',k('page'),s)+P([[62,158],[81,163],[100,167],[119,163],[138,158]].map(([x,y])=>`M${x},${y-5}l3,8h-6Z`).join(''),d)
      +P(FH,k('frog'),s)+(F?VTK.clip(uid('fh'),FH,P('M10,112C40,138 160,138 190,112V170H10Z',F.frogl)+[40,160].map(x=>el(x,100,9,6,F.rose,'opacity=".55"')).join(''))+ln(FH,d,w):'')+ln('M25,113C50,134 150,134 175,113M25,113C21,111 20,107 22,104M175,113C179,111 180,107 178,104',d,w)+C(93,97,1+w*.4,d)+C(107,97,1+w*.4,d)
      +two(C(55,66,18,F?'#fffdf2':c,s)+el(57,69,8.5,7,d)+(F?C(60,66,2.4,'#fff'):'')+P('M36.5,65C37,42 73,42 73.5,65C62,60 48,60 36.5,65Z',k('frogd'),st(w*.8,d)))+at(100,55,1.06,crown(k('gold'),d,w,F&&F.red));
    if(ticket)o+=G('translate(100 212) rotate(-4)',P('M-34,-19H34V-7A6,6 0 0 0 34,7V19H-34V7A6,6 0 0 0 -34,-7Z',k('rosel'),s)+G('scale(1.25)',P(HEART,F?F.red:d))+ln('M-22,-13V13M22,-13V13',d,w*.55,'stroke-dasharray="1 5"'));
    return o+two(P('M58,166C40,174 34,196 46,210C52,218 62,220 70,217C78,218 81,210 75,206C80,202 77,195 70,197C62,199 57,192 64,182Z',k('frog'),s));
  }
  const frogAt=(x,y,s,o)=>G(`translate(${q(x)} ${q(y)}) scale(${s}) translate(-100 -290)`,frog(o));/* x, y: the middle of his foot */
  /* ── the Glass Slipper (100 × 100), one path in one colour; its point the glint on the toe ── */
  const SLIP='M7,73C6,65 15,61 27,57C45,51 57,39 65,24C69,17 80,14 88,18C94,21 94,28 91,36C87,48 87,60 89,74L90.5,87H82.5L79,65C71,63 64,69 56,75C48,81 35,83 21,83C12,83 8,79 7,73ZM38,60C52,55 64,43 71,30C75,26 83,25 85.5,28C79,43 66,56 50,62C45,63.5 39,63 38,60Z';
  const slipper=(c,x,y,s)=>G(`translate(${q(x)} ${q(y)}) scale(${q(s*1000)/1000}) translate(-50 -52)`,P(SLIP,c,'fill-rule="evenodd"')+spark(28,30,15,c)+spark(49,15,8,c)+spark(11,45,6,c));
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
const ouCover=()=>VTK.keep('oucover',()=>{const {P,ln,st,lg}=OUK,C0='M50,13C38,4 17,3 2,10V97C20,92 38,95 50,118C62,95 80,92 98,97V10C83,3 62,4 50,13Z',O='fill-rule="evenodd"';
  return `<defs>${lg('oucl',[[0,'#fff',.22],[.78,'#fff',.05],[1,'#000',.34]],1,0)+lg('oucr',[[0,'#000',.34],[.2,'#fff',.1],[1,'#000',.1]],1,0)}</defs>`+P(C0+OU_BOOK,'#9c2231',O)+P('M2,10L2,22L14,7ZM98,10V22L86,7ZM2,97V82L14,95ZM98,97V82L86,95Z','#efb93f',st(.8))
    +P('M50,17C38,7 18,6 5,13V93C21,88.5 38.5,92 50,115C61.5,92 79,88.5 95,93V13C82,6 62,7 50,17Z'+OU_BOOK,'#fff6e0',O+' '+st(1))+ln('M6,91.5C21,87.3 38.7,90.7 50,113C61.3,90.7 79,87.3 94,91.5','#dcc291',.9)
    +P('M50,19C39,9 20,8 7,15V90C22,86 39,90 50,112Z','url(#oucl)')+P('M50,19C61,9 80,8 93,15V90C78,86 61,90 50,112Z','url(#oucr)')+ln(OU_BOOK,OUK.INK,1.2)+ln('M50,19V112',OUK.INK,.9,'opacity=".55"')+P('M72,10.2H79.5V29L75.75,25.4L72,29Z','#d23b36',st(.9))+ln(C0,OUK.INK,1.6);});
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
czEmblemSVG=(f=>function(e,x,y,r,col){return e==='e-glassslipper'?OUK.slipper(col,x,y,r/43):f.apply(this,arguments);})(czEmblemSVG);

/* ── 4. Twenty Mattresses, a flag pattern: the first two colours the mattresses, the third their stripes and the pea. Every one of
   them sinks where somebody lies awake, and the emblem sleeps on top. ouMat is the plain stack, without the emblem's place ── */
const ouMat=()=>VTK.mould('oumat',()=>{
  const {q,R,P,L,C,ln}=VTK,[a,b,c,k]=['\u0002','\u0003','\u0004','\u0005'],N=10,Y=(i,x)=>188*i/N-25*(i/N)**2.2*Math.exp(-(((x-150)/(26+62*(1-i/N)))**2)),edge=i=>Array.from({length:31},(_,j)=>[j*10,Y(i,j*10)]),D=p=>p.map(v=>q(v[0])+','+q(v[1])).join('L');
  let o=R(0,0,300,200,k),t='',u='',dots='',e='';
  for(let i=0;i<N;i++){o+=P('M'+D(edge(i))+'L'+D(edge(i+1).reverse())+'Z',i%2?a:b);
    if(i%2)for(let x=24+(i%4)*9;x<300;x+=36){const y=q((Y(i,x)+Y(i+1,x))/2);u+=`M${x-9},${y}Q${x},${q(y-2)} ${x+9},${y}`;dots+=`M${x},${y}h.01`;}
    else for(let x=6;x<300;x+=12)t+=`M${x},${q(Y(i,x)+3.5)}L${x},${q(Y(i+1,x)-3.5)}`;}
  for(let i=1;i<=N;i++)e+='M'+D(edge(i));
  return o+ln(t,c,1.3,'opacity=".55"')+ln(u,k,1.1)+ln(dots,b,4)+L(e,k,3)+L(e,c,1.1,'transform="translate(0 -.5)"')+R(0,189,300,11,c)+L('M0,189H300',k,2)+C(150,180,9.5,c,`stroke="${k}" stroke-width="2"`)+C(147,177,2.6,'#fff','opacity=".75"');});
FG_PAT.mattresses=(a,b,c)=>[VTK.cast(ouMat()+'<circle cx="150" cy="78" r="42" fill="\u0002" stroke="\u0004" stroke-width="3"/>',a,b,c,cuMix(a,'#150f24',.64)),150,78,.68];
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
CTG_MC['#7FE0F5']=['hx-fairyglass','Fairy Glass'];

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
