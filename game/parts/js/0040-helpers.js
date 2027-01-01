/* An issue's number is its place in ISSUES, and records keep the numbers of the issues they have seen (n.iseen), so
   every new issue goes after the last ISSUES.push in this file, never into this list or an earlier section's
   (test/edict-order.test.mjs; issRenumber puts right the one time it went wrong). */
ISSUES.forEach((x,i)=>{x.no=i+1;});
const ISSUE_BY_ID = Object.fromEntries(ISSUES.map(x=>[x.id,x]));

/* Computer-run neighbours. s follows STAT_KEYS order. */
const NPCS_MER = [
 {id:'npc-vellmark',name:'Vellmark',pretitle:'Grand Duchy',motto:'Order Above All',capital:'Kasselburg',leader:'Grand Duke',currency:'mark',animal:'boar',demonym:'Vellmarker',flag:{p:'tri-h',c:['#1A1A1A','#8E1B2F','#1A1A1A'],e:'star',ec:'#F2C230'},pop:412.4,
  s:[22,70,30,62,30,55,58,70,25,30,50,70,35,92,55,25,40,25,60,10],pol:['conscription','surveillance','borderWall','deathPenalty'],
  fx:['tanks are parked along the border for decorative purposes','citizens salute a portrait of the Grand Duke before every meal','the national anthem lasts forty minutes']},
 {id:'npc-oskaloo',name:'Oskaloo',pretitle:'Free Land',motto:'Do What Thou Wilt, Mostly',capital:'Whimsy Flats',leader:'Nobody in Particular',currency:'bean',animal:'axolotl',demonym:'Oskaloon',flag:{p:'diag',c:['#E5722A','#5A2D82','#FFFFFF'],e:'sun',ec:'#F2C230'},pop:38.2,
  s:[90,82,88,55,25,45,50,30,70,50,15,10,70,15,30,3,70,60,50,92],pol:['drugs','nudity','gambling','openBorders'],
  fx:['traffic lights are treated as suggestions','the post office is run by volunteers on roller skates','the national holiday is chosen by coin toss each morning']},
 {id:'npc-brennoch',name:'Saint Brennoch',pretitle:'Holy Empire',motto:'Kneel, and Be Blessed',capital:'Cathedral Hill',leader:'Most Holy Emperor',currency:'tithe',animal:'white dove',demonym:'Brennochian',flag:{p:'cross',c:['#152450','#F2C230','#FFFFFF'],e:'none',ec:'#F2C230'},pop:156.9,
  s:[30,48,72,45,50,55,50,65,30,55,96,88,55,50,40,35,60,55,30,20],pol:['stateReligion','monarchy','deathPenalty','gunControl'],
  fx:['church bells ring every quarter hour, all night','swearing in public carries a fine payable in candles','elections are held only on feast days']},
 {id:'npc-karvesk',name:'Karvesk',pretitle:'People’s Republic',motto:'The Plan Is the Plan',capital:'Steelgrad',leader:'Chairman',currency:'ruble',animal:'bear',demonym:'Karveskan',flag:{p:'canton',c:['#C8102E','#C8102E','#C8102E'],e:'star',ec:'#F2C230'},pop:890.5,
  s:[20,12,50,30,85,60,70,72,20,25,5,50,30,78,65,78,45,10,65,25],pol:['conscription','censorship','universalHealth','freeUniversity','surveillance'],
  fx:['the tractor production quota has been exceeded for 61 consecutive years','every apartment comes with the same armchair','bread queues are scheduled by the Ministry of Bread']},
 {id:'npc-lucanto',name:'Lucanto',pretitle:'Most Serene Republic',motto:'Balance in All Things',capital:'Porta Lume',leader:'Doge',currency:'lira',animal:'heron',demonym:'Lucantine',flag:{p:'cross',c:['#57A6DE','#FFFFFF','#57A6DE'],e:'none',ec:'#F2C230'},pop:64.1,
  s:[78,52,58,78,80,88,90,85,12,85,25,25,88,30,8,55,82,70,80,30],pol:['universalHealth','freeUniversity','freeTransit','emissions','dataPrivacy','fourDay'],
  fx:['public libraries stay open until midnight','the canals are clean enough to drink','ministers cycle to work and are often late']},
 {id:'npc-tarrow',name:'New Tarrow',pretitle:'Commonwealth',motto:'Time Is Money',capital:'Exchange City',leader:'Chief Executive',currency:'dollar',animal:'bull',demonym:'Tarrowan',flag:{p:'bi-h',c:['#1E7B3C','#F2C230','#FFFFFF'],e:'disc',ec:'#FFFFFF'},pop:298.7,
  s:[55,90,80,92,12,65,70,60,40,30,40,45,55,55,35,12,55,65,85,20],pol:['gambling','lobbying','space'],
  fx:['parliament is sponsored by a soft drinks company','children receive a share portfolio at birth','the national park has a toll booth']},
 {id:'npc-marrowmere',name:'Marrowmere',pretitle:'Kingdom',motto:'Father Knows Best',capital:'Old Marrow',leader:'King',currency:'shilling',animal:'badger',demonym:'Marrowmerian',flag:{p:'border',c:['#5A2D82','#F2C230','#FFFFFF'],e:'diamond',ec:'#F2C230'},pop:21.3,
  s:[50,50,22,50,55,60,55,75,25,60,60,65,60,45,45,40,65,70,40,35],pol:['monarchy','gunControl','smokingBan'],
  fx:['the King personally approves every new road sign','afternoon tea is a constitutional right','the royal corgis outrank junior ministers']},
 {id:'npc-ilsund',name:'Ilsund Isles',pretitle:'Federation',motto:'Together Against the Tide',capital:'Havnby',leader:'Council Speaker',currency:'krona',animal:'puffin',demonym:'Ilsunder',flag:{p:'chevron',c:['#57A6DE','#FFFFFF','#0F6E67'],e:'crescent',ec:'#FFFFFF'},pop:9.4,
  s:[82,20,80,35,88,70,72,60,25,90,30,20,75,10,15,62,75,50,55,55],pol:['universalHealth','freeTransit','wildlife','emissions','nudity'],
  fx:['every fishing boat is owned by a cooperative','island councils meet in saunas','the navy is a single rowing boat']}
];
const NPCS = REG_MER?NPCS_MER:REG.npcs;
/* computer-run nations have half the population of their founding papers, leaving the stage to players */
const NPC_POP=0.5;
const NPC_NATIONS = NPCS.map(d=>{
  const s = Object.fromEntries(STAT_KEYS.map((k,i)=>[k,d.s[i]]));
  return {id:d.id,npc:true,name:d.name,pretitle:d.pretitle,motto:d.motto,capital:d.capital,leader:d.leader,currency:d.currency,animal:d.animal,demonym:d.demonym,flag:d.flag,
    s,budget:npcBudget(s),policies:Object.fromEntries(d.pol.map(p=>[p,true])),pop:d.pop*NPC_POP,popAt:0,founded:0,
    answered:d.fx.map(fx=>({id:'npc',o:0,t:0,fx})),inbox:[],log:[],...(Number.isInteger(d.land)&&d.land>0?{land:d.land}:{})};
});
function npcBudget(s){
  return {admin:4+s.corrupt/12,defence:2+s.mil/6,edu:2+s.edu/8,env:1+s.env/10,health:2+s.health/8,commerce:2+s.econ/12,aid:1+(100-s.mil)/30,law:2+s.safety/12,transport:2+s.env/20+s.equal/20,equality:1+s.equal/10,spirit:0.5+s.relig/10,welfare:1+s.equal/10+s.tax/20};
}

/* ───────── helpers ───────── */
/* asked thousands of times for every page drawn: most text has nothing to escape, and goes back as it is (28 Nov 2026).
   One line, whole in itself: tests take it from here as it is */
