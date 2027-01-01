/*@eager: every passport and every stamp in it is read, checked and drawn with this*/
/* ───────── the passport a nation draws itself (31 December 2026; docs/customise.md, “The Passport Studio”) ─────────
   Until now a passport was picked from lists: a cover in one of three layouts, a stamp of a ready shape with a top and a
   bottom line. This part lets a nation lay its cover and its entry stamp out itself, print its pages with a pattern of its
   own, mix its own colours and keep versions. All of it is in the fields the design had (n.pp.c, g and s), beside the old
   ones, which stay what they were: a page from before draws the passport without them.
     c.L, s.L   the pieces of the cover and of the stamp, a line of text (pplRead, pplText): what each is, where, how large,
                how far turned, how far bent, its foil or ink, and its words
     c.cc, c.fc the cover's and the foil's own colour, g.tc the pages', s.kc the ink's; s.i2 the second ink, a ready one or a colour
     g.gp       the nation's own security print: petals, depth, lines, weight, where
     s.wr       how worn the stamp is: 0 crisp, nothing as before, 2 worn, 3 faded
     dv, dh     the versions kept by hand and the designs issued before, in the private half of the record (src/shim.js)
   A collector keeps a stamp as it was on the day: what is new about it goes with the entry, in one short text (e[12], ppMk).
   Other players' records are not to be trusted: every field is read through ppClean below, and ppDesign leaves out what its
   nation does not hold. */

/* ── the pieces ──
   n the nation's name, p its title (“The Kingdom of”), w the word (PASSPORT; on a stamp its bottom line), d the date, t words of
   the nation's own, e an emblem or device, c the chip mark, l a line, o a ring, b a box. b is the bend of words (above 0 they
   arch, below 0 they hang), the thickness of a line in tenths, or the height of a ring or box in % of its width; v the words, the
   emblem ('' the one the design has), the way the date is written, or the thickness of a ring or box in tenths. */
const PPL={c:{k:'npwteclob',max:12,w:300,h:420,K:6000,cap:{e:6,t:6},ts:[6,90],es:[14,300],ls:[8,300],th:14},s:{k:'nwdtelob',max:9,w:122,h:66,K:1500,cap:{e:3,t:3},ts:[3,22],es:[5,66],ls:[3,122],th:12}};
const PPL_ONE='npwdc',PPL_WORDS='npwtd';
/* one piece within its bounds, or nothing when it is none */
function pplFix(l,p){
  const P=PPL[p];if(!P||!l||!P.k.includes(l.k))return null;const k=l.k,w=PPL_WORDS.includes(k),R=(v,a,b,d)=>clamp(Number.isFinite(+v)?Math.round(+v*10)/10:d,a,b),[a,z]=w?P.ts:k==='e'||k==='c'?P.es:P.ls;
  const o={k,x:R(l.x,0,P.w,P.w/2),y:R(l.y,0,P.h,P.h/2),s:R(l.s,a,z,a),r:Math.round(R(l.r,-180,180,0)),b:0,f:'',v:''};
  o.b=Math.round(w?R(l.b,-100,100,0):k==='l'?R(l.b||10,2,120,10):k==='o'||k==='b'?R(l.b||100,8,400,100):0);
  o.f=p==='s'?(l.f==='2'?'2':''):l.f==='own'||ppU(l.f,'ppfoil')?l.f:'';
  if(k==='t'){o.v=czText(String(l.v||'').replace(/[|~<>]/g,''),24);if(!o.v)return null;}
  else if(k==='e')o.v=l.v&&(p==='s'?ppIcon(l.v):ppEmb(l.v))?l.v:'';else if(k==='d')o.v=/^[12]$/.test(l.v)?String(l.v):'';
  else if(k==='o'||k==='b')o.v=String(Math.round(R(l.v||P.th,2,120,P.th)));
  return o;
}
/* the pieces of a cover ('c') or a stamp ('s'), checked: at most a dozen or nine, the name, the title, the word, the date and
   the chip once */
