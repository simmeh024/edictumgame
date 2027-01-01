/*@eager: the first page already writes its numbers, dates and units the way the player chose*/
/* ───────── numbers and units, the player's way (31 December 2026) ─────────
   Settings › Numbers and units (2026-12-31-numbers-page.js; docs/numbers-units.md). The choices are NUMP (0010). American
   is the standard, and with everything as it started none of this does any work.
   The game goes on writing one way: American numbers, "31 Dec 2026", kilometres and Celsius. That is what it stores, sends
   and compares, so a letter, a log or a map label never depends on who wrote it. Two things follow the choices:
   1. the style of a big number (words, short, in full, powers of ten) and its decimals, where the exact amount is known:
      numAs, which fmtPop, fmtBig, cpFmt and popAmt go through (0930);
   2. everything else, on the page itself: fmuText rewrites each text and label once it is drawn, after the French and the
      Spanish (0370), the same way they do. It keeps the text as the game wrote it (FMUS), so another choice starts from
      that again. The player's own words, edicts and stories, notes and coins are left as they are (FMU_NO).
   On a French page numbers reach this pass still written the American way (FR_RAW in 0370), so there is one kind to read. */
const FMU_SEP={us:[',','.'],eu:['.',','],sp:['\u202f',','],ch:['’','.']};
const FMU_EXP={million:6,billion:9,trillion:12,quadrillion:15};
/* the same words on a page in French or Spanish, where a billion is a million million */
const FMU_FR={million:6,milliard:9,billion:12,billiard:15},FMU_ES={'millón':6,'millones':6,'mil millones':9,'billón':12,'billones':12,'mil billones':15};
const FMU_LONG={million:'million',billion:'milliard',trillion:'billion',quadrillion:'billiard'};
const FMU_UNITS='mil millones|mil billones|mill[oó]n(?:es)?|bill[oó]n(?:es)?|quadrillions?|trillions?|milliards?|billiards?|billions?|millions?';
const FMU_NUM='\\d[\\d,]*(?:\\.\\d+)?',FMU_SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';
const fmuVal=s=>parseFloat(String(s).replace(/,/g,''));
const fmuSig=s=>String(s).replace(/[^\d]/g,'').replace(/^0+/,'').length||1;

/* is there anything to rewrite? FMUX.sep: the separators to end with */
function fmuRefresh(){
  const p=NUMP,l=uiLang(),own=l==='fr'?'sp':'us';FMUX.lang=l;FMUX.sep=p.sp||own;
  FMUX.on=FMUX.sep!==own||(l==='en'&&p.nm!=='us')||p.n!=='w'||(!!p.m&&p.m!=='w')||p.cu==='s'||p.d!=='gb'||p.c==='12'||p.w!=='d'||p.u==='mi'||p.t==='f'||p.r==='in';
  return FMUX.on;
}

/* ── 1. an exact amount in the style chosen: k 'p' people, 'm' money ── */
function numPow(v,dc){
  const a=Math.abs(v);if(!(a>=1e6))return numFull(v);
  const d=dc==null||dc==='a'?2:+dc;let e=Math.floor(Math.log10(a)+1e-12),s=(a/Math.pow(10,e)).toFixed(d);if(+s>=10){e++;s=(a/Math.pow(10,e)).toFixed(d);}
  if((dc==null||dc==='a')&&s.includes('.'))s=s.replace(/0+$/,'').replace(/\.$/,'');
  return (v<0?'−':'')+s+' × 10'+String(e).split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('');
}
function numWords(v,dc){
  const U=['million','billion','trillion','quadrillion'],a=Math.abs(v);let i=a>=1e15?3:a>=1e12?2:a>=1e9?1:0;
  if(i<3&&+(a/Math.pow(10,6+3*i)).toFixed(dc)>=1000)i++;
  return numFmt(v/Math.pow(10,6+3*i),'en-US',dc,dc)+' '+U[i];
}
function numStyle(k){return k==='m'&&NUMP.m?NUMP.m:NUMP.n;}
/* std: the game's own words for it. A space that does not break marks an amount already in its style, so the pass over
   the page only gives it its name and separators */