const esc = v => {const s=String(v==null?'':v);return /[&<>"']/.test(s)?s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])):s;};
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const clone = o => JSON.parse(JSON.stringify(o));
const cap1 = s => s ? s.charAt(0).toUpperCase()+s.slice(1) : s;
const pad = n => String(n).padStart(3,'0');
const sleep = ms => new Promise(r=>setTimeout(r,ms));
function hash(str){let h=2166136261>>>0;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function plural(w){w=String(w||'').trim();if(!w)return w;if(/s$/i.test(w))return w;if(/[^aeiou]y$/i.test(w))return w.slice(0,-1)+'ies';if(/(x|ch|sh)$/i.test(w))return w+'es';return w+'s';}
function demonymOf(name){
  let n=String(name||'').trim().replace(/\s+/g,' ').replace(/^the /i,'');if(!n)return '';
  n=n.replace(/^(united|federated|free|greater|grand|holy|great) /i,'')||n;
  if(/\b(isles|islands)$/i.test(n)){const p=n.replace(/ ?\b(isles|islands)$/i,'');return p?p+' Islander':'Islander';}
  if(/(island|lands?)$/i.test(n))return n.replace(/s$/i,'')+'er';
  if(/(burg|berg|heim|mark)$/i.test(n))return n+'er';
  if(/stan$/i.test(n))return n+'i';
  if(/(ian|ese|ish)$/i.test(n))return n;
  if(/ium$/i.test(n))return n.slice(0,-3)+'ian';
  if(/a$/i.test(n))return n+'n';
  if(/an$/i.test(n))return n+'ese';
  if(/[^aeiou](is|us|os)$/i.test(n))return n.slice(0,-2)+'ian';
  if(/es$/i.test(n))return n.slice(0,-2)+'ian';
  if(/[^aeiou]s$/i.test(n))return demonymOf(n.slice(0,-1));
  if(/[^aeiou]y$/i.test(n))return n.slice(0,-1)+'ian';
  if(/[eo]$/i.test(n))return n.slice(0,-1)+(/o$/i.test(n)?'an':'ian');
  if(/[iuy]$/i.test(n))return n+'an';
  return n+'ian';
}
function list(a){a=a.filter(Boolean);if(a.length<2)return a[0]||'';if(a.length===2)return a[0]+' and '+a[1];return a.slice(0,-1).join(', ')+', and '+a[a.length-1];}
function safeColor(c,d){return typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c)?c.toUpperCase():d;}
function fullName(n){return 'The '+n.pretitle+' of '+n.name;}
function theName(n){return 'the '+n.pretitle+' of '+n.name;}
/* the colours an edict can ask for (docs/edict-colours.md): what each is called in a law, and its code. The first twelve are
   the swatches of every question; a colour of a player's own is called after the nearest of all. They stand here, before
   fill, since a computer nation's laws are filled while the game sets itself up */
const EDC_PAL={red:['post-box red','#C8352B'],pink:['flamingo pink','#F48FB1'],orange:['marmalade orange','#EA8420'],yellow:['custard yellow','#F5D25A'],grass:['grass green','#4C9F38'],bottle:['bottle green','#1D5A3C'],
  sky:['sky blue','#79BEEB'],navy:['navy blue','#1C2D55'],purple:['royal purple','#6B3FA0'],brown:['chocolate brown','#5C3822'],stone:['stone grey','#9B9B94'],snow:['snow white','#FBFBF7'],
  brick:['brick red','#A5493B'],cherry:['cherry red','#98182F'],hot:['hot pink','#E5348B'],rose:['rose pink','#F6C6D0'],salmon:['salmon pink','#F2937B'],apricot:['apricot','#F7BE8A'],rust:['rust','#A94E1E'],mustard:['mustard','#C79A1B'],
  gold:['gold','#D9A92B'],lemon:['lemon yellow','#F8EE5A'],vanilla:['vanilla','#F7EDC9'],lime:['lime green','#A6D231'],mint:['mint green','#A9E0C2'],moss:['moss green','#6F7B3A'],emerald:['emerald green','#15865A'],aqua:['aqua blue','#2FE0E8'],raspberry:['raspberry red','#B8325C'],magenta:['magenta','#C43CC4'],violet:['violet','#A55FEA'],
  sea:['sea green','#2F9D80'],teal:['teal','#1B7F86'],
  turquoise:['turquoise','#37C6C3'],duck:['duck-egg blue','#C3E0DC'],royal:['royal blue','#2B52B5'],corn:['cornflower blue','#6C8FE0'],lavender:['lavender','#BBA6E4'],lilac:['lilac','#D9B8DE'],plum:['plum','#6F2C5C'],aubergine:['aubergine','#43203F'],
  biscuit:['biscuit beige','#DAC4A1'],caramel:['caramel','#B98045'],slate:['slate grey','#5A6872'],silver:['silver grey','#C4C8CA'],coal:['charcoal grey','#35393D'],black:['jet black','#141416']};
/* a colour as the eye measures it (OKLab), so that the nearest name is the one a person would give */
function edcLab(h){
  const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}),
    l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
function edcName(h){
  h=safeColor(h,'');if(!h)return '';let best='',d=9;const a=edcLab(h);
  for(const [w,c] of Object.values(EDC_PAL)){if(c===h)return w;const b=edcLab(c),q=Math.hypot((a[0]-b[0])*.8,a[1]-b[1],a[2]-b[2]);if(q<d){d=q;best=w;}}
  return best;
}
/* {HUE} and {HUE2} in an outcome: the colours the player decided (x.hu, answer); of a computer nation, two of its own */
function edcWord(x,n,i){
  const h=x&&Array.isArray(x.hu)?safeColor(x.hu[i],''):'';if(h)return edcName(h);
  return Object.values(EDC_PAL)[(hash(String(n&&n.name))+i*5)%12][0];
}
function fill(t,n,x){
  const map={N:n.name,D:n.demonym,C:n.currency,Cs:plural(n.currency),L:n.leader,CAP:n.capital,A:n.animal,As:plural(n.animal),SPORT:n.sport||'football',DISH:n.dish||'fish stew',LANG:n.lang||n.demonym};
  const cab=n.npc?null:cabOf(n);
  const val=k=>{
    if(k==='HUE'||k==='HUE2')return edcWord(x,n,k==='HUE'?0:1);if(k==='LAND')return landOf(n);if(k==='SITE')return x&&x.si!=null&&SITES[x.si]?siteName(x.si):'the site';if(k.startsWith('NB'))return nbFill(k,x);
    if(k in map)return map[k];
    if(!cab)return 'the minister';
    if(PF[k.toLowerCase()])return cab[k.toLowerCase()].nm;
    const [tk,tr]=k.split(':'),pf=traitHolder(n,tr);
    return pf?(tk==='T'?PF[pf][2]+' '+cab[pf].nm:cab[pf].nm):(tk==='T'?'a senior minister':'the minister');
  };
  /* “a {D}” becomes “an Estmoorian” when the filled word starts with a vowel sound */
  return String(t).replace(/\{N\}’s/g,()=>poss(n.name)).replace(/\b([Aa]n?) (?=\{(HUE2?|NBCAP|NBD|NBL|NB|LAND|SITE|N|D|Cs|C|L|CAP|As|A|SPORT|DISH|LANG|FIN|DEF|FOR|INT|WRK|HEA|CUL|TN?:\w+)\})/g,(m,a,k)=>{const v=/^([aio]|e(?!u|w)|u(?!n[aeiou]|ni|s[aeiou]|r[aeiou]|k|t))/i.test(val(k));return (v?a.charAt(0)+'n':a.charAt(0))+' ';})
    .replace(/\{(HUE2?|NBCAP|NBD|NBL|NB|LAND|SITE|N|D|Cs|C|L|CAP|As|A|SPORT|DISH|LANG|FIN|DEF|FOR|INT|WRK|HEA|CUL|TN?:\w+)\}/g,(m,k)=>val(k)).replace(/(?:[Tt]he )?Meridian Reach/g,regText).replace(/\b([Tt])he (whole |entire )?Reach\b/g,b1Reach);
}
function fmtPop(p){if(p>=999500)return numFmt(p/1e6,'en-US',2,2)+' trillion';if(p>=999.5){const b=p/1000;return (b<9.995?b.toFixed(2):b<99.95?b.toFixed(1):Math.round(b))+' billion';}return (p<9.995?p.toFixed(2):p<99.95?p.toFixed(1):Math.round(p))+' million';}
/* a population to reach and the one now, side by side: written alike ("at 1.17 billion people · 1.17 billion now", for
   1,175 and 1,170 million; VIT-52A0C) they get as many more decimals as it takes to tell them apart */
function fmtPopTwo(to,now){
  const a=fmtPop(to),b=fmtPop(now);if(a!==b||!(to>now)||!(now>0))return [a,b];
  /* (powers of ten and numbers in full: numAs has its own way with those) */
  const s=NUMP.n==='s',[u,w]=now>=999500?[1e6,s?'T':' trillion']:now>=999.5?[1e3,s?'B':' billion']:[1,s?'M':' million'];
  for(let d=3;d<7;d++){const p=NUMP.n==='p',x=p?numPow(to*1e6,d):numFmt(to/u,'en-US',d,d)+w,y=p?numPow(now*1e6,d):numFmt(now/u,'en-US',d,d)+w;if(x!==y)return [x,y];}
  return [a,b];
}
function fmtBig(x){if(x>=999.95e12)return numFmt(x/1e15,'en-US',2,2)+' quadrillion';if(x>=999.95e9)return numFmt(x/1e12,'en-US',2,2)+' trillion';if(x>=999.95e6)return (x/1e9).toFixed(1)+' billion';if(x>=1e6)return (x/1e6).toFixed(1)+' million';return Math.round(x).toLocaleString('en-US');}
/* A date or time in words, by a formatter made once and kept. toLocaleDateString and toLocaleTimeString make a new one at
   every call: 60 chat lines spent half of each redraw on that (24 Dec 2026). Kept by k (which words), the portal's own time
   zone while it shows (FMT_Z.f, the portal's clock) and the device's offset now, so a device that changes zone is followed */
const FMT_Z={f:null,m:new Map()};
function fmtWith(k,loc,o,t){
  const d=new Date(t);if(isNaN(d))return String(d);
  const z=FMT_Z.f?FMT_Z.f():'',q=k+z+new Date().getTimezoneOffset();let F=FMT_Z.m.get(q);
  if(!F)FMT_Z.m.set(q,F=new Intl.DateTimeFormat(loc,z?{...o,timeZone:z}:o));
  return F.format(d);
}
function fmtDate(t){try{return fmtWith('d','en-GB',{day:'numeric',month:'short',year:'numeric'},t);}catch(e){return '';}}
/* a UTC day (a Chronicle row, kept by its UTC date) by its own date: fmtDate showed the day before west of UTC */
function fmtDayUTC(t){try{return new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});}catch(e){return '';}}
function fmtTime(t){try{if(typeof NUMP!=='undefined'&&NUMP.c==='12')return fmtWith('h','en-US',{hour:'numeric',minute:'2-digit',hour12:true},t);return fmtWith('t','en-GB',{hour:'2-digit',minute:'2-digit',hour12:false},t);}catch(e){return '';}}
/* the day to say after a clock time: nothing for today, ' tomorrow', then ' on Saturday' within the week, then ' on 9 Nov 2026' */
function dayTail(t,now){try{const a=new Date(now),b=new Date(t);a.setHours(0,0,0,0);b.setHours(0,0,0,0);const d=Math.round((b-a)/864e5);return d<=0?'':d===1?' tomorrow':d<7?' on '+new Date(t).toLocaleDateString('en-GB',{weekday:'long'}):' on '+fmtDate(t);}catch(e){return '';}}
/* " (3 days ago)", for a date shown in full */
function relDays(t){const d=Math.floor((Date.now()-t)/DAY);return d<1?' (today)':d===1?' (yesterday)':` (${d} days ago)`;}
function rel(t){const d=Date.now()-t;if(d<45e3)return 'just now';if(d<3600e3)return Math.max(1,Math.round(d/60e3))+' min ago';if(d<DAY)return Math.round(d/3600e3)+' h ago';return fmtDate(t);}
function fmtDur(ms){if(ms<=15e3)return 'a moment';if(ms<60e3)return 'under a minute';const m=Math.ceil(ms/60e3);if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h+' h'+(r?' '+r+' min':'');}
function firstSentence(t){const m=String(t).match(/^.*?[.!?](\s|$)/);return m?m[0].trim():t;}

