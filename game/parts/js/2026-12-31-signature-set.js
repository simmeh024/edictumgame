/*@eager: the cleaners of a nation's save drop a charge or portrait piece they do not know, and the signet stands beside a name wherever one is drawn*/
/* ───────── the Signature Set: the Shop's starter set, €4.99 (31 December 2026; docs/shop.md › The Signature Set) ─────────
   The owner asked (27 December 2026) for a starter set that feels premium, for when the Founder's Package has gone: the Card Pack,
   two packs of the buyer's choice, and these fourteen pieces of its own. Everything in it is about the first signature a nation
   puts under anything: midnight lacquer, gold, ivory, a pen, and the flourish under a name (a paraph).
     the arms and the flag   c-goldnib, e-goldnib, f-signature      the name    bg-signet, t-signatory, np-signature (CSS)
     the banner and the card p-paraph, cd-signature         edicts      s-firsthand
     letters                 lp-i-signature, ls-ns-nib, lg-ns-paraph
     a portrait, Par Pari    rp-penpocket (detail 37), pb-signature (functions/parpari-core.js)
   What must be there the moment a nation is drawn is here, made from numbers with the Floating World Pack's kit (FWK). The large
   pictures (the pen, the wax, the flourish on the card and in the paper) are the lazy page game/lazy/sigart.js, asked for the
   first time one is about to show (nsArt). The case the set comes in, its page in the Shop and the choice of packs are
   2026-12-31-signature-shop.js */