function pplRead(v,p){
  const P=PPL[p],out=[],n={};if(typeof v!=='string'||!v||v.length>1500)return out;
  for(const t of v.split('|')){
    const m=/^([a-z])(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(-?\d{1,3}),(-?\d{1,3}),([\w-]{0,40}),(.{0,60})$/.exec(t);if(!m||out.length>=P.max)continue;
    const l=pplFix({k:m[1],x:m[2],y:m[3],s:m[4],r:m[5],b:m[6],f:m[7],v:m[8]},p);if(!l||(n[l.k]=(n[l.k]||0)+1)>(PPL_ONE.includes(l.k)?1:P.cap[l.k]||P.max))continue;out.push(l);
  }
  return out;
}
const pplText=L=>L.map(l=>`${l.k}${l.x},${l.y},${l.s},${l.r},${l.b},${l.f},${l.v}`).join('|');
/* which shapes of stamp can carry pieces: the ones drawn as a picture have their words in a place of their own */
const PPL_SET=/^ps-(longship|cassette|tollgate|windowseat|pumpkin|friedegg|umbrella|visa)$/;
const ppMakes=sh=>!PPL_SET.test(sh);

/* ── drawing them ── */
/* words, straight or on a ring; never wider than what they are on. o: C a cover, fo the typeface, id what its paths are named after */
function pplWords(t,l,i,o,p){
  const C=o.p==='c',P=PPL[o.p],ls=o.fo.ls?{n:C?.06:.085,p:.2,w:C?.33:.2,t:.1,d:0}[l.k]:0,n=Math.max(1,[...t].length),R=l.b?P.K/Math.abs(l.b):0,steep=Math.abs(Math.abs(l.r)-90)<45,room=R?R*4.9:(steep?P.h:P.w)-(C?16:5);
  const fs=Math.min(l.s,room/(n*((C?.74:.62)+ls))),z=C?o.fo.sz||1:1,at=`font-size="${PP_Q(fs*z)}" font-weight="700" letter-spacing="${PP_Q(fs*ls)}" text-anchor="middle" stroke="none"${C?` font-family="${o.fo.f}" fill="${p}"`:''}`;
  if(!R)return `<text ${at}>${esc(t)}</text>`;
  const up=l.b>0,cy=up?R:-R,A=(up?[-240,60]:[240,-60]).map(a=>a*Math.PI/180).map(a=>PP_Q(R*Math.cos(a))+','+PP_Q(cy+R*Math.sin(a))),id=`${o.id}w${i}`;
  return `<defs><path id="${id}" d="M${A[0]}A${PP_Q(R)},${PP_Q(R)} 0 1,${up?1:0} ${A[1]}" fill="none"/></defs><text ${at}><textPath href="#${id}" startOffset="50%">${esc(t)}</textPath></text>`;
}
/* one piece, drawn round the point it is placed on. o also has: n the nation, name, pre, word and emb what the design says, date(v)
   the day in one of three ways, ink(l) its paint, sil whether only its outline is wanted */
function pplBody(l,i,o){
  const p=o.ink(l),C=o.p==='c',k=l.k;
  if(PPL_WORDS.includes(k)){const t={n:o.name,p:o.pre,w:o.word,t:k==='t'?o.say(l.v):'',d:k==='d'?o.date(l.v):''}[k];return t?pplWords(t,l,i,o,p):'';}
  if(k==='e'){const v=l.v||o.emb;return C?ppEmblem(v,o.n,p,0,0,l.s,o.sil):/^(c|pk)-/.test(v)?`<g transform="translate(${PP_Q(-l.s/2)},${PP_Q(-l.s/2)}) scale(${(l.s/100).toFixed(3)})">${ppDevice(v,p)}</g>`:'';}
  if(k==='c')return `<g transform="scale(${(l.s/28).toFixed(3)})">${ppChip(p,0,0)}</g>`;
  if(k==='l')return `<rect x="${PP_Q(-l.s/2)}" y="${(-l.b/20).toFixed(2)}" width="${PP_Q(l.s)}" height="${(l.b/10).toFixed(2)}" fill="${p}" stroke="none"/>`;
  const w=l.s/2,h=w*l.b/100,at=`fill="none" stroke="${p}" stroke-width="${(+l.v/10).toFixed(2)}"`;
  return k==='o'?`<ellipse rx="${PP_Q(w)}" ry="${PP_Q(h)}" ${at}/>`:`<rect x="${PP_Q(-w)}" y="${PP_Q(-h)}" width="${PP_Q(2*w)}" height="${PP_Q(2*h)}" ${at}/>`;
}
const pplAt=l=>`translate(${l.x},${l.y})${l.r?` rotate(${l.r})`:''}`;
function pplDraw(L,o){return L.map((l,i)=>{const h=pplBody(l,i,o);return h?`<g transform="${pplAt(l)}"${o.p==='s'&&l.f==='2'?` fill="${o.ink(l)}" stroke="${o.ink(l)}"`:''}>${h}</g>`:'';}).join('');}
/* what the pieces of a cover are drawn with */
function pplCover(n,d,o){const fo=ppFont(d.fn,'pfn-cinzel'),say=t=>fo.uc?String(t).toUpperCase():ppTitle(t),[pre,nm]=ppNameLines(n);return Object.assign({p:'c',n,fo,say,pre:pre&&say(pre),name:say(nm),word:say(d.word||'PASSPORT'),emb:d.emb,date:()=>''},o);}
/* the day a stamp was given, in three ways */
function pplDate(t,v){if(!v)return ppStampDate(t);try{const d=new Date(t),q=x=>String(x).padStart(2,'0');return v==='1'?`${q(d.getDate())}.${q(d.getMonth()+1)}.${q(d.getFullYear()%100)}`:d.toLocaleDateString('en-GB',{month:'short',year:'numeric'}).toUpperCase();}catch(e){return '';}}
function pplStampO(s,t,id,fo,ink,two){const say=v=>fo.uc?String(v).toUpperCase():ppTitle(v);return {p:'s',fo,say,id,name:say(String(s.t1||s.nm||'').slice(0,24)),word:say(String(s.t2||'ADMITTED').slice(0,20)),emb:s.ic,date:v=>pplDate(t,v),ink:l=>l.f==='2'?two:ink};}
/* the words, devices and lines of a stamp laid out by its nation (ppStampBody draws the edge round them) */
function pplStamp(s,t,id,fo,ink,dark){return pplDraw(pplRead(s.L,'s'),pplStampO(s,t,id,fo,ink,s.i2?ppInkIs(s.i2,dark):ink));}

/* ── the ready layouts, as pieces: where a cover or a stamp of the nation's own begins ── */
function pplFrom(p,n,d){
  const L=[],add=(k,x,y,s,b,v,f)=>{const l=pplFix({k,x,y,s,r:0,b:b||0,f:f||'',v:v||''},p);if(l)L.push(l);};
  if(p==='c'){
    const [pre,nm]=ppNameLines(n),fN=Math.max(15,Math.min(34,250/(Math.max(4,nm.length)*.78))),fP=Math.max(8,Math.min(13,250/(Math.max(6,pre.length)*.7)));
    if(d.lay==='low'){add('e',150,150,118);if(pre)add('p',150,262,fP);add('n',150,298,fN);add('w',150,352,15);if(d.chip)add('c',150,382,28);}
    else if(d.lay==='framed'){add('o',150,212,196,110,'14');add('o',150,212,184,111,'6');add('n',150,124,Math.min(14,fN*.55),80);add('e',150,222,104);if(pre)add('p',150,68,fP);add('w',150,362,15);if(d.chip)add('c',150,392,28);}
    else{if(pre)add('p',150,64,fP);add('n',150,64+(pre?fN+8:fN*.6),fN);add('e',150,214,122);add('w',150,330,15);if(d.chip)add('c',150,368,28);}
    return L;
  }
  /* a stamp: words round a ring, or in lines beside the device, as ppStampBody sets them for its shape */
  const {arc,ar}=ppStampBody(Object.assign({},d,{ask:1}),0,'x'),nm=String(d.t1||d.nm||(n&&n.name)||''),ic=/^(c|pk)-/.test(d.ic||''),ov=d.sh==='ps-oval';
  if(arc){const k=ar/22;add('n',61,33-(ov?19:ar),Math.max(4.6,Math.min(7.4,(ov?118:62*k)/(nm.length*.62+1))),ov?15:1500/ar);if(ic)add('e',61,33-11*k,24*k);add('l',61,30,34,7);add('d',61,38,7.2);add('l',61,41,34,7);add('w',61,ov?57:38+ar,6,ov?-16:-1500/(ar+3));}
  else{const y=d.sh==='ps-diamond',x=61+(ic?8:0);if(ic)add('e',25,33,26);add('n',x,y?24:21,Math.max(5,Math.min(8.2,96/(nm.length*.64+1))));add('d',x,38,7.6);add('w',61,y?49:52,6);}
  return L;
}

/* ── colours of the nation's own ──
   Mixed with the achievement for 100 entry stamps (pass-100). What is printed stays readable whatever is picked: paper is made
   lighter until its text shows, an ink darker or lighter until it shows on the page it is stamped on. */
UNLOCKS['pp-mix']={k:'ppmix',n:'Colours of your own',src:'ach'};
achUnlockWords=(f=>u=>u==='pp-mix'?'colours of your own for the passport':f(u))(achUnlockWords);
/* its picture where an unlock is shown: four swatches */
const PPL_SW=c=>`<svg viewBox="0 0 40 40" class="${c}" aria-hidden="true">${[[13,13,'#b0262b'],[27,13,'#d9a520'],[13,27,'#1f6b45'],[27,27,'#2a4fa3']].map(([x,y,h])=>`<circle cx="${x}" cy="${y}" r="6" fill="${h}" stroke="currentColor" stroke-opacity=".35"/>`).join('')}</svg>`;
czArt=(f=>function(id){return id==='pp-mix'?PPL_SW('cz-ppmix'):f.apply(this,arguments);})(czArt);tutArt=(f=>function(id){return id==='pp-mix'?PPL_SW('tut-unl-sw'):f.apply(this,arguments);})(tutArt);
const PPM=new Map(),ppRgb=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():'';
const ppMemo=(k,f)=>{let v=PPM.get(k);if(v===undefined){if(PPM.size>400)PPM.clear();v=f();PPM.set(k,v);}return v;};
/* the colour nearest to h that stands out from ground by at least r : 1, going towards to */
function ppClear(h,ground,r,to){let c=h;for(let t=.06;t<1.05&&cuContrast(c,ground)<r;t+=.06)c=ppMix(h,to,Math.min(1,t));return c;}
/* the pages in a colour of their own: [paper, what is printed on it]. Always light enough for the text, so never a night page */
function ppTintOf(h){return ppMemo('t'+h,()=>{const bg=ppClear(h,'#4d4a40',4.8,'#ffffff'),v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),a=(v[0]+v[1]+v[2])/3,q=v.map(x=>clamp(Math.round(120+(x-a)*1.5),20,205)),ink='#'+q.map(x=>x.toString(16).padStart(2,'0')).join('');return [bg,ppMix(ink,bg,.38)];});}
/* an ink, ready or mixed, as it shows on a light page or on a dark one */
function ppInkIs(v,dark){const h=ppRgb(v);if(!h)return dark&&v==='pi-black'?'#e6e6e6':PP_INK[v]||PP_INK['pi-violet'];return ppMemo((dark?'d':'l')+h,()=>dark?ppClear(h,'#1d2433',3.4,'#ffffff'):ppClear(h,'#f6f0df',3,'#000000'));}
const ppCol=c=>ppRgb(c&&c.cc)||(UNLOCKS[c&&c.col]||{}).v||'#6b1d2a';
/* the middle tone of a foil, for how well it shows on a cover: '' for the blind press, which is light and shadow only */
function ppFoilTone(f){if(f==='pf-blind')return '';return ppMemo('f'+f,()=>{const C=[...ppFoil(f,'x')[0].matchAll(/stop-color="(#[0-9a-f]{6})"/g)].map(m=>m[1]);return C.slice(1).reduce((a,c,i)=>ppMix(a,c,1/(i+2)),C[0]||'#c99a2e');});}