/* ───────── simulation ───────── */
const LVL = v => v<36?0:v>64?2:1;
const descIdx = v => clamp(Math.floor(v/100*15),0,14);
const ecoStrength = s => 0.6*s.econ+0.4*s.wealth;
function classify(s){return CATS[LVL(s.civil)*9+LVL(s.econ)*3+LVL(s.pol)];}
function income(s){const w=s.wealth;return 4000+90*w+6.5*w*w;}
/* the same curve for Prosperity with what lies beyond 100 (growth without a ceiling: wealthW) */
function incomeW(w){return 4000+90*w+6.5*w*w;}
function gdp(n,now,id){return avgIncome(n,id)*popNow(n,now)*1e6;}
function budgetSorted(n){
  const total=BUDGET.reduce((a,[k])=>a+(n.budget[k]||0),0)||1;
  return BUDGET.map(([k,name,phrase])=>({k,name,phrase,pct:(n.budget[k]||0)/total*100})).sort((a,b)=>b.pct-a.pct);
}
function industry(n){return industries(n)[0][0];}
/* how strongly a law works for a nation: 1, unless something makes it stronger (2026-12-27-law-hooks.js). lawRes is what the
   law does to its output of a resource, as a multiplier */
function lawX(n,k){return 1;}
function lawRes(n,k,r){const m=RES_POL[k][r],x=lawX(n,k);return x===1?m:Math.round((1+(m-1)*x)*1e4)/1e4;}
const lawPct=m=>Math.round(Math.abs(m-1)*1000)/10;
function applyEffects(n,e){
  /* Productivity and density run on with the figures as they were, before this changes them (growth without a ceiling) */
  if(n&&!n.npc&&n.s)gcAdvance(n,Date.now());
  for(const k of Object.keys(e)){
    let v=e[k];
    if(k==='pd'){pdBoost(n,+v||0);continue;}
    if(k==='b'){for(const bk of Object.keys(v))n.budget[bk]=clamp((n.budget[bk]||0)+v[bk],0,60);normBudget(n.budget);continue;}
    if(k==='p'){for(const pk of Object.keys(v)){if(v[pk]){n.policies[pk]=true;for(const c of conflictsOf(pk))delete n.policies[c];}else delete n.policies[pk];if(pk==='monarchy')setMonarchy(n,!!v[pk]);}continue;}
    if(k==='blk'){blkApply(n,v);continue;}if(k==='cab'){cabEffect(n,v);continue;}
    if(k==='lead'){succeed(n,v);continue;}
    if(k==='pre'){if(MONARCH_PRE.includes(v)){if(!n.policies.monarchy){n.policies.monarchy=true;for(const c of conflictsOf('monarchy'))delete n.policies[c];}setMonarchy(n,true);if(REPUBLIC_PRE.includes(n.pretitle))n.pretitle=v;}else if(REPUBLIC_PRE.includes(n.pretitle))n.pretitle=v;continue;}
    /* a figure moves by v times the room it has left in that direction (room/45), so it eases off near either end.
       A rise is scaled by up to 1.3 when the figure has a long way to go; a fall is never scaled past 1, so a high
       figure no longer loses more than the edict says (a nation near the top saw rises of 0.2 and falls of 2.6 from
       the same 2 points, and its edicts did nothing or did harm). Prosperity's rises also keep at least 0.4, since
       output grows with its square (income).
       Beyond the top (growth without a ceiling): at 100 a rise in Prosperity carries on past the bar (n.wb), and a fall
       takes from what lies beyond first. In every good figure, the part of a move in the good direction that the easing
       or the end of the scale swallowed goes into Productivity instead (PD_OVER a point). */
    /* income tax rises on a player's own record: the Treasury and the ceiling keep part or all of them out (txRiseOf,
       income tax round two); the rise itself is worked out as below */
    if(k==='tax'&&v>0&&n.s&&!n.npc&&n.name&&typeof txRiseOf==='function'){const r=txRiseOf(n,v);n.s.tax=clamp((+n.s.tax||0)+r,0,100);continue;}
    if(k in n.s){
      if(v>0&&(k==='tax'||k==='weird'))v*=0.6;
      const pl=!n.npc,want=Math.abs(v);let past=0;
      if(pl&&k==='wealth'&&v<0&&wbOf(n)>0){const take=Math.min(wbOf(n),-v);n.wb=Math.round((wbOf(n)-take)*1000)/1000;v+=take;if(!(n.wb>0))delete n.wb;}
      const cur=n.s[k];const room=v>0?100-cur:cur;let f=Math.min(v>0?1.3:1,room/45);if(k==='wealth'&&v>0)f=Math.max(0.4,f);
      const raw=cur+v*f;n.s[k]=clamp(raw,0,100);
      if(pl&&k==='wealth'&&raw>100){past=raw-100;n.wb=Math.round((wbOf(n)+past)*1000)/1000;}
      const g=STATS[k]&&STATS[k].g;
      if(pl&&g&&Math.sign(v)===g){const lost=want-Math.abs(n.s[k]-cur)-past;if(lost>1e-9)pdAdd(n,lost*PD_OVER);}
    }
  }
}
function pickIssue(n){
  const inbox=new Set(n.inbox.map(x=>x.id));
  const ok=i=>!inbox.has(i.id)&&regionIssueOk(i)&&safeReq(i,n);
  const {pool,age}=issPool(n,ok);
  const tp=n.topics||{},sw=succW(n),wt=i=>(i.w||1)*TOPIC_MULT[String(tp[i.c]||0)]*(SUCC_IDS.has(i.id)?sw:1)*(ISSUE_HOT.has(i.id)?HOT_W:1)*(age?age(i):1);
  const total=pool.reduce((a,i)=>a+wt(i),0);
  let r=rng(hash(n.seed+':'+n.issueSeq))()*total;
  for(const i of pool){r-=wt(i);if(r<=0)return i.id;}
  return pool[pool.length-1].id;
}
/* ───────── holiday mode ─────────
   A player going away sets n.away={a,b}: from a until b, at most a calendar month after a, no new edicts
   arrive (nor matters raised by other players), and the time does not count towards going dormant.
   The edict clock skips the window, so edicts carry on afterwards as if it had not happened, rather than
   all arriving at once. Ending it early sets b to now; only the latest holiday is kept, so starting one
   first brings the clock up to date. n.away is in the shared half, so every viewer counts dormancy alike. */
const AWAY_MIN=10*60000;
function awayMax(a){const d=new Date(a),day=d.getDate();d.setMonth(d.getMonth()+1);if(d.getDate()!==day)d.setDate(0);return d.getTime();}  /* 31 January: 28 February */
function awayOf(n){const w=n&&n.away;return w&&typeof w.a==='number'&&typeof w.b==='number'&&w.b>w.a?w:null;}
function awayOn(n,now){const w=awayOf(n);return !!w&&now>=w.a&&now<w.b;}
/* how much of [t0,t1] falls in the holiday */
function awayIn(n,t0,t1){const w=awayOf(n);return w&&t1>t0?Math.max(0,Math.min(t1,w.b)-Math.max(t0,w.a)):0;}
/* the moment d of edict time after t, stepping over the holiday */
function awayAdd(n,t,d){const w=awayOf(n);if(!w||t>=w.b)return t+d;if(t>=w.a)return w.b+d;return t+d<=w.a?t+d:w.b+(t+d-w.a);}
function awayWhen(t){try{return new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long'})+', '+fmtTime(t);}catch(e){return fmtDate(t);}}
/* a datetime-local value, in the viewer's own time */
function awayInput(t){const d=new Date(t),p=x=>String(x).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;}
function awayStart(){
  const n0=S.nation,now=Date.now();if(!n0||awayOn(n0,now))return;
  const el=document.getElementById('away-to'),v=(el&&el.value)||S.awayTo||'',t=v?new Date(v).getTime():NaN;
  const no=m=>{S.awayErr=m;render();};
  if(!isFinite(t))return no('Choose the date and time you will be back.');
  if(t<now+AWAY_MIN)return no('Choose a time at least ten minutes from now.');
  if(t>awayMax(now))return no(`Holiday mode lasts up to a month: choose a time no later than ${awayWhen(awayMax(now))}.`);
  /* edicts due before leaving arrive now; the clock keeps only the edict time already run, so an older holiday is not lost */
  const n=clone(syncInbox(n0,now));n.issueClock=now-Math.max(0,now-n.issueClock-awayIn(n,n.issueClock,now));n.away={a:now,b:t};
  S.awayErr='';S.awayTo='';commit(n);render();
  toast(`Holiday mode until ${awayWhen(t)}. No new edicts arrive until then, and the time away does not count towards ${n.name} going dormant.`);
}
function awayEnd(){
  const n0=S.nation,now=Date.now();if(!n0||!awayOn(n0,now))return;
  const n=clone(syncInbox(n0,now));n.away={a:n.away.a,b:now};commit(n);render();
  toast(`Welcome back. New edicts arrive again ${freqLabel(n.freq).toLowerCase()}.`);
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='away-start'){awayStart();return;}if(a==='away-end'){awayEnd();return;}});
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id!=='tb-q')return;
  S.trade.tbQ=t.value;const q=t.value.trim().toLowerCase(),n=S.trade.tbN||20,sec=t.closest('.tb');if(!sec)return;let any=false;
  sec.querySelectorAll('tr[data-tbk]').forEach(r=>{const h=q?!r.dataset.tbn.includes(q):+r.dataset.tbk>=n;r.hidden=h;if(!h)any=true;});
  const m=sec.querySelector('.tb-more');if(m)m.hidden=!!q||sec.querySelectorAll('tr[data-tbk]').length<=n;
  const z=sec.querySelector('.tb-none');if(z)z.hidden=!q||any;});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='away-to'){S.awayTo=e.target.value;S.awayErr='';}});
/* a calendar month after a, counted in this device's time zone: a device elsewhere, or across a clock change, may count it
   an hour or a day or two either way, so a holiday set there is kept within three days of that (once within a minute,
   which dropped valid holidays on load); the holiday page still sets at most a month */
