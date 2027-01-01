/* ───────── portraits of state, round two (31 December 2026) ─────────
   /*@eager: the cleaners of a nation's save drop a portrait piece or key they do not know, so they must be known before the first nation is read*/
/* The owner's words, after a page of mock-ups: "build everything, smaller head yes, white paper, all 20 free and 2 new pieces
   for each pack". What that is:
   - twenty new pieces open to all (five kinds of hair, six of headwear, five of dress, four details), and two new ones in each of
     the Shop's twenty-two packs: PT2A says where each row's begin, PT2_SHOP which piece is which pack's;
   - a second way to engrave the face (skin 19: lines on the paper) and a ring with the nation's name and a year (ring 21);
   - a look's new keys (PT2_KEYS), each a small whole number, left out at 0. They are drawn by game/lazy/ptlook.js, fetched the
     first time a portrait wears a new piece or key; until it is here the portrait is drawn without them:
       a hair colour (PT_HAIRC)   t the coat's colour   u the hat's (both PT_INK2)   y what is behind the sitter (PT_BACK)
       o a minister's or mayor's ring   p the head's shape   z expression   l eyes   m lips
       k 1 engraver's shading, 2 does not age, 4 lashes   v medals (PT_MED, a bit each)
       j a detail at the ear, q one on the chest or shoulder: both numbers of the detail row. The first detail stays in x, so an older
       page, a banknote and the Office still show one
   - years in office: a face with a skin colour gains lines, and a chosen hair colour grey, at 4, 8 and 12 of the game's years
     (o.age 0 to 3, from ptLead, ptMin and cxMayorMed), unless k says not;
   - in the dark theme every medallion is white paper with the light theme's inks (css/2027-01-04-portraits-two.css);
   - Customise › Portraits is a page of its own file now, game/lazy/ptedit.js. */
const PT2A={h:36,w:50,d:36,x:38,s:19,r:21};
const PT2_N={
  h:['High-top fade','Mullet','Long curls','Tonsure','Victory rolls'],
  w:['Hijab','Keffiyeh','Baseball cap','Aviator’s cap','Nemes','Hard hat','Mural crown','Customs officer’s cap','Shopping bag','Lion-skin hood','Sou’wester','Green eyeshade','Tulip crown','Ambassador’s cocked hat','Maize headdress','Dragon helm','Bobble hat','Eye-guard helm','Sweatband','Jester’s cap','Glass mitre','Crown of roses'],
  d:['Space suit','Leather jacket','Hoodie','Tartan plaid','Judge’s robe','Frock coat','Sleeping bag','Bronze cuirass','Banker’s pinstripes','Lace collar','Explorer’s jacket','Kente cloth','Linen cuirass','Butterfly collar','Herald’s tabard','Wave kimono','Chef’s whites','Stained-glass cope','Smoking jacket'],
  x:['Hearing aid','Flower behind the ear','Cat on the shoulder','Half-moon glasses','Passport in the pocket','Spyglass','Watchmaker’s loupe','Commander’s cross','Obsidian mirror','Twisted gold earrings','Griffin on the shoulder','Earmuffs','Round shield','Raven on the shoulder','Wisteria hairpins','Spoon on the nose','Rose between the teeth','Gilt spectacles'],
  s:['Engraved in line'],r:['Inscription','Anchor','Mountain range','Morse code','Colonnade','Phases of the Moon','Runway','Flight path']};