/* ── a security print of the nation's own (g.gp): petals, depth, lines, weight and where ── */
const PPG_IS=[7,.6,3,.6,0],PPG_IN=[[3,18],[.1,1],[1,8],[.2,1.6],[0,2]];
function ppGp(v){if(typeof v!=='string'||!/^[\d.,]{9,30}$/.test(v))return null;const a=v.split(',').map(Number);if(a.length!==5||a.some(x=>!Number.isFinite(x)))return null;return a.map((x,i)=>clamp(i===1||i===3?Math.round(x*100)/100:Math.round(x),PPG_IN[i][0],PPG_IN[i][1]));}
function ppOwnPrint(v,ink){
  const g=ppGp(v);if(!g)return '';const [pt,dp,ln,wt,at]=g,id='ppo'+(++ppSeq);
  /* one rosette of radius 100, its lines drawn once and used wherever it is printed */
  const d=ppMemo('g'+g.slice(0,3),()=>{let o='';for(let j=0;j<ln;j++){const R=100*(1-j*.09),k=R/(1+dp),a0=j*2*Math.PI/pt/ln,N=Math.min(520,pt*32);for(let i=0;i<=N;i++){const t=i/N*2*Math.PI,q=(pt-1)*t-a0*(pt-1);o+=(i?'L':'M')+PP_Q(k*Math.cos(t+a0)+k*dp*Math.cos(q))+','+PP_Q(k*Math.sin(t+a0)-k*dp*Math.sin(q));}}return o;});
  const S=[];if(at===2)for(let y=0;y<7;y++)for(let x=0;x<5;x++)S.push([x*75,y*70,52]);else{S.push([150,210,at===1?112:198]);if(at===1)for(const [x,y] of [[0,0],[300,0],[0,420],[300,420]])S.push([x,y,118]);}
  return `<defs><path id="${id}" d="${d}" vector-effect="non-scaling-stroke"/></defs><g fill="none" stroke="${ink}">${S.map(([x,y,r])=>`<use href="#${id}" transform="translate(${x},${y}) scale(${r/100})" stroke-width="${(wt*100/r).toFixed(2)}"/>`).join('')}</g>`.replace(' vector-effect="non-scaling-stroke"','');
}