NORM_HOOKS.push((n,d)=>{const w=d&&d.away;if(!w||typeof w!=='object')return;const a=Number(w.a),b=Number(w.b);if(isFinite(a)&&isFinite(b)&&a>0&&b>a&&b<=awayMax(a)+3*DAY)n.away={a,b};});
/* Settings: start a holiday, or end the one under way */
function awayBox(n,now){
  const w=awayOf(n);
  if(awayOn(n,now))return `<div class="away-box on" id="away-box"><h3 class="sub-h">Holiday mode</h3><p class="away-now">On holiday until <b>${esc(awayWhen(w.b))}</b>.</p>
    <p class="hint">No new edicts arrive until then, and the time away does not count towards ${esc(n.name)} going dormant. Everything else carries on: the population grows, and other players can still trade, write and visit.</p>
    <div class="row"><button type="button" class="btn ghost" data-act="away-end">End holiday mode now</button></div></div>`;
  return `<div class="away-box" id="away-box"><h3 class="sub-h">Holiday mode</h3>
    <p class="hint fs-hint">Going away? Stop new edicts arriving until a date and time you choose, up to a month ahead. The time away does not count towards ${esc(n.name)} going dormant.</p>
    <div class="fields"><div class="field"><label for="away-to">Back on</label><input class="input" type="datetime-local" id="away-to" value="${esc(S.awayTo||awayInput(Math.min(now+7*DAY,awayMax(now))))}" min="${awayInput(now+AWAY_MIN)}" max="${awayInput(awayMax(now))}"></div></div>
    ${S.awayErr?`<p class="err" style="margin-top:10px">${esc(S.awayErr)}</p>`:''}
    <div class="row" style="margin-top:12px"><button type="button" class="btn" data-act="away-start">Start holiday mode</button></div></div>`;
}
function awayNotice(n,now){const w=awayOf(n);return awayOn(n,now)?`<button class="notice" data-act="go" data-v="settings" data-sg-tab="edicts"><span class="notice-k">Holiday mode</span><span>No new edicts until ${esc(awayWhen(w.b))}.</span><span class="notice-go">Settings →</span></button>`:'';}
/* Pure: what the inbox holds at `now`. Writes happen only when the player acts. Each slot since the last edict
   counts at its own time, so a catch-up across the start or end of a membership gives each side its own room. A
   slot with no room is lost, as on a full desk it always was, and when the last one is the clock restarts at now:
   nothing piles up out of sight to arrive all at once later. */
/* a crisis (see "crises and gambles") lands whatever the desk holds: the desk's room counts only the other edicts.
   The crisis clock is asked through typeof, so the desk still runs where that section is not loaded (unit tests). */
function deskN(list){let k=0;for(const x of list||[])if(!(x&&x.cr))k++;return k;}
/* a new nation's fifth edict comes EDICT_NEXT minutes after its fourth (see EDICT_FIRST): when the fourth is drawn
   (issueSeq 3, the founding edict not counted) at its slot in the nation's first slot after founding, the clock is set
   back as found() sets it back, a slot less EDICT_NEXT minutes, so the next slot falls EDICT_NEXT minutes on and every
   one after keeps the pace. A fourth that comes later (a full desk, a holiday, a clock moved by hand) keeps the pace.
   Kept here, inside the clock's own section, so every test that loads the desk has it. */
const EDICT_NEXT=10;
function edictHead(m,t,f){const f0=+m.founded||0;return m.issueSeq===3&&f0>0&&t>=f0&&t<f0+f?Math.max(0,f-regMs(EDICT_NEXT*60000)):0;}
function syncInbox(n,now){
  /* which edict comes, and the neighbour it names, are read from the edicts' text: none comes before it is in
     (0005-late-texts.js). The draw is by the slot's time, so the desk fills as it would have, a moment later */
  if(typeof lteReady==='function'&&!lteReady('main'))return n;
  /* the gap between edicts is the region's own time, so the Reach's desk fills four times as fast (part 0, PR 9b) */
  const f=regMs(n.freq*60000),away=awayOn(n,now);
  let k=Math.floor((now-n.issueClock-awayIn(n,n.issueClock,now))/f);
  const inc=away?[]:incomingShared(n),crs=typeof crsDue==='function'?crsDue(n,now):null;
  if(k<=0&&!inc.length&&!crs)return n;
  const m=clone(n);if(!away)sharedInto(m,now);if(crs)crsInto(m,now,crs);
  let t=m.issueClock,lost=false;
  for(let i=0;i<k;i++){
    t=awayAdd(m,t,f);
    if(deskN(m.inbox)<edictCapAt(t)){m.issueClock=t;m.inbox.push(b1Draw(m));m.issueSeq++;lost=false;
      const h=edictHead(m,t,f);if(h){t-=h;m.issueClock=t;k=i+1+Math.max(0,Math.floor((now-t-awayIn(m,t,now))/f));}
      continue;}
    lost=true;
    /* full for good, unless a paid month starts before now: then skip to just before it */
    const next=deskN(m.inbox)<EDICT_KEEP?Math.min(...VIP_RUNS.map(r=>r[0]).filter(s=>s>t&&s<now)):Infinity;
    if(next===Infinity)break;
    const skip=Math.min(k-1-i,Math.max(0,Math.floor((next-t)/f)-1));i+=skip;t+=skip*f;
  }
  if(lost)m.issueClock=now;
  if(deskN(m.inbox)>CAP_BASE)m.iqv=1;
  return m;
}
function foundStats(answers){
  const s={civil:50,econ:50,pol:50,wealth:45,equal:50,health:50,edu:50,safety:50,crime:40,env:55,relig:45,cons:45,happy:50,mil:35,corrupt:35,tax:30,culture:45,tour:35,sci:40,weird:25};
  const b={admin:8,defence:7,edu:8,env:6,health:8,commerce:7,aid:3,law:7,transport:6,equality:5,spirit:3,welfare:7};
  QUESTIONS.forEach((q,i)=>{const a=(answers[i]|0)-1;if(!a)return;for(const k of Object.keys(q.e)){if(k==='b'){for(const bk of Object.keys(q.e.b))b[bk]=Math.max(0,b[bk]+q.e.b[bk]*a);}else s[k]=clamp(s[k]+q.e[k]*a,3,97);}});
  return {s,b};
}
function recentFx(n,k){
  const out=[];
  for(let i=n.answered.length-1;i>=0&&out.length<k;i--){const a=n.answered[i];if(a.o>=0&&a.fx&&!out.includes(a.fx))out.push(a.fx);}
  return out;
}
function sizeWord(p){return p<3?'tiny':p<12?'small':p<60?'medium-sized':p<250?'large':p<800?'huge':p<2000?'massive':'gargantuan';}
function describe(n){
  const s=n.s,nm=esc(n.name),pop=popNow(n);
  const ex=STAT_KEYS.filter(k=>!['civil','econ','pol','tax'].includes(k)).map(k=>({k,d:s[k]-50})).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d));
  const adjs=[],used=new Set();
  for(const x of ex){if(adjs.length>=2||Math.abs(x.d)<10)break;const w=ADJ[x.k]&&ADJ[x.k][x.d>0?1:0];if(w){adjs.push(w);used.add(x.k);}}
  const notes=ex.filter(x=>!used.has(x.k)&&Math.abs(x.d)>=12).slice(0,3).map(x=>NOTABLE[x.k][x.d>0?1:0]);
  if(notes.length<3&&(s.tax<12||s.tax>62))notes.push(NOTABLE.tax[s.tax<12?0:1]);
  const popAdj=s.edu>68?'well-educated ':s.happy>68?'cheerful ':s.happy<32?'sullen ':s.relig>72?'devout ':s.weird>72?'eccentric ':'';
  const C=LVL(s.civil),E=LVL(s.econ),P=LVL(s.pol);
  const p1=`The ${sizeWord(pop)}${adjs.length?', '+adjs.join(', '):''} nation of ${nm} is ${notes.length?'notable for its '+list(notes):'not especially notable for anything, which suits its people fine'}. Its ${popAdj}population of ${fmtPop(pop)} ${esc(plural(n.demonym||'citizen'))} ${GOV_CLAUSE[C][P]}. ${ECON_CLAUSE[E]}`;
  const b=budgetSorted(n),last=b[b.length-1];
  const govSize=s.tax>62?'enormous':s.tax>44?'large':s.tax>24?'moderately sized':s.tax>=6?'lean':'skeletal';
  const trait=s.corrupt>62?', corrupt':s.corrupt<22?', efficient':'';
  const p2=`The ${govSize}${trait} government prioritises ${b[0].phrase}, with ${b[1].phrase} and ${b[2].phrase} also on the agenda, while ${last.phrase} receives ${last.pct<2?'almost no funding':'the least attention'}. The average income tax rate is ${Math.round(s.tax)}%. The ${EC_DESC[descIdx(ecoStrength(s))].toLowerCase()} ${esc(n.demonym)} economy, worth ${fmtBig(gdp(n))} ${esc(curPl(n))} a year, is led by the ${esc(industry(n).toLowerCase())} industry.`;
  const lawPct=(b.find(x=>x.k==='law')||{pct:0}).pct;
  const crime=s.crime<15?'Crime is almost unknown':s.crime<35?'Crime is low':s.crime<60?'Crime is a moderate problem':s.crime<80?`Crime is common, especially in ${esc(n.capital)}`:'Crime is rampant, and the police avoid entire districts';
  const animal=n.policies.wildlife?'which is protected by law':s.env>65?'which thrives in the nation’s many forests':s.env<35?'which can now only be found in zoos':'which is often seen in the countryside';
  const leg=recentFx(n,3);
  const cult=[];if(n.lang)cult.push('the national language is '+esc(n.lang));if(n.faith)cult.push('most people follow '+esc(n.faith));if(n.sport)cult.push('the national sport is '+esc(n.sport));if(n.dish)cult.push('the national dish is '+esc(n.dish));
  const cs=(cult.length?' '+list(cult).replace(/^./,c=>c.toUpperCase())+'.':'')+(n.anthem?` Its national anthem is “${esc(n.anthem)}”.`:'');
  const p3=`${crime}${s.crime<35&&lawPct>11?', thanks to a well-funded police force':''}. ${leg.length?(n.npc&&!(n.laws&&n.laws.length)?'Long-standing laws mean that ':'Recent government decisions mean that ')+'<span class="no-gl">'+list(leg.map(esc))+'</span>.':'The government has yet to pass any memorable legislation.'} ${esc(poss(n.name))} national animal is the ${esc(n.animal)}, ${animal}.${cs}`;
  const p4=prvOverview(n);
  if(p4)return [p1,p2,p3,p4,cuOverview(n)];
  return [p1,p2,p3,cuOverview(n)];
}
/* the nation's provinces (states, cantons …) in a paragraph of the Overview: built from the record and the map,
   phrased by a pick seeded on the nation, so two nations with the same shape still read differently. '' when none. */