const NSK=(()=>{
  const {q,uid,P,L,C,G,R,lg,rg,round,ln,cr,along,keep,cast,mould}=FWK,k1=v=>String(Math.round(v*10)/10);
  /* one stroke of a broad pen through these points: thin where it runs along the edge of the nib (at the angle a), wide where it
     runs across it, and lifted at both ends */
  function pen(pts,{w=6,min=.6,a=-38,N=0,t0=.1,t1=.16}={}){
    N=N||pts.length*4;const al=along(pts,N),r=a*Math.PI/180,nx=Math.cos(r),ny=Math.sin(r),A=[],Z=[];
    al.forEach((p,i)=>{const u=i/N,m=Math.hypot(p[2],p[3])||1,x=p[2]/m,y=p[3]/m,d=Math.abs(x*ny-y*nx),h=Math.max(.12,(min+(w-min)*d*d)/2*Math.sin(Math.max(0,Math.min(1,u/t0,(1-u)/t1))*Math.PI/2));A.push([p[0]-y*h,p[1]+x*h]);Z.push([p[0]+y*h,p[1]-x*h]);});
    const c=(p,j)=>{let d=(j?'L':'M')+k1(p[0][0])+','+k1(p[0][1]);for(let i=0;i<p.length-1;i++){const [a,b,e,f]=[p[Math.max(0,i-1)],p[i],p[i+1],p[Math.min(p.length-1,i+2)]];d+=`C${k1(b[0]+(e[0]-a[0])/6)},${k1(b[1]+(e[1]-a[1])/6)} ${k1(e[0]-(f[0]-b[0])/6)},${k1(e[1]-(f[1]-b[1])/6)} ${k1(e[0])},${k1(e[1])}`;}return d;};
    return c(A)+c(Z.reverse(),1)+'Z';}
  /* the flourish, in a box of 320 by 84 */
  const PAR=[[10,60],[60,41],[120,34],[190,37],[248,34],[283,19],[275,5],[247,8],[200,34],[140,62],[86,74],[51,67],[56,49],[92,44],[150,58],[212,70],[262,64],[310,44]];
  const paraph=(w=9,min=.8)=>keep('nspar'+w+'-'+min,()=>pen(PAR,{w,min}));
  /* the Golden Nib, point down, in a box of 100 by 200: its shoulders, the hole it breathes through, the slit, and the scrolls cut
     into it by hand. full: in its two metals; else in two, c the nib and d its lines */
  const NIB='M22,0H78C78,20 84,40 91,60C99,84 96,108 85,132C73,158 58,178 53,197C52,201 48,201 47,197C42,178 27,158 15,132C4,108 1,84 9,60C16,40 22,20 22,0Z',
    IN='M50,186C43,168 31,150 22,129C13,107 11,86 18,65C22,53 26,40 28,27H72C74,40 78,53 82,65C89,86 87,107 78,129C69,150 57,168 50,186Z',HOLE='M50,68C54.5,68 57.5,71.5 57.5,76C57.5,82 53,86 50,92C47,86 42.5,82 42.5,76C42.5,71.5 45.5,68 50,68Z',SLIT='M50,92V188';
  const CURL=[[[55,142],[63,131],[70,118],[74,103],[72,89],[64,84],[58,90],[61,98],[67,97]],[[56,64],[66,62],[74,70],[76,80],[71,84],[67,79]],[[55,48],[62,42],[69,46],[68,54],[62,54]]];
  const scrolls=(w,min)=>keep('nscurl'+w,()=>[1,-1].map(m=>CURL.map((c,i)=>pen(c.map(([x,y])=>[50+m*(x-50),y]),{w:w*[1,.8,.75][i],min,a:m*-30,t0:.2,t1:.1})).join('')).join(''));
  const GOLD=[[0,'#7a5216'],[.14,'#d9ab52'],[.32,'#fff1c4'],[.47,'#e3bd6a'],[.53,'#b98a35'],[.7,'#efcf86'],[.86,'#c1923c'],[1,'#6b4611']];
  function nib({full=false,c='#fff',d='#000',sw=3,plain=false}={}){
    if(!full)return P(NIB,c,`stroke="${d}" stroke-width="${sw}" stroke-linejoin="round"`)+(plain?'':ln(IN,d,sw*.62)+P(scrolls(4.6,1.5),d))+P(HOLE,d)+ln(SLIT,d,sw*.9)+ln('M22,12H78',d,sw*.7);
    const i=uid('nb');
    return `<defs>${lg(i+'g',GOLD,1,0)}${lg(i+'s',[[0,'#8f98a8'],[.2,'#e9eef4'],[.38,'#fff'],[.5,'#c3cbd8'],[.68,'#f4f7fb'],[1,'#8791a3']],1,0)}</defs>`+P(NIB,`url(#${i}g)`,'stroke="#4a2f0c" stroke-width="1.2"')+P(IN,`url(#${i}s)`,'stroke="#8a601d" stroke-width="1.4"')+P(scrolls(3.8,.9),'#7c879b')
      +ln('M22,9H78M22.5,14H77.5','#7a5216',1.2)+P(HOLE,'#1a1408','stroke="#8a601d" stroke-width="1.6"')+ln(SLIT,'#1a1408',1.5)+ln('M52,96V184','#fff',.7,'opacity=".8"')+P('M44,176H56L53,197C52,201 48,201 47,197Z',`url(#${i}s)`,'opacity=".9"');}
  /* the signet: a nib in gold on midnight, its rim milled. 48 by 48, and simpler where it is a dozen pixels beside a name */
  const signet=sm=>keep('nssig'+(sm?1:0),()=>`<defs>${lg('\u0001g',[[0,'#fff6d8'],[.35,'#e3bd6a'],[.7,'#a87526'],[1,'#f0d08a']],1,1)}${rg('\u0001i',[[0,'#2f3f8f'],[.55,'#141d4d'],[1,'#080c22']],.38,.3,.8)}</defs>`+C(24,24,23,'url(#\u0001g)','stroke="#4a2f0c" stroke-width=".8"')
    +(sm?C(24,24,18.4,'url(#\u0001i)'):C(24,24,20.3,'none','stroke="#6b4611" stroke-width="2.6" stroke-dasharray=".7 1.1" opacity=".75"')+C(24,24,17.4,'url(#\u0001i)','stroke="#5a3a10" stroke-width=".8"')+C(24,24,16.2,'none','stroke="url(#\u0001g)" stroke-width=".7"'))
    +G(sm?'translate(14.6 7) scale(.188 .172)':'translate(16.4 9.6) scale(.152 .144)',nib({c:'#f0d08a',d:'#141d4d',sw:sm?9:7,plain:true}))).split('\u0001').join('nss'+(++czSeq));
  const seal=(cls,sm)=>`<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${signet(sm)}</svg>`,big=()=>seal('ns-big');
  return {q,uid,P,L,C,G,R,lg,rg,round,ln,cr,along,keep,cast,mould,pen,PAR,paraph,nib,signet,seal,big,GOLD};
})();