function numAs(v,k,std){
  const st=numStyle(k);if(!isFinite(v))return std();if(st==='f')return numFull(v);
  const r=st==='s'?numShort(v,NUMP.dc):st==='p'?numPow(v,NUMP.dc):NUMP.dc!=='a'&&Math.abs(v)>=1e6?numWords(v,+NUMP.dc):std();
  if(NUMP.tp==='1')fmuKeep(r,v);
  return FMUX.on?r.replace(/ (?=(?:m|b|tr|quadr)illion$)/,'\u00a0'):r;
}
/* the exact amount behind a rounded one, for the full number shown under the pointer (numbers-page). Two nations that
   both read 1.17 billion on one page make it unsure: the full number then says "about" */
var FMU_EX=new Map();
function fmuKeep(r,v){if(!FMU_EX)return;const t=Date.now(),o=FMU_EX.get(r);
  if(o){o.many=t-o.t<1500&&(o.many||Math.abs(v-o.v)>1e-4*Math.abs(v));o.v=v;o.t=t;return;}
  if(FMU_EX.size>3000)FMU_EX.clear();FMU_EX.set(r,{v,t,many:false});}

/* ── money: each currency's words and its symbol ── */
const FMU_CUR={m:new Map(),re:null,me:''};
function fmuCurAdd(n){
  const w=n&&n.currency;if(!w)return;let c=null;try{c=cuOf(n);}catch(e){}const o={sy:(c&&c.sy)||'',sp:c&&c.sp==='a'?'a':'b'};if(!o.sy)return;
  for(const x of new Set([w,plural(w),frCurFr(w),frCurFr(plural(w))])){const y=FMU_CUR.m.get(x);if(y&&y.sy===o.sy&&y.sp===o.sp)continue;if(!y)FMU_CUR.re=null;FMU_CUR.m.set(x,o);FMU_CACHE.clear();}
}
/* a nation's currency in the plural, as it is written after an amount */
function curPl(n){if(FMUX.on&&(NUMP.cu==='s'||NUMP.m))fmuCurAdd(n);return plural(n.currency);}
function fmuCurRe(){
  const n=S.nation;if(n&&FMU_CUR.me!==n.currency+'|'+(n.cur?JSON.stringify([n.cur.sy,n.cur.sp]):'')){FMU_CUR.me=n.currency+'|'+(n.cur?JSON.stringify([n.cur.sy,n.cur.sp]):'');fmuCurAdd(n);}
  return FMU_CUR.re||(FMU_CUR.re=fmuAmtRe([...FMU_CUR.m.keys()]));
}
/* an amount: a number, then its size (a word, a letter or a power of ten), then "de" in French and Spanish, then a currency */
function fmuAmtRe(words){
  const w=words.sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  return new RegExp('('+FMU_NUM+')(?:([ \\u00a0])('+FMU_UNITS+')(?![A-Za-zÀ-ÿ])|(M|B|T|bn)(?![\\wÀ-ÿ])|( × 10['+FMU_SUP+']+))?(?:([ \\u00a0]de |[ \\u00a0]d’)|([ \\u00a0]))?'+(w?'('+w+')?(?![\\wÀ-ÿ])':'()'),'g');
}
const FMU_AMT=fmuAmtRe([]);
const FMU_MONEY=/\b(?:output|income|spend|budget|GDP|PIB|production|revenu|dépens|ingreso|gasto)/i;