const PRVO_FLAV={p:['a patchwork of provinces','its provinces','a quarrelsome family of provinces'],s:['a union of states','its states','a loose federation of states'],c:['a quilt of counties','its counties','a scatter of old counties'],k:['a confederation of cantons','its cantons','a jigsaw of proud cantons'],f:['a tidy grid of prefectures','its prefectures','a ledger of prefectures'],d:['a chain of departments','its departments','an orderly set of departments'],o:['a sprawl of oblasts','its oblasts','a great ring of oblasts'],h:['a green muddle of shires','its shires','a hedge-bound tangle of shires'],u:['a coronet of duchies','its duchies','a squabbling set of ancient duchies'],l:['a league of lands','its lands','a weave of old lands'],e:['a patchwork of earldoms','its earldoms','a feuding family of earldoms'],m:['a ring of marches','its marches','a guarded line of marches'],b:['a scatter of baronies','its baronies','a quarrelsome table of baronies'],a:['a league of palatinates','its palatinates','a proud row of palatinates'],v:['a chain of voivodeships','its voivodeships','a broad sweep of voivodeships'],i:['a federation of emirates','its emirates','a glittering string of emirates'],t:['an empire of satrapies','its satrapies','a far-flung web of satrapies'],n:['a frontier of banates','its banates','a watchful line of banates'],r:['a map of territories','its territories','an assortment of territories']};
const PRVO_GOVT={builder:'is forever cutting ribbons',farmer:'judges every harvest fair in person',ironfist:'keeps order with a heavy hand',reformer:'has thrown open the council doors',merchant:'treats the office as a trading house',scholar:'opens a school a season',green:'will not let a hedge be cut',populist:'is cheered wherever they go, and spends accordingly',grafter:'is said to take a cut of every contract',showman:'never misses a parade',soldier:'drills the local regiment at dawn',devout:'opens every session with a prayer',loyal:'answers to {CAP} without question',firebrand:'speaks of local pride a little too often'};
function prvOverview(n){
  try{
    if(!prvOnRec(n))return '';
    const T=territory(),i=prvIdx(T,n);if(i===undefined)return '';
    const N=prvPops(T,prvNatWith(T,i,n.prov));if(!N||!N.prov||!N.prov.length)return '';
    const r=rng(hash(String(n.seed||n.name||'')+':pvo:'+N.prov.length)),pick=a=>a[Math.floor(r()*a.length)];
    const tk=PRV_TERMS[n.prov.term]?n.prov.term:'p',t1=prvLow(prvT1(n)),t2=prvLow(prvT2(n)),nm=esc(n.name),cap=esc(n.capital||'the capital');
    const live=N.prov.filter(p=>p.cells.length),dorm=N.prov.filter(p=>!p.cells.length),pn=p=>esc(p.q.nm);
    const out=[];
    if(N.prov.length===1){out.push(`${nm} has a single ${t1}, ${pn(N.prov[0])}, which tidy-minded officials insist is “only the beginning.”`);}
    else{
      const names=N.prov.map(pn),shown=names.length>4?names.slice(0,3).join(', ')+` and ${names.length-3} others`:list(names);
      out.push(pick([`${nm} is ${PRVO_FLAV[tk][0]}: ${N.prov.length} in all, namely ${shown}.`,`The map of ${nm} is divided into ${N.prov.length} ${t2}, ${shown}.`,`Few visitors can name all ${N.prov.length} of ${esc(poss(n.name))} ${t2}, but locals will happily list ${shown}, usually with opinions.`]));
    }
    if(live.length>=2&&N.pop>0){
      const by=[...live].sort((a,b)=>b.pop-a.pop),big=by[0],sm=by[by.length-1],pc=Math.round(big.share*100);
      const bc=esc(prvCapName(n,big)),sc=esc(prvCapName(n,sm));
      out.push(pick([`The largest, ${pn(big)}, governed from ${bc}, holds ${pc}% of the people, while little ${pn(sm)} counts just ${fmtPop(sm.pop)} and is proud of every one.`,`${pn(big)}, seated at ${bc}, is home to ${pc}% of all ${esc(plural(n.demonym||'citizen'))}; ${pn(sm)}, run from ${sc}, is the smallest, and never lets the others forget it.`,`Nearly ${pc}% of the nation lives in ${pn(big)}, whose seat at ${bc} rivals ${cap} itself, while the people of ${pn(sm)} like to say they are few but well chosen.`]));
    }
    const aut=N.prov.map(p=>p.q.a||0),mx=Math.max(...aut);
    if(N.prov.length>=2){
      if(mx===0)out.push(pick([`All of them are run firmly from ${cap}.`,`Every decision, down to the colour of the park benches, is still made in ${cap}.`]));
      else{const hr=N.prov.filter(p=>(p.q.a||0)===mx),w=mx===3?'self-governing under home rule':prvLow(PRV_AUT[mx][0]);
        out.push(hr.length===N.prov.length?pick([`Every one of them is ${w}, and ${cap} mostly sends greetings cards.`,`All of them are ${w}, which keeps ${cap} humble.`]):`${list(hr.map(pn))} ${hr.length>1?'are':'is'} ${w}${mx>=2?', with '+(hr.length>1?'their':'its')+' own parliament'+(mx===3?' and a say in everything but defence and the currency':' and police'):''}, while the rest answer more closely to ${cap}.`);}
    }
    const gv=N.prov.filter(p=>p.q.g&&!p.q.g.ac&&p.cells.length);
    if(gv.length){const p=pick(gv),g=p.q.g,tr=g.tr.length?pick(g.tr):null,lo=prvLoy(n,p,N,Date.now()),lw=lo==null?'':prvLoyWord(lo);
      const what=tr?PRVO_GOVT[tr].replace('{CAP}',cap):'keeps a low profile';
      const loy=lw==='Devoted'?'and is devoted to the nation':lw==='Steady'?'and is steady in their loyalty':lw==='Restless'?'and has grown restless with '+cap:lw==='Disloyal'?'and is openly disloyal, to the alarm of '+cap:'';
      out.push(`In ${pn(p)}, ${esc(prvLtOf(n,p.q,g))} ${esc(g.nm)} ${what}${loy?', '+loy:''}.`);}
    const fl=N.prov.filter(p=>p.q.f).length;
    if(fl)out.push(fl===N.prov.length?`Each flies a flag of its own.`:`${fl===1?'One of them flies':fl+' of them fly'} a flag of ${fl===1?'its':'their'} own.`);
    if(dorm.length)out.push(`${list(dorm.map(pn))} ${dorm.length>1?'lie':'lies'} dormant, ${dorm.length>1?'their seats':'its seat'} lost, kept alive only on old maps.`);
    return out.join(' ');
  }catch(e){return '';}
}
function fmtVal(k,n,now){
  if(k==='pop')return fmtPop(popNow(n,now));
  if(k==='wealth')return fmt0(avgIncome(n));
  if(k==='tax')return n.s.tax.toFixed(1)+'%';
  return n.s[k].toFixed(1);
}

/* ───────── flags ───────── */
let fid=0;
function emblemSVG0(e,x,y,r,col){
  if(typeof e==='string'&&e.startsWith('e-'))return czEmblemSVG(e,x,y,r,col);
  const f=v=>v.toFixed(1);
  if(e==='star'){const pts=[];for(let i=0;i<10;i++){const rr=i%2?r*0.42:r,an=-Math.PI/2+i*Math.PI/5;pts.push(f(x+rr*Math.cos(an))+','+f(y+rr*Math.sin(an)));}return `<polygon points="${pts.join(' ')}" fill="${col}"/>`;}
  if(e==='disc')return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*0.82)}" fill="${col}"/>`;
  if(e==='sun'){let s=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*0.48)}" fill="${col}"/>`;for(let i=0;i<12;i++){const an=i*Math.PI/6;s+=`<line x1="${f(x+r*0.64*Math.cos(an))}" y1="${f(y+r*0.64*Math.sin(an))}" x2="${f(x+r*1.02*Math.cos(an))}" y2="${f(y+r*1.02*Math.sin(an))}" stroke="${col}" stroke-width="${f(r*0.14)}" stroke-linecap="round"/>`;}return s;}
  if(e==='crescent'){const id='cm'+(++fid);return `<defs><mask id="${id}"><rect width="300" height="200" fill="#000"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r*0.85)}" fill="#fff"/><circle cx="${f(x+r*0.34)}" cy="${f(y-r*0.12)}" r="${f(r*0.72)}" fill="#000"/></mask></defs><rect width="300" height="200" fill="${col}" mask="url(#${id})"/>`;}
  if(e==='diamond')return `<polygon points="${f(x)},${f(y-r)} ${f(x+r*0.7)},${f(y)} ${f(x)},${f(y+r)} ${f(x-r*0.7)},${f(y)}" fill="${col}"/>`;
  const P=pts=>pts.map(([a,b])=>f(x+a*r)+','+f(y+b*r)).join(' ');
  if(e==='crown')return `<polygon points="${P([[-.85,.6],[-.85,-.5],[-.45,-.02],[0,-.78],[.45,-.02],[.85,-.5],[.85,.6]])}" fill="${col}"/>`;
  if(e==='tree')return `<polygon points="${P([[0,-.95],[.66,.38],[-.66,.38]])}" fill="${col}"/><rect x="${f(x-r*.13)}" y="${f(y+r*.3)}" width="${f(r*.26)}" height="${f(r*.6)}" fill="${col}"/>`;
  if(e==='mountain')return `<polygon points="${P([[-1,.62],[-.2,-.72],[.48,.62]])}" fill="${col}"/><polygon points="${P([[-.05,.62],[.5,-.2],[1,.62]])}" fill="${col}"/>`;
  if(e==='anchor')return `<g fill="none" stroke="${col}" stroke-width="${f(r*.16)}" stroke-linecap="round"><circle cx="${f(x)}" cy="${f(y-r*.74)}" r="${f(r*.16)}"/><path d="M${f(x)},${f(y-r*.58)}V${f(y+r*.86)}M${f(x-r*.38)},${f(y-r*.32)}H${f(x+r*.38)}M${f(x-r*.74)},${f(y+r*.22)}Q${f(x-r*.62)},${f(y+r*.86)} ${f(x)},${f(y+r*.86)}Q${f(x+r*.62)},${f(y+r*.86)} ${f(x+r*.74)},${f(y+r*.22)}"/></g>`;
  if(e==='cog'){const pts=[];for(let i=0;i<8;i++){const a=i*Math.PI/4;for(const [da,rr] of [[-.3,.66],[-.17,.95],[.17,.95],[.3,.66]])pts.push(f(x+rr*r*Math.cos(a+da))+','+f(y+rr*r*Math.sin(a+da)));}const h=r*.28;return `<path fill-rule="evenodd" d="M${pts.join('L')}Z M${f(x+h)},${f(y)}A${f(h)},${f(h)} 0 1 0 ${f(x-h)},${f(y)}A${f(h)},${f(h)} 0 1 0 ${f(x+h)},${f(y)}Z" fill="${col}"/>`;}
  if(e==='heart')return `<path d="M${f(x)},${f(y+r*.8)}C${f(x-r*1.15)},${f(y+r*.02)} ${f(x-r*.72)},${f(y-r*.92)} ${f(x)},${f(y-r*.36)}C${f(x+r*.72)},${f(y-r*.92)} ${f(x+r*1.15)},${f(y+r*.02)} ${f(x)},${f(y+r*.8)}Z" fill="${col}"/>`;
  return '';
}