/* the packs' pieces: the row, its number and the Shop's id (UNLOCKS, 0650, says which pack) */
const PT2_SHOP={w56:'rp-muralcrown',d41:'rp-frockcoat',w57:'rp-customscap',x42:'rp-passport',w58:'rp-shoppingbag',d42:'rp-sleepingbag',w59:'rp-lionhood',d43:'rp-cuirass',w60:'rp-souwester',x43:'rp-spyglass',w61:'rp-eyeshade',d44:'rp-pinstripes',
  w62:'rp-tulipcrown',d45:'rp-lacecollar',d46:'rp-explorer',x44:'rp-loupe',w63:'rp-cockedhat',x45:'rp-commander',w64:'rp-maize',x46:'rp-mirror',d47:'rp-kente',x47:'rp-goldhoops',w65:'rp-dragonhelm',x48:'rp-griffin',w66:'rp-bobblehat',x49:'rp-earmuffs',
  d48:'rp-linencuirass',x50:'rp-roundshield',w67:'rp-eyeguard',x51:'rp-raven',w68:'rp-sweatband',d49:'rp-butterfly',w69:'rp-jester',d50:'rp-tabard',d51:'rp-kimono',x52:'rp-hairpins',d52:'rp-chefwhites',x53:'rp-spoon',w70:'rp-glassmitre',d53:'rp-cope',
  w71:'rp-rosecrown',x54:'rp-rose',d54:'rp-smoking',x55:'rp-giltspecs'};
{
  for(const k of ['h','w','d','x']){const R=PT_ROW_BY[k];if(R&&R[2].length===PT2A[k])R[2].push(...PT2_N[k]);else console.warn('portraits two: row',k);}
  if(PT_ROW_BY.s[2].length===PT2A.s&&PT_SKIN.length===PT2A.s){PT_ROW_BY.s[2].push(...PT2_N.s);PT_SKIN.push(['var(--sheet)','currentColor']);}
  if(PT_RING_N.length===PT2A.r)PT_RING_N.push(...PT2_N.r);
  /* tall headwear shrinks the bust a little */
  [.95,.92,.98,.96,.93,.94,.93,.95,.76,.9,.95,1,.93,.88,.74,.72,.86,.93,1,.82,.74,.93].forEach((v,i)=>{PT_HAT_S[PT2A.w+i]=v;});
  for(const k of Object.keys(PT2_SHOP)){PT_SHOP[k]=PT2_SHOP[k];PT_SHOP_BY[PT2_SHOP[k]]=k;}
}
/* the rings a nation earns (31 December 2026): five each come with an achievement, whose card names it as its reward; two
   with the first Airport that opens. Kept for good once earned, like the rest of PT_LOCK (n.ptu) */
const PT2_AIR=(n,now=Date.now())=>cityList(n).some(c=>(c.b||[]).some(b=>b&&b.k==='airport'&&b.d<=now));
{
  const at=PT2A.r+1;
  [['bld-harb3','rr-anchor'],['exp-peak','rr-peaks'],['cov-10','rr-morse'],['mus-fl3','rr-colonnade'],['mc-chart','rr-moon']].forEach(([a,u],i)=>{
    const A=ACH_BY_ID[a],id='r'+(at+i);if(!A){console.warn('portraits two: achievement',a);return;}
    UNLOCKS[u]={k:'portrait',n:PT_RING_N[at+i]+' ring',src:'ach'};A.us=(A.us||[]).concat(u);ACH_BY_U[u]=A;PT_SHOP_BY[u]=id;
    PT_LOCK[id]=[`Earn the achievement “${A.n}”: ${A.d.charAt(0).toLowerCase()+A.d.slice(1).replace(/\.$/,'')}`,n=>!!(n.ach&&n.ach[a]),a];});
  for(const i of [5,6])PT_LOCK['r'+(at+i)]=['Open an Airport in one of your cities',PT2_AIR];
}
/* where a detail is worn: at the ear, on the chest or shoulder; the others are on the face */
const PT_EAR=new Set([3,7,12,25,38,39,47,49,52]),PT_CHEST=new Set([5,6,9,10,11,13,16,17,19,20,23,27,29,30,31,33,35,37,40,42,45,46,48,50,51]);
const PT_HAIRC=[['As the ink'],['Black','#26211f','#8d8078'],['Dark brown','#4a2f20','#a98568'],['Brown','#6f4526','#cfa57e'],['Chestnut','#7d3a20','#dd9a74'],['Auburn','#9a4220','#f0b085'],['Ginger','#c4622a','#ffd2a4'],['Dark blond','#a57c3e','#eed39c'],['Blond','#cfa050','#fff0c4'],['Platinum','#e2d3ae','#ab9566'],['Silver','#a9adb0','#f4f5f5']];
const PT_INK2=[['','As the ink','']].concat(['gold','claret','navy','forest','violet','slate','copper','vermilion','rose','saffron','olive','turquoise','cobalt','indigo','sepia','irongall'].map(k=>PT_INKS.find(x=>x[0]===k)));
const PT_BACK=['Fine lines','Plain','Sunburst','Capital','Your flag','Mountains','Harbour','Night sky'];
const PT_SHAPE=['Even','Narrow','Broad','Round','Long','Square jaw'],PT_EXPR=['Calm','Stern','Smiling','Raised brow','Weary'],PT_EYES=['Plain','Brown','Hazel','Green','Blue','Grey'],PT_LIPS=['Plain','Rose','Red','Plum','Coral'];
/* medals a nation may wear, each really won: [name, what wins it, the test] */
const PT_MED=[['Games gold','Win a gold medal at the Meridian Games',n=>ptGolds(n)>0],['Campaign medal','Take land in a war',n=>tallyOf(n,'conq')>0||!!(n.ach&&n.ach['war-conq1'])],
  ['Builder’s medal','Complete a wonder',n=>Object.keys(n.ach||{}).some(k=>k.startsWith('bld-w-'))],['A year in office','Keep one leader in office for one of the game’s years',(n,now=Date.now())=>now-ptTermStart(n)>=AGE_MS],['Peace medal','Make peace with an enemy',n=>tallyOf(n,'log:peace')>0]];