/* ── 2. a text of the page, rewritten. tr: it is already in French or Spanish ── */
const FMU_CACHE=new Map();
function fmuText(s,tr){
  if(!/\d/.test(s))return s;
  const k=(tr?'1':'0')+s,c=FMU_CACHE.get(k);if(c!==undefined)return c;
  let t=s;
  if(NUMP.d!=='gb'||FMUX.lang!=='en')t=fmuDates(t);
  if(NUMP.c==='12')t=t.replace(/\b([01]\d|2[0-3]):([0-5]\d)(?=(?:\s?[–-]\s?\d\d:\d\d)?\s(?:UTC|GMT)\b)/g,(m,h,i)=>`${+h%12||12}:${i} ${+h<12?'AM':'PM'}`);
  let when=false;
  if(NUMP.w!=='d'){const u=fmuPlainTime(t);when=u!==t;t=u;}
  t=fmuUnits(t);
  t=fmuAmounts(t,tr);
  t=fmuSeps(t);
  if(!when){if(FMU_CACHE.size>4000)FMU_CACHE.clear();FMU_CACHE.set(k,t);}
  return t;
}
/* American numbers in the separators chosen. Indian names group as they are said: 1,17,00,00,000 */
function fmuNum(s){
  const [g,d]=FMU_SEP[FMUX.sep]||FMU_SEP.us;
  if(FMUX.lang==='en'&&NUMP.nm==='in'&&FMUX.sep==='us'){const [i,f]=s.split('.'),p=i.replace(/,/g,'');
    return (i.includes(',')&&p.length>3?p.slice(0,-3).replace(/\B(?=(\d\d)+$)/g,',')+','+p.slice(-3):i)+(f?'.'+f:'');}
  return FMUX.sep==='us'?s:s.replace(/[.,]/g,c=>c===','?g:d);
}
function fmuSeps(t){
  if(FMUX.sep==='us'&&!(FMUX.lang==='en'&&NUMP.nm==='in'))return t;
  return t.replace(/\d+(?:[.,]\d+)*/g,(m,at)=>(/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(m)||/^\d+\.\d+$/.test(m))&&!(at&&/[A-Za-zÀ-ÿ._]/.test(t.charAt(at-1)))?fmuNum(m):m);
}