/* ───────── guilloche (security engraving) ───────── */
const GUILL=new Map();
function guillKey(cv,w,h,dpr){const d=cv.dataset,col=getComputedStyle(document.documentElement).getPropertyValue('--guill').trim()||'#1d6a5c';return [w,h,dpr,col,d.alpha,d.cx,d.cy,d.seed].join('|');}
function drawGuill(cv){
  if(cv.dataset.id){idGuill(cv);return;}
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(w*dpr),H=Math.round(h*dpr);
  /* drawn once per size, ink and seed: a canvas already drawn is left alone, and a page drawn again gets back
     the canvas it had (as idGuill does) */
  const key=guillKey(cv,w,h,dpr),col=key.split('|')[3],d=cv.dataset;
  if(cv._gk===key&&cv.width===W&&cv.height===H)return;
  const old=GUILL.get(key);
  if(old&&old!==cv&&!old.isConnected&&old.width===W&&old.height===H&&old.className===cv.className){cv.replaceWith(old);GUILL.delete(key);GUILL.set(key,old);return;}
  if(cv._gk&&GUILL.get(cv._gk)===cv)GUILL.delete(cv._gk);
  cv.width=W;cv.height=H;
  const g=cv.getContext('2d');if(!g)return;
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  cv._gk=key;GUILL.set(key,cv);while(GUILL.size>4)GUILL.delete(GUILL.keys().next().value);
  const alpha=+(cv.dataset.alpha||0.3),cx=w*+(cv.dataset.cx||0.86),cy=h*+(cv.dataset.cy||0.5);
  const R=clamp(Math.max(w,h)*0.34,130,300),r=rng(+(cv.dataset.seed||1));
  g.strokeStyle=col;g.lineWidth=0.7;
  [[0.98,0.045,34],[0.79,0.06,26],[0.6,0.07,18]].forEach(([a,b,m],bi)=>{
    m+=Math.floor(r()*3)*2;
    for(let j=0;j<5;j++){
      g.globalAlpha=alpha*(1-bi*0.16);g.beginPath();
      const ph=j/5*Math.PI*2;
      for(let i=0;i<=900;i++){const t=i/900*Math.PI*2,rad=R*(a+b*Math.sin(m*t+ph)),x=cx+rad*Math.cos(t),y=cy+rad*Math.sin(t);i?g.lineTo(x,y):g.moveTo(x,y);}
      g.stroke();
    }
  });
  const k=5+Math.floor(r()*3),A=R*0.27,B=R*0.16,copies=18;
  g.globalAlpha=alpha*0.95;
  for(let j=0;j<copies;j++){
    const rot=j/copies*Math.PI*2/(k+1);g.beginPath();
    for(let i=0;i<=600;i++){const t=i/600*Math.PI*2,x0=A*Math.cos(t)+B*Math.cos(k*t),y0=A*Math.sin(t)-B*Math.sin(k*t);const x=cx+x0*Math.cos(rot)-y0*Math.sin(rot),y=cy+x0*Math.sin(rot)+y0*Math.cos(rot);i?g.lineTo(x,y):g.moveTo(x,y);}
    g.stroke();
  }
  g.globalAlpha=1;
}
/* A pattern drawn for the first time (some 50k line segments, a third of a second on a slow phone) waits for an
   idle moment after the page is painted; a canvas the cache can give back is swapped in at once. */
let guillQ=null;
function drawAllGuill(){
  const later=[];
  /* with nothing drawn yet there is nothing to give back: no layout is read, and the page paints first */
  document.querySelectorAll('canvas.guill').forEach(cv=>{if(!GUILL.size&&!cv.dataset.id){later.push(cv);return;}const w=cv.clientWidth,h=cv.clientHeight,old=w&&h&&!cv.dataset.id&&!cv._gk?GUILL.get(guillKey(cv,w,h,Math.min(2,window.devicePixelRatio||1))):null;
    if(cv.dataset.id||cv._gk||old&&!old.isConnected)drawGuill(cv);else later.push(cv);});
  if(!later.length)return;
  const run=()=>{guillQ=null;document.querySelectorAll('canvas.guill').forEach(drawGuill);};
  if(guillQ)return;guillQ=window.requestIdleCallback?requestIdleCallback(run,{timeout:400}):setTimeout(run,60);
}

/* ───────── world map ───────── */
/* One fixed, generated world shared by every player. Territory is derived, not stored:
   each nation claims land hexes outward from its capital, cheapest path first, until it holds
   as many hexes as its population supports. Claimed land blocks other nations. */
const HEX_R=10,SQ3=Math.sqrt(3),HEX_W=SQ3*HEX_R,AREA_PER_HEX=12500,MIN_CAP_DIST=5,MAP_VER=6,NEAR_Z=6.4,MAX_Z=20;
/* Map version 6 (the Southern Reaches, 4 Dec 2026) numbers every hex as version 5 did: the map only gained rows below.
   A record is stamped 6 when this page saves it, so a page of an older build stops before saving over land it cannot
   see (mapAhead, the server's newer_map); everything read from version 5 is taken as it is (mapSouth). Papers other
   pages share that hold hex numbers (land deals, the Dhaluun and Haalesh events) are written as MAP_NUM, the numbering
   both read alike, so a tab still on the old build reads them as before until it reloads. */
const MAP_NUM=5,mapSame=v=>v===MAP_NUM||v===MAP_VER;
/* a record of map version 5 is a record of this map, hex for hex: only its marks move to 6 */
function mapSouth(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return d;
  const cv5=d.cv===MAP_NUM,m5=d.loc&&typeof d.loc==='object'&&d.loc.m===MAP_NUM;if(!cv5&&!m5)return d;
  const o={...d};if(cv5)o.cv=MAP_VER;if(m5)o.loc={...d.loc,m:MAP_VER};return o;
}
const HCX=[],HCY=[];for(let k=0;k<6;k++){const a=(60*k-30)*Math.PI/180;HCX.push(Math.cos(a));HCY.push(Math.sin(a));}
const TERRAIN=['Ocean','Shallow sea','Lowland','Hills','Mountains'];
const TERRAIN_IN=['','','in the lowlands of','in the hills of','in the mountains of'];
const STEP=[0,2.5,1,1.35,2.1];
const LAND_NAMES=['Great Meridia','Vellorn','Austerra','Kessandry','the Thornmarch','Saltreach','Orrin’s Rest','Lowmere','Wrenholm','Hollin','Caskey','Marrable','Dunmarrow','the Sallow Coast','Ivenhal','Tessaly Minor','the Gannet Isles','the Cinder Isles','the Isle of Tarn','the Shoals of Ebb','Little Fennick','the Pellow Rocks','Skerrow','Brisk Island','the Lantern Keys','Holm of Aire','Gull Rock','Mossbank','the Widow’s Teeth','Calder Isle','Pennick','the Outer Lees'];
const MAP_FONT='"Bodoni Moda","Bodoni 72",Georgia,serif';
/* label widths, remembered (2026-11-20): every picture of the map measured each nation's, city's, river's, site's and
   province's name again. Kept by font, letter spacing and text, and forgotten when a typeface finishes loading (the
   widths change from the fallback's) */
const MAP_TW=new Map();
/* A width is kept for the font without its size and scaled (4 Dec 2026): names drawn at a size that follows the zoom
   (11/s px) asked for a size of their own in every frame of a zoom, so nearly every name was measured afresh. Widths
   grow with the size, so one measure at 100px serves them all; a font with letter spacing is measured as it is. */