/* ── what goes with a stamp into the passport of who collects it ── */
/* its own ink, its second ink, its wear and its pieces in one text, '' when it has none */
function ppMk(s){const a=[ppRgb(s.kc),ppRgb(s.i2)||(ppU(s.i2,'ppink')?s.i2:''),/^[023]$/.test(s.wr)?String(s.wr):'',s.L&&ppMakes(s.sh)?pplText(pplRead(s.L,'s')):''];return a.some(Boolean)?a.join('~'):'';}
function ppMkOf(v,sh){if(typeof v!=='string'||v.length>1600)return null;const [kc,i2,wr,L]=v.split('~');return {kc:kc||'',i2:i2||'',wr:wr||'',L:L||'',sh};}
/* a stamp as it goes into a passport: [name, region, time, shape, border, ink, icon, top line, bottom line, typeface(, seals, diary, what is new about it)] */
function ppEntry(nm,reg,t,s){const e=[nm,reg,t,s.sh,s.bd,s.ink,s.ic,s.t1,s.t2,s.fn],m=ppMk(s);if(m)e.push(0,0,m);return e;}
ppSnap=(f=>function(e){const s=f.apply(this,arguments),m=e&&e[12]&&ppMkOf(e[12],e[3]);if(m)Object.assign(s,{kc:m.kc,i2:m.i2,wr:m.wr,L:m.L});return s;})(ppSnap);