/* the name of a big number: e its power of ten, s the figure as written */
function fmuNamed(s,e,sp){
  const L=FMUX.lang,v=fmuVal(s);
  if(L==='fr')return s+sp+({6:'million',9:'milliard',12:'billion',15:'billiard'})[e]+(Math.abs(v)>=2?'s':'');
  if(L==='es')return s+sp+({6:v===1?'millón':'millones',9:'mil millones',12:v===1?'billón':'billones',15:'mil billones'})[e];
  const w={6:'million',9:'billion',12:'trillion',15:'quadrillion'}[e];
  if(NUMP.nm==='eu')return s+sp+FMU_LONG[w];
  if(NUMP.nm==='in')return fmuIndian(v*Math.pow(10,e),fmuSig(s),sp);
  return s+sp+w;
}
function fmuIndian(v,sig,sp,short){
  const a=Math.abs(v);if(a<1e5)return numFull(v);
  const [q,w,l]=a<1e7?[1e5,'lakh','L']:a<1e12?[1e7,'crore','Cr']:[1e12,'lakh crore','L Cr'],x=v/q,int=String(Math.floor(Math.abs(x))).length;
  return numFmt(x,'en-US',0,Math.max(0,Math.min(3,sig-int)))+(short?'\u00a0'+l:sp+w);
}
/* the letters of a short number (4.37M, 1.17B, 2.3T) as the page's language, or the names chosen, write them */
function fmuLetters(s,l){
  const L=FMUX.lang,e=l==='M'?6:l==='T'?12:9;
  if(L==='es')return e===9?numFmt(fmuVal(s)*1000,'en-US',0,0)+'\u00a0M':s+'\u00a0'+(e===6?'M':'B');
  if(L==='fr'||NUMP.nm==='eu')return s+'\u00a0'+({6:'M',9:'Md',12:'Bn'})[e];
  if(NUMP.nm==='in')return fmuIndian(fmuVal(s)*Math.pow(10,e),fmuSig(s),' ',true);
  return s+(l==='bn'?'B':l);
}
function fmuExp(w,tr){w=w.replace(/s$/,'');if(tr){const T=FMUX.lang==='es'?FMU_ES:FMU_FR;return T[w]||T[w+'s']||0;}return FMU_EXP[w]||0;}
function fmuAmounts(t,tr){
  const sy=NUMP.cu==='s',cur=sy||!!NUMP.m,re=cur?fmuCurRe():FMU_AMT,L=FMUX.lang;
  if(!cur&&L==='en'&&NUMP.nm==='us'&&NUMP.n==='w')return t;
  return t.replace(re,(m,s,sp,word,let1,pow,de,gap,cw,at)=>{
    if(!word&&!let1&&!pow&&!(cw&&sy))return m;
    const prev=at?t.charAt(at-1):'';if(prev&&/[\d.,A-Za-zÀ-ÿ]/.test(prev))return m;
    let x=s,full=false;
    if(word){
      const e=fmuExp(word,tr);if(!e)return m;const v=fmuVal(s)*Math.pow(10,e),st=sp==='\u00a0'&&L==='en'?'w':numStyle(cw||FMU_MONEY.test(t)?'m':'p');
      if(st==='f'){x=numFull(Math.round(v));full=true;}
      else if(st==='p'){x=numPow(v,fmuSig(s)>3?String(Math.min(3,fmuSig(s)-1)):'a');full=true;}
      else if(st==='s'){const q=numShort(v,'a'),z=/^(-?[\d,.]+)([MBT])$/.exec(q);x=z?fmuLetters(z[1],z[2]):q;}
      else x=fmuNamed(s,e,sp);
    }else if(let1)x=L==='en'&&NUMP.nm==='us'?s+let1:fmuLetters(s,let1);
    else if(pow)x=s+pow;
    if(cw&&sy){const c=FMU_CUR.m.get(cw);if(c)return c.sp==='a'?x+'\u00a0'+c.sy:c.sy+(/[A-Za-zÀ-ÿ]$/.test(c.sy)?'\u00a0':'')+x;}
    return x+(de?full?' ':de:gap||'')+(cw||'');
  });
}