/* ── the large pictures: a lazy page of the set's own ── */
LZ_API.sigart=()=>({NSK});
const NS_ART={ask:false},NS_PICS=[['card','card','paraph'],['cards','card','small'],['wax','wax','nib'],['mark','paper','mark'],['nibm','paper','nib']],PK_NS=new Set(['scene:signpack',...NS_PICS.map(([,k,id])=>k+':'+id)]);
function nsArt(){
  try{const m=LZ.mods.sigart;if(m)return m;
    if(!NS_ART.ask&&!LZ.bad.sigart){NS_ART.ask=true;lzLoad('sigart').then(nsCome,()=>{NS_ART.ask=false;});}
  }catch(e){}
  return null;
}
function nsCome(){
  if(!LZ.mods.sigart)return;
  try{const el=document.createElement('style');el.id='ns-art';el.textContent=':root{'+NS_PICS.map(([v,k,id])=>`--ns-${v}:url("${pkUrl(k,id)}")`).join(';')+'}';document.head.appendChild(el);}catch(e){}
  if(S.view==='shop'&&S.nation&&!document.hidden)try{render();}catch(e){}
}
pkMod=(f=>function(kind,id){return PK_NS.has(kind+':'+id)?nsArt():f(kind,id);})(pkMod);

/* ── the Gold Signet: beside the nation's name wherever a badge stands. A founder keeps the founder's badge, which is always worn ── */
function nsSignet(sm){const t='The Gold Signet, from the Signature Set';return `<span class="ns-signet${sm?' sm':''}" role="img" aria-label="${t}" title="${t}">${NSK.seal('',1)}</span>`;}

/* ── the Golden Nib, for the arms and for the flag ── */
czCharge=(f=>function(k,c,d,flat){return k==='goldnib'?NSK.G('translate(27.4 4) scale(.452)',NSK.nib({c,d,sw:flat?6:7})):f.apply(this,arguments);})(czCharge);
CZ_CHB.goldnib='the nib of a pen, point downward';
EMBLEMS['e-goldnib']='Golden Nib';if(!CZ_EMBS.includes('e-goldnib'))CZ_EMBS.push('e-goldnib');FG_EU.add('e-goldnib');
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-goldnib')return f.apply(this,arguments);
  const {q,nib}=NSK,s=r/98,id='nse'+(++czSeq);
  return `<g transform="translate(${q(x-50*s)},${q(y-100*s)}) scale(${s.toFixed(4)})"><mask id="${id}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="108" height="210">${nib({c:'#fff',d:'#000',sw:5})}</mask><rect x="-4" y="-4" width="108" height="210" fill="${col}" mask="url(#${id})"/></g>`;})(czEmblemSVG);

/* ── Gold-Tooled Leather, a frame: the border of a desk's leather top, stamped in gold with a hot tool. Drawn 372 wide with the
   flag 300 of them, set at 300/372 ── */
