/* ───────── Round 13, RD: the map's calendar follows the real date ─────────
   seaPhase, seaInfo and flSeason (in the seasons and fleeting-finds modules) now read the real date in UTC.
   Here: the words How to play uses for it, and the Four Seasons Rosette. With seasons of three months and
   parties forgotten after a week (n.fl), the nation keeps the time of its latest claimed seasonal find in each
   season in n.flS = [spring, summer, autumn, winter] (ms since the epoch, 0 for none; optional, four numbers).
   The rosette asks for all four within twelve months (366 days). */
const FLS_WIN=366*DAY;
function flsNorm(a){
  if(!Array.isArray(a)||a.length!==4)return null;const lim=Math.max(Date.now(),flNow())+FL_H;
  const out=a.map(v=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=lim?Math.round(v):0);return out.some(v=>v>0)?out:null;
}
/* the latest claim in each season: the saved times, and the parties still remembered (a place won, a seasonal kind) */
function flsTimes(n){
  const out=(n&&flsNorm(n.flS))||[0,0,0,0];
  for(const e of (n&&Array.isArray(n.fl)?n.fl:[])){if(!e||!(e.p>0)||!Number.isFinite(e.a)||!FL_KINDS[e.kd])continue;const s=FL_KINDS[e.kd].sea;if(s!=null&&s>=0&&s<4&&e.a>out[s])out[s]=e.a;}
  return out;
}
/* how many of the four seasons have a claim within the last twelve months */
function flsCount(n,X){const now=(X&&X.now)||Date.now();return flsTimes(n).filter(t=>t>0&&now-t<=FLS_WIN).length;}
NORM_HOOKS.push((n,d)=>{const v=flsNorm(d&&d.flS);if(v)n.flS=v;else delete n.flS;});
COMMIT_HOOKS.push((n,old,now)=>{if(!n||n.npc)return [];const v=flsTimes(n);if(v.some(x=>x>0))n.flS=v;else delete n.flS;return [];});

/* How to play, Seasons and weather: where the year stands, and the hemispheres */
function seaHelpNow(){
  try{const I=seaInfo();return `Today is <b>${I.day} ${esc(I.month)}</b>, ${esc(I.sub.toLowerCase())}, and ${esc(seaNextText(I).replace(/^./,c=>c.toLowerCase()))}`;}catch(e){return '';}
}
function seaHelpHemi(){
  let cross=[];try{cross=REGIONS.filter(r=>r.geo&&Array.isArray(r.geo.lat)&&Math.min(...r.geo.lat)<0&&Math.max(...r.geo.lat)>0).map(r=>r.the||r.name);}catch(e){}
  const me=cap1(REG.the||REGION);
  if(seaHemi()<0)return `${me} lies south of the equator, so its seasons run the other way round: summer from December to February, winter from June to August.`;
  if(seaCrosses())return `${me} crosses the equator. Its calendar keeps the northern seasons, as every region does unless all its land lies south of the line. South of the equator the seasons run the other way round, though this close to it they barely change the weather; the forecast under the map gives both.`;
  return `${me} lies north of the equator, like nearly every region${cross.length?`: only ${list(cross)} ${cross.length>1?'cross':'crosses'} it, and south of the line the seasons run the other way round`:''}.`;
}

/* ───────── the cabinet as a state dossier (Round 13, CV) ───────── */
/* Each person has a portrait medallion: an engraved bust in profile, drawn from their name, inside a
   guilloche ring inked by portfolio (the leader's is gilt and beaded). Skill is a calm meter with a word,
   loyalty a slim gauge with its word and colour, traits are quiet chips that explain themselves on hover,
   focus or tap, and effects are small ledgers. The four great offices lead; phones get compact rows that
   open. Nothing is saved: which rows are open lives in S only. */
const CV_SKILL=['','Novice','Capable','Able','Distinguished','Exceptional'];
const CV_GREAT=['fin','def','for','int'];
const CV_TONE={genius:1,workaholic:1,honest:1,loyal:1,beloved:1,showman:1,penny:1,corrupt:-1,gaffe:-1,ambitious:-1};
const cvDept=pf=>PF[pf][1].replace(/^the /,'');
const cvLoyK=v=>v>=70?'dev':v>=45?'std':v>=20?'rst':'plt';
const cvDay=t=>{try{return new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});}catch(e){return '';}};
const cvMinAge=(m,now)=>m.ag+Math.floor(Math.max(0,now-(m.t||now))/AGE_MS);
/* a governor's ink: the province's tint, deepened towards the ink so it reads on paper in both themes */
function cvGovInk(c){c=/^#[0-9a-f]{6}$/i.test(String(c))?c:'#57A6DE';return `color-mix(in srgb,${c} 58%,var(--ink))`;}
/* the approval rating the Statistics page shows, from the census */
function govApproval(s){return clamp(s.happy*0.45+(100-s.corrupt)*0.25+s.pol*0.1+s.civil*0.05+(s.wealth-50)*0.15+10,3,97);}

/* ── the engraving that never changes (rings, hatching, the leader's rosette) is drawn once, as mask
   images in one small stylesheet, and inked with the portfolio's colour: nothing to rebuild on a redraw ── */
const cvF=v=>Math.round(v*10)/10;let cvMasksOn=false;
function cvMasks(){
  if(cvMasksOn&&document.getElementById('cv-masks'))return;cvMasksOn=true;
  if(typeof document==='undefined'||!document.head||document.getElementById('cv-masks'))return;
  const url=svg=>`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'+svg+'</svg>')}")`;
  const wave=(m,R,a,N)=>{let d='';for(const ph of [0,2.0944,4.1888]){for(let i=0;i<=N;i++){const t=i/N*6.28319,r=R+a*Math.sin(m*t+ph);d+=(i?'L':'M')+cvF(50+r*Math.cos(t))+' '+cvF(50+r*Math.sin(t));}d+='Z';}return d;};
  let h='';for(let y=15.2;y<85;y+=2.3){const w=Math.sqrt(Math.max(0,36.5*36.5-(y-50)*(y-50)));h+=`M${cvF(50-w)} ${cvF(y)}H${cvF(50+w)}`;}
  /* the disc's tint and hatching sit under the bust; the ring and rim over its edge */
  const disc=`<circle cx="50" cy="50" r="36.4" fill-opacity=".07"/><path d="${h}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".55"/>`;
  const ring=(m,w,lead)=>`<circle cx="50" cy="50" r="48.7" fill="none" stroke="#000" stroke-width="${lead?1.5:1.3}"/><path d="${wave(m,42.9,3.9,m*8)}" fill="none" stroke="#000" stroke-width="${w}" stroke-linejoin="round"/>`
    +(lead?'<circle cx="50" cy="50" r="38.2" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="0 3"/>':`<circle cx="50" cy="50" r="38.4" fill="none" stroke="#000" stroke-width="${cvF(w*1.4)}"/>`)
    +'<circle cx="50" cy="50" r="36.4" fill="none" stroke="#000" stroke-width="1.2"/>';
  let rose='';const P=(f,N)=>{for(let i=0;i<=N;i++){const [x,y]=f(i/N*6.28319);rose+=(i?'L':'M')+cvF(50+x)+' '+cvF(50+y);}rose+='Z';};
  for(const [R,a,m] of [[46,2.1,44],[37,2.5,34]])for(const ph of [0,2.0944,4.1888])P(t=>{const r=R+a*Math.sin(m*t+ph);return [r*Math.cos(t),r*Math.sin(t)];},m*5);
  const A=17,B=10,k=6;for(let j=0;j<12;j++){const rot=j/12*6.28319/(k+1);P(t=>{const x0=A*Math.cos(t)+B*Math.cos(k*t),y0=A*Math.sin(t)-B*Math.sin(k*t);return [x0*Math.cos(rot)-y0*Math.sin(rot),x0*Math.sin(rot)+y0*Math.cos(rot)];},96);}
  const mk=(sel,u)=>`${sel}{-webkit-mask:${u} center/100% 100% no-repeat;mask:${u} center/100% 100% no-repeat}`;
  document.head.insertAdjacentHTML('beforeend',`<style id="cv-masks">${mk('.cv-med::before',url(disc))}${mk('.cv-med::after',url(ring(24,.6)))}${mk('.cv-med-s::after,.cv-med-g::after',url(ring(16,.85)))}${mk('.cv-med-l::after',url(ring(30,.55,1)))}${mk('.cv-rose',url(`<path d="${rose}" fill="none" stroke="#000" stroke-width=".3"/><circle cx="50" cy="50" r="29" fill="none" stroke="#000" stroke-width=".4"/><circle cx="50" cy="50" r="49.3" fill="none" stroke="#000" stroke-width=".5"/>`))}<\/style>`);
}

/* ── a bust in profile, deterministic from a name: hair, collar and features vary ── */
const CV_BUSTS=new Map();
function cvSmooth(P){
  const n=P.length,q=i=>P[(i+n)%n];let d=`M${cvF(P[0][0])} ${cvF(P[0][1])}`;
  for(let i=0;i<n;i++){const a=q(i-1),b=q(i),c=q(i+1),e=q(i+2);
    d+=`C${cvF(b[0]+(c[0]-a[0])/6)} ${cvF(b[1]+(c[1]-a[1])/6)} ${cvF(c[0]-(e[0]-b[0])/6)} ${cvF(c[1]-(e[1]-b[1])/6)} ${cvF(c[0])} ${cvF(c[1])}`;}
  return d+'Z';
}
function cvBust(seed){
  const key=String(seed);if(CV_BUSTS.has(key))return CV_BUSTS.get(key);
  const r=rng(hash('cvbust:'+key)),j=a=>(r()*2-1)*a;
  const hair=Math.floor(r()*6),col=Math.floor(r()*3),nose=j(1.1),chin=j(.9),brow=j(.6),nk=j(1),bk=j(1);
  /* the back of the head and the crown, by hair */
  const crown={
    0:[[35.5+bk,34.5],[40.5,27.5],[48.5,24],[56.5,25.6],[61.3,30.6]],
    1:[[35.2+bk,34.8],[40.5,27.6],[48.5,24.2],[56.5,25.8],[61.3,30.6]],
    2:[[34.4+bk,34],[40,27],[48.5,23.6],[56.8,25.3],[61.4,30.4]],
    3:[[33.4+bk,33.6],[39,25.4],[48.5,21.8],[57.6,23.6],[61.8,29.6]],
    4:[[35.6+bk,35],[40.8,28.4],[48.5,25.3],[56,27.2],[61,31.6]],
    5:[[35.3+bk,34.6],[40.4,27.3],[48.8,23.4],[57.8,23.4],[62.4,28.8]]}[hair];
  const back=hair===2?[[23,76.4],[31,72.6],[30.6,64.5],[31.4,55.5],[32.6+bk*.6,45.5]]:[[24.4,75.4],[37.4+nk*.3,69.6],[39+nk*.3,62.2],[35.6+bk,55],[33.4+bk,45]];
  const face=[[63.6+brow,37],[62.9,40.2],[67.4+nose,45.5],[64.2,47.6],[64.9,49.7],[63.9,51],[64.5,52.5],[62.8,54.3],[63.6+chin,57.2],[60.2,60],[56.6+nk*.3,61],[56.4+nk*.3,66.5],[60,71.6],[72.6,77],[90,85.6],[98,101],[2,101],[8,85.4]];
  const P=[...back,...crown,...face];
  let d=cvSmooth(P);
  if(hair===1){const cx=35.2+bk,cy=32.4,rr=5.2;d+=`M${cvF(cx-rr)} ${cy}A${rr} ${rr} 0 1 1 ${cvF(cx+rr)} ${cy}A${rr} ${rr} 0 1 1 ${cvF(cx-rr)} ${cy}Z`;}
  /* the hair alone, for silver hair in later years: the crown and back above a hairline */
  const hl=hair===2?[[60,31.2],[57.2,34],[55.2,38.6],[54.2,44],[53.2,50],[51,56.2],[46.6,63],[40.6,68.6],[34.6,71.2]]:[[60,31.2],[57.4,33.6],[55.4,37.6],[54.6,43.4],[52.8,42.4],[50.2,40.2],[47.2,40.4],[45.6,43.6],[45.2,49],[43.4,54.8],[40.8,59.8]];
  const hp=hair===4?[[36.2+bk,38.6],[33.4+bk,45],[35.6+bk,55],[39,61],[40.8,57.4],[39.2,50],[38.8,43.4]]:[...(hair===2?[[30.8,72],[30.6,64.5],[31.4,55.5],[32.6+bk*.6,45.5]]:[[38.8,61],[35.6+bk,55],[33.4+bk,45]]),...crown,...hl];
  let h=cvSmooth(hp);if(hair===1){const cx=35.2+bk,cy=32.4,rr=5.2;h+=`M${cvF(cx-rr)} ${cy}A${rr} ${rr} 0 1 1 ${cvF(cx+rr)} ${cy}A${rr} ${rr} 0 1 1 ${cvF(cx-rr)} ${cy}Z`;}
  /* light details, cut into the bust: the ear, the collar, a few engraved contours on the shoulders */
  const L=(d,w,a)=>`<path class="l" d="${d}" stroke-width="${w}" stroke-opacity="${a||.62}"/>`;
  let x=hair===2?'':L('M47.6 42.6c2.6-1 3.6 1 3.4 3.4-.2 2.2-1.6 3-3 3.2',.9);
  x+=col===0?'<path class="f" d="M56.6 65.6L61.6 72.2 58 73.6 54.8 67Z"/>'+L('M58.4 73.8Q62.6 79 64 86',.9)
    :col===1?L('M37.6 68.4Q47 72.8 57.2 66.4',2.2):L('M30 76.2Q45 84.4 63.4 73.8',1.2);
  x+=L('M18 87Q30 78.5 44 77.6M17 92Q31 83 46 82.4M19 97Q33 88.2 49 87.6',.55,.2);
  const o={d,h,x};CV_BUSTS.set(key,o);return o;
}
/* where the bust sits in the medallion (7% smaller and a little higher since 31 December 2026: the ring cut most of the clothes off) */
const CV_FIT='translate(1.2 -2.6)';
/* the medallion. o: seed, cls, ink (a css colour), lead, vac, plot, old */
function cvMed(o){
  cvMasks();
  return `<span class="cv-med${o.cls?' '+o.cls:''}${o.vac?' vac':''}"${o.ink||o.pi?` style="--pc:${o.ink||o.pi}"`:''} aria-hidden="true">${o.vac?'<i class="cv-b"></i>':(b=>`<span class="cv-bw"><svg viewBox="13.6 13.6 72.8 72.8" focusable="false"><g transform="${CV_FIT}"><path d="${b.d}"/>${o.old?`<path class="g" d="${b.h}"/>`:''}${b.x}</g></svg></span>`)(cvBust(o.seed))}${o.plot?CV_SEAL:''}</span>`;
}
const CV_SEAL=(()=>{let d='';for(let i=0;i<24;i++){const a=i/24*6.28319-1.5708,r=i%2?8.4:10;d+=(i?'L':'M')+cvF(10+r*Math.cos(a))+' '+cvF(10+r*Math.sin(a));}
  return `<span class="cv-seal"><svg viewBox="0 0 20 20" focusable="false"><path d="${d}Z"/><circle cx="10" cy="10" r="5.9" fill="none" class="cv-sl-r"/><rect x="9.1" y="5.6" width="1.8" height="5.6" rx=".9" class="cv-sl-m"/><circle cx="10" cy="13.4" r="1.05" class="cv-sl-m"/></svg></span>`;})();

/* ── pieces: skill meter, loyalty gauge, trait chips, ledgers ── */
function cvSkillMeter(k){k=clamp(Math.round(k)||1,1,5);return `<span class="skill cv-skm" role="img" aria-label="Skill ${k} of 5: ${CV_SKILL[k]}"><span class="cv-seg" style="--k:${k}"></span><em>${CV_SKILL[k]}</em></span>`;}
function cvSkill(k,delta){
  return `<div class="cv-stat cv-sk"><span class="cv-sl">Skill</span><span class="cv-sw">${CV_SKILL[k]}${delta?` <span class="cv-dl ${delta>0?'up':'dn'}" title="Compared with the minister in office">${delta>0?'+':'−'}${Math.abs(delta)}</span>`:''}</span>
    <span class="cv-seg" style="--k:${k}" role="img" aria-label="Skill ${k} of 5: ${CV_SKILL[k]}"></span></div>`;
}
function cvLoy(v,label){
  const k=cvLoyK(v),w=loyaltyWord(v);
  return `<div class="cv-stat cv-loy cv-${k}"><span class="cv-sl">${label||'Loyalty'}</span><span class="cv-sw"><span class="loy-t${v<20?' low':''}">${w}</span> <span class="cv-num">${Math.round(v)}</span></span>
    <span class="cv-gauge" role="img" aria-label="Loyalty ${Math.round(v)} of 100: ${w}"><i style="width:${clamp(Math.round(v),0,100)}%"></i></span></div>`;
}
function cvTraits(tr,uid,src){
  src=src||TRAITS;
  if(!tr.length)return '<div class="traits cv-traits"><span class="cv-nt">No marked traits</span></div>';
  return `<div class="traits cv-traits">${tr.map(t=>{const T=src[t];if(!T)return '';const id=`cv-tr-${uid}-${t}`,tone=CV_TONE[t]>0?'up':CV_TONE[t]<0?'dn':'mx';
    return `<button type="button" class="cv-tr trait t-${tone}" id="${id}" data-act="cv-tr" aria-expanded="false" aria-describedby="${id}-t">${esc(T[0])}</button><span class="cv-tip" role="tooltip" id="${id}-t"><b>${esc(T[0])}.</b> ${esc(T[1])}</span>`;}).join('')}</div>`;
}
/* an effects object as ledger rows: [label, value, good, note] */
function cvFxRows(z,build){
  const out=[],sg=v=>v>0?'+':'−',pc=v=>sg(v)+Math.round(Math.abs(v)*100)+'%';
  if(Math.abs(z.prosper)>=0.005)out.push(['Economy',pc(z.prosper),z.prosper>0]);
  if(Math.abs(z.army)>=0.005)out.push(['Army',pc(z.army),z.army>0]);
  if(Math.abs(z.growth)>=0.005)out.push(['Growth',pc(z.growth),z.growth>0]);
  if(Math.abs(z.def)>=0.005)out.push(['Defences',pc(z.def),z.def>0,'hexes '+Math.round(Math.abs(z.def)*100)+'% '+(z.def>0?'harder':'easier')+' to take']);
  const b=build?z.build-1:z.build;if(Math.abs(b)>=0.005)out.push(['Build times',pc(b),b<0]);
  const c=build?z.cost-1:z.cost;if(Math.abs(c)>=0.005)out.push(['Building costs',pc(c),c<0]);
  if(Math.abs(z.aff)>=0.5)out.push(['Affinity',sg(z.aff)+Math.round(Math.abs(z.aff)),z.aff>0,'with computer nations']);
  if(Math.abs(z.games)>=0.5)out.push(['Games scores',sg(z.games)+Math.round(Math.abs(z.games)),z.games>0]);
  return out;
}
function cvLedger(rows,none){
  if(!rows.length)return `<p class="cv-none">${none||'An average pair of hands: no effect either way.'}</p>`;
  return `<ul class="cv-led" aria-label="Effects">${rows.map(([k,v,g,note])=>`<li${note?` title="${k} ${v}: ${note}"`:''}><span class="cv-lk">${k}${note?`<span class="u-sr"> ${note}</span>`:''}</span><span class="cv-ld" aria-hidden="true"></span><b class="${g?'up':'dn'}">${v}</b></li>`).join('')}</ul>`;
}

/* ── the head of government ── */
function cvLeader(n,now){
  const age=leaderAge(n),named=!!n.ruler,appr=Math.round(govApproval(n.s)),ak=appr>=55?'dev':appr>=35?'std':'plt';
  const since=typeof n.lt==='number'&&n.lt>0?n.lt:0;
  return `<article class="leader cv-lead" aria-labelledby="cv-lead-n"${ptInk(n)?` style="--cv-lead:${ptInk(n)}"`:''}>
    <i class="cv-rose" aria-hidden="true"></i>
    ${cvMed(ptLead(n,{cls:'cv-med-l',lead:1,big:1}))}
    <div class="cv-lead-id">
      <p class="eyebrow">Head of government</p>
      <h3 class="leader-n${named?' named':''}" id="cv-lead-n"><span class="cv-title">${esc(n.leader)}</span>${named?` <span class="cv-ruler">${esc(n.ruler)}${ptNick(n)?` <em class="pt-nk">${esc(ptNick(n))}</em>`:''}</span>`:''}</h3>${named?`<p class="pt-cap">${esc(ptCaption(n))}</p>`:''}
      ${named?'':`<p class="cv-unnamed">Not yet named. <button type="button" class="linkish small" id="cv-name" data-act="cv-name" data-sg-tab="nation">Give your ${esc(String(n.leader||'leader').toLowerCase())} a name in Settings</button></p>`}
    </div>
    <div class="cv-lead-f">
      <dl class="cv-facts">
        <div><dt>Age</dt><dd>${age}${age>=RETIRE_LEADER-4?` <small>retires at ${RETIRE_LEADER}</small>`:''}</dd></div>
        ${since?`<div><dt>In office since</dt><dd>${fmtDate(since)}</dd></div>`:''}
        <div><dt>Approval</dt><dd>${appr}% <span class="cv-gauge cv-${ak}" role="img" aria-label="Approval ${appr} of 100"><i style="width:${appr}%"></i></span></dd></div>
      </dl>
      ${age>=SUCCESSION_AGE?'<p class="cv-succ"><span class="chip">Succession</span> The question of who comes next is in the air.</p>':''}
      <p class="hint cv-lead-note">Leaders grow a year older every two days. From ${SUCCESSION_AGE}, edicts about the succession start to arrive, and at ${RETIRE_LEADER} the leader retires.</p>
      <button type="button" class="linkish small pt-edit" id="pt-edit-lead" data-act="pt-edit" data-v="lead">Edit portrait</button>
    </div>
  </article>`;
}

/* ── the cabinet in sum, and how loyalty works ── */
function cvSummary(n,cab){
  const rows=cvFxRows(cabFxOnly(n),true),cnt={dev:0,std:0,rst:0,plt:0};
  for(const pf of PF_KEYS)if(cab[pf])cnt[cvLoyK(cab[pf].lo)]++;
  const low=PF_KEYS.filter(pf=>cab[pf]&&cab[pf].lo<20);
  const tally=[['dev','devoted'],['std','steady'],['rst','restless'],['plt','plotting']].filter(([k])=>cnt[k]).map(([k,w])=>`<span class="cv-${k}"><i class="cv-dot"></i>${cnt[k]} ${w}</span>`).join('');
  return `<div class="cv-sum">
    <p class="lbl" id="cv-sum-h">The cabinet’s combined effect</p>
    ${rows.length?`<dl class="cv-sum-l" aria-labelledby="cv-sum-h">${rows.map(([k,v,g,note])=>`<div><dt>${k}${note?` <small>${note}</small>`:''}</dt><dd class="${g?'up':'dn'}">${v}</dd></div>`).join('')}</dl>`:'<p class="cv-none">No strong effects either way: an average cabinet.</p>'}
  </div>
  <details class="loy-note cv-how" id="cv-how"${S.cvHow?' open':''}><summary><span class="cv-how-h">How loyalty works</span><span class="cv-tally">${tally}</span></summary>
    <div class="cv-how-b"><ol class="cv-scale" aria-label="Loyalty bands">
      <li class="cv-dev"><i class="cv-dot"></i><b>Devoted</b> 70 to 100</li><li class="cv-std"><i class="cv-dot"></i><b>Steady</b> 45 to 69</li><li class="cv-rst"><i class="cv-dot"></i><b>Restless</b> 20 to 44</li><li class="cv-plt"><i class="cv-dot"></i><b>Plotting</b> below 20</li></ol>
    <p>A plotting minister’s skill counts half, and every ${RESIGN_SLOT/3600e3} hours there is a one-in-five chance they resign. Edicts and sackings move loyalty. Loyal ministers never fall below 50, and Honest ones never below 30.</p></div>
  </details>
  ${low.length?`<p class="war-msg cv-plotmsg">${list(low.map(pf=>`<b>${esc(cab[pf].nm)}</b> (${PF[pf][2]})`))} ${low.length===1?'is':'are'} plotting and may resign.</p>`:''}`;
}

/* ── a minister's card: a portrait card on wide screens, a row that opens on phones ── */
/* renaming a minister or a mayor: plain words, at most 40 characters */
function offNm(v){return String(v||'').replace(/[\u0000-\u001f\u007f<>{}]/g,'').replace(/\s+/g,' ').trim().slice(0,40);}
function renForm(k,id,v,who){return `<form class="row ren-f" data-ren="${k}" data-id="${esc(id)}"><label class="u-sr" for="ren-${k}-${esc(id)}">New name for ${esc(who)}</label><input class="input" id="ren-${k}-${esc(id)}" maxlength="40" value="${esc(v)}" autocomplete="off"><button class="btn small-btn" type="submit">Save</button><button class="linkish small" type="button" data-act="ren-no">Cancel</button></form>`;}
function renSave(k,id,raw){
  const nm=offNm(raw);if(nm.length<2){toast('A name needs at least two letters.');return;}
  const n=clone(S.nation);let old;
  if(k==='min'){n.cab=n.cab||clone(cabOf(n));const m=n.cab[id];if(!m)return;old=m.nm;m.nm=nm;}
  else{ensureCities(n);const c=n.cities.find(x=>x.id===id);if(!c||!c.my)return;old=c.my.nm;c.my.nm=nm;}
  S.renK=null;if(old!==nm){commit(n);toast(`${old} is now known as ${nm}.`);}render();
}
document.addEventListener('submit',e=>{const f=e.target;if(!f||!f.dataset||!f.dataset.ren)return;e.preventDefault();const i=f.querySelector('input');renSave(f.dataset.ren,f.dataset.id,i?i.value:'');});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='ren-no'){S.renK=null;render();return;}
  if(a==='ren'){S.renK=el.dataset.k+':'+el.dataset.id;render();setTimeout(()=>{const i=document.getElementById('ren-'+el.dataset.k+'-'+el.dataset.id);if(i){i.focus();i.select();}},30);}
});
function cvCard(pf,m,n,now){
  const pick=S.cabPick===pf,open=!!(S.cvOpen&&S.cvOpen[pf])||pick,role=PF[pf][2];
  const head=(nm,brief,sub)=>`<header class="cv-mh">${m?cvMed(ptMin(n,pf,m,now,{cls:'cv-med-m',plot:m.lo<20})):cvMed({cls:'cv-med-m',vac:1})}
      <div class="cv-mid"><p class="cv-pf">${cvDept(pf)}</p><h4 class="min-n" id="cv-n-${pf}"><span class="u-sr">${role}: </span>${nm}</h4>${sub}<p class="cv-brief">${brief}</p></div>
      <button type="button" class="cv-tog" id="cv-tog-${pf}" data-act="cv-tog" data-pf="${pf}" aria-expanded="${open}" aria-controls="cv-b-${pf}"><span class="u-sr">Details of the ${role}</span></button></header>`;
  const btn=`<button type="button" class="linkish small cv-rep" id="cv-pick-${pf}" data-act="cab-pick" data-pf="${pf}" aria-expanded="${pick}"${pick?` aria-controls="cv-cands-${pf}"`:''}>${pick?(m?'Keep '+esc(m.nm.split(' ')[0]):'Close'):m?'Replace…':'Appoint…'}</button>`;
  if(!m)return `<article class="min cv-min vacant${open?' open':''}${pick?' picking':''}" id="cv-m-${pf}" style="--pc:var(--cv-${pf})">
    ${head('<span class="cv-vac">Vacant</span>','No minister in office','')}
    <div class="cv-mb" id="cv-b-${pf}"><p class="cv-none">No one holds this office, so the department runs at an average pace.</p><div class="cv-act">${btn}</div></div></article>`;
  const age=cvMinAge(m,now),k=cvLoyK(m.lo),fx=cvFxRows(minFx(pf,m),false);
  const ageT=`Age ${age}`+(age>=RETIRE_MIN-4?` · <span class="cv-ret">retires at ${RETIRE_MIN}</span>`:m.t>0?` · since ${cvDay(m.t)}`:'');
  return `<article class="min cv-min cv-${k}${open?' open':''}${pick?' picking':''}${m.lo<20?' cv-plot':''}" id="cv-m-${pf}" style="--pc:var(--cv-${pf})">
    ${head(esc(m.nm),`${CV_SKILL[m.sk]} · <span class="cv-bl"><i class="cv-dot"></i>${loyaltyWord(m.lo)}</span>`,`<p class="cv-age">${ageT}</p>`)}
    <div class="cv-mb" id="cv-b-${pf}">
      <p class="cv-age cv-age-p">${ageT}</p>
      ${cvSkill(m.sk)}${cvLoy(m.lo)}
      ${cvTraits(m.tr,pf)}
      ${cvLedger(fx)}
      ${m.lo<20?'<p class="cv-warn">Plotting: their skill counts half, and they may resign.</p>':''}
      ${S.renK==='min:'+pf?renForm('min',pf,m.nm,role):''}<div class="cv-act">${btn}<button type="button" class="linkish small pt-edit-m" id="pt-edit-${pf}" data-act="pt-edit" data-v="${pf}">Edit portrait</button> <button type="button" class="linkish small" id="cv-ren-${pf}" data-act="ren" data-k="min" data-id="${pf}">Rename</button>${gvCalmBtn(pf,m,n)}</div>
    </div>
  </article>`;
}