/* ── dates: 31 Dec 2026 as Dec 31, 2026 or 2026-12-31. A day without its year keeps its order in the last ── */
const FMU_MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],FMU_MON_L={fr:['janv','févr','mars','avr','mai','juin','juil','août','sept','oct','nov','déc'],es:['ene','feb','mar','abr','may','jun','jul','ago','sept?','oct','nov','dic']};
const FMU_DATE=/\b((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:day|sday|nesday|rsday|urday)?,? )?(\d{1,2})(?:(\s?[–-]\s?| to )(\d{1,2}))? (Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b(?:,? (\d{4})\b)?/g;
let FMU_DATE_L=null;
function fmuDates(t){
  const p2=x=>String(x).padStart(2,'0'),iso=(y,m,a,b)=>`${y}-${p2(m)}-${p2(a)}`+(b?` – ${y}-${p2(m)}-${p2(b)}`:'');
  if(NUMP.d!=='gb'&&/[A-Z][a-z]{2}/.test(t))t=t.replace(FMU_DATE,(m,wd,a,sep,b,mon,y)=>{
    if(+a<1||+a>31||(b&&(+b>31||+b<=+a)))return m;const w=wd?wd.replace(/,? $/,''):'';
    if(NUMP.d==='us'&&FMUX.lang==='en')return (w?w+', ':'')+mon+' '+a+(b?sep+b:'')+(y?', '+y:'');
    return y&&NUMP.d==='iso'?(w?w+' ':'')+iso(y,FMU_MON.indexOf(mon.slice(0,3).toLowerCase())+1,a,b):m;});
  if(NUMP.d==='iso'&&FMU_MON_L[FMUX.lang]){const M=FMU_MON_L[FMUX.lang];
    if(!FMU_DATE_L)FMU_DATE_L=new RegExp('(\\d{1,2})(?:er)? (?:de )?('+M.join('|')+')[a-zûé]*\\.? (?:de )?(\\d{4})(?!\\d)','g');
    t=t.replace(FMU_DATE_L,(m,a,mon,y)=>+a>31?m:iso(y,M.findIndex(x=>x===mon||(x==='sept?'&&mon.startsWith('sep')))+1,a));}
  return t;
}

/* ── kilometres, land areas, temperatures and rain ── */
function fmuConv(s,f,word){
  const v=fmuVal(s)*f;if(word){if(v>=1)return numFmt(v,'en-US',0,v<100?fmuSig(s)>1||v<10?2:1:0)+' '+word;return numFull(Number((v*1e6).toPrecision(3)));}
  return numFmt(v,'en-US',0,v<10&&v>0?1:s.includes('.')&&v<100?1:0);
}
function fmuUnits(t){
  const L=FMUX.lang;
  if(NUMP.u==='mi'&&/\bkm/.test(t))t=t.replace(new RegExp('('+FMU_NUM+')(?:[ \\u00a0]('+FMU_UNITS+'))?[ \\u00a0]?km(²|/h)?(?![\\w²])','g'),(m,s,w,k)=>{
    const f=k==='²'?0.38610216:0.62137119,q=w&&/^mill(?:ion|[oó]n)/.test(w)?fmuConv(s,f,w):w?numFmt(fmuVal(s)*f,'en-US',0,2)+' '+w:fmuConv(s,f);
    return q+' '+(k==='²'?L==='en'?'sq mi':'mi²':k==='/h'?'mph':L==='es'?'millas':q==='1'?'mile':'miles');});
  if(NUMP.t==='f'&&t.includes('°C')){const F=x=>{const n=fmuVal(x.replace('−','-'))*1.8+32;return (n<0?'−':'')+numFmt(Math.abs(n),'en-US',x.includes('.')?1:0,x.includes('.')?1:0);};
    t=t.replace(/([−-]?\d+(?:\.\d+)?)(?:( ?– ?| to | à | a )([−-]?\d+(?:\.\d+)?))?([ \u00a0]?)°C/g,(m,a,sep,b,sp)=>F(a)+(b!==undefined?sep+F(b):'')+sp+'°F');}
  if(NUMP.r==='in'&&/\dmm|\d[ \u00a0]mm/.test(t))t=t.replace(new RegExp('(^|[^×\\d.,] |[(:·,] ?)('+FMU_NUM+')[ \\u00a0]?mm(?= (?:a year|of rain|par an|de pluie|al año|de lluvia))','g'),(m,b,s)=>b+numFmt(fmuVal(s)/25.4,'en-US',0,1)+' '+(L==='fr'?'pouces':L==='es'?'pulgadas':'inches'));
  return t;
}

/* ── how long still, or at what time ── */
const FMU_DUR='(?:\\d+ (?:days?|jours?|días?)(?: \\d+ (?:hours?|heures?|horas?|h))?|\\d+ (?:hours?|heures?|horas?|h)(?: \\d+ min)?|\\d+ min)(?![\\w-])';
const FMU_DUR1=new RegExp('^'+FMU_DUR+'$');
const FMU_WAITS=new RegExp('\\b([Rr]eady|[Dd]one|[Ff]inish(?:es|ed)|[Aa]gain|[Pp]ossible|[Aa]vailable|[Nn]ext(?: one)?|[Aa]rriv(?:es?|ing)|[Bb]ack|[Ss]tarts?|[Ee]nds?|[Cc]loses?|[Oo]pens?|[Ff]ree|[Gg]one|[Rr]eturns?|[Aa]shore|[Hh]ome|[Cc]hange|[Vv]anish(?:es)?|[Aa]ppears?|[Rr]ejoin|[Ss]ails?|[Ll]ands?|[Ee]xpires?|[Dd]ue|[Pp]rêts?|[Pp]rêtes?|[Pp]ossibles?|[Rr]etour|[Tt]ermine|[Oo]uvre|[Ff]erme|[Ll]ist[oa]s?|[Ll]legan?|[Tt]ermina|[Aa]bre|[Cc]ierra) (in|dans|en) ('+FMU_DUR+')','g');
const FMU_AT={in:'at',dans:'à',en:'a las'};
function fmuDurMs(s){let ms=0;for(const m of s.matchAll(/(\d+) ([a-zí]+)/g))ms+=m[1]*(/^[djdí]/.test(m[2])&&!/^h/.test(m[2])?864e5:/^h/.test(m[2])?36e5:6e4);return ms;}
/* a time of day, and the day when it is not today */
function fmuClock(at,now){
  const h=fmtTime(at),L=FMUX.lang;if(L==='en')return h+fmuDates(dayTail(at,now));
  const a=new Date(now),b=new Date(at);a.setHours(0,0,0,0);b.setHours(0,0,0,0);const d=Math.round((b-a)/864e5);
  return h+(d<=0?'':d===1?(L==='fr'?' demain':' mañana'):d<7?(L==='fr'?' ':' el ')+new Date(at).toLocaleDateString(uiLocale(),{weekday:'long'}):(L==='fr'?' le ':' el ')+new Date(at).toLocaleDateString(uiLocale(),{day:'numeric',month:'short',year:'numeric'}));
}
/* "ready in 3 h 20 min" with no clock of its own: durations are rounded up to the minute, so half a minute comes off */
function fmuPlainTime(t){const now=Date.now();
  return t.replace(FMU_WAITS,(m,v,pre,d)=>{const c=fmuClock(now+fmuDurMs(d)-3e4,now);return NUMP.w==='c'?`${v} ${FMU_AT[pre]} ${c}`:`${m} (${c})`;});}
/* a countdown the page keeps up to date: its element says when it ends (data-d or data-t) */
function fmuEnds(el){if(!el||!el.dataset||!el.dataset.live)return 0;const x=+(el.dataset.d||el.dataset.t||0);return x>1e12&&FMU_DUR1.test(String(fmuRaw(el.firstChild)||'').trim())?x:0;}
const FMU_LEAD=/(^|[\s\u00a0(])(in|dans|en)(\s*)$/;
const fmuRaw=x=>{if(!x||x.nodeType!==3)return '';const s=FMUS.get(x);return s&&s.out===x.nodeValue?s.raw:x.nodeValue;};

/* ── the page ── */
/* each text as the game (or the French) wrote it, and as it was rewritten */
const FMUS=new WeakMap();
const FMU_NO=FR_NO+',.fmu-no,code,pre,kbd,.issue-q,.issue-title,.issue-lede,.opt-b>p:not([class]),.edc-q,.ws-letter,.rgc-x,.al-msg-x,.al-pin-x,.dm-x,.dm-subject,.bub>p:not([class]),.cb-x,.cb-sig,.post-x,.fk-x,[class*="motto"],.cz-mf,.scr-pl,.rgn-pk-m,.hm-pv-mot,svg.cu-note,svg.cu-coin';
function fmuNode(x,again){
  const v=x.nodeValue;if(!v)return;const was=FMUS.get(x);if(was&&was.out===v&&!again)return;
  const raw=was&&was.out===v?was.raw:v,p=x.parentNode,timed=NUMP.w!=='d',lead=timed&&FMU_LEAD.test(raw);
  /* a countdown: the "in" before it is "at" before a time of day, and "in" again for its last minute */
  if(timed&&!again&&p&&p.nodeType===1&&p.dataset&&p.dataset.live&&p.firstChild===x){
    const b=p.previousSibling,led=!!(b&&b.nodeType===3&&FMU_LEAD.test(fmuRaw(b))),end=FMU_DUR1.test(raw.trim())?+(p.dataset.d||p.dataset.t||0):0;
    if(led)fmuNode(b,true);
    if(end>1e12){const c=fmuSeps(fmuClock(end,Date.now()));fmuPut(x,raw,NUMP.w==='c'&&led?c:`${raw.trim()} (${c})`,false);return;}
  }
  if(!lead&&!/\d/.test(raw)){if(was)FMUS.delete(x);return;}
  const tr=FMUX.lang!=='en'&&(FR_SET.get(x)===raw||!!(was&&was.tr));
  fmuPut(x,raw,fmuText(lead&&NUMP.w==='c'&&fmuEnds(x.nextSibling)?raw.replace(FMU_LEAD,(m,a,w,z)=>a+FMU_AT[w]+z):raw,tr),tr);
}
function fmuPut(x,raw,out,tr){
  const v=x.nodeValue;if(out===raw&&v===raw){FMUS.delete(x);return;}
  const p=x.parentNode;if(p&&p.closest&&p.closest(FMU_NO))return;
  if(p&&p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',raw.trim());
  FMUS.set(x,{raw,out,tr});if(out===v)return;if(FMUX.lang!=='en')FR_SET.set(x,out);x.nodeValue=out;
}
function fmuAttrs(el){
  for(const a of FR_ATTRS){const v=el.getAttribute(a);if(!v||!/\d/.test(v))continue;
    const w=FMUS.get(el),was=w&&w[a];if(was&&was.out===v)continue;const f=FR_SET.get(el),tr=!!(FMUX.lang!=='en'&&f&&f[a]===v),out=fmuText(v,tr);
    if(out===v||el.closest(FMU_NO))continue;(w||FMUS.set(el,{}).get(el))[a]={raw:v,out,tr};
    if(FMUX.lang!=='en')(f||FR_SET.set(el,{}).get(el))[a]=out;el.setAttribute(a,out);}
}
function fmuWalk(root){
  if(!root)return;if(root.nodeType===3){fmuNode(root);return;}
  if(root.nodeType!==1||root.closest(FMU_NO))return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),L=[];for(let n=w.nextNode();n;n=w.nextNode())L.push(n);
  for(const n of L)fmuNode(n);fmuAttrs(root);for(const el of root.querySelectorAll('[placeholder],[title],[aria-label]'))fmuAttrs(el);
}
function fmuWatch(){
  if(typeof MutationObserver==='undefined'||!document.body)return;
  if(!FMUX.on){if(FMUX.mo){FMUX.mo.disconnect();FMUX.mo=null;}return;}
  if(FMUX.mo)return;
  FMUX.mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')fmuNode(m.target);else if(m.type==='attributes')fmuAttrs(m.target);else for(const n of m.addedNodes)fmuWalk(n);}});
  FMUX.mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:FR_ATTRS});
}
/* French numbers back to the way this pass reads them, and the other way round when it stops */
const fmuFrIn=s=>s.replace(/\d{1,3}(?:\u202f\d{3})+(?:,\d+)?|\d+,\d+/g,m=>m.replace(/\u202f/g,'\u0001').replace(',','.').replace(/\u0001/g,','));
const fmuFrOut=s=>s.replace(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d+/g,m=>m.replace(/,/g,'\u202f').replace('.',','));
/* after a change of choice: every text back as the game wrote it, then rewritten the new way */
function fmuRedo(was){
  const flip=FMUX.lang==='fr'&&was!==FMUX.on?(FMUX.on?fmuFrIn:fmuFrOut):null,b=document.body;FMU_CACHE.clear();FMU_DATE_L=null;
  if(FMUX.mo){FMUX.mo.disconnect();FMUX.mo=null;}if(!b)return;
  const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);
  for(let n=w.nextNode();n;n=w.nextNode()){const s=FMUS.get(n),v=n.nodeValue,mine=s&&s.out===v,tr=mine?s.tr:FR_SET.get(n)===v;if(!mine&&!(tr&&flip))continue;
    let r=mine?s.raw:v;if(tr&&flip)r=flip(r);FMUS.delete(n);if(tr)FR_SET.set(n,r);if(r!==v)n.nodeValue=r;}
  for(const el of b.querySelectorAll('[placeholder],[title],[aria-label]')){const s=FMUS.get(el),f=FR_SET.get(el);
    for(const a of FR_ATTRS){const v=el.getAttribute(a);if(!v)continue;const o=s&&s[a],mine=o&&o.out===v,tr=mine?o.tr:!!(f&&f[a]===v);if(!mine&&!(tr&&flip))continue;
      let r=mine?o.raw:v;if(tr&&flip)r=flip(r);if(mine)delete s[a];if(tr)f[a]=r;if(r!==v)el.setAttribute(a,r);}}
  if(FMUX.on){fmuWalk(b);fmuWatch();}
}