const ptMedalsHeld=n=>PT_MED.reduce((v,m,i)=>{let ok=false;try{ok=!!m[2](n);}catch(e){}return ok?v|1<<i:v;},0);
/* the new keys, and how many values each has */
const PT2_KEYS={a:PT_HAIRC.length,t:PT_INK2.length,u:PT_INK2.length,y:PT_BACK.length,o:PT_RING_N.length,p:PT_SHAPE.length,z:PT_EXPR.length,l:PT_EYES.length,m:PT_LIPS.length,k:8,v:1<<PT_MED.length};
ptLookNorm=(f=>function(v){
  const o=f.apply(this,arguments)||{};if(!v||typeof v!=='object'||Array.isArray(v))return null;
  for(const k of Object.keys(PT2_KEYS)){const x=v[k];if(Number.isInteger(x)&&x>0&&x<PT2_KEYS[k])o[k]=x;}
  if(PT_EAR.has(v.j)&&v.j!==o.x)o.j=v.j;if(PT_CHEST.has(v.q)&&v.q!==o.x&&!o.v)o.q=v.q;
  return Object.keys(o).length?o:null;})(ptLookNorm);
/* a note is one ink: the look without its colours, and without what is only drawn in the medallion */
ptPrint=(f=>function(look){const L=f(look);if(!L)return L;const o=Object.assign({},L);for(const k of [...Object.keys(PT2_KEYS),'j','q'])delete o[k];return Object.keys(o).length?o:null;})(ptPrint);

/* ── the drawings: a lazy page ── */
let pt2On=false,pt2Wait=false;
LZ_API.ptlook=()=>({ptQ,ptLeaf,ptTp,ptCuts,ptCut,ptK,ptG,ptL,ptM,ptN,ptC,ptInP,ptBraid,ptR2,ptT,ptPush,ptSpi,ptDash,ptFit,cvF,cvSmooth,rng,hash,esc,PT_RT,PT2A,PT_COAT,PT_SKIN,PT_HAIRC,PT_INK2,PT_EAR,PT_CHEST,ptCovers,ptAgeLines,ptPinFlag,ptBust,flagSVG,seq:()=>++ptSeq});
function pt2Mod(){
  const m=lzMod('ptlook');
  if(m){if(!pt2On){pt2On=true;ptHookAdd(m.draw);PT_BUSTS.clear();}}
  else if(!pt2Wait&&LZ.ld.ptlook){pt2Wait=true;LZ.ld.ptlook.then(()=>{pt2Wait=false;pt2Mod();},()=>{pt2Wait=false;});}
  return m;
}
/* the older hair nearest each new one, until the drawings are here */
ptHairNew=(f=>function(h,bk,nk){if(!(h>=PT2A.h))return f.apply(this,arguments);const m=pt2Mod();return m&&m.hair(h,bk,nk)||f.call(this,[14,12,17,10,14][h-PT2A.h]||10,bk,nk);})(ptHairNew);
/* headwear that covers the hair and the ears: what is under it is drawn cropped, or not at all */
const ptCovers=w=>({50:4,51:10,53:4,54:10,59:4,67:4,72:4,73:10})[w]||0;
ptBust=(f=>function(seed,look,old){
  const L=look||{},h=ptCovers(L.w);
  if(!pt2On&&(L.h>=PT2A.h||L.w>=PT2A.w||L.d>=PT2A.d||L.x>=PT2A.x))pt2Mod();
  if(!h)return f.apply(this,arguments);
  const q=Object.assign({},L,{h});if(PT_EAR.has(q.x))delete q.x;return f.call(this,seed,q,h===10?false:old);})(ptBust);