const NS_FZ=300/372;
CZ_FR['f-signature']=[36*NS_FZ,36*NS_FZ,300*NS_FZ,36*NS_FZ].map(NSK.q);
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-signature')return f.apply(this,arguments);
  return nsLeather().map(b=>`<g transform="translate(${NSK.q(36*NS_FZ)} ${NSK.q(36*NS_FZ)}) scale(${NS_FZ.toFixed(5)})">${NSK.cast(b)}</g>`);
})(czFrameArt);
function nsLeather(){
  const {R,G,P,C,ln,lg,mould,pen}=NSK,m=34,g='url(#\u0001g)',W=300,H=200,gold=lg('\u0001g',[[0,'#fff1c4'],[.22,'#dfb862'],[.5,'#b98a35'],[.72,'#f0d08a'],[1,'#a87526']],1,1);
  return [mould('nsleaA',()=>{
      const tool=(x,y,a)=>`<use href="#\u0001t" transform="translate(${x} ${y})${a?` rotate(${a})`:''}"/>`,n=[...Array(9).keys()].slice(1),v=[...Array(6).keys()].slice(1);
      /* a corner: two scrolls that meet in a small lozenge, pointing into the leather's corner */
      const s1=pen([[-3,-21],[-13,-24],[-24,-20],[-26,-11],[-20,-6],[-15,-10],[-18,-14]],{w:3.4,min:.9,a:20,t0:.2,t1:.1}),s2=pen([[-21,-3],[-24,-13],[-20,-24],[-11,-26],[-6,-20],[-10,-15],[-14,-18]],{w:3.4,min:.9,a:70,t0:.2,t1:.1});
      return `<defs>${gold}${lg('\u0001l',[[0,'#2b3a8c'],[.3,'#17205a'],[.7,'#0c1238'],[1,'#1b2766']],1,1)}<g id="\u0001c">${P(s1,g)+P(s2,g)+P('M-12,-16.500L-7.500,-12L-12,-7.500L-16.500,-12Z'.replace(/500/g,'5'),g)}</g><g id="\u0001t">${P('M0,-5L4,0L0,5L-4,0Z',g)+C(-9,0,1.5,g)+C(9,0,1.5,g)}</g></defs>`
        +R(-m,-m+2,W+2*m,H+2*m,'#000','rx="7" opacity=".28"')+R(-m,-m,W+2*m,H+2*m,'url(#\u0001l)','rx="6" stroke="#050818" stroke-width="1.4"')
        +R(4-m,4-m,W+2*m-8,H+2*m-8,'none',`rx="3" stroke="${g}" stroke-width="1.8"`)+R(8-m,8-m,W+2*m-16,H+2*m-16,'none',`stroke="${g}" stroke-width=".7"`)+R(-7,-7,W+14,H+14,'none',`stroke="${g}" stroke-width=".9"`)
        +n.map(i=>tool(i*W/9,-m/2-.5)+tool(i*W/9,H+m/2+.5)).join('')+v.map(i=>tool(-m/2-.5,i*H/6,90)+tool(W+m/2+.5,i*H/6,90)).join('')
        +[[2,2,0],[W-2,2,90],[W-2,H-2,180],[2,H-2,270]].map(([x,y,a])=>`<use href="#\u0001c" transform="translate(${x} ${y}) rotate(${a})"/>`).join('');}),
    mould('nsleaB',()=>`<defs>${gold}</defs>`+ln(`M1.5,${H}V1.5H${W}`,'#000',3,'opacity=".22"')+R(-1.5,-1.5,W+3,H+3,'none',`stroke="${g}" stroke-width="3"`)+R(-3.2,-3.2,W+6.4,H+6.4,'none','stroke="#3a2408" stroke-width=".7"'))];
}