/* ── a sentence in French or Spanish around an amount that is not in words: "4.37M people" is looked up as
   "701 million people", and the amount put back in its place ── */
frTr=(f=>function(k,dep){
  const r=f.apply(this,arguments);if(r||!FMUX.on||(NUMP.n==='w'&&!NUMP.m)||typeof k!=='string')return r;
  const got=[],q=k.replace(new RegExp('('+FMU_NUM+')(?:(M|B|T)(?![\\w])|( × 10['+FMU_SUP+']+))|\\d{1,3}(?:,\\d{3}){2,}','g'),m=>{got.push(m);return (700+got.length)+' million';});
  if(!got.length||got.length>9)return r;let t=f.call(this,q,dep);if(!t)return r;
  for(let i=0;i<got.length;i++){const x=new RegExp((701+i)+'[ \\u00a0](?:millions?|millones|millón)( de | d’)?');if(!x.test(t))return '';
    t=t.replace(x,(m,de)=>got[i]+(de?/[MBT]$/.test(got[i])?de:' ':''));}
  return t;
})(frTr);

/* ── the choices: changed, kept on this device and, when asked, with the nation (dmx.nu) for the other devices ── */
const fmuPack=o=>Object.keys(NUMP_OPT).filter(k=>o[k]!==NUMP_OPT[k][0]).map(k=>k+'='+o[k]).join(';')||'std';
const fmuUnpack=s=>numpClean(Object.fromEntries(String(s||'').split(';').map(x=>x.split('='))));
const fmuHere=()=>sgLS('statehood.fmtsync');
/* on, unless this device keeps its own; without a choice made here it follows a nation that keeps them */
const fmuSynced=n=>{const h=fmuHere();return h==='1'||(h!=='0'&&!!(n&&n.dmx&&n.dmx.nu));};
function fmuApply(o){
  const n=numpClean({...NUMP,...o});if(Object.keys(NUMP_OPT).every(k=>NUMP[k]===n[k]))return false;
  const was=FMUX.on;Object.assign(NUMP,n);sgLS('statehood.fmt',JSON.stringify(NUMP));fpFmtD=null;
  FR_RAW=fmuRefresh();FR_CACHE.clear();FMU_EX.clear();fmuRedo(was);return true;
}
function fmuSet(o){
  if(!fmuApply(o))return false;const n=S.nation;
  if(n&&!OBS&&!PV&&fmuSynced(n)){try{dmSet(x=>{x.nu=fmuPack(NUMP);},false);}catch(e){console.error(e);}}
  render();return true;
}
function sgFmtSet(k,v){fmuSet({[k]:v});}
/* another device changed them: they come in with the nation */
function fmuFollow(){const n=S.nation,s=n&&n.dmx&&n.dmx.nu;if(!s||OBS||PV||s===FMUX.seen)return;FMUX.seen=s;if(fmuSynced(n)&&s!==fmuPack(NUMP))fmuApply(fmuUnpack(s));}
shell=(f=>function(){try{fmuFollow();}catch(e){}return f.apply(this,arguments);})(shell);

FR_RAW=fmuRefresh();
if(FMUX.on){const go=()=>{fmuWalk(document.body);fmuWatch();};if(document.body)go();else document.addEventListener('DOMContentLoaded',go);}