/* the years in office on a face: at the eye and the mouth, then the brow, then the neck */
const ptAgeLines=(a,c)=>(a>0?ptM('M57 40.8L55.2 40.1M57 41.9L54.9 42M57.2 42.9L55.5 43.9M62.6 47.8Q60.2 49.4 60 52.4',c,.4,.55):'')+(a>1?ptM('M58.4 33.6Q60.8 32.8 62.8 33.4M58.6 35.4Q61 34.7 63.2 35.2M58.8 43.7Q60.4 44.6 61.8 44',c,.4,.55):'')+(a>2?ptM('M54.6 57Q57 60.2 60.4 59.6M52 61.8Q52.8 66 51.4 69.4M54.6 62Q55.2 65.6 54.4 68.4M56.6 45.6Q55.4 48.4 56.4 51.6',c,.42,.5):'');
const PT2_DRAWN=['a','t','u','p','z','l','m','v','j','q'];
ptBody=(f=>function(o){
  const L=o.look||{};
  if(PT2_DRAWN.some(k=>L[k]>0)||L.k&5){const m=pt2Mod();if(m)try{return m.bust(o);}catch(e){console.warn('portrait',e);}}
  const r=f.apply(this,arguments),S=L.s&&PT_SKIN[L.s];
  if(o.age>0&&S&&!(L.k&2))r.body=r.body.replace(/<path[^>]* d="M61\.3 51\.5Q62\.6 51\.7 63\.9 51\.1"[^>]*>/,m=>m+ptAgeLines(o.age,S[1]));
  return r;})(ptBody);
/* the small medallions keep their small ring, have no shading, and show the background as the large ones do */
ptMedHTML=(f=>function(o){
  const L=o&&o.look;if(!L)return f.apply(this,arguments);
  const sm=/cv-med-[sg]\b/.test(o.cls||'')||!!o.small,q=Object.assign({},o,{sm});
  if(L.o&&!q.ring&&!sm)q.ring=L.o;
  if(q.ring>PT2A.r){const m=pt2Mod();if(m)m.masks();else q.ring=4;}
  if(L.y||q.ring===PT2A.r){const m=pt2Mod();if(m&&L.y)q.bg=m.bg(L.y,o.fl);if(q.ring===PT2A.r){if(m)q.over=m.ring21(o.mp,o.yr);else q.ring=4;}}
  return f.call(this,q);})(ptMedHTML);

/* ── the years in office (o.age) and the year they took it (o.yr), for whoever is drawn ── */
const ptTerm=(t,now)=>{now=now||Date.now();return t>0?{age:clamp(Math.floor((now-t)/AGE_MS/4),0,3),yr:new Date(t).getFullYear()}:{age:0};};
ptLead=(f=>function(n,o){const x=f.apply(this,arguments);return n&&!n.npc?Object.assign(ptTerm(ptTermStart(n)),x):x;})(ptLead);
ptMin=(f=>function(n,pf,m,now){return Object.assign(ptTerm(m&&m.t,now),f.apply(this,arguments));})(ptMin);
/* a past leader hangs in the Museum with the years they had */
ptSnap=(f=>function(n){const o=f.apply(this,arguments),t=ptTerm(ptTermStart(n));if(t.age)o.a=t.age;if(t.yr)o.y=t.yr;return o;})(ptSnap);
ptSnapNorm=(f=>function(p){const o=f.apply(this,arguments);if(o){if([1,2,3].includes(p.a))o.a=p.a;if(Number.isInteger(p.y)&&p.y>2000&&p.y<2200)o.y=p.y;}return o;})(ptSnapNorm);