let MAP_TWG=null;
function mapTW(g,t){
  const f=g.font,ls=g.letterSpacing||'',m=(!ls||ls==='0px')&&/^(.*?)(\d+(?:\.\d+)?)px(.*)$/.exec(f),sz=m?+m[2]:0;
  if(sz>0){const k=m[1]+'\u0002'+m[3]+'\u0001'+t;let w=MAP_TW.get(k);
    if(w===undefined){if(MAP_TW.size>5000)MAP_TW.clear();if(MAP_TWG===null)try{MAP_TWG=document.createElement('canvas').getContext('2d')||false;}catch(e){MAP_TWG=false;}
      if(MAP_TWG){MAP_TWG.font=m[1]+'100px'+m[3];w=MAP_TWG.measureText(t).width/100;}else w=g.measureText(t).width/sz;MAP_TW.set(k,w);}
    return w*sz;}
  const k=f+'\u0001'+ls+'\u0001'+t;let w=MAP_TW.get(k);if(w===undefined){if(MAP_TW.size>5000)MAP_TW.clear();w=g.measureText(t).width;MAP_TW.set(k,w);}return w;
}
try{document.fonts.addEventListener('loadingdone',()=>MAP_TW.clear());}catch(e){}
function legacyMap(){return (function(){
  const COLS=160,ROWS=100,N=COLS*ROWS;
  const W=HEX_W*COLS+HEX_W/2,H=1.5*HEX_R*(ROWS-1)+2*HEX_R;
  const cx=new Float32Array(N),cy=new Float32Array(N),nbr=new Int32Array(N*6).fill(-1);
  /* neighbour order E, SE, SW, W, NW, NE matches hex edge k between corners k and k+1 */
  const DE=[[1,0],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1]],DO=[[1,0],[1,1],[0,1],[-1,0],[0,-1],[1,-1]];
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const i=r*COLS+c;cx[i]=HEX_W*(c+0.5*(r&1))+HEX_W/2;cy[i]=1.5*HEX_R*r+HEX_R;
    const D=(r&1)?DO:DE;
    for(let d=0;d<6;d++){const nc=c+D[d][0],nr=r+D[d][1];if(nc>=0&&nc<COLS&&nr>=0&&nr<ROWS)nbr[i*6+d]=nr*COLS+nc;}
  }
  const lat=(x,y,o)=>{let h=(x*374761393+y*668265263+o*982451653)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;};
  const sm=t=>t*t*(3-2*t);
  const vn=(x,y,o)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=sm(x-ix),fy=sm(y-iy),a=lat(ix,iy,o),b=lat(ix+1,iy,o),c=lat(ix,iy+1,o),d=lat(ix+1,iy+1,o);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;};
  const fbm=(x,y,s)=>{let v=0,amp=1,tot=0,f=1;for(let o=0;o<5;o++){v+=amp*vn(x*f+s*17.3,y*f+s*9.1,o+s*5);tot+=amp;amp*=0.5;f*=2.03;}return v/tot;};
  /* fourteen continental cores blended with noise, an edge falloff and a scatter of small islands */
  const SEED=1,ASP=W/H,cores=[];
  for(let t=1;cores.length<14&&t<3000;t++){const x=0.08+0.84*lat(t,SEED,11),y=0.12+0.76*lat(SEED,t,13),r=0.06+0.07*lat(t,t+SEED,17);if(cores.every(c=>Math.hypot((c.x-x)*ASP,c.y-y)>c.r+r+0.04))cores.push({x,y,r});}
  const h=new Float32Array(N);
  for(let i=0;i<N;i++){
    const nx=cx[i]/W,ny=cy[i]/H;
    const wx=nx+0.08*(fbm(nx*5.85,ny*3.9,4+SEED)-0.5),wy=ny+0.08*(fbm(nx*5.85+2,ny*3.9+7,5+SEED)-0.5);
    let b=0;for(const c of cores){const d=Math.hypot((wx-c.x)*ASP,wy-c.y)/c.r;b=Math.max(b,Math.exp(-d*d*1.6));}
    const ex=Math.abs(nx-0.5)*2,ey=Math.abs(ny-0.5)*2;
    h[i]=0.62*b+0.38*fbm(nx*13,ny*7.8,1+SEED)-0.5*Math.pow(Math.max(ex,ey*0.97),8)+1.2*Math.max(0,fbm(nx*24,ny*14.4,9+SEED)-0.6);
  }
  const sorted=Array.from(h).sort((a,b)=>a-b),th=sorted[Math.floor(N*0.6)],top=sorted[N-1];
  const T=new Uint8Array(N); /* 0 ocean, 1 shallow sea, 2 lowland, 3 hills, 4 mountains */
  for(let i=0;i<N;i++)if(h[i]>th){const lh=(h[i]-th)/(top-th);T[i]=lh>0.6?4:lh>0.32?3:2;}
  let front=[];const dw=new Int8Array(N).fill(-1);
  for(let i=0;i<N;i++)if(T[i]>=2){dw[i]=0;front.push(i);}
  for(let step=1;step<=2;step++){const nx=[];for(const i of front)for(let d=0;d<6;d++){const j=nbr[i*6+d];if(j>=0&&dw[j]<0){dw[j]=step;T[j]=1;nx.push(j);}}front=nx;}
  const compRaw=new Int32Array(N).fill(-1),raw=[];
  for(let i=0;i<N;i++){
    if(T[i]<2||compRaw[i]>=0)continue;
    const id=raw.length,cells=[i];compRaw[i]=id;
    for(let q=0;q<cells.length;q++){const a=cells[q];for(let d=0;d<6;d++){const j=nbr[a*6+d];if(j>=0&&T[j]>=2&&compRaw[j]<0){compRaw[j]=id;cells.push(j);}}}
    raw.push({cells,size:cells.length});
  }
  const order=raw.map((c,k)=>k).sort((a,b)=>raw[b].size-raw[a].size||raw[a].cells[0]-raw[b].cells[0]);
  const remap=new Int32Array(raw.length);order.forEach((k,rank)=>{remap[k]=rank;});
  let named=0;
  const comps=order.map(k=>({cells:raw[k].cells,size:raw[k].size,name:raw[k].size>=6&&named<LAND_NAMES.length?LAND_NAMES[named++]:''}));
  const comp=new Int32Array(N).fill(-1);for(let i=0;i<N;i++)if(compRaw[i]>=0)comp[i]=remap[compRaw[i]];
  const coast=new Int16Array(N).fill(-1);front=[];
  for(let i=0;i<N;i++){if(T[i]<2)continue;for(let d=0;d<6;d++){const j=nbr[i*6+d];if(j<0||T[j]<2){coast[i]=0;front.push(i);break;}}}
  for(let q=0;q<front.length;q++){const a=front[q];for(let d=0;d<6;d++){const j=nbr[a*6+d];if(j>=0&&T[j]>=2&&coast[j]<0){coast[j]=coast[a]+1;front.push(j);}}}
  /* computer-run capitals: the largest nation inland on the largest continent, an island for Ilsund,
     the rest spread as far apart as possible so players can settle between them */
  const d2=(a,b)=>{const dx=cx[a]-cx[b],dy=cy[a]-cy[b];return dx*dx+dy*dy;};
  const inland=cells=>cells.reduce((b,i)=>coast[i]>coast[b]||(coast[i]===coast[b]&&i<b)?i:b,cells[0]);
  const npcLoc={},chosen=[];
  npcLoc['npc-karvesk']=inland(comps[0].cells);chosen.push(npcLoc['npc-karvesk']);
  const isles=comps.filter(c=>c.size>=10&&c.size<=150);
  if(isles.length){let best=-1,bs=-1;for(const c of isles){const ic=inland(c.cells),sc=Math.min(...chosen.map(x=>d2(x,ic)));if(sc>bs){bs=sc;best=ic;}}npcLoc['npc-ilsund']=best;chosen.push(best);}
  const cand=[];for(let i=0;i<N;i++)if(T[i]>=2&&coast[i]>=2&&comps[comp[i]].size>=40)cand.push(i);
  for(const id of ['npc-vellmark','npc-tarrow','npc-brennoch','npc-lucanto','npc-oskaloo','npc-marrowmere','npc-ilsund']){
    if(npcLoc[id]!=null)continue;
    let best=cand[0],bs=-1;
    for(const i of cand){const sc=Math.min(...chosen.map(x=>d2(x,i)))*(0.85+0.3*lat(i,7,3));if(sc>bs){bs=sc;best=i;}}
    npcLoc[id]=best;chosen.push(best);
  }
  return {COLS,ROWS,N,W,H,cx,cy,nbr,T,comp,comps,coast,npcLoc};
})();}
const MAP=bakedMap()||genMap();
/* ── the Southern Reaches: the old map inside the new ──
   The first FRONT_N hexes of the map are the map as it was. A draw made over the whole map (the fishing grounds, the
   finds' lattices, the weather, the names of the ranges) would move something on the old map once the new land joined
   it, so each is made on the old map alone, exactly as before, and on the new land alone after it. SOUTH: this map has
   new land below the old. FRONT_H: the old map's height in map units. SOUTH_AT: when the lattices of the fleeting and
   deep-sea finds and the weather take in the whole map; a frame dealt before it keeps the old map's lattice, so a find
   already dealt (and every party sent to it) stays where it was. It must not fall before this build is live. */
const SOUTH=MAP.N>FRONT_N,FRONT_H=1.5*HEX_R*(FRONT_ROWS-1)+2*HEX_R,SOUTH_AT=Date.UTC(2026,11,8);
let FRONT5=null;
/* the old map's terrain as made and its neighbours, a neighbour on the new rows reading as none, as on the old grid */
function front5(){if(FRONT5)return FRONT5;const n=FRONT_N,nb=MAP.nbr.slice(0,n*6);if(SOUTH)for(let i=0;i<nb.length;i++)if(nb[i]>=n)nb[i]=-1;return FRONT5={N:n,T0:MAP_T0.subarray(0,n),nbr:nb};}
/* the terrain as made with the old map laid under the sea: what the new land draws from on its own */
function southT0(){const T=MAP_T0.slice();T.fill(0,0,FRONT_N);return T;}
/* ── the globe: every map wraps east to west ──
   Sailing off the right edge brings a ship in on the left, as on a globe (north and south stay the poles). The
   wrap is added to MAP.nbr only after the map is built, so decoding, landmasses and coasts are as before (no land
   touches across the seam on any map). MAP.nbrFlat, the old flat table, is kept for grow(), so no nation's land
   moves. MAP_PW is the width of one turn of the globe in map units; the map is drawn once per turn on screen. */
const MAP_PW=HEX_W*MAP.COLS;
MAP.nbrFlat=MAP.nbr.slice();
(()=>{const C=MAP.COLS,R=MAP.ROWS,nb=MAP.nbr,DE=[[1,0],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1]],DO=[[1,0],[1,1],[0,1],[-1,0],[0,-1],[1,-1]];
  for(let r=0;r<R;r++)for(const c of [0,C-1]){const i=r*C+c,D=(r&1)?DO:DE;for(let d=0;d<6;d++){if(nb[i*6+d]>=0)continue;const nr=r+D[d][1];if(nr<0||nr>=R)continue;nb[i*6+d]=nr*C+((c+D[d][0])%C+C)%C;}}})();
/* the shortest way across x (map units) on the globe, and x moved by whole turns to lie nearest ref */
const wrapDx=dx=>dx-Math.round(dx/MAP_PW)*MAP_PW,wrapNear=(x,ref)=>ref+wrapDx(x-ref);
/* the screen offsets (ox) of each turn of the globe that shows in a view w pixels wide at scale s, nearest first */
function mapTurns(ox,s,w,m){m=m||0;const P=MAP_PW*s,out=[];for(let k=Math.floor((-m-ox)/P);ox+k*P<=w+m;k++)out.push(ox+k*P);return out.sort((a,b)=>Math.abs(a-ox)-Math.abs(b-ox));}
NPC_NATIONS.forEach(n=>{n.loc=locOf(MAP.npcLoc[n.id]);});

const budgetOf=p=>p>1000?Math.floor(4+5.5*Math.sqrt(1000)+10*Math.log(p/1000)):Math.floor(4+5.5*Math.sqrt(Math.max(0,p)));
/* computer-run nations hold half the land their founding population would give a player, leaving room for players
   (their population is halved too, so the land is worked out from twice the population they have) */
const npcLand=p=>Math.max(7,Math.round(budgetOf(p/NPC_POP)/2)),npcWeight=p=>weightOf(p/NPC_POP);
/* a computer nation's land: the hexes its record gives it (land, the Forbidden Reach's larger ones), or else what its
   people would give it */