/* ── replacing: the minister in office beside three candidates, row by row ── */
function cvCost(n,pf,m){
  if(!m)return 'The office is vacant, so appointing upsets nobody.';
  const cab=cabOf(n),hit=m.tr.includes('beloved')?5:3,amb=PF_KEYS.filter(p=>p!==pf&&cab[p]&&cab[p].tr.includes('ambitious'));
  let s=`Appointing one dismisses ${m.nm}. The other ministers lose ${hit} loyalty${amb.length?`, and ${list(amb.map(p=>cab[p].nm))}, being ambitious, ${amb.length===1?'loses':'lose'} ${hit+6}`:''}.`;
  if(m.tr.includes('beloved'))s+=' Sacking a beloved minister also costs happiness.';
  const wait=(n.cabAt||0)+SACK_MS-Date.now();if(wait>0)s+=` The press will not stand for another sacking for ${fmtDur(wait)}.`;
  return s;
}
function cvCol(pf,x,j,cur,now){
  const isNow=j==='now',uid=pf+'-'+(isNow?'n':'c'+j),age=isNow?cvMinAge(x,now):x.ag;
  return `<div class="${isNow?'cv-now':'cand'} cv-col" role="group" aria-labelledby="cv-cn-${uid}">
    <div class="cv-ch">${cvMed(isNow?ptMin(S.nation,pf,x,now,{cls:'cv-med-s',small:1,plot:x.lo<20}):ptCand(S.nation,x,age,{cls:'cv-med-s',small:1,plot:x.lo<20,pi:`var(--cv-${pf})`}))}<div class="cv-cid"><p class="cv-ck">${isNow?'In office':'Candidate '+(j+1)}</p><p class="cv-cn" id="cv-cn-${uid}">${esc(x.nm)}</p><p class="cv-age">Age ${age}</p></div></div>
    ${cvSkill(x.sk,!isNow&&cur?x.sk-cur.sk:0)}
    ${cvTraits(x.tr,uid)}
    ${cvLedger(cvFxRows(minFx(pf,x),false),'No effect either way.')}
    ${cvLoy(x.lo,isNow?'Loyalty':'Starting loyalty')}
    <div class="cv-cb">${isNow?`<button type="button" class="btn ghost small-btn" id="cv-keep-${pf}" data-act="cab-pick" data-pf="${pf}">Keep ${esc(x.nm.split(' ')[0])}</button>`:`<button type="button" class="btn small-btn" id="cv-ap-${pf}-${j}" data-act="cab-appoint" data-pf="${pf}" data-j="${j}">Appoint</button>`}</div>
  </div>`;
}
function cvPanel(pf,m,n,now){
  const c=cabCandidates(n);
  return `<section class="cands cv-panel" id="cv-cands-${pf}" aria-labelledby="cv-ph-${pf}" style="--pc:var(--cv-${pf})">
    <div class="cv-ph"><h4 class="cv-ph-h" id="cv-ph-${pf}">${m?'Replace the ':'Appoint a '}${PF[pf][2]}</h4><p class="hint">${esc(cvCost(n,pf,m))}</p></div>
    <div class="cv-cmp" style="--cols:${m?4:3}">${m?cvCol(pf,m,'now',null,now):''}${c.map((x,j)=>cvCol(pf,x,j,m,now)).join('')}</div>
  </section>`;
}

/* ── the section ── */
function cvCabinetSection(n){
  const now=Date.now(),cab=cabOf(n),other=PF_KEYS.filter(pf=>!CV_GREAT.includes(pf));
  const cards=keys=>keys.map(pf=>cvCard(pf,cab[pf],n,now)+(S.cabPick===pf?cvPanel(pf,cab[pf],n,now):'')).join('');
  return `<section class="section cv-cab" aria-labelledby="cv-h"><h2 class="h2" id="cv-h">Cabinet</h2>
    ${cvLeader(n,now)}
    ${cvSummary(n,cab)}
    ${S.cabMsg?`<p class="war-msg">${esc(S.cabMsg)}</p>`:''}
    <div class="mins cv-mins">
      <h3 class="cv-rank">Great offices of state</h3><div class="cv-grid cv-g4">${cards(CV_GREAT)}</div>
      <h3 class="cv-rank">Ministers</h3><div class="cv-grid cv-g3">${cards(other)}</div>
    </div>
  </section>`;
}

/* ── behaviour: rows open and close without a redraw; chips explain themselves on tap ── */
function cvTipsOff(except){document.querySelectorAll('.cv-tr[aria-expanded="true"]').forEach(b=>{if(b!==except)b.setAttribute('aria-expanded','false');});}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');
  if(!el||el.dataset.act!=='cv-tr')cvTipsOff(null);
  if(!el)return;const a=el.dataset.act;
  if(a==='cv-tr'){const on=el.getAttribute('aria-expanded')!=='true';cvTipsOff(el);el.setAttribute('aria-expanded',String(on));return;}
  if(a==='cv-tog'){const pf=el.dataset.pf,card=document.getElementById('cv-m-'+pf);S.cvOpen=S.cvOpen||{};const on=!(card&&card.classList.contains('open'));
    if(!on&&S.cabPick===pf){S.cvOpen[pf]=false;S.cabPick=null;render();return;}
    S.cvOpen[pf]=on;if(card)card.classList.toggle('open',on);el.setAttribute('aria-expanded',String(on));return;}
  if(a==='cab-pick'){S.cvOpen=S.cvOpen||{};S.cvOpen[el.dataset.pf]=true;return;}
  if(a==='cv-name'){go('settings');setTimeout(()=>{const f=document.getElementById('s-ruler');if(f){f.scrollIntoView({block:'center'});try{f.focus({preventScroll:true});}catch(err){}}},40);}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.cv-tr[aria-expanded="true"]')){const b=document.querySelector('.cv-tr[aria-expanded="true"]');cvTipsOff(null);if(b)b.focus();}});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='cv-how')S.cvHow=e.target.open;},true);

/* ───────── the Museum of Progress, a visual pass (Round 13, MU) ─────────
   The halls are walked in order: a floor plan at the Entrance (rooms around a central rotunda, with a
   marked route), a hall picker on phones, and a "next hall" link at the foot of every hall. Leaders
   hang as engraved medallions, the Collection is shown in specimen trays, Growth folds the milestones
   still ahead, and an empty hall says how it fills up. No saved fields. */
const MU_NO={founding:'I',growth:'II',laws:'III',land:'IV',explore:'V',arms:'VI',games:'VII',leaders:'VIII'};
const MU_WALL={founding:'The charter, the flag and the leaders on record.',growth:'The population over time, and the milestones on the way.',laws:'Every decision of state, filed by topic, and the laws in force today.',land:'The territory, its kinds of land, and its cities.',explore:'What the explorers found, and where.',arms:'Wars, treaties, alliances, and the quiet work of the intelligence service.',games:'Medals from the Meridian Games, event by event.',leaders:'Portraits of the head of government and the cabinet, and of those who left office.',collection:'Artefacts earned as the nation makes history, kept set by set.'};
/* the head of government by name, or by title when no name is on record */
function muWho(n){const t=(n&&n.leader)||'Leader';return n&&n.ruler?{named:1,txt:t+' '+n.ruler,t}:{named:0,txt:'The '+t+' of '+((n&&n.name)||'the nation'),t};}
/* where a hall stands on the plan: rooms I to VIII on the way round, the rotunda, the entrance */
const muRoom=h=>MU_NO[h]?'Hall '+MU_NO[h]:h==='collection'?'The rotunda':'Start here';
const muDateS=t=>t?esc(fmtDate(t)):'Before records began';

/* an engraved medallion: a bust in silhouette inside a guilloche ring, its details from the sitter's name */
const MU_PF_INK={fin:'#1f5a4a',def:'#7a2b2b',for:'#24507a',int:'#4b4f6b',wrk:'#7a5a1f',hea:'#2b6b72',cul:'#6a3a78'};
const MU_INKS=['#1f5a4a','#24507a','#6a3a78','#7a2b2b','#4b4f6b','#7a5a1f','#2b6b72','#3a4a2a'];
const muMedalMemo=new Map();
function muRing(){
  if(muRing.d)return muRing.d;
  let d='';for(let k=0;k<3;k++){for(let i=0;i<=120;i++){const a=i/120*Math.PI*2,r=21.1+1.25*Math.sin(a*16+k*2.09);d+=(i?'L':'M')+(24+r*Math.cos(a)).toFixed(2)+' '+(24+r*Math.sin(a)).toFixed(2);}d+='Z';}
  let h='';for(let y=7.4;y<41;y+=1.7){const w=Math.sqrt(Math.max(0,18.4*18.4-(y-24)*(y-24)));h+=`M${(24-w).toFixed(2)} ${y.toFixed(1)}H${(24+w).toFixed(2)}`;}
  return muRing.d={ring:d,hatch:h};
}
function muMedal(name,size,o){
  o=o||{};const s=size||56,key=name+'|'+s+'|'+(o.ink||'')+(o.head?'h':'')+(o.vacant?'v':'');
  let v=muMedalMemo.get(key);if(v)return v;
  const h=hash(String(name||'?')),ink=o.ink||MU_INKS[h%MU_INKS.length],R=muRing();
  /* a profile bust, cut like a cameo: the head, then hair and dress that vary with the sitter */
  const head='<path d="M24.5 8.6C29.8 8.6 33.4 12.4 33.2 17.8 33 21.6 31.2 23.8 29.6 25.2L29.8 29.6C33.5 30.6 36 32.8 37 37A18.4 18.4 0 0 1 11 37C12.4 33.6 15.6 31.6 19.6 30.8L20.6 28.4C19.2 28.2 17.8 27.8 17.4 27 17 26.2 17.2 25.6 16.8 25.2 16.3 24.8 16.6 24.2 16.4 23.8 16.2 23.4 16.6 23.1 16.5 22.7L15 22C14.6 21.8 14.7 21.3 15 21 15.8 19.8 16.6 18.8 16.9 17.6 17 16.8 16.8 15.6 17.2 14.6 18.2 11 21 8.6 24.5 8.6Z"/>';
  const hair=['','<circle cx="32.2" cy="12.4" r="3.4"/>','<path d="M23 8.4c6.4-.6 11 3.6 10.8 9.8-.1 4 .9 7.6 3.2 10.6-2.8 1.5-6.2 1.3-8.4.2L29 22z"/>','<path d="M19.6 11.2c.4-2.4 3-3.4 4.8-2.6 1.4-1.4 4-1.2 5 .4 2-.2 3.6 1.6 3.2 3.4 1.6.8 1.8 3 .6 4-.2 2-1.6 3.2-3.2 3z"/>','<path d="M31.6 19.6c2.4.6 3.6 2.6 3.4 5.2-.2 1.8-1.2 3-2.4 3.6.4-1.8.2-3.6-.8-5z"/>'][(h>>3)%5];
  const lines=(h>>3)%5===0?'<path class="mu-md-l" d="M19 12.8c2.6-2.2 7-2.6 10-.2 1.6 1.2 2.6 3 2.8 5"/>':'';
  const coat=o.head?'<path class="mu-md-p" d="M16.2 35.6l15.4-4.6 1.1 2.1-15.6 4.7z"/><circle class="mu-md-p" cx="24.4" cy="34.4" r="1.2"/>':['<path class="mu-md-l" d="M20.4 31.4c2.6 1.4 6 1.4 9.2-.8"/>','<path class="mu-md-l" d="M20.2 31.2l3.6 5.4M29.6 30.2l-2.6 6"/>','<path class="mu-md-l" d="M19.8 31c1.6 2 4 3 6.4 2.8 1.6-.1 3-.8 3.8-1.8M24.6 34v4"/>'][(h>>6)%3];
  const flip=(h>>9)%2?' transform="matrix(-1 0 0 1 48 0)"':'';
  const bust=o.vacant?'':`<g${flip}><path class="mu-md-f" d="M29.6 28.4C33.4 29.8 36 32.4 37 37A18.4 18.4 0 0 1 11 37C12.4 33.6 15.6 31.4 19.8 30.6L20.8 28.4Z"/><g class="mu-md-f" transform="translate(24 30) scale(.86) translate(-24 -30)">${hair}${head}${lines}</g>${coat}</g>`;
  v=`<svg class="mu-md${o.head?' head':''}${o.vacant?' vacant':''}" viewBox="0 0 48 48" width="${s}" height="${s}" style="--mi:${ink}" aria-hidden="true" focusable="false"><circle class="mu-md-bg" cx="24" cy="24" r="18.6"/><path class="mu-md-h" d="${R.hatch}"/>${bust}<path class="mu-md-g" d="${R.ring}"/><circle class="mu-md-o" cx="24" cy="24" r="23.1"/><circle class="mu-md-o" cx="24" cy="24" r="19"/></svg>`;
  muMedalMemo.set(key,v);return v;
}
const MU_SKILL=['Novice','Capable','Able','Distinguished','Exceptional'];
/* a sitter's medallion: the Government page's own (Round 13, CV) when it is there, else the museum's */
function muSitter(o){
  if(typeof cvMed==='function')try{return cvMed({seed:o.seed,cls:'mu-cvm',lead:o.lead?1:0,vac:o.vac?1:0,old:!!o.old,ink:o.ink||(o.pf?`var(--cv-${o.pf})`:null),look:o.look,ring:o.ring,fl:o.fl,mp:o.mp,pi:o.pi,age:o.age,yr:o.yr});}catch(e){}
  return muMedal(o.vac?'':o.seed,o.size,{ink:o.pf?MU_PF_INK[o.pf]:'#6b531c',head:!!o.lead,vacant:!!o.vac});
}