/* ── three outfits for each sitter (n.ptf, the player's own: private, src/shim.js): what is worn, without the face ── */
const PT_WEAR=['d','w','t','u','x','q','v'];
function ptFitNorm(v){if(!v||typeof v!=='object'||Array.isArray(v))return null;const l=ptLookNorm(v)||{},o={};for(const k of PT_WEAR)if(l[k]!=null)o[k]=l[k];if(o.x&&!PT_CHEST.has(o.x))delete o.x;return o;}
NORM_HOOKS.push((n,d)=>{
  delete n.ptf;const f=d&&d.ptf;if(!f||typeof f!=='object'||Array.isArray(f))return;const o={};
  for(const k of Object.keys(f).slice(0,90))if((k==='lead'||PF_KEYS.includes(k)||/^my-[\w-]{1,40}$/.test(k))&&Array.isArray(f[k])){const a=f[k].slice(0,3).map(ptFitNorm);if(a.some(Boolean))o[k]=a;}
  if(Object.keys(o).length)n.ptf=o;
});

/* ── the editor: a lazy page (ptCzSec, 0920). A link to a piece (the Shop, a letter, the Compass) opens its tab at its tile ── */
LZ_API.ptedit=()=>({S,PT,PF,PF_KEYS,PT2A,PT_ROW_BY,PT_SKIN,PT_INKS,PT_RING_N,PT_LOCK,PT_SHOP,PT_NICKS,PT_NICK_BY,PT_CODES,PT_HAIRC,PT_INK2,PT_BACK,PT_SHAPE,PT_EXPR,PT_EYES,PT_LIPS,PT_MED,PT_EAR,PT_CHEST,PT_EAR_HID,CV_FIT,CX_TRAITS,AGE_MS,DAY,esc,list,clone,cabOf,cvDept,cvDay,cityLabel,ptIsMy,ptMyOf,ptMyList,ptCur,ptSitter,ptShown,ptCodeOf,ptCodeLocks,ptBase,ptDraft,ptTidy,ptSave,ptLockedIn,ptHas,ptOffered,ptPackOf,ptPackFrom,ptPieceName,ptLockWords,ptInk,ptFlagInk,ptCaption,ptMedalsHeld,ptCovers,ptFitNorm,ptFit,ptOpts,ptTermStart,ptBody:o=>ptBody(o),ptMedHTML:o=>ptMedHTML(o),cvMed:o=>cvMed(o),look:()=>pt2Mod(),slug:shopSlug,commit:n=>commit(n),render:()=>render(),toast:m=>toast(m)});
const ptRowOf=p=>p[0]!=='x'?p[0]:PT_EAR.has(+p.slice(1))?'xe':PT_CHEST.has(+p.slice(1))?'xc':'xf';
const ptTabOf=k=>({s:'face',n:'face',c:'face',b:'face',xf:'face',xe:'face',h:'hair',e:'hair',d:'clothes',w:'clothes',xc:'clothes'})[k]||'frame';
/* 'See it on the Customise page' on an achievement whose reward is a ring: no tile of its own in czShow, so the jump of the toasts */
czShow=(f=>function(id){const u=UNLOCKS[id];return u&&u.k==='portrait'?unlockShow(id):f.apply(this,arguments);})(czShow);
/* beside the portrait the choices scroll in a list of their own: a jump to a tile stops the page at that list, and the list at the tile */
const ptListOf=el=>{const o=el&&el.closest&&el.closest('.pte-o');return o&&o!==el&&o.scrollHeight>o.clientHeight+1?o:null;};
uxJumpY=(f=>function(el){
  const o=ptListOf(el),y=f.call(this,o?o.previousElementSibling||o:el);if(o||!el||!el.closest||!el.closest('.pte-o'))return y;
  /* on a phone the portrait stays in view over the choices: the jump leaves room for it */
  const h=document.querySelector('.pte-top');return h&&getComputedStyle(h).position==='sticky'?Math.max(0,y-h.offsetHeight-8):y;})(uxJumpY);
uxJump=(f=>function(target){
  const r=f.apply(this,arguments),el=r&&(typeof target==='string'?document.querySelector(target):target),o=ptListOf(el);
  if(o)o.scrollTop+=el.getBoundingClientRect().top-o.getBoundingClientRect().top-(/^pt-l-/.test(el.id)?8:(o.clientHeight-el.offsetHeight)/2);return r;})(uxJump);
