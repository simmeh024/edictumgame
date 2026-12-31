/* ───────── portraits: ten more of everything (19 December 2026) ─────────
   The owner asked for ten new pieces for each part of the portraits in Customise › Portraits: ten kinds of hair, of
   facial hair, of headwear, of dress and of detail, ten skin colours, ten inks, ten rings and ten nicknames, all open to
   every player (no Shop pack, nothing earned but the nicknames, which are always earned in office).
   - Their names, the skin colours, the inks and the nicknames are here, in the game. Each row's new pieces follow the
     older ones (PT10, where each starts), after every piece added since (the Paper crown, the Ushanka, the Spartan
     Pack's, the Forget-me-not crown): each list grows only if it is the length it was, so no number ever moves.
   - Their drawings are a lazy page, game/lazy/ptmore.js, fetched the first time a portrait wears a new piece or ring
     or the Portraits section is drawn (the start-up total is at its ceiling, scripts/load-budget.json). Until it
     arrives a new hair is drawn as the older hair nearest it and the other new pieces are left off; when it arrives,
     every bust is drawn again (PT_BUSTS is emptied and the page redrawn).
   - ptBust's hook (ptHook) is the file's draw(): it adds each new piece in its layer, as the older pieces are drawn.
   - The Office draws its leader from above (ofcLeadBody) with every one of them too: the pictures are in
     /office/leader-core.json and /office/leader-<ink>.json, the new inks' own files among them, drawn by
     scripts/office-leader-pieces.mjs; OFC_INKS and ofcLook (1130) take the new inks and the longer rows. */
const PT10={h:26,e:10,w:31,d:26,x:21,s:9,r:11};
const PT10_N={
  h:['Buzz cut','Pixie cut','Bantu knots','Ringlets','Slicked back','Undercut','Beehive','Blunt fringe','Finger waves','Samurai topknot'],
  e:['Walrus moustache','Pencil moustache','Horseshoe moustache','Soul patch','Chin curtain','Forked beard','Assyrian beard','Trimmed beard','Braided beard','Pharaoh’s beard'],
  w:['Kepi','Pickelhaube','Straw boater','Cloche','Kufi','Norse helmet','Conical hat','Bearskin','Cowboy hat','Flat cap'],
  d:['Sailor collar','Doublet','Mail shirt','Lab coat','Floral shirt','Serape','Dashiki','Sari','Cable-knit sweater','Academic gown'],
  x:['Pince-nez','Sunglasses','Bow tie','Beauty mark','Earpiece','Sticking plaster','Campaign button','Rosy cheeks','Parrot','Locket'],
  s:['Porcelain','Rosy','Ivory','Peach','Beige','Honey','Caramel','Bronze','Mahogany','Ebony']};
/* the skin colours, with the engraver's lines on each, as PT_SKIN's: pale to deep, with a pink, a yellow and a red
   undertone among them */
const PT10_SKIN=[['#f7e6dc','#a8786a'],['#f0c9bd','#a5625a'],['#f2e2c6','#a07c55'],['#f0c39b','#a2643e'],['#dcc0a0','#8a6646'],['#d9a35c','#84521e'],['#b98351','#643c18'],['#9a6a3c','#4f2d10'],['#6e3b26','#250c03'],['#452a1e','#0d0402']];
/* the inks: [id, name] (their colours are --pti-<id>, light and dark, in css/2026-12-19-portrait-ten.css) */
const PT10_INKS=[['vermilion','Vermilion'],['rose','Rose'],['saffron','Saffron'],['olive','Olive'],['turquoise','Turquoise'],['cobalt','Cobalt'],['indigo','Indigo'],['sepia','Sepia'],['irongall','Iron gall'],['silver','Silver']];
const PT10_RINGS=['Rope','Greek key','Oak leaves','Stars','Chain','Wheat ears','Sunburst','Running waves','Egg and dart','Cogwheel'];
/* tall headwear shrinks the bust a little, as PT_HAT_S's */
const PT10_HAT_S=[.92,.86,.96,.95,.97,.93,.9,.8,.93,1];
/* the older hair nearest each new one, drawn until the drawings arrive */
const PT10_TW={h:[10,23,11,17,23,14,13,13,13,10]};
{
  const grow=(k,at)=>{const R=PT_ROW_BY[k];if(R&&Array.isArray(R[2])&&R[2].length===at)R[2].push(...PT10_N[k]);};
  for(const k of ['h','e','w','d','x'])grow(k,PT10[k]);
  if(PT_ROW_BY.s&&PT_ROW_BY.s[2].length===PT10.s&&PT_SKIN.length===PT10.s){PT_ROW_BY.s[2].push(...PT10_N.s);PT_SKIN.push(...PT10_SKIN);}
  if(PT_RING_N.length===PT10.r)PT_RING_N.push(...PT10_RINGS);
  PT10_HAT_S.forEach((v,i)=>{if(PT_HAT_S[PT10.w+i]==null)PT_HAT_S[PT10.w+i]=v;});
  /* the new inks before "From the flag", which stays last */
  const fl=PT_INKS.findIndex(x=>x[0]==='flag');
  if(!PT_INKS.some(x=>x[0]===PT10_INKS[0][0]))PT_INKS.splice(fl<0?PT_INKS.length:fl,0,...PT10_INKS.map(([k,l])=>[k,l,`var(--pti-${k})`]));
  /* ringlets and the blunt fringe hide the ear (and so an earring) */
  PT_EAR_HID.push(PT10.h+3,PT10.h+7);
}
/* the nicknames: earned in office, as the first ten are (the term's tallies at its start are n.ptz's b, c, p, s, x, w, g) */
PT_NICKS.push(
  ['architect','the Architect','Finish 100 buildings in office',(n,z)=>tallyOf(n,'build')-z.b>=100],
  ['lawgiver','the Lawgiver','Decide 500 edicts in office',n=>gvLdr(n).e>=500],
  ['conqueror','the Conqueror','Take land in a war 10 times in office',(n,z)=>tallyOf(n,'conq')-z.c>=10],
  ['dove','the Dove','Make peace 10 times in office',(n,z)=>tallyOf(n,'log:peace')-z.p>=10],
  ['explorer','the Explorer','Send 25 expeditions in office',(n,z)=>tallyOf(n,'exp')-z.x>=25],
  ['champion','the Champion','Win 3 gold medals at the Games in office',(n,z)=>ptGolds(n)-z.g>=3],
  ['steadfast','the Steadfast','Stay in office for 180 days',(n,z,d)=>d>=180],
  ['magnificent','the Magnificent','Reach 100 million people',n=>popNow(n)>=1e8],
  ['young','the Young','Rule for 30 days before turning 40',(n,z,d)=>d>=30&&leaderAge(n)<40],
  ['warlord','the Warlord','Declare war 5 times in office',(n,z)=>tallyOf(n,'log:war')-z.w>=5]);