/* ── reading and checking ── */
const PPV_MAX=6,PPH_MAX=6;
ppClean=(f=>function(d){
  const o=f.apply(this,arguments);if(!o)return o;const put=(q,k,v)=>{if(q&&v)q[k]=v;};
  if(o.c){put(o.c,'cc',ppRgb(d.c.cc));put(o.c,'fc',ppRgb(d.c.fc));put(o.c,'L',pplText(pplRead(d.c.L,'c')));}
  if(o.g){put(o.g,'tc',ppRgb(d.g.tc));const g=ppGp(d.g.gp);put(o.g,'gp',g&&g.join());}
  if(o.s){const s=d.s;put(o.s,'kc',ppRgb(s.kc));put(o.s,'i2',ppRgb(s.i2)||(ppU(s.i2,'ppink')?s.i2:''));put(o.s,'wr',/^[023]$/.test(s.wr)?String(s.wr):'');put(o.s,'L',pplText(pplRead(s.L,'s')));}
  if(o.v)for(const id of Object.keys(o.v)){const e=d.v[id],m=Array.isArray(e)&&e[12]&&ppMkOf(e[12],o.v[id][3]),t=m&&ppMk(m);if(t){const q=o.v[id];while(q.length<12)q.push(0);q[12]=t;}}
  /* the versions kept and the designs issued before, each read as a design */
  const vs=(a,max,nm)=>Array.isArray(a)?a.filter(x=>x&&typeof x==='object'&&x.c&&x.g&&x.s).slice(-max).map(x=>{const q=ppClean({c:x.c,g:x.g,s:x.s,hs:x.hs});return Object.assign(nm?{nm:czText(String(x.nm||''),30).replace(/[<>]/g,'')||'Version'}:{},{t:Math.max(0,+x.t||0),c:q.c,g:q.g,s:q.s},q.hs?{hs:q.hs}:{});}):[];
  const V=vs(d.dv,PPV_MAX,1),H=vs(d.dh,PPH_MAX);if(V.length)o.dv=V;if(H.length)o.dh=H;
  return o;})(ppClean);