const npcLandOf=(n,p)=>n&&Number.isInteger(n.land)&&n.land>0?n.land:npcLand(p);
const weightOf=p=>1+0.25*Math.log2(Math.max(0,p)/5+1);
const popForHexes=k=>k>4+5.5*Math.sqrt(1000)?1000*Math.exp((k-4-5.5*Math.sqrt(1000)+1e-9)/10):Math.pow(Math.max(0,k-4)/5.5,2);
const fmtArea=cnt=>(cnt*AREA_PER_HEX).toLocaleString('en-US')+' km²';
function locOf(i){return {c:i%MAP.COLS,r:Math.floor(i/MAP.COLS),m:MAP_VER};}
function validLoc(l){return l&&typeof l==='object'&&l.m===MAP_VER&&Number.isInteger(l.c)&&Number.isInteger(l.r)&&l.c>=0&&l.r>=0&&l.c<MAP.COLS&&l.r<MAP.ROWS?{c:l.c,r:l.r,m:MAP_VER}:null;}
function cellOf(loc){const l=validLoc(loc);if(!l)return -1;const i=l.r*MAP.COLS+l.c;return MAP.T[i]>=2?i:-1;}
function hexDist(a,b){const ar=Math.floor(a/MAP.COLS),ac=a%MAP.COLS,br=Math.floor(b/MAP.COLS),bc=b%MAP.COLS;const dq=(ac-(ar-(ar&1))/2)-(bc-(br-(br&1))/2),dr=ar-br;const C=MAP.COLS,f=q=>(Math.abs(q)+Math.abs(dr)+Math.abs(q+dr))/2;return Math.min(f(dq),f(dq-C),f(dq+C));}
/* the same on a grid of C columns (the charted map's, for the sites as it laid them out: SITES) */
function hexDistIn(a,b,C){const ar=Math.floor(a/C),ac=a%C,br=Math.floor(b/C),bc=b%C;const dq=(ac-(ar-(ar&1))/2)-(bc-(br-(br&1))/2),dr=ar-br,f=q=>(Math.abs(q)+Math.abs(dr)+Math.abs(q+dr))/2;return Math.min(f(dq),f(dq-C),f(dq+C));}
function cellAt(x,y){
  x=((x%MAP_PW)+MAP_PW)%MAP_PW;
  const fr=(y-HEX_R)/(1.5*HEX_R),fq=(x-HEX_W/2)/HEX_W-fr/2,fs=-fq-fr;
  let q=Math.round(fq),r=Math.round(fr);const s=Math.round(fs);
  const dq=Math.abs(q-fq),dr=Math.abs(r-fr),ds=Math.abs(s-fs);
  if(dq>dr&&dq>ds)q=-r-s;else if(dr>ds)r=-q-s;
  const c=((q+(r-(r&1))/2)%MAP.COLS+MAP.COLS)%MAP.COLS;
  return r<0||r>=MAP.ROWS?-1:r*MAP.COLS+c;
}
function landName(i){const k=MAP.comp[i],c=k>=0?MAP.comps[k]:null;return c&&c.name?c.name:'a remote islet';}
function placePhrase(i){if(isLake(i))return 'on a lake in '+lakeShore(i);let mr='';try{if(MAP.T[i]===4)mr=mrName(i);}catch(e){mr='';}if(mr)return mrIn(mr);const k=MAP.comp[i],c=k>=0?MAP.comps[k]:null;return c&&c.name?placeIn(i)+' '+c.name:'on a remote islet';}
/* the Cartographer's Pack's map colours (UNLOCKS hx-…, see the pack): a nation shows one only while it holds it */
const CTG_MC={'#2B4C7E':['hx-prussian','Prussian Blue'],'#A3243B':['hx-carmine','Carmine'],'#6B7F2A':['hx-sap','Sap Green']};
/* which pack a map colour comes from: CTG_MC was the Cartographer's alone, and later packs add their own to it */
const mcPackOf=c=>{const id=(CTG_MC[c]||[])[0];try{return (UNLOCKS[id]||{}).src||'cartopack';}catch(e){return 'cartopack';}};
/* the 100-nation gift (see that section): n.m100 holds the boxes opened as bits, 1 the supplies (M100_N of every
   material), 2 the Triumph regalia, whose map colour is M100_MC. Kept here, ahead of everything that asks. */
const M100_N=100,M100_MC='#7A1F5C',M100_MCN='Triumph Purple';
const m100Bits=n=>n&&Number.isInteger(n.m100)?n.m100&3:0;
const m100Got=n=>!!n&&!n.npc&&(m100Bits(n)&2)===2;
/* the 200-nation gift, the same way: n.m200 bits, 1 the supplies (M200_N of every material), 2 the Platinum regalia,
   whose map colour is M200_MC */
const M200_N=200,M200_MC='#8EA4BC',M200_MCN='Moonstone';
const m200Bits=n=>n&&Number.isInteger(n.m200)?n.m200&3:0;
const m200Got=n=>!!n&&!n.npc&&(m200Bits(n)&2)===2;
/* and the 300-nation gift: n.m300 bits, 1 the supplies (M300_N of every material), 2 the Tercentenary regalia,
   whose map colour is M300_MC */
const M300_N=300,M300_MC='#6E2639',M300_MCN='Porphyry';
const m300Bits=n=>n&&Number.isInteger(n.m300)?n.m300&3:0;
const m300Got=n=>!!n&&!n.npc&&(m300Bits(n)&2)===2;
/* and the 400-nation gift: n.m400 bits, 1 the supplies (M400_N of every material and M400_AU gold bars), 2 the silver
   achievement, 4 the Quadringenary regalia, 8 the office pack (OFC_M4) */
const M400_N=400,M400_AU=2;
const m400Bits=n=>n&&Number.isInteger(n.m400)?n.m400&15:0;
const m400Got=n=>!!n&&!n.npc&&(m400Bits(n)&4)===4;
/* and the 750-nation gift: n.m750 bits, 1 the supplies (M750_N of every material), 2 the gold (M750_AU bars), 4 the
   Diamond regalia, whose two map colours are M750_MC (Canary) and M750_MC2 (Ice Blue) */
const M750_N=300,M750_AU=7,M750_MC='#FFE23B',M750_MCN='Canary',M750_MC2='#7FDBE6',M750_MC2N='Ice Blue';
const m750Bits=n=>n&&Number.isInteger(n.m750)?n.m750&7:0;
const m750Got=n=>!!n&&!n.npc&&(m750Bits(n)&4)===4;
/* and the 1,000-nation gift (game/parts/js/2026-12-17-nation-gift-1000.js): n.m1000 bits, 1 the supplies (M1000_N of
   every material), 2 the gold (M1000_AU bars), 4 the Pearl regalia, whose map colour is M1000_MC (Pearl Orchid), and since
   20 December 2026 8 the Club week, 16 the achievement One of the Thousand and 32 the time capsule */
const M1000_N=400,M1000_AU=10,M1000_MC='#F2A1EF',M1000_MCN='Pearl Orchid';
const m1000Bits=n=>n&&Number.isInteger(n.m1000)?n.m1000&63:0;
const m1000Got=n=>!!n&&!n.npc&&(m1000Bits(n)&4)===4;
/* and the 8.3 billion citizens gift: n.cz83 1 once its box is opened (the obsidian achievement and the Multitudo card
   pattern); CZ83_P is the milestone in millions of people, as the summaries keep them */
const CZ83_P=8300;
const cz83Got=n=>!!n&&!n.npc&&n.cz83===1;
/* and the New Year 2027 gift (game/parts/js/2026-12-13-new-year-gift.js): n.ny27 bits, 1 the New Year's Eve Gala office,
   2 the card pattern and the letter paper, 4 the map colour (NY27_MC) and the border, 8 the toasting flutes and the
   Fireworks flag pattern, 16 the passport's stamp, pages, print and UV mark */
const NY27_MC='#FF3FA4',NY27_MCN='Firework Pink';
const ny27Bits=n=>n&&Number.isInteger(n.ny27)?n.ny27&31:0;
const ny27Has=(n,k)=>!!n&&!n.npc&&(ny27Bits(n)&k)===k;
const mcGiftName=c=>c===M100_MC?M100_MCN:c===M200_MC?M200_MCN:c===M300_MC?M300_MCN:c===NY27_MC?NY27_MCN:c===M750_MC?M750_MCN:c===M750_MC2?M750_MC2N:c===M1000_MC?M1000_MCN:'';
/* may this nation wear this map colour: the pack's while held, the gifts' once their box is open, any other always */
function ctgMcOk(n,c){if(c===M100_MC)return m100Got(n);if(c===M200_MC)return m200Got(n);if(c===M300_MC)return m300Got(n);if(c===NY27_MC)return ny27Has(n,4);if(c===M750_MC||c===M750_MC2)return m750Got(n);if(c===M1000_MC)return m1000Got(n);const m=CTG_MC[c];if(!m)return true;try{return !!czHolds(n,m[0],n&&n.cz);}catch(e){return false;}}
function nationColor(n){const c=safeColor(n&&n.mapc,'');return (c&&ctgMcOk(n,c)?c:'')||mapColor(n&&n.flag);}
function mapColor(f){
  const cs=(f&&Array.isArray(f.c))?f.c:DEF_FLAG.c;
  for(const c of cs){const v=safeColor(c,'');if(!v)continue;const l=(0.2126*parseInt(v.slice(1,3),16)+0.7152*parseInt(v.slice(3,5),16)+0.0722*parseInt(v.slice(5,7),16))/255;if(l>0.16&&l<0.9)return v;}
  return '#57A6DE';
}
const hlt=(a,b)=>a[0]<b[0]||(a[0]===b[0]&&(a[1]<b[1]||(a[1]===b[1]&&a[2]<b[2])));
function hpush(h,x){h.push(x);let i=h.length-1;while(i>0){const p=(i-1)>>1;if(!hlt(h[i],h[p]))break;const t=h[p];h[p]=h[i];h[i]=t;i=p;}}
function hpop(h){const top=h[0],last=h.pop();if(h.length){h[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<h.length&&hlt(h[l],h[m]))m=l;if(r<h.length&&hlt(h[r],h[m]))m=r;if(m===i)break;const t=h[m];h[m]=h[i];h[i]=t;i=m;}}return top;}