for(const x of PT_NICKS)PT_NICK_BY[x[0]]=x;

/* ── the drawings: a lazy page ── */
LZ_API.ptmore=()=>({ptQ,ptLeaf,ptTp,ptCuts,ptCut,ptK,ptL,ptM,ptN,ptC,ptInP,ptBraid,ptSeg,ptPt,ptR2,ptT,cvF,cvSmooth,rng,hash,PT_RT,PT10});
let pt10On=false,pt10Wait=false;
/* the drawings, once they are here (and the first time: the hook in, every bust drawn again, the rings' masks); while
   they load, the hook goes in as they arrive, before the page is drawn again (lzLoad's render) */
function pt10Mod(){
  const m=lzMod('ptmore');
  if(m&&!pt10On){pt10On=true;ptHookAdd(m.draw,1);PT_BUSTS.clear();}
  if(m)try{m.masks();}catch(e){}
  else if(!pt10Wait&&LZ.ld.ptmore){pt10Wait=true;LZ.ld.ptmore.then(()=>{pt10Wait=false;pt10Mod();},()=>{pt10Wait=false;});}
  return m;
}
const pt10Uses=L=>!!L&&typeof L==='object'&&(L.h>=PT10.h||L.e>=PT10.e||L.w>=PT10.w||L.d>=PT10.d||L.x>=PT10.x);
ptHairNew=(f=>function(hair,bk,nk){
  if(!(hair>=PT10.h))return f.apply(this,arguments);
  const m=pt10Mod(),o=m&&m.hair(hair,bk,nk);
  return o||f.call(this,PT10_TW.h[hair-PT10.h]||10,bk,nk);
})(ptHairNew);
ptBust=(f=>function(seed,look){if(!pt10On&&pt10Uses(look))pt10Mod();return f.apply(this,arguments);})(ptBust);
ptMedHTML=(f=>function(o){if(o&&o.ring>=PT10.r)pt10Mod();return f.apply(this,arguments);})(ptMedHTML);
/* the editor: the drawings are asked for when the section is drawn, so the arrows step straight onto them */
ptCzSec=(f=>function(n){if(!pt10On)pt10Mod();return f.apply(this,arguments);})(ptCzSec);

/* the help page's words for the portraits: as many kinds as are open without a Shop pack (24 and 19 before) */
const pt10Words=v=>{const o=['','one','two','three','four','five','six','seven','eight','nine'],t=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];return v>=20&&v<100?t[Math.floor(v/10)]+(v%10?'-'+o[v%10]:''):String(v);};
const pt10Open=k=>PT_ROW_BY[k][2].length-Object.keys(PT_SHOP).filter(x=>x[0]===k&&/^\d+$/.test(x.slice(1))).length;
{const h=HELP_EXT.find(x=>x&&x.k==='portraits');if(h&&typeof h.body==='function'){const b=h.body;h.body=n=>String(b(n)).replace('twenty-four kinds of hair',pt10Words(pt10Open('h'))+' kinds of hair').replace('nineteen kinds of dress',pt10Words(pt10Open('d'))+' kinds of dress');}}

/* the browser check's window into it (test/portraits.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.pt10=()=>({PT10,PT10_N,PT10_TW,PT_ROWS,PT_SKIN,PT_INKS,PT_RING_N,PT_NICKS,PT_HAT_S,ptBust,ptMedHTML,cvMed,ptSilhouette,ptLookNorm,ptCommit,ptCzSec,ofcLook,pt10Mod,ptHook:()=>ptHook,PT_BUSTS,LZ});}catch(e){}