/* the building: tabs on wide screens, a hall picker on phones, and the way on at the foot of each hall */
/*@lazy-page pages*/
function museumView(now){
  const x=muTarget(),vis=!!(S.museumFor&&S.museumFor!==myId());
  if(!x)return `<button class="back" data-act="go" data-v="region">← ${REGION}</button>${muEmpty('This museum has closed','The nation that kept it no longer exists.')}`;
  if(!vis)colBackfill();
  const n=x.n,hi=Math.max(0,MU_HALLS.findIndex(([k])=>k===S.muHall)),h=MU_HALLS[hi][0];
  const intro=vis?(x.npc?`The state collection of ${esc(fullName(n))}, open to foreign visitors on alternate Tuesdays.`:`The public galleries of ${esc(fullName(n))}. Admission is free; the gift shop is not.`):`Ten halls on the story of ${esc(n.name)}, from its founding to this morning, and a collection of ${collTotal()} artefacts waiting to be earned.`;
  let body='';
  try{body=({entrance:muEntrance,founding:muFounding,growth:muGrowth,laws:muLaws,land:muLand,explore:muExplore,arms:muArms,games:muGames,leaders:muLeaders,digs:muDigs,collection:muCollection})[h](x,now,vis);}
  catch(e){body=muEmpty('This hall is closed for cleaning',esc(e.message));}
  return `${vis?`<button class="back" data-act="visit" data-id="${esc(x.id)}">← ${esc(n.name)}</button>`:''}
  <header class="vh mu-vh"><p class="eyebrow">${vis?'Visiting a museum':'The Museum of Progress'}</p><h1>${esc(muName(n))}</h1><p>${intro}</p></header>
  <nav class="stabs mu-tabs" aria-label="Halls of the museum">${MU_HALLS.map(([k,l])=>`<button class="stab${k===h?' on':''}" data-act="mu-hall" data-h="${k}"${k===h?' aria-current="page"':''}>${esc(l)}</button>`).join('')}</nav>
  ${muPicker(hi)}
  <div class="mu-hall" data-hall="${h}">${h!=='entrance'?muWallHTML(h):''}${body}</div>
  ${muWalk(hi)}${colDetailHTML(x,now,vis)}`;
}
const MU_ARR={l:'<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',r:'<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',d:'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
function muPicker(hi){
  const L=MU_HALLS.length,p=MU_HALLS[(hi+L-1)%L][0],q=MU_HALLS[(hi+1)%L][0];
  return `<nav class="mu-pick" aria-label="Choose a hall"><button class="mu-pick-a" data-act="mu-hall" data-h="${p}" data-dir="p" aria-label="Previous hall: ${esc(MU_HALL_NM[p])}">${MU_ARR.l}</button>
    <label class="mu-pick-s"><span class="lbl">${muRoom(MU_HALLS[hi][0])}</span><span class="mu-pick-w"><select class="mu-pick-sel" id="mu-hsel">${MU_HALLS.map(([k,l],i)=>`<option value="${k}"${i===hi?' selected':''}>${esc(l)}</option>`).join('')}</select>${MU_ARR.d}</span></label>
    <button class="mu-pick-a" data-act="mu-hall" data-h="${q}" data-dir="n" aria-label="Next hall: ${esc(MU_HALL_NM[q])}">${MU_ARR.r}</button></nav>`;
}
function muWalk(hi){
  const L=MU_HALLS.length,p=hi>0?MU_HALLS[hi-1][0]:null,q=MU_HALLS[(hi+1)%L][0];
  return `<nav class="mu-walk" aria-label="Walk through the museum">${p?`<button class="mu-walk-b prev" data-act="mu-hall" data-h="${p}"><span class="lbl">${MU_ARR.l}Previous hall</span><span class="mu-walk-n">${esc(MU_HALL_NM[p])}</span></button>`:'<span></span>'}<button class="mu-walk-b next" data-act="mu-hall" data-h="${q}"><span class="lbl">${hi<L-1?'Next hall':'Back to the start'}${MU_ARR.r}</span><span class="mu-walk-n">${esc(MU_HALL_NM[q])}</span></button></nav>`;
}
/* after moving between halls: keep the hall's navigation in view and focus it */
function muNavAfter(el){
  const pk=document.querySelector('.mu-pick'),ph=!!(pk&&pk.offsetParent),dir=el&&el.dataset&&el.dataset.dir;
  const t=ph?pk:document.querySelector('.mu-tabs');
  if(t&&t.getBoundingClientRect().top<(ph?60:0))t.scrollIntoView({block:'start'});
  colFocus(ph?(dir?`.mu-pick-a[data-dir="${dir}"]`:'#mu-hsel'):'.mu-tabs .stab.on');
}
/* an empty display: what fills it, with the way there */
function muEmpty(h,p,o){
  o=o||{};
  const g=o.g?`<span class="mu-empty-g" aria-hidden="true">${colGlyph({id:'_mu-'+o.g,g:o.g,c:'#8d9c97'},false,44)}</span>`:'';
  const act=o.go?`<p class="mu-empty-a">${o.go.map(([v,l])=>`<button class="btn ghost" data-act="go" data-v="${v}">${esc(l)}</button>`).join('')}</p>`:'';
  return `<div class="empty mu-empty${g?' has-g':''}">${g}<div class="mu-empty-t"><p class="empty-h">${h}</p>${p?`<p>${p}</p>`:''}${act}</div></div>`;
}

/* the entrance: a plan of the building, the visitor information, highlights and recent acquisitions */
function muEntrance(x,now,vis){
  const n=x.n,own=colOwned(n),k=collCount(n),sets=collSetsDone(n),cur=!n.npc?cabOf(n).cul:null;
  const pol=n.policies||{};let adm=pol.sundayClosing?'Free, closed on Sundays':pol.siesta?'Free, closed after lunch':pol.fourDay?'Free, four days a week':'Free';const tk0=typeof MW_TK!=='undefined'&&!x.npc?MW_TK[mwOf(n).tk]:null;if(tk0&&tk0[1])adm=adm.replace(/^Free/,tk0[0]);
  const rows=[
    ['Curator',!n.npc&&n.mw&&n.mw.cu&&typeof MW_CU!=='undefined'&&MW_CU[n.mw.cu.k]?`${esc(n.mw.cu.nm)}<span class="hint mu-sub">${esc(MW_CU[n.mw.cu.k].nm)}</span>`:cur?`${esc(cur.nm)}<span class="hint mu-sub">Minister of Culture and Sport</span>`:'The state archivist'],
    ['Opened',n.npc?'Before records began':`${muDate(n.founded)}<span class="hint mu-sub">the day ${esc(n.name)} was founded</span>`],
    ['Visitors',`about ${fmt0(muVisitors(n,now))} a year`],
    ['Collection',`${k} of ${collTotal()} artefacts`],
    ['Sets complete',`${sets} of ${COL_SETS.length}`],
    ['Admission',adm]];
  const ren=!vis&&S.muRen?`<form class="mu-ren" id="mu-ren-form"><label class="lbl" for="mu-name">Name of the museum</label><input class="input" id="mu-name" maxlength="60" value="${esc(S.muRenVal!=null?S.muRenVal:muName(n))}" autocomplete="off"><div class="row"><button class="btn" type="submit">Save name</button><button class="btn ghost" type="button" data-act="mu-ren-cancel">Cancel</button>${n.colNm?`<button class="btn ghost" type="button" data-act="mu-ren-reset">Use the usual name</button>`:''}</div>${S.muRenErr?`<p class="hint mu-err">${esc(S.muRenErr)}</p>`:''}</form>`:(!vis?`<button class="btn ghost mu-ren-btn" data-act="mu-ren">Rename the museum</button>`:'');
  const pins=(n.colPin||[]).filter(id=>own[id]&&COL_BY_ID[id]).map(id=>COL_BY_ID[id]);
  const hl=pins.length?pins:Object.keys(own).map(id=>COL_BY_ID[id]).filter(Boolean).sort((a,b)=>COL_RAR[b.r][1]-COL_RAR[a.r][1]||own[b.id]-own[a.id]).slice(0,6);
  const recent=Object.keys(own).map(id=>COL_BY_ID[id]).filter(Boolean).sort((a,b)=>own[b.id]-own[a.id]||COL_RAR[b.r][1]-COL_RAR[a.r][1]).slice(0,6);
  return `<div class="mu-entry">
    ${muPlan(x,now)}
    <section class="mu-board" aria-label="Visitor information"><p class="eyebrow">Visitor information</p><dl class="mp-dl mu-dl">${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>${ren}</section>
  </div>
  <section class="section mu-sec"><div class="mu-sec-h"><h2 class="h2">${pins.length?'On show in the foyer':'Highlights of the collection'}</h2>${k?`<button class="linkish small" data-act="mu-hall" data-h="collection">The whole collection</button>`:''}</div>${hl.length?`<div class="mu-cases col-tray mu-cases-hl" style="--n:${hl.length}">${hl.map(a=>colCase(a,n,own[a.id],vis)).join('')}</div>`:muEmpty('The cases are empty for now',vis?'This nation has not yet collected anything.':'Artefacts arrive as the nation makes history: decisions, discoveries, medals, treaties and more. The first ones will not be long.',{g:'jar'})}${!vis&&k&&!pins.length?`<p class="hint mu-note">Pin up to three artefacts from the Collection to show them here and on your Nation page.</p>`:''}</section>
  ${recent.length?`<section class="section mu-sec"><h2 class="h2">Recent acquisitions</h2><ul class="mu-list mu-acq">${recent.map(a=>`<li><span class="mu-when">${muDate(own[a.id])}${own[a.id]===n.colB?'<span class="mu-when-s">at the opening</span>':''}</span><span><button class="linkish" data-act="col-open" data-id="${a.id}">${esc(colName(a,n))}</button><span class="hint mu-sub">${esc(COL_SET_BY_ID[a.set].n)}</span></span>${colRarChip(a)}</li>`).join('')}</ul></section>`:''}`;
}
/* the floor plan: eight halls round a central rotunda, walked from the entrance and back */
function muPlan(x,now){
  const n=x.n,k=collCount(n),tot=collTotal(),T=n.tly?1:0;
  const pol=Object.keys(n.policies||{}).length,disc=(n.disc||[]).filter(e=>e.o==='found'||e.o==='great').length,med=n.games&&n.games.med?n.games.med.g+n.games.med.s+n.games.med.b:0;
  const wars=tallyOf(n,'log:war')+tallyOf(n,'log:npcwar'),tre=tallyOf(n,'log:peace'),W=muWho(n),cab=n.npc?0:PF_KEYS.filter(p=>cabOf(n)[p]).length;
  const nm=MU_HALLS.reduce((o,[h,l])=>(o[h]=l,o),{});
  const at=areaText(x.id),T0=territory().byId[x.id]!==undefined;
  const F={
    founding:[n.npc?'Time immemorial':muDateS(n.founded),'founded'],
    growth:[esc(fmtPop(popNow(n,now))),'people'],
    laws:[fmt0(pol),pol===1?'law in force':'laws in force'],
    land:[esc(at),T0?'of land':'not yet on the map'],
    explore:[fmt0(disc),disc===1?'discovery':'discoveries'],
    arms:T?[fmt0(wars),`${wars===1?'war':'wars'}, ${tre} ${tre===1?'treaty':'treaties'}`]:['On record','wars and treaties'],
    games:[fmt0(med),med===1?'medal':'medals'],
    leaders:W.named?[esc(n.ruler),esc(W.t)]:[esc('The '+W.t),cab?`and ${cab} ministers`:'head of state']};
  const room=h=>{const [v,c]=F[h],w=h==='leaders'||h==='founding'&&n.npc;return `<button class="mu-rm" data-act="mu-hall" data-h="${h}" aria-label="${esc(MU_HALL_NM[h])}, room ${MU_NO[h]}: ${v} ${c}"><span class="mu-rm-no">${MU_NO[h]}</span><span class="mu-rm-n">${esc(nm[h])}</span><span class="mu-rm-v${w?' w':''}">${v}</span><span class="mu-rm-s">${c}</span><i class="mu-door" aria-hidden="true"></i></button>`;};
  return `<section class="mu-plan" aria-labelledby="mu-plan-h"><div class="mu-plan-hd"><p class="eyebrow" id="mu-plan-h">Floor plan</p><p class="mu-plan-fl">Ground floor<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" stroke-width=".8"/><path d="M10 2.6l2.4 7.4H7.6z" fill="currentColor"/><path d="M10 17.4L7.6 10h4.8z" fill="none" stroke="currentColor" stroke-width=".8"/></svg><span class="mu-n">N</span></p></div>
    <div class="mu-fp">${['founding','growth','laws','land','explore','arms','games','leaders'].map(room).join('')}
      <button class="mu-rm mu-rm-c" data-act="mu-hall" data-h="collection" aria-label="The Collection, in the rotunda: ${k} of ${tot} artefacts"><span class="mu-rm-no">The rotunda</span><span class="mu-rm-n">The Collection</span><span class="mu-rm-v">${k}</span><span class="mu-rm-s">of ${tot} artefacts</span><span class="bar mu-bar" aria-hidden="true"><i style="width:${(k/tot*100).toFixed(1)}%"></i></span></button>
      <div class="mu-rm mu-rm-door"><span class="mu-rm-no">Entrance</span><span class="mu-here"><i aria-hidden="true"></i>You are here</span><i class="mu-door d-a" aria-hidden="true"></i><i class="mu-door d-b" aria-hidden="true"></i></div>
    </div>
    <p class="mu-fp-key"><span><i class="k-way" aria-hidden="true"></i>The way round, room I to VIII</span><span>Choose a room to enter it.</span></p></section>`;
}

/* the Hall of Growth: the population over time, the milestones reached, the next ones, and the rest folded away */
function muGrowth(x,now){
  const n=x.n,pop=popNow(n,now);
  const H=n.npc?((n._hist||[]).filter(q=>q.t<now).slice(-60).map(q=>[q.t,npcPop(n,q.t)])):(n.hist||[]).map(q=>[q.t,q.p]);
  const pts=H.concat([[now,pop]]);
  const chart=lineChart('Population',pts,v=>fmtPop(v),{ax:v=>v?(v>=1000?axNum(v/1000)+'B':axNum(v)+'M'):'0'});
  const L=growthMilestones(),miles=L.map(m=>{const i=MILESTONES.indexOf(m),t=i>=0?tallyFirst(n,'mile:'+i):0,hit=t||pop>=m.p-1e-9;return {m,i,t,hit};});
  const got=miles.filter(q=>q.hit),ahead=miles.filter(q=>!q.hit),next=ahead.slice(0,2),rest=ahead.slice(2);
  const peak=Math.max(tallyOf(n,'peak'),n.peak||0,pop);
  const T=n.tlx?STAT_KEYS.filter(k=>n.tlx[k]):[];
  const name=m=>`<b class="mu-mile-p">${fmtPopShort(m.p)}</b>${m.t?`<span class="mu-mile-t">${esc(m.t)}</span>`:''}`;
  const unl=m=>{if(!x.me)return '';try{const u=mileUnlocks(m,n);return u.length?` Unlocks ${esc(list(u))}.`:'';}catch(e){return '';}};
  const nx=next.map(({m})=>{const f=Math.min(1,pop/m.p);return `<div class="mu-nm"><p class="mu-nm-h">${name(m)}<span class="mu-nm-pc">${Math.floor(f*100)}%</span></p><span class="bar" role="img" aria-label="${Math.floor(f*100)} per cent of the way"><i style="width:${(f*100).toFixed(1)}%"></i></span><p class="hint">${esc(fmtPop(m.p-pop))} to go.${unl(m)}</p></div>`;}).join('');
  const last=L.at(-1);
  const rows=Math.ceil(got.length/2);
  return `${muFigs([['Population',fmtPop(pop)],['Peak',fmtPop(peak)],['Milestones reached',`${got.length} of ${L.length}`]])}
  <div class="mu-two mu-grow">
    <div class="mu-chart">${chart}</div>
    <section class="mu-nexts" aria-labelledby="mu-nx-h"><h2 class="h2" id="mu-nx-h">${next.length>1?'The next milestones':next.length?'The last milestone':'Every milestone reached'}</h2>${nx||`<p class="hint">${esc(n.name)} has passed every milestone the archive knows, up to ${fmtPopShort(last.p)} people.</p>`}
    ${rest.length?`<details class="mu-fold"><summary>${rest.length===1?'One more milestone':rest.length+' more milestones'}, up to ${fmtPopShort(last.p)}</summary><ol class="mu-ahead">${rest.map(({m})=>`<li>${name(m)}</li>`).join('')}</ol></details>`:''}</section>
  </div>
  <section class="section"><h2 class="h2">Milestones reached</h2>${got.length?`<ol class="mu-list mu-reached" style="--rows:${rows}">${got.map(({m,t})=>`<li><span class="mu-when">${t?muDate(t):(n.npc?'Long ago':'Reached')}</span><span>${name(m)}</span></li>`).join('')}</ol>`:`<p class="hint">None yet.</p>`}</section>
  ${T.length?`<section class="section"><h2 class="h2">Highs and lows</h2><p class="hint mu-note mu-lede">The lowest and highest each figure has reached since the archive began counting.</p><div class="tbl-wrap"><table class="tbl mu-tbl"><thead><tr><th>Figure</th><th class="c-pop">Lowest</th><th class="c-pop">Now</th><th class="c-pop">Highest</th></tr></thead><tbody>${T.map(k=>{const r=tallyRange(n,k);return `<tr><td>${esc(STATS[k].n)}</td><td class="c-pop">${fmt1(r.min)}</td><td class="c-pop">${fmt1(n.s[k])}</td><td class="c-pop">${fmt1(r.max)}</td></tr>`;}).join('')}</tbody></table></div></section>`:''}`;
}

/* the Hall of Laws: decisions by topic, the statutes in force, repeals and changes of character */
function muLaws(x,now,vis){
  const n=x.n,pol=Object.keys(n.policies||{}).filter(k=>POLICIES[k]);
  const cnt={};let tot=0;
  if(n.tly){for(const [k] of ISSUE_TOPICS){cnt[k]=tallyOf(n,'iss:'+k);tot+=cnt[k];}}
  else{for(const a of n.npc?(n.laws||[]):(n.answered||[])){const is=ISSUE_BY_ID[a.id];if(is&&(a.o==null||a.o>=0)){cnt[is.c]=(cnt[is.c]||0)+1;tot++;}}}
  const mx=Math.max(1,...Object.values(cnt));
  const laws=(n.npc?(n.laws||[]).filter(l=>l.t<=now).slice(-8).reverse().map(l=>({t:l.t,fx:l.fx})).concat((n.answered||[]).filter(a=>a.fx).map(a=>({t:0,fx:a.fx}))).slice(0,8):(n.answered||[]).filter(a=>a.o>=0&&a.fx).slice(-8).reverse());
  const rep=(n.log||[]).filter(l=>l.k==='repeal'),cat=(n.log||[]).filter(l=>l.k==='cat');
  const first=tallyFirst(n,'iss'),dec=n.npc?tot:Math.max(tot,tallyOf(n,'iss'),decisions(n));
  if(!dec&&!pol.length&&!laws.length&&!rep.length&&!cat.length){
    const w=Array.isArray(n.inbox)?n.inbox.length:0;
    return muEmpty('The first law is yet to be made',vis?`${esc(n.name)} has not yet ruled on an edict.`:`Every edict you decide is filed here by topic, with the laws it made and the statutes in force.${w?` ${w===1?'One edict is':w+' edicts are'} waiting on your desk.`:''}`,{g:'gavel',go:vis?null:[['issues','Go to Edicts']]});
  }
  return `${muFigs([['Decisions',fmt0(dec)],['Laws in force',String(pol.length)],['Repealed by decree',String(tallyOf(n,'log:repeal'))],['Dismissed',String(tallyOf(n,'dismiss'))]])}
  <div class="mu-two">
    <section><h2 class="h2">Decisions by topic</h2>${tot?`<ul class="mu-bars">${ISSUE_TOPICS.map(([k,l])=>`<li><span>${esc(l)}</span><span class="bar"><i style="width:${((cnt[k]||0)/mx*100).toFixed(1)}%"></i></span><b>${cnt[k]||0}</b></li>`).join('')}</ul>${first?`<p class="hint mu-note">The first decision was signed on ${muDate(first)}.</p>`:''}`:'<p class="hint">No decision is filed by topic yet.</p>'}</section>
    <section><h2 class="h2">Recent laws</h2>${laws.length?`<ul class="mu-list">${laws.map(a=>`<li><span class="mu-when">${a.t?muDate(a.t):'Standing law'}</span><span>${esc(cap1(a.fx))}.</span></li>`).join('')}</ul>`:'<p class="hint">No decision has changed the law yet.</p>'}</section>
  </div>
  <section class="section"><h2 class="h2">The statute book</h2>${pol.length?`<ul class="mu-statutes">${pol.map(k=>`<li><b>${esc(POLICIES[k][0])}</b><span>${esc(POLICIES[k][1])}</span></li>`).join('')}</ul>`:'<p class="hint">No standing policy is in force. Some decisions put one on the statute book, and it is shown here for as long as it lasts.</p>'}</section>
  ${rep.length||cat.length?`<div class="mu-two section">
    <section><h2 class="h2">Repeals</h2>${rep.length?`<ul class="mu-list">${rep.map(l=>`<li><span class="mu-when">${muDate(l.t)}</span><span>${esc(l.b)} was repealed by decree.</span></li>`).join('')}</ul>`:'<p class="hint">No repeals on record.</p>'}</section>
    <section><h2 class="h2">Changes of character</h2>${cat.length?`<ul class="mu-list">${cat.map(l=>`<li><span class="mu-when">${muDate(l.t)}</span><span>From ${esc(l.a)} to ${esc(l.b)}.</span></li>`).join('')}</ul>`:'<p class="hint">The nation’s character has held steady.</p>'}</section>
  </div>`:''}`;
}

/* the Hall of Exploration: what the explorers found, and where */
function muExplore(x,now,vis){
  const n=x.n,found=(n.disc||[]).filter(e=>e.o==='found'||e.o==='great').sort((a,b)=>b.t-a.t);
  const kinds=Object.keys(SITE_KINDS).map(k=>[k,tallyOf(n,'site:'+k)]).filter(([,v])=>v>0);
  const exp=tallyOf(n,'exp')||(n.disc||[]).length;
  const none=muEmpty('Nothing discovered yet',n.npc?'Computer nations leave the exploring to others.':vis?`The explorers of ${esc(n.name)} have not yet brought anything home.`:'Send an expedition from the Map page. Whatever your explorers find is put on display here, with the date and a note if they were the first.',{g:'compass',go:vis||n.npc?null:[['map','Go to the Map']]});
  if(!exp&&!found.length)return none;
  return `${muFigs([['Expeditions',String(exp)],['Discoveries',String(found.length)],['Found first',String(found.filter(e=>e.f).length)],['Lost in the wilds',String(tallyOf(n,'exp:lost'))]])}
  <section class="section mu-first"><h2 class="h2">Discoveries</h2>${found.length?`<ul class="mu-list">${found.map(e=>{const s=SITES[e.s];return s?`<li><span class="mu-when">${muDate(e.t)}</span><span><b>${esc(e.nm||siteName(e.s))}</b><span class="hint mu-sub">${esc(SITE_KINDS[s.k].d)}</span></span><span class="mu-tags">${e.f?'<span class="mu-tag ok">First</span>':''}${e.o==='great'?'<span class="mu-tag">Remarkable</span>':''}</span></li>`:'';}).join('')}</ul>`:none}</section>
  ${kinds.length?`<section class="section"><h2 class="h2">Kinds of site found</h2><p class="mu-chips">${kinds.map(([k,v])=>`<span class="mu-tag">${esc(SITE_KINDS[k].n)}${v>1?' × '+v:''}</span>`).join(' ')}</p></section>`:''}`;
}

/* the Hall of Arms and Treaties */
function muArms(x,now,vis){
  const n=x.n,nm=id=>{const y=findNation(id);return y?esc(y.n.name):'a former nation';};
  const cur=allNations().filter(y=>y.id!==x.id&&atWar(x.id,y.id));
  const past=(n.wh||[]).slice().reverse(),peace=Object.entries(n.peace||{}).sort((a,b)=>b[1]-a[1]);
  const al=(n.log||[]).filter(l=>['alfound','aljoin','alleave','aldisband','aladmit'].includes(l.k));
  const ALT={alfound:l=>`Founded ${esc(l.b)}.`,aljoin:l=>`Joined ${esc(l.b)}.`,alleave:l=>`Left ${esc(l.b)}.`,aldisband:l=>`Dissolved ${esc(l.b)}.`,aladmit:l=>`Admitted ${esc(l.b)} to ${esc(l.fx||'the alliance')}.`};
  const spy=Object.keys(INTEL).map(k=>[k,tallyOf(n,'spy:'+k)]).filter(([,v])=>v>0);
  const F=[['Wars declared',tallyOf(n,'log:war')],['Wars suffered',tallyOf(n,'log:npcwar')],['Hexes won',tallyOf(n,'conq')],['Hexes lost',tallyOf(n,'lostc')],['Peace treaties',tallyOf(n,'log:peace')]];
  const ally=allianceOf(x.id);
  if(!cur.length&&!past.length&&!peace.length&&!al.length&&!spy.length&&!ally&&F.every(f=>!f[1]))
    return muEmpty('No wars, no treaties, no alliances',vis||n.npc?`${esc(n.name)} has kept the peace so far, and its intelligence service admits to nothing.`:`${esc(n.name)} has kept the peace so far. Wars and the treaties that end them, alliances, and the missions of the intelligence service are all recorded here as they happen.`,{g:'seal',go:vis||n.npc?null:[['diplomacy','Go to Diplomacy']]});
  return `${muFigs(F.map(([a,b])=>[a,String(b)]))}
  <div class="mu-two">
    <section><h2 class="h2">Wars</h2>${cur.length||past.length?`<ul class="mu-list">${cur.map(y=>`<li><span class="mu-when">Now</span><span>At war with <b>${esc(y.n.name)}</b>.</span></li>`).join('')}${past.map(w=>`<li><span class="mu-when">${muDate(w.a)}</span><span>War with ${nm(w.w)}, until ${muDate(w.b)}.</span></li>`).join('')}</ul>`:'<p class="hint">No wars on record. The armoury is kept polished all the same.</p>'}</section>
    <section><h2 class="h2">Treaties</h2>${peace.length?`<ul class="mu-list">${peace.map(([id,t])=>`<li><span class="mu-when">${muDate(t)}</span><span>Peace with ${nm(id)}.</span></li>`).join('')}</ul>`:'<p class="hint">No peace treaties are on record.</p>'}</section>
  </div>
  <div class="mu-two section">
    <section><h2 class="h2">Alliances</h2><p class="mu-p">${ally?`A member of <b>${esc(allianceName(x.id))}</b>.`:'In no alliance today.'}</p>${al.length?`<ul class="mu-list">${al.map(l=>`<li><span class="mu-when">${muDate(l.t)}</span><span>${ALT[l.k](l)}</span></li>`).join('')}</ul>`:''}</section>
    <section><h2 class="h2">The intelligence service</h2>${spy.length?`<dl class="mp-dl">${spy.map(([k,v])=>`<div><dt>${esc(INTEL[k])}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="hint mu-note">${tallyOf(n,'spy')} missions on record.</p>`:'<p class="hint">The service admits to nothing.</p>'}</section>
  </div>`;
}

/* the Gallery of Leaders: the head of government, the cabinet, and those who left it, as engraved medallions */
function muLeaders(x,now,vis){
  const n=x.n,W=muWho(n);
  const age=n.npc?0:leaderAge(n);
  const head=`<article class="mu-sitter mu-head">${muSitter(Object.assign(ptLead(n,{big:1}),{lead:1,size:92}))}<div><p class="eyebrow">Head of ${n.npc?'state':'government'}</p><p class="mu-sitter-n">${esc(W.txt)}${ptNick(n)?` <i class="pt-nk">${esc(ptNick(n))}</i>`:''}</p>${!n.npc?`<p class="mu-sitter-m">Aged ${age}${n.lt?`, in office since ${muDate(n.lt)}`:''}</p>`:''}${!W.named&&!n.npc?`<p class="hint mu-anon">No name is on record for the ${esc(W.t)}.${vis?'':` <button class="linkish small" data-act="go" data-v="settings">Name your leader in Settings</button>`}</p>`:''}</div></article>`;
  if(n.npc)return `${head}<p class="hint mu-note">The state gallery shows only the current ruler of ${esc(n.name)}.</p>`;
  const cab=cabOf(n),gone=(n.log||[]).filter(l=>l.k==='sack'||l.k==='resign'||(l.k==='retire'&&MU_PF_TITLES.has(l.a)));
  const GT={sack:l=>`${esc(l.b)} was sacked as ${esc(l.a)}.`,resign:l=>`${esc(l.b)} resigned as ${esc(l.a)}, and ${esc(l.fx)} took over.`,retire:l=>`${esc(l.b)} retired as ${esc(l.a)}, and ${esc(l.fx)} took over.`};
  const C=[['Ministers sacked',tallyOf(n,'log:sack')],['Resignations',tallyOf(n,'log:resign')],['Retirements',tallyOf(n,'log:retire')],['New leaders',tallyOf(n,'log:leader')]];
  return `${head}${ptFormerHTML(x)}${cuPastHTML(x)}${typeof fsHistHTML==='function'?fsHistHTML(x):''}${scrHistHTML(x)}${ptyMuHTML(x)}
  <section class="section"><h2 class="h2">The cabinet</h2><div class="mu-gallery">${PF_KEYS.map(pf=>{const m=cab[pf];
    if(!m)return `<article class="mu-sitter vacant" style="--pc:var(--cv-${pf})">${muSitter({vac:1,pf,size:72})}<div><p class="lbl">${esc(PF[pf][2])}</p><p class="mu-sitter-n">Vacant</p><p class="mu-sitter-m">The post is waiting for a minister.</p></div></article>`;
    const sk=Math.max(1,Math.min(5,m.sk|0)),ag=typeof cvMinAge==='function'?cvMinAge(m,now):0;
    return `<article class="mu-sitter" style="--pc:var(--cv-${pf})">${muSitter(Object.assign(ptMin(n,pf,m,now),{pf,size:72}))}<div class="mu-sitter-b"><p class="lbl">${esc(PF[pf][2])}</p><p class="mu-sitter-n">${esc(m.nm)}</p><dl class="mu-sdl"><div><dt>Skill</dt><dd>${MU_SKILL[sk-1]}, ${sk} of 5</dd></div><div><dt>Loyalty</dt><dd>${m.lo|0} of 100</dd></div>${m.t?`<div><dt>In office</dt><dd>since ${muDate(m.t)}</dd></div>`:''}</dl>${m.tr.length?`<p class="mu-chips">${m.tr.map(t=>`<span class="mu-tag">${esc(TRAITS[t][0])}</span>`).join('')}</p>`:''}</div></article>`;}).join('')}</div></section>
  <section class="section"><h2 class="h2">Departures</h2>${C.some(c=>c[1])?muFigs(C.map(([a,b])=>[a,String(b)])):''}${gone.length?`<ul class="mu-list">${gone.map(l=>`<li><span class="mu-when">${muDate(l.t)}</span><span>${GT[l.k](l)}</span></li>`).join('')}</ul>`:`<p class="hint">No minister has left office yet${C[3][1]?'':', and no new leader has taken over'}.</p>`}</section>`;
}

/* ───────── the Collection: specimen trays, set by set ───────── */
function colCase(a,n,own,vis){
  const nm=colShown(a,own)?esc(colName(a,n)):(a.r==='l'?'A legendary artefact':'A rare artefact');
  return `<button class="col-case${own?' own':''} r-${a.r}" data-act="col-open" data-id="${a.id}" aria-label="${nm}, ${COL_RAR[a.r][0].toLowerCase()}${own?'':', not yet in the collection'}"><span class="col-glass">${colGlyph(a,!own)}</span><span class="col-plq"><span class="col-nm">${nm}</span><span class="col-rar r-${a.r}" aria-hidden="true">${COL_PIPS[a.r]}</span></span></button>`;
}
function muCollection(x,now,vis){
  const n=x.n,own=colOwned(n),F=S.colF||(S.colF={own:'all',rar:'',set:''});
  const k=collCount(n),sd=collSetsDone(n);
  const sel=(key,val,l)=>`<button class="seg-b${F[key]===val?' on':''}" data-act="col-f" data-k="${key}" data-v="${val}" aria-pressed="${F[key]===val}">${l}</button>`;
  const ttl=COL_TITLES.map(([t,need])=>{const on=sd>=need;return `<li class="${on?'on':''}"><span class="col-ttl-s" aria-hidden="true">${colGlyph({id:'_mu-ttl',g:'seal',c:'#9a6a08'},!on,26)}</span><span><b>${esc(cap1(UNLOCKS[t]?UNLOCKS[t].n:t))}</b><span>${on?'Earned':`${Math.min(sd,need)} of ${need>=COL_SETS.length?'every':need} sets`}</span></span></li>`;}).join('');
  const sets=COL_SETS.filter(s=>!F.set||F.set===s.id).map(s=>{
    const items=s.items.filter(a=>(F.own==='all'||(F.own==='own')===!!own[a.id])&&(!F.rar||a.r===F.rar));
    if(!items.length)return '';
    const got=s.items.filter(a=>own[a.id]).length,doneT=n.colS&&n.colS[s.id],done=colSetDone(n,s);
    return `<section class="col-set${done?' done':''}" id="col-${s.id}"><header class="col-set-h"><div><p class="eyebrow">Set ${COL_SETS.indexOf(s)+1} of ${COL_SETS.length}</p><h2 class="h2">${esc(s.n)}</h2><p class="col-set-d">${esc(s.d)}</p></div><div class="col-set-p"><span class="col-set-k">${got} / ${s.items.length}</span><span class="bar"><i style="width:${(got/s.items.length*100).toFixed(1)}%"></i></span></div></header>
      <p class="col-reward${done?' on':''}">${done?`Complete${doneT&&doneT!==n.colB?' since '+muDate(doneT):''}. ${vis?'Reward':'Unlocked'}: `:'Complete the set for '}${esc(colRewardWords(s))}.</p>
      <div class="mu-cases col-tray">${items.map(a=>colCase(a,n,own[a.id],vis)).join('')}</div></section>`;
  }).join('');
  return `<div class="col-top"><div class="col-count"><p class="col-big">${k} <span>of ${collTotal()} artefacts</span></p><span class="bar mu-bar"><i style="width:${(k/collTotal()*100).toFixed(1)}%"></i></span><p class="hint">${sd} of ${COL_SETS.length} sets complete${vis?'':'. Open any case for its label, or a hint at how to earn it'}.</p></div>
    <ul class="col-titles" aria-label="Titles for completed sets">${ttl}</ul></div>
  <div class="col-filters"><div class="seg col-seg" role="group" aria-label="Show">${sel('own','all','All')}${sel('own','own','In the collection')}${sel('own','miss','Still to find')}</div>
    <div class="seg col-seg col-seg-r" role="group" aria-label="Rarity">${sel('rar','','Any')}${Object.keys(COL_RAR).map(r=>sel('rar',r,`<span class="col-rar r-${r}">${colPips(r)}</span>${COL_RAR[r][0]}`)).join('')}</div>
    <label class="col-setsel"><span class="lbl">Set</span><select class="input" id="col-fset"><option value="">Every set</option>${COL_SETS.map(s=>`<option value="${s.id}"${F.set===s.id?' selected':''}>${esc(s.n)}</option>`).join('')}</select></label>${colViewSeg()}</div>
  ${colView()==='wall'?colWallHTML(n,own,F):sets||muEmpty('Nothing matches','Try another filter.')}`;
}
/* rarity as pips, one to four, so it reads without colour too */
const COL_PIPS={c:'◆',u:'◆◆',r:'◆◆◆',l:'◆◆◆◆'};
function colPips(r){return `<span class="col-pips" aria-hidden="true">${COL_PIPS[r]||'◆'}</span>`;}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='mu-hsel'&&MU_HALLS.some(([k])=>k===e.target.value)){S.muHall=e.target.value;S.colDetail=null;render();muNavAfter();}});

function bordersOf(T,i){const s=new Set();for(let c=0;c<MAP.N;c++){if(T.owner[c]!==i)continue;for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb>=0){const o=T.owner[nb];if(o>=0&&o!==i)s.add(o);}}}return [...s].sort((a,b)=>T.count[b]-T.count[a]);}
function areaOf(id){const T=territory(),i=T.byId[id];return i===undefined?0:T.count[i]*AREA_PER_HEX;}
function citiesHeld(id){const T=territory(),i=T.byId[id];return i===undefined?0:cityState(T).agg[i].cities;}
function devOf(id){const T=territory(),i=T.byId[id];return i===undefined?0:cityState(T).agg[i].dev;}
function areaText(id){const T=territory(),i=T.byId[id];return i===undefined?'Not yet settled':fmtArea(T.count[i]);}
/* A good free spot: roomy land well away from other capitals, for players who would rather not hunt for one (and for keyboard users) */
function suggestSpot(T){
  const caps=T.list.filter(x=>!x.me&&x.id!=='draft').map(x=>x.cap),c=[];
  for(let i=0;i<MAP.N;i++){
    if(MAP.T[i]<2||MAP.T[i]===4||T.owner[i]>=0)continue;
    const k=MAP.comp[i];if(k<0||MAP.comps[k].size<40)continue;
    let d=1e9;for(const q of caps){const h=hexDist(i,q);if(h<d)d=h;}
    if(d<MIN_CAP_DIST+3)continue;
    c.push([i,Math.min(d,14)+(MAP.T[i]===2?2:0)+Math.random()*5]);
  }
  c.sort((a,b)=>b[1]-a[1]);
  for(let t=0;t<12&&c.length;t++){const pick=c[Math.floor(Math.random()*Math.min(10,c.length))][0];if(!pickProblem(pick,T))return pick;}
  return -1;
}
/* No claim may lie within 2 hexes of another nation's capital (claimBan), so a capital may not be placed within 2
   hexes of another nation's claimed land either: the nation whose claims they are, if any, within that distance. */
function claimNear(cell,T){
  if(!T._clm){const m=new Int16Array(MAP.N).fill(-1);T.list.forEach((x,i)=>{if(!x.me&&!x.npc&&Array.isArray(x.n.claims))for(const e of x.n.claims)if(T.owner[e.c]===i)m[e.c]=i;});T._clm=m;}
  for(const [c] of ringCells(cell,2)){const i=T._clm[c];if(i>=0)return T.list[i];}
  return null;
}
function pickProblem(cell,T){
  if(cell<0)return 'Choose a spot inside the map.';
  if(MAP.T[cell]<2)return 'That is open water. Choose a hex of land.';
  {const isl=isletProblem(cell,T);if(isl)return isl;}
  const o=T.owner[cell];
  if(o!==-1&&!T.list[o].me)return 'That land already belongs to '+T.list[o].n.name+'.';
  {const x=claimNear(cell,T);if(x)return 'That is too close to land claimed by '+x.n.name+'. Settle at least 3 hexes from another nation’s claims.';}
  {const why=typeof tribeKeepWhy==='function'?tribeKeepWhy(cell):'';if(why)return why;}
  for(const x of T.list){if(x.me)continue;if(hexDist(cell,x.cap)<MIN_CAP_DIST)return 'That is too close to the capital of '+x.n.name+'. Settle at least '+MIN_CAP_DIST+' hexes away.';}
  return '';
}
function nearestCap(cell,T){let best=null,bd=1e9;for(const x of T.list){if(x.me)continue;const d=hexDist(cell,x.cap);if(d<bd){bd=d;best=x;}}return best?esc(best.n.name)+', '+bd+' hexes':'None';}
function mapTerr(kind){
  if(kind==='atlas')return atlasTerr();
  if(kind==='found'&&S.draft&&cellOf(S.draft.loc)>=0)return territory({id:'draft',n:{name:S.draft.name.trim()||'Your nation',flag:S.draft.flag},loc:S.draft.loc,pop:5});
  if(kind==='main'&&S.nation&&cellOf(S.nation.loc)<0&&S.mapPick!=null)return territory({id:S.uid||'me',n:S.nation,loc:locOf(S.mapPick),pop:popNow(S.nation)});
  return territory();
}

/* views of the map */
function viewOf(kind,cv){
  if(kind==='mini'){const T=territory(),i=T.byId[cv.dataset.id],c=i===undefined?-1:T.list[i].cap,cx=c>=0?MAP.cx[c]:MAP.W/2,cy=c>=0?MAP.cy[c]:MAP.H/2;
    /* the Expeditions page's (data-xp): as close as shows a fleeting party's reach round the capital */
    if(cv.dataset.xp&&S.nation&&cv.clientWidth&&cv.clientHeight){const B=mfxBase(cv),b=Math.min(B.clientWidth/MAP.W,B.clientHeight/MAP.H),r=flRange(S.nation)+4,s=Math.min(cv.clientWidth/(2*r*HEX_W),cv.clientHeight/(2*r*1.5*HEX_R));return {z:clamp(s/b,1,MAX_Z),cx,cy};}
    return {z:8.5,cx,cy};}
  if(!S.mapViews)S.mapViews={};
  return S.mapViews[kind]||(S.mapViews[kind]=(kind==='main'&&homeView(cv))||{z:cv&&cv.clientWidth&&cv.clientWidth/cv.clientHeight<1.2?1.8:1,cx:MAP.W/2,cy:MAP.H/2});
}
function mapScale(cv,v){const b=mfxBase(cv);return Math.min(b.clientWidth/MAP.W,b.clientHeight/MAP.H)*v.z;}
function clampView(cv,v){const s=mapScale(cv,v),hw=cv.clientWidth/2/s,hh=cv.clientHeight/2/s;if(!Number.isFinite(v.cx))v.cx=MAP.W/2;v.cy=MAP.H<=2*hh?MAP.H/2:clamp(v.cy,hh,MAP.H-hh);}
function hexPath(g,i,rad){const x=MAP.cx[i],y=MAP.cy[i];g.moveTo(x+HCX[0]*rad,y+HCY[0]*rad);for(let k=1;k<6;k++)g.lineTo(x+HCX[k]*rad,y+HCY[k]*rad);g.closePath();}
/* the same hexagon for fills: fill() closes it anyway, and closePath on a path of thousands of hexes is slow */
function hexFill(g,i,rad){const x=MAP.cx[i],y=MAP.cy[i];g.moveTo(x+HCX[0]*rad,y+HCY[0]*rad);for(let k=1;k<6;k++)g.lineTo(x+HCX[k]*rad,y+HCY[k]*rad);}
/* a nation's hexes in its colour at the alpha set, and any lake among them (the only water anyone holds) at LAKE_A of it,
   so the water shows through; the alpha is left as it was */
function fillHeld(g,cells,style,rad){
  let wet=false;g.beginPath();for(const i of cells){if(MAP.T[i]<2){wet=true;continue;}hexFill(g,i,rad);}g.fillStyle=style;g.fill();
  if(!wet)return;const a=g.globalAlpha;g.globalAlpha=a*LAKE_A;g.beginPath();for(const i of cells)if(MAP.T[i]<2)hexFill(g,i,rad);g.fill();g.globalAlpha=a;
}
function edgeList(g,cells,test){for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];for(let d=0;d<6;d++){if(!test(i,MAP.nbr[i*6+d]))continue;const k=(d+1)%6;g.moveTo(x+HCX[d]*HEX_R,y+HCY[d]*HEX_R);g.lineTo(x+HCX[k]*HEX_R,y+HCY[k]*HEX_R);}}}
function drawPin(g,x,y,col){g.beginPath();g.arc(x,y-12,7.5,Math.PI*0.8,Math.PI*0.2,false);g.lineTo(x,y);g.closePath();g.fillStyle=col.stamp;g.fill();g.lineWidth=1.6;g.strokeStyle=col.sheet;g.stroke();g.beginPath();g.arc(x,y-12,2.8,0,Math.PI*2);g.fillStyle=col.sheet;g.fill();}
/* ── the sea, charted ──
   A field over the whole map: each point's distance in map units from the nearest land, on a grid of about 5 units,
   measured exactly to the land hexes' own outlines within SF_EXACT of a coast, and negative just inside the land.
   Worked out in idle time only (again when land is reclaimed) and kept, as the relief is. From it:
   - depth bands: the water pales in steps toward the land (SF_DL), a fine contour where each step ends, and the open
     sea beyond the last a little deeper than --sea;
   - the land's shadow on the water, a little down and to the right (SF_SH: offset x and y, then where it starts and
     where it has faded, in map units from the land);
   - water lining: fine lines echoing the coast that fade out to sea (SF_WL at SF_WA), as on engraved charts.
   The bands lie under the shallows' hexes, the shadow and the lines over them, all of it under the land. Baked into
   the terrain picture and its tiles; close up drawn per frame, the lines from bins of SF_BIN units (those in view).
   Until the field is ready the map is drawn as it always was. */
const SF_WL=[2.6,6.2,10.8,16.5],SF_WA=[0.5,0.36,0.24,0.13],SF_DL=[55,100,160],SF_LV=SF_WL.concat(SF_DL),SF_SH=[2.6,3.6,-1,7.5],SF_EXACT=26,SF_BIN=480,SF_RAMP=8,SF_BLUR=5,SF_VER=2;
let sfF=null,sfJob=null,sfV=0,sfImg=null,sfImgK='',sfPalV=null,sfLoad=null;
function sfRGB(s){
  s=String(s||'').trim();let m=/^#([0-9a-f]{3})$/i.exec(s);if(m)return m[1].split('').map(h=>parseInt(h+h,16));
  m=/^#([0-9a-f]{6})/i.exec(s);if(m){const v=parseInt(m[1],16);return [v>>16,(v>>8)&255,v&255];}
  m=/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);return m?[+m[1],+m[2],+m[3]].map(Math.round):[179,207,216];
}
/* how far a point lies outside hex h (0 inside), across the globe's seam where that is nearer */
/* fishing grounds and whales on the map (fsSpots): a pale fish, and a slate-blue whale with its spout, each outlined so
   it reads on the light and the dark sea; only the hexes on screen, and only still water */
function fsGlyphs(g,s,x0,x1,y0,y1){
  let F;try{F=fsSpots();}catch(e){return;}
  const on=c=>MAP.T[c]<2&&MAP.cx[c]>=x0&&MAP.cx[c]<=x1&&MAP.cy[c]>=y0&&MAP.cy[c]<=y1;
  g.beginPath();for(const c of F.fish){if(!on(c))continue;const x=MAP.cx[c]+0.6,y=MAP.cy[c];
    g.moveTo(x+5.4,y);g.quadraticCurveTo(x+1.4,y-3.6,x-2.6,y);g.quadraticCurveTo(x+1.4,y+3.6,x+5.4,y);g.closePath();
    g.moveTo(x-1.8,y);g.lineTo(x-6,y-3);g.lineTo(x-5,y);g.lineTo(x-6,y+3);g.closePath();}
  g.fillStyle='#f2f8f9';g.fill();g.strokeStyle='#245a6b';g.lineWidth=1.1/s;g.stroke();
  g.beginPath();for(const c of F.fish){if(!on(c))continue;const x=MAP.cx[c]+0.6,y=MAP.cy[c];g.moveTo(x+3.6,y-0.7);g.arc(x+3.1,y-0.7,0.55,0,Math.PI*2);}
  g.fillStyle='#245a6b';g.fill();
  g.beginPath();for(const c of F.whale){if(!on(c))continue;const x=MAP.cx[c]-0.8,y=MAP.cy[c]+1.2;
    g.moveTo(x-5.6,y);g.quadraticCurveTo(x-5.6,y-4,x-0.4,y-4);g.quadraticCurveTo(x+4,y-4,x+5,y-0.8);
    g.lineTo(x+7,y-3.2);g.lineTo(x+6.6,y+0.2);g.lineTo(x+7.8,y+2);g.lineTo(x+4.6,y+1.2);
    g.quadraticCurveTo(x+2,y+2.8,x-1.8,y+2.6);g.quadraticCurveTo(x-5.6,y+2.4,x-5.6,y);g.closePath();}
  g.fillStyle='#3f6882';g.fill();g.strokeStyle='rgba(236,246,249,.9)';g.lineWidth=1/s;g.stroke();
  g.beginPath();for(const c of F.whale){if(!on(c))continue;const x=MAP.cx[c]-0.8,y=MAP.cy[c]+1.2;
    g.moveTo(x-2.6,y-4.6);g.lineTo(x-2.6,y-6.4);g.moveTo(x-2.6,y-5.2);g.quadraticCurveTo(x-4,y-6.6,x-4.6,y-7.4);g.moveTo(x-2.6,y-5.2);g.quadraticCurveTo(x-1.2,y-6.6,x-0.6,y-7.4);}
  g.strokeStyle='rgba(236,246,249,.85)';g.lineWidth=2.2/s;g.stroke();g.strokeStyle='#3f6882';g.lineWidth=0.9/s;g.stroke();
}
function sfHexOut(x,y,h){
  let dx=x-MAP.cx[h];if(dx>MAP_PW/2)dx-=MAP_PW;else if(dx<-MAP_PW/2)dx+=MAP_PW;
  const R=HEX_R,ri=HEX_W/2,ax=dx<0?-dx:dx,dy0=y-MAP.cy[h],ay=dy0<0?-dy0:dy0;
  if(ax<=ri&&ax*0.5+ay*SQ3/2<=ri)return 0;
  /* the nearer of the upright edge (ri, 0 to R/2) and the sloping one from (ri, R/2) to (0, R) */
  const ux=ax-ri,uy=ay>R/2?ay-R/2:0,ex=-ri,ey=R/2,t=Math.max(0,Math.min(1,(ux*ex+(ay-R/2)*ey)/(ex*ex+ey*ey))),vx=ux-t*ex,vy=ay-R/2-t*ey;
  return Math.sqrt(Math.min(ux*ux+uy*uy,vx*vx+vy*vy));
}
/* one row of the distance sweep (dir -1: looking at the row above, then back along the row; 1: the row below).
   Each point keeps the grid position of the nearest land point found so far (fx, fy) and its squared distance. */
function sfSweep(J,y,dir){
  const W=J.W,fx=J.fx,fy=J.fy,d2=J.d2,gx=J.gx,gy=J.gy,o=y*W,on=(y+dir)*W,has=y+dir>=0&&y+dir<J.ny;
  const rx=(p,q,x)=>{const qx=fx[q];if(qx<0)return;const dx=(qx-x)*gx,dy=(fy[q]-y)*gy,d=dx*dx+dy*dy;if(d<d2[p]){d2[p]=d;fx[p]=qx;fy[p]=fy[q];}};
  if(dir<0){for(let x=0;x<W;x++){const p=o+x;if(x>0)rx(p,p-1,x);if(has){if(x>0)rx(p,on+x-1,x);rx(p,on+x,x);if(x<W-1)rx(p,on+x+1,x);}}for(let x=W-2;x>=0;x--)rx(o+x,o+x+1,x);}
  else{for(let x=W-1;x>=0;x--){const p=o+x;if(x<W-1)rx(p,p+1,x);if(has){if(x<W-1)rx(p,on+x+1,x);rx(p,on+x,x);if(x>0)rx(p,on+x-1,x);}}for(let x=1;x<W;x++)rx(o+x,o+x-1,x);}
}
/* marching squares: which cell edges a level crosses for each corner pattern (the saddles, 5 and 10, by the middle) */
const SF_MS=[[],[3,0],[0,1],[3,1],[1,2],null,[0,2],[3,2],[2,3],[0,2],null,[1,2],[1,3],[0,1],[3,0],[]];
function sfCell(J,l,v,x,y,a,b,c,d){
  const i=(a>v?1:0)|(b>v?2:0)|(c>v?4:0)|(d>v?8:0);let s=SF_MS[i];
  if(!s){const m=(a+b+c+d)/4>v;s=(i===5)===m?[0,1,2,3]:[3,0,1,2];}
  const gx=J.gx,gy=J.gy,P=e=>e===0?[x+(v-a)/(b-a),y]:e===1?[x+1,y+(v-b)/(c-b)]:e===2?[x+(v-d)/(c-d),y+1]:[x,y+(v-a)/(d-a)];
  for(let k=0;k<s.length;k+=2){const p=P(s[k]),q=P(s[k+1]),X=p[0]*gx,Y=p[1]*gy,key=l*65536+Math.floor(Y/SF_BIN)*256+Math.floor(X/SF_BIN);
    let A=J.seg.get(key);if(!A)J.seg.set(key,A=[]);A.push(X,Y,q[0]*gx,q[1]*gy);}
}
const SF_STAGES=[
  /* the hex under each point (cellAt, worked inline), and the land among them; the job's grid runs K points past
     each side, wrapped round the globe, so the sweeps need not wrap */
  (J,y0,y1)=>{const nx=J.nx,K=J.K,W=J.W,hx=J.hx,gx=J.gx,C=MAP.COLS,R=MAP.ROWS,T=MAP.T,fx=J.fx,fy=J.fy,d2=J.d2;
    for(let y=y0;y<y1;y++){const o=y*nx,fr=(y*J.gy-HEX_R)/(1.5*HEX_R);
      for(let x=0;x<nx;x++){
        const fq=(x*gx-HEX_W/2)/HEX_W-fr/2,fs=-fq-fr;let q=Math.round(fq),r=Math.round(fr);const sq=Math.round(fs),dq=Math.abs(q-fq),dr=Math.abs(r-fr),ds=Math.abs(sq-fs);
        if(dq>dr&&dq>ds)q=-r-sq;else if(dr>ds)r=-q-sq;
        if(r<0||r>=R){hx[o+x]=-1;continue;}let c=q+((r-(r&1))>>1);if(c<0)c+=C;else if(c>=C)c-=C;hx[o+x]=r*C+c;}
      for(let j=0,p=y*W;j<W;j++,p++){const x=j<K?nx-K+j:j<K+nx?j-K:j-K-nx,h=hx[o+x];if(h>=0&&T[h]>=2){fx[p]=j;fy[p]=y;d2[p]=0;}}}},
  (J,y0,y1)=>{for(let y=y0;y<y1;y++)sfSweep(J,y,-1);},
  (J,y0,y1)=>{for(let y=J.ny-1-y0;y>J.ny-1-y1;y--)sfSweep(J,y,1);},
  /* exact near the coasts: the nearest land point's hex and its neighbours, measured to their outlines; inside the
     land, minus the distance to the nearest sea hex round it */
  (J,y0,y1)=>{const nx=J.nx,K=J.K,W=J.W,hx=J.hx,D=J.D,gx=J.gx,T=MAP.T,nb=MAP.nbr,E2=SF_EXACT*SF_EXACT;
    for(let y=y0;y<y1;y++){const Y=y*J.gy;for(let x=0;x<nx;x++){const k=y*nx+x,h=hx[k],X=x*gx;
      if(h>=0&&T[h]>=2){let m=Infinity;for(let e=0;e<6;e++){const j=nb[h*6+e];if(j>=0&&T[j]<2){const v=sfHexOut(X,Y,j);if(v<m)m=v;}}D[k]=m<Infinity?-m:-2*gx;continue;}
      const p=y*W+x+K,qx=J.fx[p];if(qx<0){D[k]=1e4;continue;}
      const dd=J.d2[p];if(dd>=E2){D[k]=Math.sqrt(dd);continue;}
      let px=qx-K;if(px<0)px+=nx;else if(px>=nx)px-=nx;
      const hf=hx[J.fy[p]*nx+px];let m=sfHexOut(X,Y,hf);
      for(let e=0;e<6;e++){const j=nb[hf*6+e];if(j>=0&&T[j]>=2){const v=sfHexOut(X,Y,j);if(v<m)m=v;}}
      D[k]=Math.min(m,Math.sqrt(dd));}}},
  /* out at sea the field is blurred (a box SF_BLUR points each way, along the rows and then down them), so the
     deep contours round off where two coasts' distances meet instead of meeting in a point; near the coast it stays exact */
  (J,y0,y1)=>{const nx=J.nx,D=J.D,H=J.H||(J.H=new Float32Array(nx*J.ny)),r=SF_BLUR,n=2*r+1;
    for(let y=y0;y<y1;y++){const o=y*nx;let sum=0;for(let k=-r;k<=r;k++)sum+=D[o+(k+nx)%nx];
      for(let x=0;x<nx;x++){H[o+x]=sum/n;sum+=D[o+(x+r+1)%nx]-D[o+(x-r+nx)%nx];}}},
  (J,y0,y1)=>{const nx=J.nx,ny=J.ny,D=J.D,H=J.H,r=SF_BLUR,n=2*r+1;
    for(let y=y0;y<y1;y++)for(let x=0;x<nx;x++){const k=y*nx+x,d=D[k];if(d<=32)continue;
      let sum=0;for(let q=-r;q<=r;q++)sum+=H[Math.max(0,Math.min(ny-1,y+q))*nx+x];
      const t=d>=80?1:(d-32)/48,w=t*t*(3-2*t);D[k]=d+(sum/n-d)*w;}},
  (J,y0,y1)=>{const nx=J.nx,D=J.D,L=SF_LV,lo=L[0],hi=L[L.length-1];
    for(let y=y0;y<Math.min(y1,J.ny-1);y++)for(let x=0;x<nx;x++){
      const x1=x+1===nx?0:x+1,a=D[y*nx+x],b=D[y*nx+x1],c=D[(y+1)*nx+x1],d=D[(y+1)*nx+x],mn=Math.min(a,b,c,d),mx=Math.max(a,b,c,d);
      if(mx<=lo||mn>hi)continue;
      for(let l=0;l<L.length;l++){const v=L[l];if(mn<=v&&mx>v)sfCell(J,l,v,x,y,a,b,c,d);}}}];
const SF_CONTOUR=SF_STAGES.length-1;
function sfGrid(){const g0=Math.max(5,Math.sqrt(MAP_PW*MAP.H/8e5)),nx=Math.round(MAP_PW/g0);return {nx,gx:MAP_PW/nx,gy:g0,ny:Math.ceil(MAP.H/g0)+1};}
function sfStart(){
  if((sfJob&&sfJob.sig===RECL.sig)||typeof Path2D!=='function')return;
  const G=sfGrid(),nx=G.nx,ny=G.ny,K=Math.min(nx,Math.ceil((SF_DL[SF_DL.length-1]+12)/G.gx)),W=nx+2*K,N=W*ny;
  sfJob={sig:RECL.sig,...G,K,W,hx:new Int32Array(nx*ny),fx:new Int32Array(N).fill(-1),fy:new Int32Array(N),d2:new Float32Array(N).fill(Infinity),D:new Float32Array(nx*ny),seg:new Map(),st:0,y:0,work:0,slices:0,sm:[],fresh:true};
  sfLater(sfRun);
}
/* The job only ever runs when the page is idle (requestIdleCallback, within the time it offers; where there is none,
   short slices with a pause between): back to back it kept the main thread busy for a second or more just as a new
   nation's first saves and sign-in were being settled. A page never idle still gets a 6 ms slice a second. Paths, the
   kept copy and the redraw that bakes the sea into the terrain picture each wait for an idle moment of their own. */
const sfLater=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:1000}):setTimeout(f,60);
/* A job started while an older one ran (the land from the sea changed: sfStart from sfField) is driven by two chains of
   sfRun, the old job's and its own, both reading sfJob. They share its y, so no slice is done twice, but the one that
   comes after the other has finished the last stage found st past SF_STAGES and threw "SF_STAGES[J.st] is not a
   function" (seen 20 Nov 2026, when three artificial islands rose one after another): a finished job waits for sfFinish. */
function sfRun(d){
  const J=sfJob;if(!J||J.st>=SF_STAGES.length)return;if(J.sig!==RECL.sig){sfJob=null;sfStart();return;}
  const t0=performance.now(),more=d&&typeof d.timeRemaining==='function'&&!d.didTimeout?()=>d.timeRemaining()>2:()=>performance.now()-t0<6;J.slices++;
  do{const y1=Math.min(J.ny,J.y+16),t1=performance.now();SF_STAGES[J.st](J,J.y,y1);J.sm[J.st]=(J.sm[J.st]||0)+performance.now()-t1;J.y=y1;
    if(J.y>=J.ny){J.st++;J.y=0;if(J.st===SF_CONTOUR)J.hx=J.fx=J.fy=J.d2=J.H=null;
      if(J.st>=SF_STAGES.length){J.work+=performance.now()-t0;sfLater(()=>{if(sfJob!==J)return;sfFinish(J);sfJob=null;sfLater(()=>{if(J.fresh&&sfF&&sfF.sig===J.sig)sfStore(sfF);redrawMaps();});});return;}}}
  while(more());
  J.work+=performance.now()-t0;sfLater(sfRun);
}
/* the segments as one path per level and bin */
function sfFinish(J){
  const bins=new Map();
  for(const [key,A] of J.seg){const l=key>>16,bk=key&65535;let B=bins.get(bk);
    if(!B){const bx=bk&255,by=bk>>8;bins.set(bk,B={x0:bx*SF_BIN-8,y0:by*SF_BIN-8,x1:(bx+1)*SF_BIN+8,y1:(by+1)*SF_BIN+8,p:[]});}
    const p=new Path2D();for(let i=0;i<A.length;i+=4){p.moveTo(A[i],A[i+1]);p.lineTo(A[i+2],A[i+3]);}B.p[l]=p;}
  sfF={sig:J.sig,v:++sfV,nx:J.nx,ny:J.ny,gx:J.gx,gy:J.gy,D:J.D,bins:[...bins.values()],ms:J.work,slices:J.slices,sm:J.sm.map(x=>Math.round(x||0)),cached:!J.fresh};
}
/* kept in the relief's IndexedDB store per region, land and version (in 16ths of a map unit), so a returning
   player's page only traces the contours again */
const sfDBKey=()=>[SF_VER,REG.id,MAP.N,MAP.W,MAP.H,RECL.sig].join('|');
function sfStore(F){rlfDB().then(db=>{const Q=new Int16Array(F.D.length);for(let i=0;i<Q.length;i++)Q[i]=Math.max(-32767,Math.min(32767,Math.round(F.D[i]*16)));
  db.transaction('kv','readwrite').objectStore('kv').put({k:sfDBKey(),nx:F.nx,ny:F.ny,Q},'sf:'+REG.id);}).catch(()=>{});}
function sfCached(){
  if(sfLoad)return sfLoad;const key=sfDBKey(),G=sfGrid();
  return sfLoad=rlfDB().then(db=>new Promise(ok=>{const q=db.transaction('kv').objectStore('kv').get('sf:'+REG.id);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null);}))
    .catch(()=>null).then(v=>{
      if(!v||v.k!==key||v.k!==sfDBKey()||v.nx!==G.nx||v.ny!==G.ny||!(v.Q instanceof Int16Array)||v.Q.length!==G.nx*G.ny||sfF||sfJob)return false;
      const D=new Float32Array(v.Q.length);for(let i=0;i<D.length;i++)D[i]=v.Q[i]/16;
      sfJob={sig:RECL.sig,...G,D,seg:new Map(),st:SF_CONTOUR,y:0,work:0,slices:0,sm:[],fresh:false};sfLater(sfRun);return true;});
}
/* the field (an older one while land reclaimed since is worked in), or null before the first is ready; the first
   call looks for a kept copy before working one out */
function sfField(){if(!sfF||sfF.sig!==RECL.sig){if(!sfLoad)sfCached().then(hit=>{sfLoad.done=1;if(!hit)sfStart();});else if(sfLoad.done)sfStart();}return sfF;}
const sfKey=()=>{const F=sfField();return F?F.v:0;};
/* the colours, from the theme's (or a poster's) sea, shallows and coast */
function sfPal(col){
  const k=[col.sea,col.sea2,col.coast,col.land].join('|');if(sfPalV&&sfPalV.k===k)return sfPalV;
  const S=sfRGB(col.sea),S2=sfRGB(col.sea2),C=sfRGB(col.coast),dk=rlfDark(col),mx=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)),css=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const deep=mx(S,dk?[0,5,8]:[52,108,140],dk?0.45:0.22);
  return sfPalV={k,dk,bands:[mx(S,S2,0.5),mx(S,S2,0.24),S,deep],deep:css(deep,1),
    sh:dk?[0,0,0]:[20,44,58],shA:dk?0.5:0.27,wl:SF_WA.map(a=>css(C,Math.min(0.9,a*(dk?1.25:1)).toFixed(3))),dl:css(C,dk?0.5:0.42)};
}
/* the open sea's colour: deeper than --sea once the bands are there to lead into it */
const sfDeep=col=>sfField()?sfPal(col).deep:col.sea;
/* the bands and the shadow as two pictures of one pixel per field point */
function sfImages(F,col){
  const P=sfPal(col),key=F.v+'|'+P.k;if(sfImg&&sfImgK===key)return sfImg;
  const nx=F.nx,ny=F.ny,D=F.D,mk=()=>{const c=document.createElement('canvas');c.width=nx;c.height=ny;return c;},bc=mk(),sc=mk(),bg=bc.getContext('2d'),sg=sc.getContext('2d');if(!bg||!sg)return null;
  const bi=bg.createImageData(nx,ny),si=sg.createImageData(nx,ny),bd=bi.data,sd=si.data,B=P.bands,ox=SF_SH[0]/F.gx,oy=SF_SH[1]/F.gy,s0=SF_SH[2],s1=SF_SH[3],sa=P.shA*255,sh=P.sh,near=s1+Math.hypot(SF_SH[0],SF_SH[1])+F.gx;
  for(let y=0,k=0;y<ny;y++){
    const fy=y-oy,ya=Math.max(0,Math.min(ny-1,Math.floor(fy))),yb=Math.min(ny-1,ya+1),ty=Math.max(0,Math.min(1,fy-ya));
    for(let x=0;x<nx;x++,k++){
      /* each step a short ramp (SF_RAMP either side), so the picture stays smooth however far it is enlarged */
      const d=D[k],j=k*4;let r=B[0][0],g=B[0][1],b=B[0][2];
      for(let q=0;q<3;q++){const e=SF_DL[q];if(d<=e-SF_RAMP)break;const t=d>=e+SF_RAMP?1:(d-e+SF_RAMP)/(2*SF_RAMP),w=t*t*(3-2*t),c=B[q+1];r+=(c[0]-r)*w;g+=(c[1]-g)*w;b+=(c[2]-b)*w;}
      bd[j]=r;bd[j+1]=g;bd[j+2]=b;bd[j+3]=255;
      if(d>=near)continue;
      const fx=x-ox,xf=Math.floor(fx),tx=fx-xf,xa=(xf%nx+nx)%nx,xb=xa+1===nx?0:xa+1;
      const v=(D[ya*nx+xa]*(1-tx)+D[ya*nx+xb]*tx)*(1-ty)+(D[yb*nx+xa]*(1-tx)+D[yb*nx+xb]*tx)*ty;
      if(v<s1){const t=Math.max(0,(v-s0)/(s1-s0));sd[j]=sh[0];sd[j+1]=sh[1];sd[j+2]=sh[2];sd[j+3]=(1-t*t*(3-2*t))*sa;}
    }
  }
  bg.putImageData(bi,0,0);sg.putImageData(si,0,0);sfImgK=key;return sfImg={band:bc,shadow:sc};
}
/* a field picture over the map (map-space transform), with the start of the next turn of the globe past MAP_PW */
function sfDrawImg(g,F,c){
  const sm=g.imageSmoothingEnabled,h=F.ny*F.gy,ex=Math.min(F.nx,Math.ceil((MAP.W-MAP_PW)/F.gx)+2);g.imageSmoothingEnabled=true;
  g.drawImage(c,-F.gx/2,-F.gy/2,F.nx*F.gx,h);g.drawImage(c,0,0,ex,F.ny,MAP_PW-F.gx/2,-F.gy/2,ex*F.gx,h);g.imageSmoothingEnabled=sm;
}
/* under the shallows' hexes: the bands */
function sfUnder(g,col){const F=sfField();if(!F)return;const I=sfImages(F,col);if(I)sfDrawImg(g,F,I.band);}
/* over the shallows, under the land: the shadow, the contours and the water lines. u: map units per pixel of the
   picture drawn; x0..y1: the map units it shows.
   Every picture of a view must show the same lines at the same weight: while the map moves, frames are cut from a
   plate drawn at another density (in full screen at 1x), often by another path (the zoomed-out picture or the tiles
   where the settled view is drawn close up), and any difference shows as the lines jumping when the map starts and
   stops moving. So all the lines are always drawn, as wide in map units (SF_LW) whatever the picture's density, and
   only close up (where plate and view take the same path) are they kept from growing past SF_LWMAX pixels. */
const SF_LW=[0.9,1],SF_LWMAX=[1.1,1.2];
function sfOver(g,col,u,x0,y0,x1,y1){
  const F=sfField();if(!F)return;const P=sfPal(col),I=sfImages(F,col);if(I)sfDrawImg(g,F,I.shadow);
  const shifts=[0];if(x1>MAP_PW-8)shifts.push(MAP_PW);if(x0<8)shifts.push(-MAP_PW);
  g.lineCap='round';g.lineJoin='round';
  const stroke=(l,style,k)=>{const p=new Path2D();let any=false;
    for(const sx of shifts)for(const B of F.bins){const q=B.p[l];if(!q||B.x1+sx<x0||B.x0+sx>x1||B.y1<y0||B.y0>y1)continue;
      try{if(sx)p.addPath(q,new DOMMatrix([1,0,0,1,sx,0]));else p.addPath(q);any=true;}catch(e){}}
    if(any){g.strokeStyle=style;g.lineWidth=Math.min(SF_LW[k],SF_LWMAX[k]*u);g.stroke(p);}};
  for(let l=SF_WL.length;l<SF_LV.length;l++)stroke(l,P.dl,1);
  for(let l=0;l<SF_WL.length;l++)stroke(l,P.wl[l],0);
}
/* Where the globe comes round (30 December 2026): every second row lies half a hex to the right, so a turn has room at its
   start that the last column of the turn before fills, and the other way about at its end. The pictures of the ground hold
   these hexes too: [how far they are moved, the column]. A turn is then right up to both its ends, and mapGround shows
   each one just so far. x0, x1: the stretch drawn, in map units */
function seamCols(x0,x1){const o=[];if(x0<HEX_W)o.push([-MAP_PW,MAP.COLS-1]);if(x1>MAP_PW-HEX_W)o.push([MAP_PW,0]);return o;}
/* f for the hexes across the seam in the rows r0 to r1, in their place beside this turn */
function seamCells(g,x0,x1,r0,r1,f){for(const [sx,c] of seamCols(x0,x1)){const L=[];for(let r=r0;r<=r1;r++)L.push(r*MAP.COLS+c);g.translate(sx,0);f(L);g.translate(-sx,0);}}
/* the zoomed-out terrain picture: at most about 5.4 million pixels, whatever the region's size (phones cap canvases) */
const TBMP_SCALE=Math.min(0.8,Math.sqrt(5.4e6/(MAP.W*MAP.H)));let tbmp=null,tbmpKey='';
function terrainBitmap(col){
  const key=[col.sea,col.sea2,col.land,col.hill,col.mount,col.coast,col.forest,col.marsh,col.arid,col.polder,RECL.sig,sfKey(),(typeof axMapFlat==='function'&&axMapFlat())?'flat':''].join('|');
  if(tbmp&&tbmpKey===key)return tbmp;
  const c=document.createElement('canvas');c.width=Math.ceil(MAP.W*TBMP_SCALE);c.height=Math.ceil(MAP.H*TBMP_SCALE);
  const g=c.getContext('2d');g.setTransform(TBMP_SCALE,0,0,TBMP_SCALE,0,0);
  g.fillStyle=sfDeep(col);g.fillRect(0,0,MAP.W,MAP.H);sfUnder(g,col);
  const byT=[[],[],[],[],[]],byP=PAINT_COL.map(()=>[]);for(let i=0;i<MAP.N;i++){byT[MAP.T[i]].push(i);byP[paintOf(i)].push(i);}
  const seam=f=>seamCells(g,0,MAP.W,0,MAP.ROWS-1,f);
  byP.forEach((cells,p)=>{if(p===2)sfOver(g,col,1/TBMP_SCALE,0,0,MAP.W,MAP.H);if(!p||!cells.length)return;g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+0.5);seam(L=>{for(const i of L)if(paintOf(i)===p)hexFill(g,i,HEX_R+0.5);});g.fillStyle=col[PAINT_COL[p]];g.fill();});
  const coast=(i,j)=>j<0||MAP.T[j]<2;g.beginPath();edgeList(g,byT[2].concat(byT[3],byT[4]),coast);seam(L=>edgeList(g,L.filter(i=>MAP.T[i]>1),coast));g.strokeStyle=col.coast;g.lineWidth=1.3/TBMP_SCALE;g.stroke();
  if(!(typeof axMapFlat==='function'&&axMapFlat())){rlfFacetsBaked(g,byP[4],col,TBMP_SCALE);seam(L=>rlfFacetsBaked(g,L.filter(i=>paintOf(i)===4),col,TBMP_SCALE));}tbmp=c;tbmpKey=key;return c;
}
/* Between that picture and the zoom where hexes are drawn one by one, a sharper picture in square tiles
   (0.8 pixels per map unit), made as the view first needs them and kept up to a pixel budget, oldest
   first out; a tile not made yet shows the zoomed-out picture until a later frame makes it. */
const TT_SCALE=0.8,TT_PX=512,TT_U=TT_PX/TT_SCALE,TT_MAX=1.1,TT_BUDGET=16e6,TT_PER_FRAME=6;
let ttKey='',ttPx=0;const ttCache=new Map();
function terrainTile(col,tx,ty){
  const c=document.createElement('canvas');c.width=TT_PX;c.height=TT_PX;const g=c.getContext('2d');if(!g)return null;
  const X0=tx*TT_U,Y0=ty*TT_U,RR=1.5*HEX_R;g.setTransform(TT_SCALE,0,0,TT_SCALE,-X0*TT_SCALE,-Y0*TT_SCALE);
  g.fillStyle=sfDeep(col);g.fillRect(X0,Y0,TT_U,TT_U);sfUnder(g,col);
  const byT=[[],[],[],[],[]],byP=PAINT_COL.map(()=>[]);
  const c0=Math.max(0,Math.floor(X0/HEX_W)-2),c1=Math.min(MAP.COLS-1,Math.ceil((X0+TT_U)/HEX_W)+1),r0=Math.max(0,Math.floor((Y0-HEX_R)/RR)-2),r1=Math.min(MAP.ROWS-1,Math.ceil((Y0+TT_U-HEX_R)/RR)+2);
  for(let r=r0;r<=r1;r++)for(let q=c0,i=r*MAP.COLS+c0;q<=c1;q++,i++){byT[MAP.T[i]].push(i);byP[paintOf(i)].push(i);}
  const seam=f=>seamCells(g,X0,X0+TT_U,r0,r1,f);
  byP.forEach((cells,p)=>{if(p===2)sfOver(g,col,1/TT_SCALE,X0,Y0,X0+TT_U,Y0+TT_U);if(!p)return;g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+0.5);seam(L=>{for(const i of L)if(paintOf(i)===p)hexFill(g,i,HEX_R+0.5);});g.fillStyle=col[PAINT_COL[p]];g.fill();});
  const coast=(i,j)=>j<0||MAP.T[j]<2;g.beginPath();edgeList(g,byT[2].concat(byT[3],byT[4]),coast);seam(L=>edgeList(g,L.filter(i=>MAP.T[i]>1),coast));g.strokeStyle=col.coast;g.lineWidth=1.3/TT_SCALE;g.stroke();
  if(!(typeof axMapFlat==='function'&&axMapFlat())){rlfFacetsBaked(g,byP[4],col,TT_SCALE);seam(L=>rlfFacetsBaked(g,L.filter(i=>paintOf(i)===4),col,TT_SCALE));}return c;
}
/* the tiles under the view, drawn in device pixels at whole-pixel edges so no seams show; false when the
   view needs more tiles than the budget holds (the caller draws hexes instead) */
function terrainTiles(g,col,s,ox,oy,dpr,x0,x1,y0,y1,cv){
  const key=[col.sea,col.sea2,col.land,col.hill,col.mount,col.coast,col.forest,col.marsh,col.arid,col.polder,RECL.sig,sfKey(),(typeof axMapFlat==='function'&&axMapFlat())?'flat':''].join('|');
  if(key!==ttKey){ttCache.clear();ttPx=0;ttKey=key;}
  const tx0=Math.max(0,Math.floor(Math.max(0,x0)/TT_U)),tx1=Math.floor(Math.min(MAP.W,x1)/TT_U),ty0=Math.max(0,Math.floor(Math.max(0,y0)/TT_U)),ty1=Math.floor(Math.min(MAP.H,y1)/TT_U);
  const n=(tx1-tx0+1)*(ty1-ty0+1);if(n*TT_PX*TT_PX>TT_BUDGET)return false;
  const k=s*dpr,X=t=>Math.round(ox*dpr+t*TT_U*k),Y=t=>Math.round(oy*dpr+t*TT_U*k);
  let made=0,lowRes=false;const tb=terrainBitmap(col);
  g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const id=ty*1000+tx;let c=ttCache.get(id);
    if(c){ttCache.delete(id);ttCache.set(id,c);}
    else if(made<TT_PER_FRAME){c=terrainTile(col,tx,ty);made++;if(c){ttCache.set(id,c);ttPx+=TT_PX*TT_PX;}}
    const dx=X(tx),dy=Y(ty),dw=X(tx+1)-dx,dh=Y(ty+1)-dy;
    if(c)g.drawImage(c,dx,dy,dw,dh);
    else{lowRes=true;g.drawImage(tb,tx*TT_U*TBMP_SCALE,ty*TT_U*TBMP_SCALE,TT_U*TBMP_SCALE,TT_U*TBMP_SCALE,dx,dy,dw,dh);}
  }
  g.restore();
  while(ttPx>TT_BUDGET&&ttCache.size>n){const k0=ttCache.keys().next().value;ttCache.delete(k0);ttPx-=TT_PX*TT_PX;}
  if(lowRes&&cv)setTimeout(()=>schedule(cv),0);
  return true;
}
/* The ground of one turn of the globe: the zoomed-out picture, the tiles, or its hexes one by one; true when the tiles
   were used. With more than one turn on the screen each is shown between its own ends only, at whole pixels, so that they
   meet without a gap: a tile goes on 231 map units past the end of the globe, and laid that much sea over the turn drawn
   before it, with its borders and names (30 December 2026) */
function mapGround(g,f,cv){
  const {col,s,ox,oy,dpr,w,h}=f,x0=-ox/s-HEX_W,x1=(w-ox)/s+HEX_W,y0=-oy/s-2*HEX_R,y1=(h-oy)/s+2*HEX_R;let tiles=false;g.save();
  if(f.many){const end=x=>Math.ceil(x*dpr-1e-3),a=end(ox),b=end(ox+MAP_PW*s);g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(a,0,b-a,Math.ceil(h*dpr));g.clip();}
  if(f.useBmp){g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingEnabled=true;g.drawImage(terrainBitmap(col),ox,oy,MAP.W*s,MAP.H*s);}
  else if(s*dpr<=TT_MAX&&terrainTiles(g,col,s,ox,oy,dpr,x0,x1,y0,y1,cv))tiles=true;
  else{
    g.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);const rr=1.5*HEX_R,byP=PAINT_COL.map(()=>[]);
    const c0=Math.max(0,Math.floor(x0/HEX_W)-1),c1=Math.min(MAP.COLS-1,Math.ceil(x1/HEX_W)),r0=Math.max(0,Math.floor((y0-HEX_R)/rr)),r1=Math.min(MAP.ROWS-1,Math.ceil((y1-HEX_R)/rr)),seam=u=>{if(f.many)seamCells(g,x0,x1,r0,r1,u);};
    for(let r=r0;r<=r1;r++)for(let c=c0,i=r*MAP.COLS+c0;c<=c1;c++,i++)byP[f.paintAt(i)].push(i);
    sfUnder(g,col);
    byP.forEach((cells,p)=>{if(p===2)sfOver(g,col,1/s,x0,y0,x1,y1);if(!p)return;g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+0.5);seam(L=>{for(const i of L)if(f.paintAt(i)===p)hexFill(g,i,HEX_R+0.5);});g.fillStyle=col[PAINT_COL[p]];g.fill();});
    if(f.peaks){rlfFacets(g,byP[4],col);seam(L=>rlfFacets(g,L.filter(i=>f.paintAt(i)===4),col));}
  }
  g.restore();return tiles;
}
/* ── the land, ready drawn (2026-11-20) ──
   Zoomed out on the World map (where the terrain is one picture, terrainBitmap), every held hex was filled in its
   nation's colour and every border drawn edge by edge for each picture: with 60 nations in a region, some 12,000 hexes,
   30 ms of a laptop's 55 ms frame and 280 ms on a phone, with the loop that sorted all of the region's 129,000 hexes on
   screen by terrain, paint and holder besides. Now the colours and the borders are drawn once into two pictures of the
   whole region at the view's scale (device pixels per map unit), transparent layers laid where the fills and the border
   lines went, under and over the same layers as before, and kept while the land, its colours, the shade (--terr-a) and
   the scale stay the same: the same view drawn again (the clock's minute, a page drawn, a snapshot) or a drag at the
   same zoom lays two pictures. At the pixel phase of the view they were made for they match the hex-by-hex picture; at
   another phase they are laid at the nearest whole pixel. The nations go in the same order as before (by their first
   hex on the map), which decides the colour of a border two nations share. Only when the whole region at that scale is
   not much bigger than the canvas (MTP_MIN, MTP_MAX); a plate draws with them only when they are already made for its
   scale; and they are let go when the map is zoomed in further or leaves the page. */
const MTP_MIN=1.5e6,MTP_MAX=6e6,MTP_PAD=3;
const MTP={T:null,key:'',fill:null,edge:null,fx:0,fy:0};
/* every held hex by holder, in map order, worked out once for each share-out of the land */
function mtpCells(T){if(T._mtpC)return T._mtpC;const C=T.list.map(()=>[]);for(let i=0;i<MAP.N;i++){const o=T.owner[i];if(o>=0&&C[o])C[o].push(i);}return T._mtpC=C;}
/* the held hexes in the view by holder, in the order the hex-by-hex loop met them */
function mtpByO(T,x0,x1,y0,y1){
  const C=mtpCells(T),out=[];
  for(let o=0;o<C.length;o++){let a=null;for(const i of C[o]){const x=MAP.cx[i],y=MAP.cy[i];if(x<x0||x>x1||y<y0||y>y1)continue;if(!a)a=[];a.push(i);}if(a)out.push(a);}
  out.sort((p,q)=>p[0]-q[0]);return new Map(out.map(a=>[T.owner[a[0]],a]));
}
function mtpDrop(){for(const c of [MTP.fill,MTP.edge])if(c){c.width=0;c.height=0;}MTP.T=null;MTP.key='';MTP.fill=MTP.edge=null;}
function mtpTidy(){spGlTidy();if(document.querySelector('canvas.map-cv[data-map="main"]'))return;if(MTP.fill)mtpDrop();if(!document.querySelector('canvas.map-cv:not([data-map="mini"])'))mglHide();}
/* the two pictures for this view, made now when build allows; null when the region at this scale is too big for them */
function mtpGet(T,kind,s,dpr,ox,oy,alpha,build,cvPx){
  const q=s*dpr,W=Math.ceil(MAP.W*q)+2*MTP_PAD,H=Math.ceil(MAP.H*q)+2*MTP_PAD;
  if(W*H>Math.min(MTP_MAX,Math.max(MTP_MIN,1.25*cvPx))){if(build)mtpDrop();return null;}
  const fill=[],edge=[];for(let o=0;o<T.list.length;o++){const on=T.count[o]>0;fill.push(on?mapTerrCol(T,o,kind):'');edge.push(on?lensEdge(T,o,kind):'');}
  const axB=(typeof axMapB==='function'?axMapB():1),key=[q,s,alpha,W,H,axB,fill.join(','),edge.join(',')].join('|');
  if(MTP.T===T&&MTP.key===key)return MTP;
  if(!build)return null;
  mtpDrop();
  const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;},F=mk(),E=mk(),gf=F.getContext('2d'),ge=E.getContext('2d');if(!gf||!ge)return null;
  const fx=dpr*ox-Math.floor(dpr*ox),fy=dpr*oy-Math.floor(dpr*oy);
  for(const q2 of [gf,ge]){q2.setTransform(q,0,0,q,MTP_PAD+fx,MTP_PAD+fy);q2.lineJoin='round';q2.lineCap='round';}
  const C=mtpCells(T),order=[];for(let o=0;o<C.length;o++)if(fill[o]&&C[o].length)order.push(o);order.sort((a,b)=>C[a][0]-C[b][0]);
  gf.globalAlpha=alpha;for(const o of order)fillHeld(gf,C[o],fill[o],HEX_R+0.5);
  ge.lineWidth=1.4*axB/s;for(const o of order){ge.beginPath();edgeList(ge,C[o],(i,j)=>j<0||T.owner[j]!==o);ge.strokeStyle=edge[o];ge.stroke();}
  Object.assign(MTP,{T,key,fill:F,edge:E,fx,fy});return MTP;
}
/* one of them laid on the map at the view's offset (ox, oy in CSS pixels), at whole device pixels */
function mtpDraw(g,c,dpr,ox,oy){g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(c,Math.round(dpr*ox-MTP.fx)-MTP_PAD,Math.round(dpr*oy-MTP.fy)-MTP_PAD);g.restore();}
/* Draft detail, for the frames drawn while the map moves (see map motion below): no mountain facets, glyphs,
   river banks and highlights, tree crowns or shadows, and the relief only as its baked picture (one image,
   where close up it is drawn as bevels): left out, its light and shade would show the plate's edge against
   the full picture in its middle. Everything comes back when the map settles. */
let mapDraftOn=false;
/* the small signs on the hexes: oil, iron, fish and whales, peaks, trees, reeds, dots, dykes and hills, on the hexes given by
   terrain (byT) and paint (byP). The land by WebGL has them drawn by this same function, once for each kind of hex, and
   then set on every hex (mglSign): what a sign depends on, other than the hex's place, must be in mglSignKeys */
function mapSigns(g,s,col,byT,byP,T,kind,axFlat,x0,x1,y0,y1){
  {g.beginPath();for(const t of [2,3])for(const i of byT[t]){if(!CELL_RES.oil[i])continue;const x=MAP.cx[i]+3.2,y=MAP.cy[i]+2.6;g.moveTo(x,y-4.4);g.quadraticCurveTo(x+3.4,y+0.4,x,y+3.2);g.quadraticCurveTo(x-3.4,y+0.4,x,y-4.4);}g.globalAlpha=0.6;g.fillStyle=col.ink;g.fill();g.globalAlpha=1;
    /* iron deposits: a small faceted nugget */
    g.beginPath();for(const t of [2,3,4])for(const i of byT[t]){if(!IRON_DEP[i])continue;const x=MAP.cx[i]-3.4,y=MAP.cy[i]+2.4,k=1.35;g.moveTo(x-3*k,y+1.2*k);g.lineTo(x-1.4*k,y-2.6*k);g.lineTo(x+2.2*k,y-2.2*k);g.lineTo(x+3.2*k,y+k);g.lineTo(x,y+3*k);g.closePath();}g.fillStyle='#8a4a26';g.fill();g.strokeStyle='rgba(255,236,210,.85)';g.lineWidth=0.9/s;g.stroke();
    fsGlyphs(g,s,x0,x1,y0,y1);}
  if(!axFlat){g.beginPath();for(const i of byT[4]){const x=MAP.cx[i],y=MAP.cy[i];g.moveTo(x-4.2,y+2.6);g.lineTo(x,y-3.2);g.lineTo(x+4.2,y+2.6);}g.strokeStyle=col.coast;g.lineWidth=1.1/s;g.stroke();biomeGlyphs(g,byP,col,s,T,kind);hillGlyphs(g,byP[3],col,s);}
}
/* the nations' names, the cities and the sites of one turn of the globe, onto a picture of w by h (scr: a hex's place on
   it, off: too far outside it). Each takes its room in boxes, in this order, and what finds none is left out. The World
   map by WebGL has this same function draw onto a recorder (game/lazy/mapnames.js), so that a picture of a place looked
   at before need not work it all out again: what it draws may depend on nothing but what the recorder knows */
function mapNames(g,T,kind,s,w,h,scr,off,col,boxes,onSheet){
  const zf=clamp(0.8+0.3*s,0.9,1.4),axL=(typeof axMapL==='function'?axMapL():1);
  const order=T.list.map((x,i)=>i).filter(i=>T.count[i]>0).sort((a,b)=>(T.list[b].me?1:0)-(T.list[a].me?1:0)||T.count[b]-T.count[a]);
  g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';
  for(const i of order){
    /* on a poster's sheet (P.sheet) the nation's own name is the title: its capital is named here in its place,
       over the capital itself, unless the map is close enough for the capital's own line (cpCapLines) to name it */
    const x=T.list[i],sheet=!!(onSheet&&x.me);if(sheet&&s*HEX_R>=14.5)continue;
    const name=String((sheet?x.n.capital:x.n.name)||''),lc=sheet?x.cap:dcLabelAt(T,i,s,kind,scr),[px,py0]=scr(lc),py=py0-(lc===x.cap?dcLift(T,i,s,kind):7);
    const fs=sheet?Math.round(13.5*zf*axL):Math.round(clamp(10.5+Math.sqrt(T.count[i])*0.55,11,19)*zf*axL);
    g.font=(x.me?700:600)+' '+fs+'px '+MAP_FONT;
    const tw=mapTW(g,name),b={x:px-tw/2-3,y:py-fs,w:tw+6,h:fs+5};
    if(b.x+b.w<0||b.x>w||b.y+b.h<0||b.y>h)continue;
    if(boxes.some(q=>q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h))continue;
    boxes.push(b);
    mfxLabel(g,name,px,py,col,3.6);
  }
  if(kind==='atlas')drawAtlasCities(g,T,scr,off,col);else drawCities(g,T,scr,off,col,s,boxes);
  drawSites(g,scr,off,col,s,boxes,kind,!!onSheet);
  mfxCaps(g,T,scr,off,col);
}
/* The whole picture, onto the canvas; or, given a plate {c, m, dpr}, onto that canvas with a margin of m CSS
   pixels round the view, at that pixel density (the frames while the map moves are cut from it). */
function drawMap(cv,P){
  const cw=cv.clientWidth,ch=cv.clientHeight;if(!cw||!ch)return;if(!P)cv._sz=cw+'x'+ch;
  const m=P?P.m:0,w=cw+2*m,h=ch+2*m,tc=P?P.c:cv;
  const dpr=P?P.dpr:mfxDpr(cv),PW=Math.round(w*dpr),PH=Math.round(h*dpr);
  if(tc.width!==PW||tc.height!==PH){tc.width=PW;tc.height=PH;}
  const g=tc.getContext('2d');if(!g)return;
  const kind=cv.dataset.map,v=viewOf(kind,cv);clampView(cv,v);
  const s=mapScale(cv,v)*(P&&P.far||1),OX=w/2-v.cx*s+(P&&P.sh?P.sh[0]:0),oy=h/2-v.cy*s+(P&&P.sh?P.sh[1]:0),draft=mapDraftOn,axFlat=(typeof axMapFlat==='function'&&axMapFlat()),axB=(typeof axMapB==='function'?axMapB():1);
  /* a plate may bring its own colours (P.pal, by CSS variable name): the poster's looks */
  const cs=getComputedStyle(document.documentElement),PAL=P&&P.pal,C=k=>PAL&&PAL[k]!=null?PAL[k]:cs.getPropertyValue(k).trim();
  const col={sea:C('--sea'),sea2:C('--sea-2'),land:C('--land'),hill:C('--hill'),mount:C('--mount'),forest:C('--forest'),marsh:C('--marsh'),arid:C('--arid'),polder:C('--polder'),coast:C('--coast'),ink:C('--ink'),sheet:C('--sheet'),stamp:C('--stamp'),down:C('--down'),accent:C('--accent')};
  /* the land drawn by WebGL on a canvas under this one (2026-12-28-map-webgl.js), where that is on: what is drawn here is
     then only what lies over the land, on a see-through canvas or plate */
  const TA=parseFloat(C('--terr-a'))||0.5,gl=P?(P.gl?1:0):mglLand(cv,mapTerr(kind),v,s,col,TA);
  g.setTransform(dpr,0,0,dpr,0,0);if(gl===1)g.clearRect(0,0,w,h);else if(gl)mglCopy(g,w,h);else{g.fillStyle=sfDeep(col);g.fillRect(0,0,w,h);}
  /* the first World map since the page was loaded, over land by WebGL: the page shows with its land, and the borders, marks
     and names come in the frame after it. Everything is worked out for the first time then, a third of a second on a PC and
     more on a phone, and the button that was pressed did nothing meanwhile (30 December 2026) */
  if(!P&&kind==='main'&&!MAP_AFTER.main){const now=draft||mapMoving(cv);if(!now&&gl!==1&&mapAwait())return;MAP_AFTER.main=true;if(!now&&gl===1){schedule(cv);return;}}
  /* once for each turn of the globe on screen (see the globe), the one nearest the view's centre first: it wins
     the room for names, and only it draws the layers fixed to the screen and leaves state for the overlay */
  let boxes=[],first=true,M0=null,nm=null;
  const turns=mapTurns(OX,s,w,HEX_W*s),useBmp=!gl&&s*dpr<=TBMP_SCALE*1.05,paintAt=kind==='atlas'&&RECL.time.size?i=>(RECL.time.get(i)||0)>atlasCut()?1:paintOf(i):paintOf;
  /* the ground of every turn before anything on it, so that no turn's sea lies over the land, the borders and the names of
     the turn beside it */
  const tiled=gl?[]:turns.map(ox=>mapGround(g,{col,s,ox,oy,dpr,w,h,useBmp,paintAt,many:turns.length>1,peaks:!draft&&!axFlat},P?null:cv));
  for(const ox of turns){
  g.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);
  const x0=-ox/s-HEX_W,x1=(w-ox)/s+HEX_W,y0=-oy/s-2*HEX_R,y1=(h-oy)/s+2*HEX_R;
  const T=mapTerr(kind),byT=[[],[],[],[],[]],byP=PAINT_COL.map(()=>[]);
  /* zoomed out on the World map, the land's colours and borders come ready drawn (see the land, ready drawn) */
  const tp=useBmp&&kind==='main'?mtpGet(T,kind,s,dpr,ox,oy,TA,!P,PW*PH):null;
  if(!tp&&!useBmp&&!P&&kind==='main'&&MTP.fill)mtpDrop();
  let byO=tp||gl?mtpByO(T,x0,x1,y0,y1):new Map(),cellsDone=false;
  /* only the rows and columns on screen, not all of the region's hexes; and, with the land ready drawn, only when
     something asks for the hexes by terrain or paint (byT, byP: close up, or a layer that wants them) */
  const c0=Math.max(0,Math.floor(x0/HEX_W)-1),c1=Math.min(MAP.COLS-1,Math.ceil(x1/HEX_W)),r0=Math.max(0,Math.floor((y0-HEX_R)/(1.5*HEX_R))),r1=Math.min(MAP.ROWS-1,Math.ceil((y1-HEX_R)/(1.5*HEX_R)));
  const needCells=()=>{if(cellsDone)return;cellsDone=true;
    for(let r=r0;r<=r1;r++)for(let c=c0,i=r*MAP.COLS+c0;c<=c1;c++,i++){
      const x=MAP.cx[i],y=MAP.cy[i];if(x<x0||x>x1||y<y0||y>y1)continue;
      byT[MAP.T[i]].push(i);byP[paintAt(i)].push(i);
      if(tp||gl)continue;const o=T.owner[i];if(o>=0){let a=byO.get(o);if(!a)byO.set(o,a=[]);a.push(i);}
    }};
  if(!tp&&!gl)needCells();
  const fillCells=(cells,style)=>{if(!cells.length)return;g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+0.5);g.fillStyle=style;g.fill();};
  const baked=gl||useBmp||tiled[turns.indexOf(ox)];
  if(baked&&!gl&&kind==='atlas'&&RECL.time.size){needCells();const fr=byP[1].filter(i=>(RECL.time.get(i)||0)>atlasCut());if(fr.length)fillCells(fr,col.sea2);}
  /* layers marked fixed sit at one place on the screen (the season badge): never on a plate, which moves */
  const M={cv,g,kind,s,ox,oy,w,h,dpr,col,T,x0,x1,y0,y1,get byT(){needCells();return byT;},get byP(){needCells();return byP;},byO,useBmp:baked,gl,draft,fixed:[],first},ML=st=>{for(const L of MAP_LAYERS){if(L.stage!==st||(L.kinds&&!L.kinds.includes(kind))||((P||!first)&&L.fixed))continue;g.save();try{L.draw(M);}catch(e){}g.restore();}};
  ML('terrain');
  if(tp)mtpDraw(g,tp.fill,dpr,ox,oy);
  else if(!gl){g.globalAlpha=TA;for(const [o,cells] of byO)fillHeld(g,cells,mapTerrCol(T,o,kind),HEX_R+0.5);}
  if(!draft&&!gl&&s*HEX_W>=RLF_VEC)needCells();
  g.globalAlpha=1;g.lineJoin='round';g.lineCap='round';if(!axFlat&&!gl)rlfShade(g,col,s,draft?null:byP);
  if(s*HEX_W>=13&&!draft&&!gl){needCells();mapSigns(g,s,col,byT,byP,T,kind,axFlat,x0,x1,y0,y1);}
  if(!baked){needCells();g.beginPath();edgeList(g,byT[2].concat(byT[3],byT[4]),(i,j)=>j<0||MAP.T[j]<2);g.strokeStyle=col.coast;g.lineWidth=1/s;g.stroke();}
  ML('land');
  if(tp)mtpDraw(g,tp.edge,dpr,ox,oy);
  else if(!gl)for(const [o,cells] of byO){g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.strokeStyle=lensEdge(T,o,kind);g.lineWidth=1.4*axB/s;g.stroke();}
  const outline=(o,style,lw)=>{const cells=byO.get(o);if(!cells)return;g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.strokeStyle=style;g.lineWidth=lw*(axB>1?1.5:1)/s;g.stroke();};
  const meIdx=T.list.findIndex(x=>x.me),selIdx=kind==='main'&&S.mapSel!=null?T.byId[S.mapSel]:undefined;
  if(S.nation&&kind!=='found'&&kind!=='atlas')for(const id of alliesOf(myId())){const j=T.byId[id];if(j!==undefined&&j!==meIdx)outline(j,col.accent,2.2);}
  if(selIdx!==undefined&&selIdx!==meIdx)outline(selIdx,col.stamp,2.6);
  if(meIdx>=0)outline(meIdx,col.ink,2.4);
  if(T.occ){let any=false;g.beginPath();for(const cells of byO.values())for(const i of cells){if(!T.occ[i])continue;any=true;const x=MAP.cx[i],y=MAP.cy[i];g.moveTo(x-5.5,y+3.2);g.lineTo(x-1,y+5.8);g.moveTo(x-6.5,y-2.2);g.lineTo(x+3.5,y+3.6);g.moveTo(x-3,y-5.6);g.lineTo(x+6.5,y-0.2);}if(any){g.globalAlpha=0.5;g.strokeStyle=col.ink;g.lineWidth=1.1/s;g.stroke();g.globalAlpha=1;}}
  ML('over');
  if(kind==='main'&&S.nation&&cellOf(S.nation.loc)>=0){
    const fr=frontier(T);
    if(fr.size){g.beginPath();for(const c of fr.keys()){const x=MAP.cx[c],y=MAP.cy[c];if(x<x0||x>x1||y<y0||y>y1)continue;hexPath(g,c,HEX_R-1.3);}g.setLineDash([3.5/s,2.5/s]);g.strokeStyle=col.down;g.lineWidth=1.6/s;g.stroke();g.setLineDash([]);}
    if(S.mapTarget!=null){g.beginPath();hexPath(g,S.mapTarget,HEX_R-1);g.strokeStyle=col.down;g.lineWidth=3.2/s;g.stroke();}
    const lcr=landCredits(S.nation);
    if(lcr>0){const CC=claimCells(T),set=CC.set,cells=CC.list.filter(c=>{const x=MAP.cx[c],y=MAP.cy[c];return x>=x0&&x<=x1&&y>=y0&&y<=y1;});
      g.globalAlpha=0.16;fillCells(cells,col.accent);g.globalAlpha=1;
      g.beginPath();edgeList(g,cells,(i,j)=>j<0||!set.has(j)||BLOCKS.of[j]!==BLOCKS.of[i]);g.setLineDash([3/s,2.2/s]);g.strokeStyle=col.accent;g.lineWidth=1.3/s;g.stroke();g.setLineDash([]);
      if(S.mapClaim){const plan=blockPlan(T,S.mapClaim.b,S.mapClaim.c).slice(0,Math.min(lcr,claimRoom(S.nation))),ps=new Set(plan);g.globalAlpha=0.5;fillCells(plan,col.accent);g.globalAlpha=1;g.beginPath();edgeList(g,plan,(i,j)=>j<0||!ps.has(j));g.strokeStyle=col.accent;g.lineWidth=2.4/s;g.stroke();
        /* and a ring on the hex chosen, so it is plain which one the claim is about */
        if(S.mapClaim.c>=0){g.beginPath();hexPath(g,S.mapClaim.c,HEX_R-1);g.strokeStyle=col.ink;g.lineWidth=2.6/s;g.stroke();}}}
    if(S.mapCell!=null&&!S.mpMode)siteDistDraw(g,T,S.mapCell,col,s);
    if(S.mapCell!=null){g.beginPath();hexPath(g,S.mapCell,HEX_R-1);g.strokeStyle=col.ink;g.lineWidth=2.6/s;g.stroke();}
  }
  const hv=parseInt(cv.dataset.hover||'-1',10);
  if(hv>=0&&!cv._mfx){g.beginPath();hexPath(g,hv,HEX_R);g.strokeStyle=col.ink;g.lineWidth=1.6/s;g.stroke();}
  g.setTransform(dpr,0,0,dpr,0,0);
  const scr=i=>[MAP.cx[i]*s+ox,MAP.cy[i]*s+oy],off=(x,y)=>x<-30||y<-30||x>w+30||y>h+30;
  const pick=kind==='found'?cellOf(S.draft&&S.draft.loc):(kind==='main'&&S.nation&&cellOf(S.nation.loc)<0&&S.mapPick!=null?S.mapPick:-1);
  if(pick>=0){const [px,py]=scr(pick);drawPin(g,px,py,col);}
  if(kind==='main'&&S.nation&&!S.mpMode&&cellOf(S.nation.loc)>=0)sitePinsDraw(g,T,scr,off,col,s);
  if(kind!=='found'&&kind!=='atlas')for(const r of activeSurveys(T)){const [px,py]=scr(r.c);if(off(px,py))continue;g.beginPath();g.arc(px,py,7,0,Math.PI*2);g.moveTo(px-13,py);g.lineTo(px-4,py);g.moveTo(px+4,py);g.lineTo(px+13,py);g.moveTo(px,py-13);g.lineTo(px,py-4);g.moveTo(px,py+4);g.lineTo(px,py+13);g.strokeStyle=col.stamp;g.lineWidth=2;g.stroke();}
  if(kind==='main'&&(!P||P.nm))svcDraw(g,scr,off,col,s);
  if(kind==='main'&&S.mapMig)drawMigration(g,T,scr,col,s);
  M.scr=scr;M.off=off;ML('screen');
  /* with the land by WebGL, the names and cities may be known from an earlier picture (nm), of all turns together; a plate
     then does without them (P.nm), as they are drawn over it */
  if(first){nm=gl===1?mglNames(cv,P,{T,kind,s,ox:OX,oy,w,h,col,g}):null;if(nm)boxes=nm.boxes;if(P)P.nm=!!(nm&&P.nm);}
  if(nm){if(first&&!(P&&P.nm))nm.play(g);nm.after(g);}else mapNames(g,T,kind,s,w,h,scr,off,col,boxes,P&&P.sheet);
  M.boxes=boxes;ML('top');
  if(first)M0=M;first=false;
  }
  if(P){P.v={s,ox:OX,oy,w,h};return;}
  mapPlateHide(cv);
  cv._mmf=draft?null:{cx:v.cx,cy:v.cy,s,gl,fixed:M0?M0.fixed:[]};cv._mmcol=col;cv._mmf0=gl?TA:0;if(!draft){cv._at=Date.now();cv._min=Math.floor(cv._at/60000);cv._wd=[S.world,HIDN.w];}
  mfxAfter(cv,kind,mapTerr(kind),s,OX,oy,w,h,dpr,col);
  if(!draft)mapPrewarm(cv);
}
const pendingDraw=new Set();
/* cv._mv: asked for by a movement of the map (mapMoveStart, mapMoveEnd) and nothing else; any other reason may have changed
   what the map shows, so the names of the last picture are not used again (cv._chg, mglNames) */
function schedule(cv){if(cv._mv)cv._mv=0;else cv._chg=(cv._chg||0)+1;if(pendingDraw.has(cv))return;pendingDraw.add(cv);const go=()=>{pendingDraw.delete(cv);if(!cv.isConnected)return;
  const near=cv._near||cv._warm>performance.now();cv._near=0;if(mapMoving(cv))mapMotionFrame(cv);else if(!near&&mapFar(cv))mapNear(cv);else drawMap(cv);};
  requestAnimationFrame(MAP_AFTER.on?()=>setTimeout(go,0):go);}
/* The page drawn at founding is shown before its map is made (28 December 2026; docs/load-speed.md, "Ready to play
   sooner"). Every other page has its maps in its first frame, so that no canvas ever shows empty; the first map of a new
   nation is the first of all, and makes the terrain, the coasts and everyone's land before it draws them, a third of a
   second on a PC and more on a phone, while the button said "Founding…". So a map asked for while MAP_AFTER.on is drawn
   in the task after the page's first frame; until then its frame shows the sea it stands on. */
const MAP_AFTER={on:false,main:false,till:0,t:0};
/* the first World map of a visit while the land by WebGL is on its way: the page shows the sea and waits for it,
   MAP_GL_WAIT at most. A slow phone worked the whole picture out for the canvas then, seconds of it, to draw it again by
   WebGL a moment later. False when there is nothing to wait for: not coming, in already, or the time is over */
const MAP_GL_WAIT=2000;
function mapAwait(){
  const A=MAP_AFTER,over=()=>!mglSoon()||performance.now()>=A.till;if(!A.till)A.till=performance.now()+MAP_GL_WAIT;if(over())return false;
  /* its file asks for a drawing when the program is ready, not when it finds that there is no graphics chip */
  const look=()=>{A.t=0;if(A.main)return;if(!over()){A.t=setTimeout(look,50);return;}const cv=document.querySelector('canvas.map-cv[data-map="main"]');if(cv)schedule(cv);};
  if(!A.t)A.t=setTimeout(look,50);return true;
}
/* A map more than a screen away from the window is drawn when it comes within a screen of it (2026-11-23). On a phone
   the Nation page's map lies some six screens down, and its picture, drawn before the page could first be shown and
   again as its relief, sea and lettering came in, held the page back by half a second and kept it busy for a second
   more. mapFar() asks the layout the page has just been given (and takes a map in a section the browser is not laying
   out, content-visibility, as far without asking); mapNear() watches the canvas and asks for its picture once it is near
   (cv._near: drawn then, wherever the browser has the section). A map with no size (in a closed fold) is drawn as
   before, which does nothing until it has one.
   That picture also made what the World map then reuses: the region's terrain picture, the terrain round the nation,
   the sea and the relief. Without it the first visit to the map made them itself, a second slower on a phone. So while
   that terrain picture is not made yet, the first map put off is drawn anyway once the page has settled, in an idle
   moment (MAP_WARM), and drawn again, as before, as the sea and the relief come in over the next seconds (cv._warm). */
/* ───────── the reader scrolling (scroll speed, 4 Dec 2026) ─────────
   scrollBusy() is true while the reader scrolls: within SCROLL_QUIET ms of a turn of the wheel, a finger moving on the
   screen, a scroll key, a press on the page's scroll bar, or a scroll of the page or a box that followed one of them (a
   fling, a smooth scroll). Work that can wait waits for the pause, scrollQuiet(fn) (at once when the reader is still):
   a page drawn again by a timer or the server, the 10-second tick, a map coming near, its plate, the place kept for the
   way back, the sections laid out ahead. A scroll from no hand (a jump, a page put back where it was) holds nothing,
   nor does a wheel turned to zoom (Ctrl, or a map that took it: defaultPrevented). */
const SCROLL_QUIET=200;const SCQ={at:-1e9,hand:-1e9,fns:[],t:0,f:0,held:false,tick:false};
function scrollBusy(){return performance.now()-SCQ.at<SCROLL_QUIET;}
function scrollQuiet(fn){if(!scrollBusy()){fn();return;}SCQ.fns.push(fn);scqArm();}
function scqArm(){if(SCQ.t)return;SCQ.t=setTimeout(scqRun,Math.max(20,SCROLL_QUIET-(performance.now()-SCQ.at)+5));}
/* A turn of the wheel, a finger moving and a scroll reach the page with the next frame, not at once: after a long task a
   timer can run before the frame that brings the wheel turns made meanwhile, and see a pause that is not one (the first
   map picture, 1.6 s at a quarter speed, was drawn mid-scroll so). So a pause is looked at again after that frame */
function scqRun(){SCQ.t=0;if(scrollBusy()){scqArm();return;}
  if(document.hidden){scqGo();return;}
  if(!SCQ.f){SCQ.f=1;requestAnimationFrame(()=>setTimeout(()=>{SCQ.f=0;if(scrollBusy())scqArm();else scqGo();},0));}}
function scqGo(){for(const f of SCQ.fns.splice(0))try{f();}catch(e){}}
function scqHand(){SCQ.at=SCQ.hand=performance.now();if(!SCT.on)try{sctStart();}catch(e){}}
window.addEventListener('wheel',e=>{if(!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey)scqHand();},{passive:true});
document.addEventListener('touchmove',scqHand,{capture:true,passive:true});
document.addEventListener('keydown',e=>{if(/^(PageUp|PageDown|Home|End|ArrowUp|ArrowDown| |Spacebar)$/.test(e.key)&&!(e.target&&e.target.closest&&e.target.closest('input,textarea,select,button,[contenteditable],[role="slider"],[role="tablist"],[role="tab"],[role="listbox"],[role="option"],[role="menu"],[role="menuitem"],[role="radiogroup"],canvas')))scqHand();},{capture:true,passive:true});
document.addEventListener('pointerdown',e=>{const R=document.documentElement;if(e.target===R&&e.clientX>=R.clientWidth)scqHand();},{capture:true,passive:true});
document.addEventListener('scroll',()=>{const t=performance.now();if(t-SCQ.hand<1200)SCQ.at=t;},{capture:true,passive:true});
let mapIO=null;const MAP_WARM={on:false,done:false};
/* the page's own sections, which layout.css has the browser skip while they are off screen (content-visibility) */
const CV_HOST='.main .wrap>section.section,.main .wrap>.nation-grid';
function mapFar(cv){
  if(!window.IntersectionObserver)return false;
  /* a map whose whole section lies more than a screen above or two below the window is far, by the rule below, without
     asking the canvas: asking it (checkVisibility, its box) had the browser style and lay out the skipped section, 0.15 s
     in the first frame on a slow phone (load speed, idea 3, 12 Dec 2026). The section's own box is laid out already */
  const host=cv.closest(CV_HOST);
  if(host){const h=host.getBoundingClientRect(),vh=window.innerHeight||0;if(vh&&h.height&&(h.bottom<-vh||h.top>2*vh))return true;}
  if(cv.checkVisibility&&cv.checkVisibility()&&!cv.checkVisibility({contentVisibilityAuto:true}))return true;
  const r=cv.getBoundingClientRect(),vh=window.innerHeight||0,vw=window.innerWidth||0;if(!r.width||!r.height||!vh)return false;
  return r.bottom<-vh||r.top>2*vh||r.right<-vw||r.left>2*vw;
}
function mapNow(cv){if(cv._far&&mapIO)mapIO.unobserve(cv);cv._far=0;if(!cv.isConnected)return;cv._near=1;schedule(cv);}
function mapNear(cv){
  if(!mapIO)mapIO=new IntersectionObserver(es=>{for(const e of es){const c=e.target;if(!c.isConnected){mapIO.unobserve(c);c._far=0;continue;}
    /* drawn once the reader pauses: a map drawn as it came near stopped the scroll for 0.2-0.3 s on a phone, and for
       0.7 s the first time (scroll speed, 4 Dec 2026). The map is a screen away then, so a reader who pauses on the
       way finds it drawn */
    if(e.isIntersecting)scrollQuiet(()=>{if(c._far)mapNow(c);});}},{rootMargin:'100% 100% 100% 100%'});
  if(!cv._far){cv._far=1;mapIO.observe(cv);}
  if(!tbmp&&!MAP_WARM.on&&!MAP_WARM.done){MAP_WARM.on=true;
    const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:2000}):setTimeout(f,0);
    /* The picture has the sea worked into it, so one drawn before the sea is in was drawn again, whole, a moment later:
       at every start of a returning player (22 Dec 2026: two drawings of 0.3-0.6 s on a PC). The sea is asked for now
       and the drawing waits for it, MAP_WARM_SEA at most; a reader who comes near the map meanwhile has it at once */
    const last=performance.now()+MAP_WARM_SEA;mapSeaIn();
    const go=()=>idle(()=>scrollQuiet(()=>{
      if(!tbmp&&cv._far&&cv.isConnected&&performance.now()<last&&(!mapSeaIn()||mglSoon())){setTimeout(go,250);return;}
      MAP_WARM.on=false;if(!tbmp&&cv._far&&cv.isConnected){MAP_WARM.done=true;cv._warm=performance.now()+10000;mapNow(cv);}}));
    setTimeout(go,1200);}
}
/* whether the sea's field is in for the land as it is (asking starts reading or making it). Where none can be made (no
   Path2D), nothing is waited for */
const MAP_WARM_SEA=8000;
function mapSeaIn(){if(typeof Path2D!=='function')return true;try{const F=sfField();return !!F&&F.sig===RECL.sig;}catch(e){return true;}}

/* ── map motion ──
   While the map is dragged, pinched, wheeled or animated, frames are cut from a plate: the view drawn once
   with a margin round it, in draft detail, and at 1x pixel density in full screen or on very large canvases.
   Moving within the margin, or zooming between MAP_K0 and MAP_K1 times the plate's scale, only moves or stretches that
   plate: a blurrier map for the moment of the gesture. When the view leaves the margin or the zoom drifts further, a new
   plate is drawn; while the map zooms out, where the margin is what runs out, one for a view MAP_OUT times as close (but
   never further out than the whole region), so it lasts. Up to 22 December 2026 the limits were 0.6 and 1.75 and a plate
   was always drawn for the view of the moment: zooming eight times in or out drew three on the way, each a stop on a
   phone. A plate made as a drag begins keeps the
   full picture that was on screen in its middle, and one is made ahead in an idle moment after each full
   picture, so the first frame of a drag or zoom is ready. 150 ms after the last movement the map is drawn
   in full again; the overlay holds still meanwhile and follows the plate with a CSS transform. */
const MAP_SETTLE=150,MAP_K0=0.3,MAP_K1=2.85,MAP_OUT=0.6;
function mapMoving(cv){const mm=cv._mm;return !!(mm&&mm.on);}
/* call on every movement: starts the motion, or keeps it going for another MAP_SETTLE ms */
function mapMoveStart(cv){
  let mm=cv._mm;if(!mm)mm=cv._mm={on:false,plate:null,t:0};
  if(!mm.on){mm.on=true;mm.s=0;mfxHold(cv,true);}cv._mv=1;
  mm.at=performance.now();clearTimeout(mm.t);mm.t=setTimeout(()=>mapMoveEnd(cv),MAP_SETTLE);
}
function mapMoveEnd(cv){const mm=cv._mm;if(!mm)return;clearTimeout(mm.t);if(!mm.on)return;mm.on=false;mm.nmq=null;cv._set=cv._mv=1;if(cv.isConnected)schedule(cv);else{mm.plate=null;mfxHold(cv,false);}mapRenderFree();}
/* Page draws held back (the outermost render, at the end of the script): n while found() runs (founding draws one
   page), drag while a finger or the mouse is dragging or pinching a map (cv._drag, set once it has moved). A page
   drawn again then (a timer: an edict arriving, a figure in the menu) replaced the canvas under the pointer and ended
   the drag; it now waits until the pointer lets go (mapRenderFree). Only a real drag holds: a glide, the wheel, a
   click or a press that has not moved draws at once, as before. A drag that has not moved for 2 s no longer holds
   (a lost pointer-up must not freeze the page), and a held draw is tried again every 2 s. */
const RENDER_HOLD={n:0,held:false,drag:false,t:0};
function mapBusy(){const now=performance.now();for(const cv of document.querySelectorAll('canvas.map-cv,canvas.sp-cv'))if(cv._drag&&now-(cv._pt||0)<2000)return true;return false;}
function mapRenderFree(){if(RENDER_HOLD.drag&&!RENDER_HOLD.n&&!mapBusy()){RENDER_HOLD.drag=false;render();}}
function mapRenderLater(){RENDER_HOLD.drag=true;if(!RENDER_HOLD.t)RENDER_HOLD.t=setTimeout(()=>{RENDER_HOLD.t=0;mapRenderFree();if(RENDER_HOLD.drag)mapRenderLater();},2000);}
function mapPlateDpr(cv){const d=mfxDpr(cv);if(d<=1||MAP_PL.slow)return Math.min(d,1);const wrap=cv.parentElement,full=!!(wrap&&wrap.classList.contains('is-full'));return full||cv.clientWidth*cv.clientHeight*d*d>3.5e6?1:d;}
function mapPlate(cv,out){
  const mm=cv._mm,cw=cv.clientWidth,ch=cv.clientHeight;
  let P=mm.plate;if(!P){P=mm.plate={c:document.createElement('canvas'),m:0,dpr:1,v:null};
    /* no shadows on a draft plate: one switch here instead of one in every place that casts them */
    const q=P.c.getContext('2d');if(q){try{Object.defineProperty(q,'shadowColor',{configurable:true,get(){return 'rgba(0, 0, 0, 0)';},set(){}});}catch(e){}}}
  P.m=Math.round(clamp(0.4*Math.max(cw,ch),128,400));P.dpr=mapPlateDpr(cv);P.v=null;P.gl=mglOn(cv);P.nm=P.gl&&mglNmOn();cv._pold=0;P.far=out?Math.min(1,Math.max(MAP_OUT,1/viewOf(cv.dataset.map,cv).z)):1;
  /* in a drag the next plate lies half a margin ahead, the way the map is going: a long swipe needs fewer of them */
  const dv=cv._dv,run=dv&&performance.now()-dv[2]<250?Math.hypot(dv[0],dv[1]):0;P.sh=run>0.5?[P.m*0.5*dv[0]/run,P.m*0.5*dv[1]/run]:null;
  const t0=performance.now();mapDraftOn=true;try{drawMap(cv,P);}finally{mapDraftOn=false;}
  /* a plate that took longer than a few frames to draw at more than 1x: the next ones are drawn at 1x (MAP_PL.slow) */
  if(P.dpr>1&&performance.now()-t0>MAP_PL_SLOW&&++MAP_PL.n>=2)MAP_PL.slow=true;
  /* one drawn for a wider view is never kept for the next drag */
  P.key=P.far===1?mapPlateKey(cv):'';P.at=Date.now();
  /* the full picture has the names on it, and a plate without them must stay so */
  if(!P.nm)mapPlatePaste(cv,P);
}
/* what a plate was drawn for: the full picture's view, the canvas's size and the plate's density and margin */
function mapPlateKey(cv){const f=cv._mmf;return f?[f.cx,f.cy,f.s,cv.clientWidth,cv.clientHeight,mapPlateDpr(cv),Math.round(clamp(0.4*Math.max(cv.clientWidth,cv.clientHeight),128,400)),mglOn(cv),mglNmOn()].join(','):'';}
/* the full picture still on the canvas, at the same scale: laid over the middle of the plate */
function mapPlatePaste(cv,P){
  const cw=cv.clientWidth,ch=cv.clientHeight,f=cv._mmf,V=P.v;
  if(f&&V&&(f.gl===1)===!!P.gl&&Math.abs(f.s-V.s)<1e-9){const q=P.c.getContext('2d'),x=(f.cx-cw/2/f.s)*V.s+V.ox,y=(f.cy-ch/2/f.s)*V.s+V.oy,d=P.dpr;
    q.save();q.setTransform(1,0,0,1,0,0);q.imageSmoothingEnabled=true;
    /* the fixed items on the canvas stay behind: cut out of what is laid over the plate */
    if(f.fixed&&f.fixed.length){q.beginPath();q.rect(x*d,y*d,cw*d,ch*d);for(const r of f.fixed)q.rect((x+r[0])*d,(y+r[1])*d,r[2]*d,r[3]*d);q.clip('evenodd');}
    /* a see-through picture does not cover the draft it is laid over */
    if(P.gl)q.clearRect(x*d,y*d,cw*d,ch*d);
    q.drawImage(cv,x*d,y*d,cw*d,ch*d);q.restore();}
}
/* a frame cut from the plate; false when the plate does not cover the view at a close enough scale */
function mapCompose(cv){
  const mm=cv._mm,P=mm&&mm.plate,V=P&&P.v;if(!V||!P.gl===mglOn(cv)||(P.nm&&!mglNmOn()))return false;
  const cw=cv.clientWidth,ch=cv.clientHeight;if(!cw||!ch)return false;
  const v=viewOf(cv.dataset.map,cv);clampView(cv,v);
  const s=mapScale(cv,v),k=s/V.s;if(k<MAP_K0||k>MAP_K1)return false;
  const px=(v.cx-cw/2/s)*V.s+V.ox,py=(v.cy-ch/2/s)*V.s+V.oy,pw=cw/k,ph=ch/k,e=0.5;
  if((px<-e||py<-e||px+pw>V.w+e||py+ph>V.h+e)&&!(P.gl&&mglCover(V,px,py,pw,ph)>=MGL_KEEP))return false;
  if(P.gl&&!mglMove(cv,v,s))return false;
  const dpr=mfxDpr(cv),PW=Math.round(cw*dpr),PH=Math.round(ch*dpr);
  if(cv.width!==PW||cv.height!==PH){cv.width=PW;cv.height=PH;cv._pl=null;}
  const g=cv.getContext('2d');if(!g)return false;
  const kind=cv.dataset.map,col=cv._mmcol;
  const fixedOn=()=>{if(col)for(const L of MAP_LAYERS){if(!L.fixed||(L.kinds&&!L.kinds.includes(kind)))continue;g.save();g.setTransform(dpr,0,0,dpr,0,0);try{L.draw({cv,g,kind,s,w:cw,h:ch,dpr,col});}catch(e){}g.restore();}};
  if(mapPlateShow(cv,P,px,py,k)){
    /* the canvas is cleared once, to what holds still on it (the season badge), and the plate under it moves; the names a
       plate goes without (P.nm) are put on it afresh for each frame */
    if(P.nm||cv._pl!==P){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,PW,PH);if(P.nm&&!mglNmMove(cv,g,v,s))return false;fixedOn();cv._pl=P;}
  }else if(P.gl){
    /* a tilted map: the land lies under it, tilted like it, and what lies over the land is copied, as much as the plate has */
    const d=P.dpr,a=Math.max(0,px),b=Math.max(0,py),W=Math.min(px+pw,V.w)-a,H=Math.min(py+ph,V.h)-b,q=k*dpr;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,PW,PH);g.imageSmoothingEnabled=true;
    if(W>0&&H>0)g.drawImage(P.c,a*d,b*d,W*d,H*d,(a-px)*q,(b-py)*q,W*q,H*q);if(P.nm&&!mglNmMove(cv,g,v,s))return false;fixedOn();
  }else{
    const d=P.dpr,sx=clamp(px*d,0,P.c.width),sy=clamp(py*d,0,P.c.height);g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;
    g.drawImage(P.c,sx,sy,Math.min(pw*d,P.c.width-sx),Math.min(ph*d,P.c.height-sy),0,0,PW,PH);fixedOn();
  }
  cv._mmf=null;mfxFollow(cv,s,cw/2-v.cx*s,ch/2-v.cy*s);
  return true;
}
/* ── the map moved as a layer (4 Dec 2026) ──
   On a phone or a slow computer the map was hard to move about: each frame of a drag copied the plate onto the canvas,
   a picture of a million pixels or more, and the browser then painted it. Where the canvas fills the top left of its
   .map-wrap and the map is not tilted, the plate itself is shown instead, under the canvas (.map-pl), and each frame
   only moves it (a CSS transform the compositor applies, with no drawing at all); the canvas is cleared once, to the
   badge that holds still. The full picture drawn when the map settles covers the plate again, and drawMap hides it
   (mapPlateHide). Tilted maps and other containers keep the copy. */
const MAP_PL={slow:false,n:0},MAP_PL_SLOW=90;
function mapPlateOk(cv){
  const wrap=cv.parentElement;if(!wrap||!wrap.classList.contains('map-wrap')||mfxTilted(cv)||cv.dataset.map==='mini')return false;
  if(cv._plok===undefined)cv._plok=cv.offsetParent===wrap&&cv.offsetLeft===0&&cv.offsetTop===0;
  return cv._plok;
}
function mapPlateShow(cv,P,px,py,k){
  if(!mapPlateOk(cv))return false;const c=P.c,V=P.v,wrap=cv.parentElement;
  if(c.parentElement!==wrap||c.nextElementSibling!==cv){c.className='map-pl';c.setAttribute('aria-hidden','true');cv.before(c);
    for(const x of wrap.querySelectorAll(':scope>canvas.map-pl'))if(x!==c)x.remove();}
  const W=V.w+'px',H=V.h+'px';if(c.style.width!==W)c.style.width=W;if(c.style.height!==H)c.style.height=H;
  c.style.transform=`translate(${-px*k}px,${-py*k}px) scale(${k})`;if(c.style.display)c.style.display='';
  return true;
}
function mapPlateHide(cv){cv._pl=null;const P=cv._mm&&cv._mm.plate;if(P&&P.c.isConnected&&P.c.style.display!=='none')P.c.style.display='none';}
function mapPrewarm(cv){
  if(cv.dataset.map==='mini'||cv._mmw)return;
  /* drawn again at the same view (the clock's redraw), the plate keeps its margin and only its middle is laid over
     afresh: a few milliseconds instead of a fifth of a second on a phone. The margin is redrawn after 5 minutes,
     and whenever the view or the canvas changed */
  const go=()=>{cv._mmw=0;if(scrollBusy()){cv._mmw=-1;scrollQuiet(()=>{cv._mmw=0;mapPrewarm(cv);});return;}if(!cv.isConnected||mapMoving(cv))return;mglTime(cv);if(!cv._mmf)return;let mm=cv._mm;if(!mm)mm=cv._mm={on:false,plate:null,t:0};
    /* the names and cities round about first, in a moment of their own; the plate then finds its own among them */
    if(mglNmAhead(cv)){mapPrewarm(cv);return;}
    const P=mm.plate;if(P&&P.v&&P.key&&P.key===mapPlateKey(cv)&&Date.now()-P.at<5*60e3&&!(P.nm&&cv._pold)){if(!P.nm)mapPlatePaste(cv,P);return;}mapPlate(cv);};
  cv._mmw=window.requestIdleCallback?requestIdleCallback(go,{timeout:2000}):setTimeout(go,300);
}
function mapMotionFrame(cv){
  /* zooming out: the view is further out than in the last frame of this gesture */
  const mm=cv._mm,s=mapScale(cv,viewOf(cv.dataset.map,cv)),out=s<mm.s*0.999;mm.s=s;
  if(mapCompose(cv)){mglNmLate(cv);return;}
  mapAsDrawn(cv,()=>mapPlate(cv,out));if(mapCompose(cv))return;
  mapDraftOn=true;try{drawMap(cv);}finally{mapDraftOn=false;}
}
function redrawMaps(){document.querySelectorAll('canvas.map-cv').forEach(schedule);}
/* One picture per map per page drawn (2026-11-20). Each page drawn (render) used to draw every map on it at once and
   then observe it afresh, and the observer's first report drew it a second time: opening the World map drew it three
   times (the land office's offer asks for one more), and every page drawn while the map was open drew it twice. A page
   drawn now asks for one picture in the next frame (schedule: before the browser paints, so a new canvas never shows
   empty, and once however often it is asked). The observer stays, watches each canvas once, lets go of canvases that
   have left the page, and asks for a picture only when a canvas is not the size its last picture was drawn at (cv._sz,
   set by drawMap). */
let mapRO=null;const mapObs=new Set();
function initMaps(){
  for(const cv of mapObs)if(!cv.isConnected){mapObs.delete(cv);if(mapRO)mapRO.unobserve(cv);if(mapIO&&cv._far){mapIO.unobserve(cv);cv._far=0;}}
  const cvs=document.querySelectorAll('canvas.map-cv');mtpTidy();if(!cvs.length)return;
  if(!mapRO&&window.ResizeObserver)mapRO=new ResizeObserver(es=>es.forEach(e=>{const cv=e.target;if(cv.isConnected&&cv._sz!==cv.clientWidth+'x'+cv.clientHeight)schedule(cv);}));
  cvs.forEach(cv=>{bindMap(cv);if(mapRO&&!mapObs.has(cv)){mapObs.add(cv);mapRO.observe(cv);}schedule(cv);});
}
function zoomAt(cv,sx,sy,f){
  mapGlideStop(cv.dataset.map);
  const v=viewOf(cv.dataset.map,cv),s=mapScale(cv,v),w=cv.clientWidth,h=cv.clientHeight;
  const wx=v.cx+(sx-w/2)/s,wy=v.cy+(sy-h/2)/s;
  v.z=clamp(v.z*f,1,MAX_Z);
  const s2=mapScale(cv,v);v.cx=wx-(sx-w/2)/s2;v.cy=wy-(sy-h/2)/s2;
  mapMoveStart(cv);schedule(cv);
}
/* the zoom buttons and Fit glide to their view in about a fifth of a second (at once with reduced motion);
   a drag, a pinch or the wheel stops the glide where it is */
const MAP_GLIDES={};
function mapGlideStop(kind){const G=MAP_GLIDES[kind];if(G){cancelAnimationFrame(G.raf);delete MAP_GLIDES[kind];}}
function mapGlide(cv,to,ms){
  const kind=cv.dataset.map,id=cv.dataset.id,v=viewOf(kind,cv);clampView(cv,v);mapGlideStop(kind);
  if(mfxRM()){Object.assign(v,to);schedule(cv);return;}
  const a={z:v.z,cx:v.cx,cy:v.cy},t0=performance.now(),D=ms||220,G=MAP_GLIDES[kind]={raf:0};
  /* the page may redraw its markup mid-glide, so each frame finds the map's canvas afresh */
  const step=now=>{if(MAP_GLIDES[kind]!==G)return;
    if(!cv.isConnected)cv=document.querySelector('canvas.map-cv[data-map="'+kind+'"]'+(id?'[data-id="'+CSS.escape(id)+'"]':''));
    if(!cv){delete MAP_GLIDES[kind];return;}
    const u=clamp((now-t0)/D,0,1),e=1-Math.pow(1-u,3),w=viewOf(kind,cv);
    w.z=a.z*Math.pow(to.z/a.z,e);w.cx=a.cx+(to.cx-a.cx)*e;w.cy=a.cy+(to.cy-a.cy)*e;
    mapMoveStart(cv);schedule(cv);if(u<1)G.raf=requestAnimationFrame(step);else delete MAP_GLIDES[kind];};
  G.raf=requestAnimationFrame(step);
}
function bindMap(cv){
  /* once per canvas: a page drawn again in place keeps an unchanged canvas, and its listeners with it */
  if(cv._mb)return;cv._mb=1;
  const kind=cv.dataset.map;
  if(kind==='mini'){cv.addEventListener('click',e=>{if(cv.dataset.xp&&xpMapClick(cv,e))return;openMapAt(cv.dataset.id);});return;}
  const pts=new Map(),tipOf=()=>cv.parentElement&&cv.parentElement.querySelector('.map-tip');let tip=tipOf();let moved=0,pinchD=0;
  const pos=e=>mapPos(cv,e);
  const cellFrom=e=>{const v=viewOf(kind,cv),s=mapScale(cv,v),[sx,sy]=pos(e);return cellAt(v.cx+(sx-cv.clientWidth/2)/s,v.cy+(sy-cv.clientHeight/2)/s);};
  const spread=()=>{const a=[...pts.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);};
  cv.addEventListener('pointerdown',e=>{const hn=cv.parentElement.querySelector('.map-hint');if(hn)hn.remove();try{cv.setPointerCapture(e.pointerId);}catch(_){}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;if(pts.size===2)pinchD=spread();cv.classList.add('dragging');});
  /* the tooltip for the hex under the mouse: worked out once a frame for the last position (a mouse reports more often) */
  let hovE=null,hovQ=0;
  const hovGo=()=>{hovQ=0;const e=hovE;hovE=null;if(!e||pts.size||!cv.isConnected)return;
    /* not while the map zooms or glides under the mouse: the hex under it changes every frame */
    if(mapMoving(cv)){if((tip=tipOf())&&!tip.hidden)tip.hidden=true;return;}
    passKept(hoverAt,null,[cv,cellFrom(e),e,tip=tipOf()]);};
  cv.addEventListener('pointermove',e=>{
    const p=pts.get(e.pointerId);
    if(!p){if(pts.size)return;hovE=e;if(!hovQ)hovQ=requestAnimationFrame(hovGo);return;}
    const v=viewOf(kind,cv);
    if(pts.size===1){const s=mapScale(cv,v),[dx,dy]=mapDelta(cv,e,p);moved+=Math.abs(dx)+Math.abs(dy);v.cx-=dx/s;v.cy-=dy/s;p.x=e.clientX;p.y=e.clientY;
      {const q=cv._dv,t=performance.now();cv._dv=q&&t-q[2]<250?[q[0]*0.6+dx*0.4,q[1]*0.6+dy*0.4,t]:[dx,dy,t];}if(moved>4&&(tip=tipOf()))tip.hidden=true;
      /* a few pixels of jitter in a click move the view without a redraw; a real drag moves the plate */
      if(moved>3){cv._drag=1;cv._pt=performance.now();mapGlideStop(kind);mapMoveStart(cv);schedule(cv);}}
    else if(pts.size===2){cv._drag=1;cv._pt=performance.now();p.x=e.clientX;p.y=e.clientY;const d=spread(),a=[...pts.values()];if(pinchD>0){const [mx,my]=mapPos(cv,{clientX:(a[0].x+a[1].x)/2,clientY:(a[0].y+a[1].y)/2});zoomAt(cv,mx,my,d/pinchD);}pinchD=d;moved+=10;}
  });
  const end=e=>{const had=pts.delete(e.pointerId);if(pts.size<2)pinchD=0;if(!pts.size)cv.classList.remove('dragging');if(e.pointerType!=='mouse'){if(tip=tipOf())tip.hidden=true;cv.dataset.hover='-1';}if(had&&e.type==='pointerup'&&moved<6){mapMoveEnd(cv);mapClick(cv,cellFrom(e),e);}if(!pts.size){cv._drag=0;mapRenderFree();}};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('pointerleave',()=>{if(pts.size)return;hovE=null;cv.dataset.hover='-1';if(tip=tipOf())tip.hidden=true;mfxHover(cv)||schedule(cv);});
  /* Ctrl (or Cmd) and the wheel zoom; in full screen, where the page cannot scroll, the wheel alone does. Lines and pages of wheel are counted as pixels. */
  cv.addEventListener('wheel',e=>{const wrap=cv.parentElement;if(!(e.ctrlKey||e.metaKey)&&!(wrap&&wrap.classList.contains('is-full')))return;e.preventDefault();const [sx,sy]=pos(e),dy=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);zoomAt(cv,sx,sy,Math.exp(-clamp(dy,-300,300)*0.005));},{passive:false});
}
function hoverAt(cv,cell,e,tip){
  if(parseInt(cv.dataset.hover,10)!==cell){cv.dataset.hover=String(cell);mfxHover(cv)||schedule(cv);}
  if(!tip)return;
  if(cv.dataset.map==='main'&&S.mapMig&&migTip(cv,e,tip))return;
  let tipAdd='';if(MAP_TIP.length){const xy=mapPos(cv,e);for(const h of MAP_TIP){let r=null;try{r=h({cv,kind:cv.dataset.map,cell,x:xy[0],y:xy[1]});}catch(_){}if(r&&typeof r==='object'&&r.head){mapShowTip(cv,e,tip,String(r.head),String(r.sub||''));return;}if(typeof r==='string'&&r)tipAdd+=' · '+r;}}
  if(cell<0){tip.hidden=true;return;}
  const T=mapTerr(cv.dataset.map),t=MAP.T[cell],o=T.owner[cell];
  let ctn='';try{const c=cityState(T).byCell.get(cell);if(c)ctn=c.nm;}catch(e){}
  const lake=isLake(cell),head=(ctn?ctn+' · ':'')+(o>=0?T.list[o].n.name:t>=2?'Unclaimed land':lake?'Lake':TERRAIN[t]);
  const fk=fsAt(cell),fsub=fk===1?'Fishing ground':fk===2?'Whales':'';
  const sub=fk&&!lake&&t<2?fsub:lake?'Lake · '+lakeShore(cell)+(fsub?' · '+fsub:'')+(o<0&&cv.dataset.map==='main'&&S.nation&&landCredits(S.nation)>0&&claimableBlocks(T).has(BLOCKS.of[cell])&&freeCell(T,cell)?' · Claimable':''):t>=2?terrName(cell)+' · '+landName(cell)+(CELL_RES.oil[cell]?' · Oil':'')+(IRON_DEP[cell]?' · Iron deposit':'')+(SITE_AT.has(cell)?' · '+siteLabel(SITE_AT.get(cell)):'')+(o<0&&cv.dataset.map==='main'&&S.nation&&landCredits(S.nation)>0&&claimableBlocks(T).has(BLOCKS.of[cell])&&freeCell(T,cell)?' · Claimable':''):'';
  mapShowTip(cv,e,tip,head,tipAdd?(sub?sub+tipAdd:tipAdd.slice(3)):sub);
}
/* a founder's land says so on the map */
MAP_TIP.push(({kind,cell})=>{if(kind!=='main'||cell<0)return '';const T=mapTerr(kind),o=T.owner[cell];if(!(o>=0))return '';const n=T.list[o].n;let b='';try{b=cz(n).bg;}catch(e){}
  if(b!=='bg-founder')return '';const no=founderNo(n);return '★ Founding Supporter'+(no?' '+founderNoTxt(no):'');});
/* a hidden nation's land says why it cannot be had */
MAP_TIP.push(({kind,cell})=>{if(cell<0)return '';const T=mapTerr(kind),o=T.owner[cell];return o>=0&&T.list[o]&&T.list[o].hid?'Held while the moderators review it':'';});
/* The tooltip is written and measured only when it says something else, and moved by a transform; the map's place is asked
   first, while the page is still laid out. Written, measured and put at its left and top for every move of the mouse, it
   had the whole page laid out twice each time (30 December 2026: a third of what a hover cost) */
function mapShowTip(cv,e,tip,head,sub){
  const r=mapRect(cv),k=head+'\n'+(sub||'');let q=tip._tp;
  if(!q||q.k!==k||!tip.firstChild){
    tip.textContent='';const b=document.createElement('b');b.textContent=head;tip.appendChild(b);
    if(sub){tip.appendChild(document.createElement('br'));tip.appendChild(document.createTextNode(sub));}
    tip.hidden=false;q=tip._tp={k,w:tip.offsetWidth,h:tip.offsetHeight};
  }else if(tip.hidden)tip.hidden=false;
  let x=e.clientX-r.left+14,y=e.clientY-r.top+14;
  if(x+q.w>r.width-6)x=e.clientX-r.left-q.w-12;
  if(y+q.h>r.height-6)y=e.clientY-r.top-q.h-12;
  tip.style.transform=`translate(${Math.round(Math.max(4,x))}px,${Math.round(Math.max(4,y))}px)`;
}
function mapClick(cv,cell,ev){
  const kind=cv.dataset.map,tip=cv.parentElement&&cv.parentElement.querySelector('.map-tip');if(tip)tip.hidden=true;
  /* a monument to a fallen nation tells of it whoever holds its hex, observing too (monuments to fallen nations) */
  if(kind==='main')try{monPick(cell);}catch(e){}
  /* observing (OBS), a click on the main map only selects the nation that holds the hex */
  if(OBS&&kind==='main'){const T=territory(),o=cell>=0?T.owner[cell]:-1;S.mapSite=null;S.mapSel=o>=0?T.list[o].id:null;updateMapPanel();schedule(cv);return;}
  if(MAP_CLICK.length){const xy=ev?mapPos(cv,ev):[NaN,NaN];for(const h of MAP_CLICK){let took=false;try{took=!!h({cv,kind,cell,x:xy[0],y:xy[1]});}catch(_){}if(took){updateMapPanel();schedule(cv);return;}}}
  if(kind==='found'){const p=pickProblem(cell,territory());if(p)S.mapMsg=p;else{S.draft.loc=locOf(cell);S.mapMsg='';}updateFoundLoc();schedule(cv);return;}
  if(kind!=='main')return;
  S.mapSite=SITE_AT.has(cell)&&xpSeen(SITE_AT.get(cell))?SITE_AT.get(cell):null;
  if(S.nation&&cellOf(S.nation.loc)<0){const p=pickProblem(cell,territory());if(p)S.mapMsg=p;else{S.mapPick=cell;S.mapMsg='';}}
  else{const T=territory(),mi=T.byId[myId()],o=cell>=0?T.owner[cell]:-1;S.warMsg='';S.confirmWar=null;S.mapCell=o>=0&&o===mi?cell:null;
    S.mapClaim=o<0&&claimLand(cell)&&landCredits(S.nation)>0&&claimableBlocks(T).has(BLOCKS.of[cell])&&blockPlan(T,BLOCKS.of[cell]).includes(cell)?{b:BLOCKS.of[cell],c:cell}:null;
    if(o>=0&&mi!==undefined&&o!==mi&&frontier(T).has(cell)){S.mapTarget=cell;S.mapSel=T.list[o].id;}
    else{S.mapTarget=null;S.mapSel=o>=0&&!T.list[o].me?T.list[o].id:null;}}
  updateMapPanel();schedule(cv);
  if(window.innerWidth<=1100){const pn=document.getElementById('map-panel');if(pn){const r=pn.getBoundingClientRect();if(r.top>window.innerHeight*0.72)window.scrollBy({top:r.top-window.innerHeight*0.5,behavior:'smooth'});}}
}
/* jumping the map to a hex ends a glide still running there (a double tap's zoom, the home button): its remaining
   frames would carry the view on to where the glide was going, over the place just chosen */
/* the main map moved to a hex, and drawn there in the next frame: a page drawn again that comes out as it was is left
   alone (render), and the map stayed where it was, its news pins answering clicks where they had been (27 Nov 2026) */
function centerMain(cell,z){mapGlideStop('main');if(!S.mapViews)S.mapViews={};S.mapViews.main={z:z||NEAR_Z,cx:MAP.cx[cell],cy:MAP.cy[cell]};try{const cv=document.querySelector('canvas.map-cv[data-map="main"]');if(cv)schedule(cv);}catch(e){}}
function openMapAt(id){const T=territory(),i=T.byId[id];if(i!==undefined){centerMain(T.list[i].cap,NEAR_Z);S.mapSel=T.list[i].me?null:id;}go('map');}
function updateMapPanel(){const p=document.getElementById('map-panel');if(!p)return;
  /* a field being typed in keeps the focus and the caret when the panel is drawn again */
  const a=document.activeElement,fid=a&&a.id&&a.tagName==='INPUT'&&p.contains(a)?a.id:null,sel=fid?[a.selectionStart,a.selectionEnd]:null;
  p.innerHTML=mapPanel();
  if(fid){const b=document.getElementById(fid);if(b&&p.contains(b)){b.focus({preventScroll:true});try{if(sel[0]!=null)b.setSelectionRange(sel[0],sel[1]);}catch(e){}}}}
function updateFoundLoc(){for(const k of ['found-loc','found-loc-fs']){const p=document.getElementById(k);if(p)p.innerHTML=foundLocHTML();}}
function settle(){
  const cell=S.mapPick;if(cell==null||!S.nation)return;
  /* not before the other nations' land is known: waited for (landTick settles then), or refused while offline */
  {const w=landWait();if(w){S.landQk=null;if(w==='wait'){S.landQ=cell;S.mapMsg=landWaitMsg();}else{S.landQ=null;S.mapPick=null;S.mapMsg=landMsg(w);}updateMapPanel();redrawMaps();return;}}
  S.landQ=null;S.landQk=null;
  const prob=pickProblem(cell,territory());
  if(prob){S.mapMsg=prob;S.mapPick=null;updateMapPanel();redrawMaps();return;}
  const n=clone(S.nation),now=Date.now();
  n.loc=locOf(cell);if(n.mvCap){n.cities=[{...n.mvCap,c:cell}];delete n.mvCap;}n.stockAt=now;n.log.unshift({t:now,k:'settle',a:landName(cell)});n.log=n.log.slice(0,60);
  commit(n);S.mapPick=null;S.mapMsg='';S.mapSel=null;centerMain(cell,NEAR_Z);render();
  toast(fullName(n)+' has settled '+placePhrase(cell)+'.');
}
/* the time the capital took its place, whichever way it got there (founding, settling, moving, waking): see capSince */
COMMIT_HOOKS.push((n,old,now)=>{const c=cellOf(n.loc);if(c>=0&&(!old||old.founded!==n.founded||cellOf(old.loc)!==c))n.capAt=now;});
/* the capitals its own government left (n.cpm, capMoves; docs/move-capital.md): the first and the latest of them kept, and
   none once the land begins anew (founded again, another region, woken, or off the map) */
const CPM_MAX=60,cpmKeep=L=>L.length>CPM_MAX?[L[0],...L.slice(1-CPM_MAX)]:L;
NORM_HOOKS.push((n,d)=>{
  if(!Array.isArray(d.cpm)||d.cv!==undefined&&d.cv!==MAP_VER)return;const lim=Date.now()+DAY,out=[];
  for(const m of d.cpm)if(m&&Number.isInteger(m.c)&&m.c>=0&&m.c<MAP.N&&Number.isFinite(m.s)&&m.s>0&&Number.isFinite(m.t)&&m.t>=m.s&&m.t<=lim&&!(out.length&&m.t<=out[out.length-1].t))out.push({c:m.c,s:Math.round(m.s),t:Math.round(m.t)});
  if(out.length)n.cpm=cpmKeep(out);
});
COMMIT_HOOKS.push((n,old)=>{if(n.cpm&&!(old&&old.founded===n.founded&&cellOf(old.loc)>=0&&cellOf(n.loc)>=0))delete n.cpm;});

/* map markup */
function mapBox(kind,cls,id){
  const full=mapFsOn(kind,id),fsb=`<button type="button" class="mc-b" data-act="map-fs" data-k="${kind}"${id?` data-id="${esc(id)}"`:''} aria-label="${full?'Leave full screen':'Full screen'}" title="${full?'Leave full screen':'Full screen'}">${full?'✕':'⛶'}</button>`;
  const coarse=window.matchMedia&&matchMedia('(pointer: coarse)').matches;
  const ctrl=kind==='mini'?'':`<div class="map-ctrl"><button type="button" class="mc-b" data-act="map-zoom" data-k="${kind}" data-d="1" aria-label="Zoom in">+</button><button type="button" class="mc-b" data-act="map-zoom" data-k="${kind}" data-d="-1" aria-label="Zoom out">−</button><button type="button" class="mc-b" data-act="map-fit" data-k="${kind}" aria-label="Show the whole map">Fit</button>${kind==='main'?mfxTiltBtn():''}${kind==='found'||kind==='visit'||kind==='main'?fsb:''}</div><div class="map-tip" hidden></div><p class="map-hint">${coarse?'Drag to move · pinch to zoom':full?'Drag to move · scroll to zoom':'Drag to move · Ctrl + scroll to zoom'}</p>`;
  const mini=kind==='mini'?`<button type="button" class="mc-b map-fs-mini" data-act="map-fs" data-k="visit" data-id="${esc(id)}">⛶ Full screen</button>`:'';
  return `<div class="map-wrap map-${kind}${cls||''}${kind==='main'&&mfxTilt?' tilted':''}${full?' is-full':''}"${full?` role="dialog" aria-modal="true" aria-label="${kind==='found'?'Founding map':'Map'}, full screen"`:''}><canvas class="map-cv" data-map="${kind}"${id?` data-id="${esc(id)}"`:''} data-hover="-1" role="img" aria-label="Map of ${REGION}${kind==='mini'?'. Select to open the world map.':''}"></canvas>${ctrl}${mini}${full?mapFsBar(kind,id):''}</div>`;
}
/* the map's layers and its key, folded into one panel: open beside the map on a desktop, closed under it on a phone
   (its open state is remembered, as every panel's is) */
function mapLegend(pre){
  const open=!navNarrow();
  return `<details class="ml-sheet" id="ml-sheet"${open?' open':''}><summary><span class="ml-sh-t">Map layers</span><span class="hint">What the map shows, and its key</span></summary>
    <div class="ml-grp"><p class="lbl">Show on the map</p><div class="map-legend ml-togs">${pre||''}${mfxToggles()}${runHtml(MAP_CONTROLS)}</div></div>
    <details class="ml-key" id="ml-key"><summary>Map key</summary><div class="map-legend ml-keys">${terrLegend()}<span class="lg"><i class="lg-cap"></i>Capital</span><span class="lg"><i class="lg-city"></i>City</span><span class="lg"><i class="lg-claim"></i>Claimable with land credits</span><span class="lg"><i class="lg-you"></i>Your borders</span><span class="lg"><i class="lg-front"></i>Hexes you can attack</span><span class="lg"><i class="lg-occ"></i>Taken in war</span><span class="lg"><i class="lg-ally"></i>Allies</span><span class="lg"><i class="lg-spy"></i>Surveyed by your spies</span><span class="lg"><i class="lg-oil"></i>Oil, when zoomed in</span><span class="lg"><i class="lg-site"></i>Rumoured discovery</span><span class="lg"><i class="lg-found"></i>Named discovery</span>${runHtml(MAP_LEGEND)}</div></details></details>`;
}
function worldMapView(){
  const n=S.nation,placed=cellOf(n.loc)>=0;
  return `<header class="vh"><p class="eyebrow">Cartographer’s office</p><h1>World map</h1><p>${placed?'Every nation starts with a core of land round its capital. As your population grows you earn land credits: spend them on the highlighted blocks next to your borders, or on shores a completed coastal Harbour reaches across up to 14 hexes of water (16 with a navy), to choose where you grow. Land that others hold can only be taken in war.':`${esc(n.name)} is not on the map yet. Choose where it lies: any unclaimed land at least ${MIN_CAP_DIST} hexes from another capital and 3 from another nation’s claims.`}</p></header>${placed?mapTabs('map')+mpMapToolbar():''}
  <div class="map-layout${mapFsOn('main')?' ml-full':''}">
    <div class="ml-map">${mapBox('main',placed?'':' pick')}</div>
    <aside class="map-panel" id="map-panel" aria-live="polite">${mapPanel()}</aside>
    <div class="ml-legend">${mapLegend(placed?migToggle():'')}</div>
  </div>${mlkDrawer(n)}`;
}
function mapPanel(){
  const ctx={cell:S.mapCell!=null?S.mapCell:S.mapTarget!=null?S.mapTarget:S.mapClaim?S.mapClaim.c:S.mapInspect!=null?S.mapInspect:S.mapPick!=null?S.mapPick:null,sel:S.mapSel==null?null:S.mapSel};
  return runHtml(MAP_PANEL_TOP,ctx)+mapPanel0()+runHtml(MAP_PANEL,ctx);
}
function mapPanel0(){
  if(S.mpMode)return '';
  const n=S.nation,placed=cellOf(n.loc)>=0,msg=S.mapMsg?`<p class="err" style="margin-top:12px">${esc(S.mapMsg)}</p>`:'';
  if(!placed){
    if(S.mapPick==null)return `<p class="eyebrow">Choose a location</p><h2 class="mp-h">Where does ${esc(n.name)} begin?</h2><p class="muted">Click unclaimed land on the map. ${esc(n.capital)} will stand on that hex. You start with the land round it, and as your population grows you earn land credits to claim more.</p><div class="row" style="margin-top:14px"><button class="btn ghost" data-act="map-suggest">Pick a spot for me</button></div>${msg}`;
    const T=mapTerr('main'),i=T.byId[S.uid||'me'],cnt=i===undefined?0:T.count[i];
    return `<p class="eyebrow">Proposed location</p><h2 class="mp-h">${terrName(S.mapPick)} on ${esc(landName(S.mapPick))}</h2>
      ${cnt<8?'<p class="err" style="margin-top:10px">This is a small island, so your nation will have little room to grow.</p>':''}
      <dl class="mp-dl"><div><dt>Starting territory</dt><dd>${cnt} ${cnt===1?'hex':'hexes'}</dd></div><div><dt>Land area</dt><dd>${fmtArea(cnt)}</dd></div><div><dt>Nearest capital</dt><dd>${nearestCap(S.mapPick,T)}</dd></div></dl>
      <div class="row" style="margin-top:16px"><button class="btn" data-act="settle">Settle ${esc(n.name)} here</button><button class="btn ghost" data-act="map-suggest">Suggest another</button><button class="btn ghost" data-act="map-unpick">Choose again</button></div>
      <p class="hint" style="margin-top:10px">Your capital’s location is permanent.</p>${msg}`;
  }
  const T=territory(),mi=T.byId[myId()];
  const wm=S.warMsg?`<p class="war-msg">${esc(S.warMsg)}</p>`:'';
  const nbLinks=i=>{const nb=bordersOf(T,i);return nb.length?`<span class="mp-nb">${nb.map(j=>`<button class="linkish" data-act="map-select" data-id="${esc(T.list[j].id)}">${esc(T.list[j].n.name)}</button>`).join('')}</span>`:'None yet';};
  if(S.mapTarget!=null&&mi!==undefined){const fr=frontier(T);if(fr.has(S.mapTarget))return wm+targetPanel(T,S.mapTarget,fr.get(S.mapTarget));S.mapTarget=null;}
  /* a discovery on free land you can claim: the land office's offer first, then the discovery under it. The
     discovery's panel used to stand in for the claim, so its hex could not be claimed on its own, and a lone shore
     hex not at all (VIT-VAF17, 18 December 2026) */
  if(S.mapSite!=null&&SITES[S.mapSite]){const cp=S.mapClaim&&mi!==undefined&&S.mapClaim.c===SITES[S.mapSite].c?claimPanel(T):'';
    return wm+(cp?cp+`<div class="mp-site-also">${sitePanel(S.mapSite)}</div>`:sitePanel(S.mapSite));}
  if(S.mapSel!=null&&T.byId[S.mapSel]!==undefined){
    const i=T.byId[S.mapSel],x=T.list[i];
    if(x.hid)return wm+`<p class="eyebrow">Held land</p><div class="mp-nat"><span class="mflag">${flagSVG(HID_FLAG,'')}</span><h2 class="mp-h">${HID_NAME}</h2></div>
      <p class="muted">The moderators have hidden this nation while they look into a report. Its land stays its own: nobody can claim it, settle on it or attack it until the nation is shown again.</p>
      <dl class="mp-dl"><div><dt>Land area</dt><dd>${fmtArea(T.count[i])}</dd></div><div><dt>Location</dt><dd>${esc(cap1(landName(x.cap)))}</dd></div></dl>
      <div class="row" style="margin-top:16px"><button class="btn ghost" data-act="map-desel">Back to ${esc(n.name)}</button></div>`;
    return wm+`<p class="eyebrow">${x.npc?'Computer-run nation':'Player nation'}</p><div class="mp-nat"><span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span><h2 class="mp-h">${esc(x.n.name)}</h2></div>
      <p class="muted">${esc(fullName(x.n))} · ${esc(classify(x.n.s))}</p>
      <dl class="mp-dl"><div><dt>Population</dt><dd>${fmtPop(popNow(x.n))}</dd></div><div><dt>Land area</dt><dd>${fmtArea(T.count[i])}</dd></div><div><dt>Army</dt><dd>${armyHid(x)?CLS_BAR:brig(x.n)}</dd></div><div><dt>Alliance</dt><dd>${esc(allianceName(x.id))}</dd></div><div><dt>Location</dt><dd>${esc(cap1(landName(x.cap)))}</dd></div><div><dt>Borders</dt><dd>${nbLinks(i)}</dd></div></dl>
      ${warControls(x)}
      <div class="row" style="margin-top:16px"><button class="btn ghost" data-act="visit" data-id="${esc(x.id)}">View nation</button><button class="btn ghost" data-act="spy-go" data-id="${esc(x.id)}">Send a spy</button><button class="btn ghost" data-act="trade-go" data-id="${esc(x.id)}">Trade</button><button class="btn ghost" data-act="dm-open" data-id="${esc(x.id)}">Message</button><button class="btn ghost" data-act="map-desel">Back to ${esc(n.name)}</button></div>`;
  }
  if(S.mapClaim&&mi!==undefined){const cp=claimPanel(T);if(cp)return wm+cp;}
  if(S.mapInspect!=null&&mi!==undefined&&S.mapCell==null&&S.mapTarget==null&&!S.mapClaim&&S.mapSel==null&&!(S.mapSite!=null&&SITES[S.mapSite]))return wm+inspectPanel(T,S.mapInspect);
  if(S.mapCell!=null&&mi!==undefined&&T.owner[S.mapCell]===mi)return wm+hexPanel(T,S.mapCell);
  if(mi===undefined)return wm;
  const x=T.list[mi],cnt=T.count[mi],full=T.grown[mi]<x.budget;
  return wm+`<p class="eyebrow">Your territory</p><div class="mp-nat"><span class="mflag">${flagSVG(n.flag,'Flag of '+n.name)}</span><h2 class="mp-h">${esc(n.name)}</h2></div>
    <dl class="mp-dl"><div><dt>Land area</dt><dd>${fmtArea(cnt)}</dd></div><div><dt>Hexes held</dt><dd>${cnt}</dd></div><div><dt>Population</dt><dd>${fmtPop(popNow(n))}</dd></div><div><dt>Location</dt><dd>${esc(cap1(landName(x.cap)))}</dd></div><div><dt>Borders</dt><dd>${nbLinks(mi)}</dd></div></dl>
    ${landBox(n)}
    ${sitePinsBox(T)}
    ${svcBoxHTML(n)}
    ${armyBlock(T,mi)}
    <div class="row" style="margin-top:14px"><button class="btn ghost" data-act="map-me">Centre on ${esc(n.name)}</button></div>
    ${mlkCard(n)}`;
}
function territorySection(id,n){
  const T=territory(),i=T.byId[id];
  if(i===undefined){
    if(n!==S.nation)return '';
    return `<section class="section"><h2 class="h2">Territory</h2><div class="empty"><p class="empty-h">Not on the map yet</p><p>Choose where ${esc(n.name)} lies. It starts with the land round its capital, and as its population grows it earns land credits to claim more.</p><div style="margin-top:14px"><button class="btn" data-act="go" data-v="map">Choose a location</button></div></div></section>`;
  }
  const x=T.list[i],cnt=T.count[i],nb=bordersOf(T,i).map(j=>esc(T.list[j].n.name));
  return `<section class="section"><h2 class="h2">Territory</h2><div class="terr">${mapFsOn('visit',id)?mapBox('visit','',id):mapBox('mini','',id)}<div class="terr-txt">
    <p>${esc(n.name)} covers <b>${fmtArea(cnt)}</b> ${placePhrase(x.cap)}${nb.length?`, bordering ${list(nb)}`:', with no neighbours on its borders yet'}.</p>
    <dl class="mp-dl"><div><dt>Hexes held</dt><dd>${cnt}</dd></div><div><dt>Capital</dt><dd>${esc(n.capital)}</dd></div></dl>
    <div style="margin-top:16px"><button class="btn ghost" data-act="map-open" data-id="${esc(id)}">Open on the world map</button></div>
    ${recwBlock(n)}
  </div></div></section>`;
}
function foundLocHTML(){
  const d=S.draft,c=cellOf(d.loc),msg=S.mapMsg?`<span class="err">${esc(S.mapMsg)}</span> `:'';
  if(c<0)return msg+'No location chosen yet. Click unclaimed land on the map, or skip this and choose later from the Map page.';
  const T=mapTerr('found'),i=T.byId.draft,cnt=i===undefined?0:T.count[i];
  return `${msg}${esc(d.capital.trim()||'Your capital')} will stand ${placePhrase(c)}, and ${esc(d.name.trim()||'your nation')} starts with ${cnt} ${cnt===1?'hex':'hexes'} (${fmtArea(cnt)}).${cnt<8?' <span class="err">This is a small island, so your nation will have little room to grow.</span>':''} <button type="button" class="linkish small" data-act="found-unpick">Clear</button>`;
}