/* a piece the editor does not show this nation (the Paper Crown out of season) has no tile: the link goes to its row */
unlockTarget=(f=>function(id){
  const t=f.apply(this,arguments),p=t&&t.sec==='r'&&PT_SHOP_BY[id];if(!p)return t;const k=ptRowOf(p);
  return Object.assign(t,{late:1,target:S.nation&&!ptOffered(S.nation,p)?'#pt-l-'+k:'#pt-'+k+'-'+p.slice(1),setup:()=>{PT.who='lead';PT.tab=ptTabOf(k);PT.fresh=1;}});})(unlockTarget);

/* ── the Office (1130): the coat in the colour chosen for it, which is that ink's clothes, and the hair in its own colour, worked
   out from the dark hair's drawing. What covers the hair is worn over it cropped, as on the portrait ── */
const PT_OFC_HAIR=['30241a','261c14','5d544c','7e7771','211912'];
ofcLook=(f=>function(n){
  const o=f.apply(this,arguments);let L={};try{L=(ptLead(n)||{}).look||{};}catch(e){}
  const t=L.t&&PT_INK2[L.t]&&PT_INK2[L.t][0];if(t&&OFC_INKS[t])o.ink=t;if(L.a>0&&PT_HAIRC[L.a]){o.a=L.a;o.hc='dark';}const c=ptCovers(L.w);if(c)o.h=c;return o;})(ofcLook);
ofcLeadBody=(f=>function(n){
  const r=f.apply(this,arguments),K=r.ok&&ofcLook(n);if(!K||!K.a)return r;const C=OFC_LD.core,rgb=h=>[1,3,5].map(j=>parseInt(h.slice(j,j+2),16)),m=rgb(PT_HAIRC[K.a][1]),hi=rgb(PT_HAIRC[K.a][2]);
  const mix=(a,b,t)=>'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join(''),to=[mix(m,m,0),mix(m,[0,0,0],.22),mix(m,hi,.5),mix(m,hi,.8),mix(m,[0,0,0],.45)],re=new RegExp('#('+PT_OFC_HAIR.join('|')+')\\b','gi'),own=s=>s.replace(re,(x,h)=>to[PT_OFC_HAIR.indexOf(h.toLowerCase())]);
  for(const s of [C.e&&C.e.dark&&C.e.dark[K.e],C.h&&C.h.dark&&C.h.dark[K.h]])if(s)r.body=r.body.replace(s,()=>own(s));return r;})(ofcLeadBody);

/* ── a postage stamp with the head of government's portrait: a postmark for letters, open to all ── */
UNLOCKS['lm-portrait']={k:'postmark',n:'The leader’s stamp',src:'ptstamp'};
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc?['lm-portrait']:[],how:id=>id==='lm-portrait'?'Open to everyone: it carries your portrait from Customise › Portraits.':null});
uxUnlockInfo=(f=>function(id){return id==='lm-portrait'?{label:'Open Portraits',view:'customise',setup:()=>{czSecSet('r');PT.who='lead';PT.fresh=1;}}:f.apply(this,arguments);})(uxUnlockInfo);
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-portrait')return f.apply(this,arguments);
  let p='';try{p=cvMed(ptLead(n,{cls:'pt-st'}));}catch(e){}
  return f.call(this,n,'lm-avion',t).replace('dm-pm lm-avion','dm-pm lm-portrait').replace(/<span class="dm-pm-lbl">[\s\S]*?<\/small><\/span>/,`<span class="dm-pm-st"><span class="dm-pm-in">${p}<small>${esc(String(n&&n.name||'').toUpperCase().slice(0,12))}</small></span></span>`);})(dmStampN);

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.pt2=()=>({PT2A,PT2_N,PT2_SHOP,PT2_KEYS,PT_ROWS,PT_EAR,PT_CHEST,PT_MED,PT_RING_N,PT_HAT_S,PT_SHOP,ptBust,ptBody,ptMedHTML,ptLead,ptMin,ptLookNorm,ptPrint,ptSnap,ptSnapNorm,ptFitNorm,ptMedalsHeld,ptTerm,pt2Mod,pt10Mod,dmStampN,PT_BUSTS,LZ});}catch(e){}