ppDefault=(f=>function(){const d=f.apply(this,arguments);Object.assign(d.c,{cc:'',fc:'',L:''});Object.assign(d.g,{tc:'',gp:''});Object.assign(d.s,{kc:'',i2:'',wr:'',L:''});return d;})(ppDefault);
/* a design with what is new about it, as far as its nation holds it: a piece's foil or emblem it does not hold gives way to the cover's */
ppDesign=(f=>function(n){
  const v=f.apply(this,arguments);if(v.c.cc!==undefined)return v;
  const raw=(n&&n.pp)||{},c=raw.c||{},g=raw.g||{},s=raw.s||{},H=id=>czHolds(n,id,n&&n.cz),M=!!(c.cc||c.fc||g.tc||s.kc||s.i2)&&H('pp-mix');
  const L=(t,p)=>t?pplText(pplRead(t,p).map(l=>{if(l.k==='e'&&l.v&&!H(l.v))l.v='';if(p==='c'&&(l.f==='own'?!M||!ppRgb(c.fc):l.f&&!H(l.f)))l.f='';return l;})):'';
  Object.assign(v.c,{cc:M?ppRgb(c.cc):'',fc:M?ppRgb(c.fc):'',L:L(c.L,'c')});
  const gp=ppGp(g.gp);Object.assign(v.g,{tc:M?ppRgb(g.tc):'',gp:gp?gp.join():''});if(v.g.tc&&v.g.tint==='pt-night')v.g.tint='pt-cream';
  Object.assign(v.s,{kc:M?ppRgb(s.kc):'',i2:ppRgb(s.i2)?(M?ppRgb(s.i2):''):s.i2&&ppU(s.i2,'ppink')&&H(s.i2)?s.i2:'',wr:/^[023]$/.test(s.wr)?String(s.wr):'',L:L(s.L,'s')});
  return v;})(ppDesign);
/* keep this design among the versions (nm), or fn the list */
function ppVersions(fn){const n=S.nation;if(!n)return;const m=clone(n);m.pp=ppClean(m.pp)||ppClean({});m.pp.dv=fn(m.pp.dv||[]).slice(-PPV_MAX);if(!m.pp.dv.length)delete m.pp.dv;commit(m);}