/* ── the Flourish, a banner pattern: row after row, no two quite in line ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-paraph')return f.apply(this,arguments);
  const id='czp'+(++czSeq),d=NSK.paraph(9,1.1),at=(x,y)=>`<path d="${d}" fill="currentColor" transform="translate(${x} ${y})"/>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="336" height="168" patternUnits="userSpaceOnUse">${at(8,0)+at(-160,84)+at(176,84)}</pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);

/* ── Signed in Person, the stamp on every decree: the flourish would not stay inside its frame ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-firsthand')return f.apply(this,arguments);
  const {P,R,ln,G,paraph}=NSK,k='#24379a',id='nst'+(++czSeq);
  return `<svg viewBox="-4 -4 184 112" aria-hidden="true"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="200" height="130"><rect x="-10" y="-10" width="200" height="130" fill="#fff"/><path d="${paraph()}" stroke="#000" stroke-width="9" fill="#000" transform="translate(-6 40) scale(.588)"/></mask></defs><g transform="rotate(-4 88 52)"><g mask="url(#${id})">`
    +R(8,8,160,84,'none',`rx="4" stroke="${k}" stroke-width="3.2"`)+R(13,13,150,74,'none',`rx="2" stroke="${k}" stroke-width="1"`)+`<text x="88" y="35" text-anchor="middle" font-family="'Bodoni Moda',Georgia,serif" font-weight="700" font-size="17.5" letter-spacing="1.4" textLength="132" lengthAdjust="spacingAndGlyphs" fill="${k}">SIGNED IN PERSON</text>`+ln('M30,79H146',k,1,'stroke-dasharray="1.5 2.5"')+'</g>'
    +P(paraph(),k,'transform="translate(-6 40) scale(.588)"')+'</g></svg>';
})(czStampArt);

/* ── the First Signature, a nation card: CSS, its flourish --ns-card; asked for when a card in it is drawn ── */
czHeroCls=(f=>function(n){try{if(cz(n).cd==='cd-signature')nsArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);
shopCardMini=(f=>function(n,cd){if(cd==='cd-signature')nsArt();return f.apply(this,arguments);})(shopCardMini);

/* ── the letters: gilt-edged ivory with the nib pressed into its head and the flourish in the watermark (CSS), midnight wax, and the
   signature itself ── */
const nsAsk=h=>{if(typeof h==='string'&&h.includes('lp-i-signature'))nsArt();return h;};
czArt=(f=>function(){return nsAsk(f.apply(this,arguments));})(czArt);
rcUlArt=(f=>function(){return nsAsk(f.apply(this,arguments));})(rcUlArt);
lpClass=(f=>function(){return nsAsk(f.apply(this,arguments));})(lpClass);
{const v=LP_X['lp-i-signature']={n:'Gilt-Edged',bg:'#fbf6ea',ink:'#1a2148',bd:'#c79a45',acc:'#8a5e1d',ff:"'Bodoni Moda',Georgia,serif",pat:'var(--ns-mark,none),linear-gradient(116deg,rgba(255,255,255,.75),rgba(255,255,255,0) 40%),linear-gradient(#fdf9ef,#f4ebd6)',ps:'78% auto,100% 100%,100% 100%',pr:'no-repeat',po:'50% 58%,0 0,0 0'};
  try{const el=document.createElement('style');el.id='lp-papers-ns';el.textContent=`.lp-i-signature{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff};background-position:${v.po}}`;document.head.appendChild(el);}catch(e){}}
dmWaxN=(f=>function(n,ls){if(ls!=='ls-ns-nib'||!n)return f.apply(this,arguments);nsArt();return '<span class="dm-wax ls-ns-nib" aria-hidden="true"></span>';})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-ns-nib']='#16205C';
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-ns-paraph')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),nm=ru||n.name;
  return `<span class="dm-sig hc ns-hand"><b class="dm-sig sc">${esc(nm)}</b><svg viewBox="0 0 320 84" aria-hidden="true"><path d="${NSK.paraph(10,1.4)}" fill="currentColor"/></svg><span>${esc(ru?`${ld} of ${n.name}`:`The ${ld}`)}</span></span>`;})(dmSignN);

/* ── a pen in the breast pocket (detail 37): the cap, its ring and its clip over the pocket's edge ── */
const NS_X=37;
if(PT_ROW_BY.x&&Array.isArray(PT_ROW_BY.x[2])&&PT_ROW_BY.x[2].length===NS_X)PT_ROW_BY.x[2].push('Pen in the pocket');
PT_SHOP['x'+NS_X]='rp-penpocket';PT_SHOP_BY['rp-penpocket']='x'+NS_X;
const nsPocket=()=>NSK.keep('nspocket',()=>fwPap('M53.2,80.2V70.6C53.2,68.6 57,68.4 57,70.4V79.6Z',.55)+ptK('M53.2,72.4H57V75.4C56,76 54.2,76.1 53.2,75.6Z')+fwInk('M55.1,69.2V68.2M55.8,71.4L56,78.6',.75)+ptK('M55.1,78a.95,.95 0 1 0 1.9,0a.95,.95 0 1 0 -1.9,0Z')+fwPap('M50.2,80.6L60.2,79.2L60.5,81.4L50.5,82.8Z',.6));
ptBust=(f=>function(seed,look,old){
  const L=look||{};if(L.x!==NS_X)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,x:0},old),a=nsPocket();return {...o,lay:o.lay+a,list:[...o.list,a]};
})(ptBust);

/* what of the set the nation wears */
function shopNsWorn(n,c){const f=n.flag||{},a=c.a||{};
  return [...new Set([a.c==='c-goldnib'||a.c2==='c-goldnib'?'c-goldnib':'',f.e==='e-goldnib'?'e-goldnib':'',...Object.values(c),...shopPtWorn(n)].filter(id=>SHOP_IDS.signpack.includes(id)))];}
