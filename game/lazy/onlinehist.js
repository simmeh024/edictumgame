/* ───────── Online over time: the charts behind the Overview's Online card (a lazy page; docs/game-source.md › Lazy pages) ─────────
   The owner, 15 Dec 2026: "add a card with stats, a block last online 24 hours and if you click this it shows more line
   graphs, like 48 hours, 72 hours, and the whole ongoing week, and the trend the current month with filters to see last
   month and any date". The card is game/parts/js/2026-12-11-overview-cards.js; this is the dialog it opens: a row of
   spans (24, 48 and 72 hours, this week, this month, last month) and any date, the span in four figures against the
   span before it, one chart, and its numbers as a table.
   The counts are the server's, one every five minutes (functions/online-log.js, op onlineRange): every count up to four
   days, the hour's mean, most and fewest beyond. A month is drawn by the day: the most online at once and the mean, with
   a straight line through the full days' means for the trend. Times are the portal's clock (the staff member's zone
   where one is chosen). G is what the game lends this file (LZ_API.onlinehist there). */
(window.EdictumLazy || (window.EdictumLazy = {})).onlinehist = function (G) {
  'use strict';
  const { AOH, esc, adminRequest, aoDlg, zone, zoneOffset, zoneName } = G;
const MIN=6e4,HOUR=36e5,DAY=864e5,EVERY=5*MIN,FRESH=6e4,W=1000,PH=240;
/* the spans; a date is the seventh */
const AOH_R=[['24','24 hours'],['48','48 hours'],['72','72 hours'],['wk','This week'],['mo','This month'],['lm','Last month']];
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
const H={r:'24',day:'',w:null,d:null,dk:'',busy:false,err:'',got:new Map(),seq:0,v:null};

/* ── the portal's clock: a moment's wall-clock fields in the portal's zone, and the other way round ── */
let offZ=null;const offM=new Map();
function off(t){const z=zone();if(z!==offZ){offZ=z;offM.clear();}const k=Math.floor(t/9e5);let o=offM.get(k);if(o===undefined){o=zoneOffset(z,t);offM.set(k,o);}return o;}
/* a Date whose UTC fields are the portal's wall clock at t */
const wall=t=>new Date(t+off(t));
/* the moment the portal's clock shows y-m-d h:00 (m from 0; days and months past their end roll over) */
function at(y,m,d,h=0){const w=Date.UTC(y,m,d,h);let t=w-off(w);t=w-off(t);return t;}
const ymd=t=>wall(t).toISOString().slice(0,10);
const p2=v=>String(v).padStart(2,'0');
const hm=t=>{const w=wall(t);return p2(w.getUTCHours())+':'+p2(w.getUTCMinutes());};
const dm=(t,o={})=>{const w=wall(t);return `${o.wd?WD[w.getUTCDay()]+' ':''}${w.getUTCDate()} ${MO[w.getUTCMonth()]}${o.y?' '+w.getUTCFullYear():''}`;};
const monthOf=t=>{const w=wall(t);return MONTH[w.getUTCMonth()]+' '+w.getUTCFullYear();};
/* a moment in words: "today, 14:35", "yesterday, 09:10", "Sat 12 Dec, 21:05" */
function when(t,now){const k=ymd(t),w=wall(now),y=at(w.getUTCFullYear(),w.getUTCMonth(),w.getUTCDate()-1);
  return (k===ymd(now)?'today':k===ymd(y)?'yesterday':dm(t,{wd:1}))+', '+hm(t);}
const fig=v=>v==null||!isFinite(v)?'–':Number(v).toLocaleString('en-GB',{maximumFractionDigits:1});

/* ── the span shown: from and to (the axis), end (the counts asked for: no later than now), and the span before it to
   compare with (pf to pt, as long as from to end). live: it ends now, so it is counted again each minute. ── */
function aohWin(r,now,day){
  const w=wall(now),y=w.getUTCFullYear(),m=w.getUTCMonth(),d=w.getUTCDate();
  if(r==='24'||r==='48'||r==='72'){const s=+r*HOUR;return {r,from:now-s,to:now,end:now,pf:now-2*s,pt:now-s,kind:'raw',live:true,name:`The last ${r} hours`,prev:`the ${r} hours before`};}
  if(r==='wk'){const b=(w.getUTCDay()+6)%7,from=at(y,m,d-b),to=at(y,m,d-b+7),pf=at(y,m,d-b-7);
    return {r,from,to,end:now,pf,pt:Math.min(pf+(now-from),from),kind:'hour',live:true,name:`This week, ${dm(from,{wd:1})} to ${dm(to-1,{wd:1})}`,prev:'the same time last week'};}
  if(r==='mo'||r==='lm'){const k=r==='mo'?0:-1,from=at(y,m+k,1),to=at(y,m+k+1,1),pf=at(y,m+k-1,1),end=Math.min(to,now);
    return {r,from,to,end,pf,pt:end<to?Math.min(pf+(end-from),from):from,kind:'days',live:r==='mo',name:monthOf(from)+(r==='mo'?', so far':''),prev:r==='mo'?`the same days of ${MONTH[wall(pf).getUTCMonth()]}`:monthOf(pf)};}
  const x=/^(\d{4})-(\d{2})-(\d{2})$/.exec(day||'');
  if(!x)return aohWin('24',now);
  const from=at(+x[1],+x[2]-1,+x[3]),to=at(+x[1],+x[2]-1,+x[3]+1),pf=at(+x[1],+x[2]-1,+x[3]-1),end=Math.min(to,now);
  return {r:'day',day,from,to,end,pf,pt:end<to?Math.min(pf+(end-from),from):from,kind:'raw',live:end<to,name:dm(from,{wd:1,y:1}),prev:'the day before'};
}

/* ── the counts as points: {t, n (the count or the mean), hi, lo, c (how many counts)} ── */
function aohPts(d){
  const t=d&&Array.isArray(d.t)?d.t:[],n=d&&Array.isArray(d.n)?d.n:[],out=[];
  for(let i=0;i<t.length&&i<n.length;i++){const a=+t[i],v=+n[i];if(!isFinite(a)||!isFinite(v)||v<0)continue;
    const hi=d.hi?+d.hi[i]:v,lo=d.lo?+d.lo[i]:v,c=d.c?+d.c[i]:1;out.push({t:a,n:v,hi:isFinite(hi)?hi:v,lo:isFinite(lo)?lo:v,c:c>0?c:1});}
  return out.sort((a,b)=>a.t-b.t);
}
/* the points by the portal's day (or hour): the most at once, the mean of every count, the fewest, how many counts;
   step is the points' own width (0: single counts, an hour: the server's hours), each placed by its middle */
function aohGroup(pts,step,by){
  const M=new Map();
  for(const p of pts){const mid=p.t+(step||0)/2,w=wall(mid),Y=w.getUTCFullYear(),Mo=w.getUTCMonth(),D=w.getUTCDate(),h=by==='hour'?w.getUTCHours():0;
    const k=Y+'-'+Mo+'-'+D+'-'+h;let b=M.get(k);
    if(!b){const s=at(Y,Mo,D,h);M.set(k,b={t:s,e:by==='hour'?s+HOUR:at(Y,Mo,D+1),hi:p.hi,hiT:p.t,lo:p.lo,s:0,c:0});}
    b.s+=p.n*p.c;b.c+=p.c;if(p.hi>b.hi){b.hi=p.hi;b.hiT=p.t;}if(p.lo<b.lo)b.lo=p.lo;}
  return [...M.values()].sort((a,b)=>a.t-b.t).map(b=>({t:b.t,e:b.e,mid:(b.t+b.e)/2,n:Math.round(b.s/b.c*10)/10,hi:b.hi,hiT:b.hiT,lo:b.lo,c:b.c}));
}
/* the trend: a straight line through the means of the full days (ended, and counted at least half the day), by least
   squares; k is the change a day. Three such days at the least. */
function aohTrend(days,now){
  const q=days.filter(b=>b.e<=now&&b.c>=DAY/EVERY/2);if(q.length<3)return null;
  const xs=q.map(b=>(b.mid-q[0].mid)/DAY),ys=q.map(b=>b.n),N=q.length,mx=xs.reduce((a,b)=>a+b,0)/N,my=ys.reduce((a,b)=>a+b,0)/N;
  let sxy=0,sxx=0;for(let i=0;i<N;i++){sxy+=(xs[i]-mx)*(ys[i]-my);sxx+=(xs[i]-mx)**2;}
  const k=sxx?sxy/sxx:0,b0=my-k*mx;
  return {k,n:N,a:[q[0].mid,b0],b:[q[N-1].mid,b0+k*xs[N-1]]};
}
/* the scale: whole steps of 1, 2 or 5 times a power of ten, the top a little above the most */
function aohScale(max){
  const raw=Math.max(1,max)*1.12/4,p=10**Math.floor(Math.log10(raw)),f=raw/p,step=Math.max(1,(f<=1?1:f<=2?2:f<=5?5:10)*p);
  const top=step*Math.max(1,Math.ceil(Math.max(1,max)*1.12/step));
  const ticks=[];for(let v=0;v<=top+1e-9;v+=step)ticks.push(+v.toFixed(6));
  return {top,ticks};
}
/* the marks along the bottom: every 3, 6, 12 or 24 hours of the portal's clock, by the span; midnight is a day (the
   span's own end is its edge, not a mark) */
function aohXTicks(w){
  const span=w.to-w.from,sh=w.kind==='days'||span>74*HOUR?24:span<=26*HOUR?3:span<=50*HOUR?6:12,out=[];
  let t=w.from-((w.from+off(w.from))%HOUR+HOUR)%HOUR;if(t<w.from)t+=HOUR;
  for(;t<w.to;t+=HOUR){const x=wall(t);if(x.getUTCMinutes())continue;const h=x.getUTCHours();if(h%sh)continue;out.push({t,day:h===0,x,sh});}
  return out;
}
/* the line through points, broken where two are further apart than gap: {d, area} for an SVG path */
function aohPath(pts,X,Y,gap,key='n'){
  let d='',area='',run=[];
  const flush=()=>{if(run.length===1)d+=`M${X(run[0].t)-2} ${Y(run[0][key])}h4`;
    else if(run.length>1){d+=run.map((p,i)=>(i?'L':'M')+X(p.t)+' '+Y(p[key])).join('');area+=`M${X(run[0].t)} ${PH}`+run.map(p=>'L'+X(p.t)+' '+Y(p[key])).join('')+`L${X(run[run.length-1].t)} ${PH}Z`;}run=[];};
  for(const p of pts){if(run.length&&p.t-run[run.length-1].t>gap)flush();run.push(p);}
  flush();return {d,area};
}
/* the band from the fewest to the most in each hour */
function aohBand(pts,X,Y,gap){
  let out='',run=[];
  const flush=()=>{if(run.length>1)out+='M'+run.map(p=>X(p.t)+' '+Y(p.hi)).join('L')+'L'+run.slice().reverse().map(p=>X(p.t)+' '+Y(p.lo)).join('L')+'Z';run=[];};
  for(const p of pts){if(run.length&&p.t-run[run.length-1].t>gap)flush();run.push(p);}
  flush();return out;
}

/* ── the figures against the span before ── */
function aohVs(d,w){
  const P=d&&d.prev,s=d&&d.sum;if(!s||!s.c)return '';
  if(!P||!(P.c>=(P.to-P.from)/EVERY*0.6))return `<span class="hint">Not enough counts in ${esc(w.prev)} to compare</span>`;
  if(!(P.avg>0))return s.avg>0?`<span class="aoh-up"><span aria-hidden="true">▲</span> up from none</span> in ${esc(w.prev)}`:`the same as ${esc(w.prev)}`;
  const pc=Math.round((s.avg-P.avg)/P.avg*100);
  if(!pc)return `the same as ${esc(w.prev)} (${fig(P.avg)})`;
  return `<span class="${pc>0?'aoh-up':'aoh-down'}"><span aria-hidden="true">${pc>0?'▲':'▼'}</span> ${pc>0?'up':'down'} ${Math.abs(pc)}%</span> on ${esc(w.prev)} (${fig(P.avg)})`;
}
/* the hour of the day with the highest mean over the span (the hours weighted by how many counts each had) */
function aohBusyHour(pts){
  const by=new Map();
  for(const p of pts){const h=wall(p.t+30*MIN).getUTCHours(),b=by.get(h)||{s:0,c:0};b.s+=p.n*p.c;b.c+=p.c;by.set(h,b);}
  let best=null;for(const [h,b] of by){const m=b.s/b.c;if(!best||m>best.m)best={h,m};}
  return best&&{h:best.h,m:Math.round(best.m*10)/10};
}
function aohTiles(d,w,now,tr,last,busy){
  const s=d.sum||{c:0},t=(k,v,sub,cls='')=>`<div class="aoh-tile${cls}"><span class="aoh-tk">${k}</span><b>${v}</b><span class="aoh-ts">${sub}</span></div>`;
  let four;
  if(w.kind==='days'){const k=tr?Math.round(tr.k*10)/10:0;
    four=!tr?t('Trend','–','after three full days of counts'):!k?t('Trend','Steady',`the mean held over ${tr.n} full days`)
      :t('Trend',`${k>0?'+':'−'}${fig(Math.abs(k))}`,`${k>0?'more':'fewer'} online on average each day, over ${tr.n} full days`);}
  else if(w.kind==='hour'&&busy)four=t('Busiest hour',`${p2(busy.h)}:00`,`mean ${fig(busy.m)} online at that hour`);
  else if(w.live&&last)four=t('Now',fig(last.n),`counted ${esc(hm(last.t))}`);
  else four=t('Counts',fig(s.c),`of ${fig(Math.round((w.end-w.from)/EVERY))} five-minute counts`);
  return `<div class="aoh-tiles">${t('Most at once',fig(s.hi),s.hiT?esc(when(s.hiT,now)):'')}${t('Mean',fig(s.avg),aohVs(d,w),' aoh-mean')}${t('Fewest',fig(s.lo),'at the quietest count')}${four}</div>`;
}

/* ── the chart ── */
function aohChart(d,w,now){
  let step=Number(d.step)||0,pts=aohPts(d);const since=Number(d.since)||0,last=pts[pts.length-1];
  /* a week is drawn by the hour from its first day (the server sends single counts for up to four days) */
  if(w.kind==='hour'&&!step){pts=aohGroup(pts,0,'hour').map(b=>({t:b.t,n:b.n,hi:b.hi,lo:b.lo,c:b.c}));step=HOUR;}
  const days=w.kind==='days'?aohGroup(pts,step,'day'):null,tr=days?aohTrend(days,now):null;
  const max=Math.max(1,...(days||pts).map(p=>p.hi));
  const {top,ticks}=aohScale(max),X=t=>+((t-w.from)/(w.to-w.from)*W).toFixed(1),Y=v=>+(PH-v/top*(PH-2)).toFixed(1);
  const pc=t=>((t-w.from)/(w.to-w.from)*100).toFixed(2),pv=v=>(v/top*100).toFixed(2);
  const xt=aohXTicks(w),gap=days?1.5*DAY:step?2*HOUR:12*MIN;
  let svg=ticks.map(v=>`<line class="aoh-gy" x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" vector-effect="non-scaling-stroke"/>`).join('')
    +xt.map(x=>`<line class="${x.day?'aoh-gd':'aoh-gx'}" x1="${X(x.t)}" x2="${X(x.t)}" y1="0" y2="${PH}" vector-effect="non-scaling-stroke"/>`).join('');
  /* before the counting began: shaded, and said */
  const pre=since>w.from?Math.min(since,w.to):0;
  if(pre)svg=`<rect class="aoh-pre" x="0" y="0" width="${X(pre)}" height="${PH}"/>`+svg;
  let html='',legend='';
  if(days){
    const mean=aohPath(days.map(b=>({t:b.mid,n:b.n})),X,Y,gap),peak=aohPath(days.map(b=>({t:b.mid,n:b.hi})),X,Y,gap);
    svg+=`<path class="aoh-a" d="${mean.area}"/><path class="aoh-lp" d="${peak.d}" vector-effect="non-scaling-stroke"/><path class="aoh-l" d="${mean.d}" vector-effect="non-scaling-stroke"/>`;
    if(tr)svg+=`<line class="aoh-tr" x1="${X(tr.a[0])}" y1="${Y(Math.max(0,tr.a[1]))}" x2="${X(tr.b[0])}" y2="${Y(Math.max(0,tr.b[1]))}" vector-effect="non-scaling-stroke"/>`;
    html=days.map(b=>`<span class="aoh-dot pk" style="left:${pc(b.mid)}%;bottom:${pv(b.hi)}%"></span><span class="aoh-dot" style="left:${pc(b.mid)}%;bottom:${pv(b.n)}%"></span>`).join('');
    legend=`<span class="aoh-lg"><i class="aoh-k pk"></i>Most at once</span><span class="aoh-lg"><i class="aoh-k"></i>Mean</span>${tr?'<span class="aoh-lg"><i class="aoh-k tr"></i>Trend of the mean</span>':''}`;
  }else{
    const line=aohPath(pts,X,Y,gap);
    if(step)svg+=`<path class="aoh-band" d="${aohBand(pts,X,Y,gap)}"/>`;else svg+=`<path class="aoh-a" d="${line.area}"/>`;
    svg+=`<path class="aoh-l" d="${line.d}" vector-effect="non-scaling-stroke"/>`;
    if(step)legend='<span class="aoh-lg"><i class="aoh-k"></i>Mean each hour</span><span class="aoh-lg"><i class="aoh-k band"></i>Fewest to most in the hour</span>';
  }
  if(w.live&&last&&w.end-last.t<=15*MIN&&!days&&!step)html+=`<span class="aoh-now" style="left:${pc(last.t)}%;bottom:${pv(last.n)}%"></span>`;
  const s=d.sum||{c:0};
  const label=`${w.name}: ${s.c?`most at once ${s.hi}, mean ${s.avg}, fewest ${s.lo}`:'no counts'}. The numbers are in the table below the chart.`;
  const yl=ticks.map(v=>`<span style="bottom:${pv(v)}%">${fig(v)}</span>`).join('');
  /* a day's name sits in the middle of its day (a week, a month); hours at their mark, midnight as the day */
  const byDay=w.kind==='days'||w.to-w.from>74*HOUR;
  const xl=xt.map(x=>{const t=x.x,n=t.getUTCDate();let s,cls='';
    if(w.kind==='days'){s=n===1?`1 ${MO[t.getUTCMonth()]}`:String(n);if(n%2===0)cls='aoh-xm';}
    else if(byDay||x.day){s=`${WD[t.getUTCDay()]} ${n}`;if(!byDay)cls='aoh-xb';}
    else{s=p2(t.getUTCHours())+':00';if(t.getUTCHours()%(2*x.sh))cls='aoh-xm';}
    const at=byDay?x.t+12*HOUR:x.t;if(at>w.to)return '';
    return `<span${cls?` class="${cls}"`:''} style="left:${pc(at)}%">${esc(s)}</span>`;}).join('');
  const preL=pre&&(pre-w.from)/(w.to-w.from)>0.14?`<span class="aoh-prel" style="width:${pc(pre)}%">Before the counting began</span>`:'';
  H.v={w,days,pts,step,top,tr};
  return {tr,last,busy:w.kind==='hour'?aohBusyHour(pts):null,html:`<div class="aoh-head"><b class="aoh-name">${esc(w.name)}</b><span class="aoh-legend">${legend}</span></div>
    <div class="aoh-fig"><div class="aoh-y" aria-hidden="true">${yl}</div>
      <div class="aoh-plot" data-aoh-plot><svg class="aoh-svg" viewBox="0 0 ${W} ${PH}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">${svg}</svg>${preL}${html}
        <span class="aoh-cur" hidden aria-hidden="true"></span><span class="aoh-dot aoh-cd" hidden aria-hidden="true"></span><span class="aoh-dot pk aoh-cd2" hidden aria-hidden="true"></span><span class="aoh-tip" hidden aria-hidden="true"></span></div>
      <span></span><div class="aoh-x" aria-hidden="true">${xl}</div></div>`};
}
/* the numbers, as a table: by the day for a week or a month, by the hour for a day or three */
function aohTable(v){
  const rows=v.days||aohGroup(v.pts,v.step,v.w.kind==='raw'?'hour':'day');if(!rows.length)return '';
  const byDay=!!v.days||v.w.kind!=='raw',head=byDay?'Day':'Hour';
  const dates=ymd(v.w.from)!==ymd(v.w.end-1),name=b=>byDay?dm(b.t,{wd:1}):(dates?dm(b.t,{wd:1})+', ':'')+hm(b.t)+'–'+hm(b.e);
  return `<details class="aoh-tbl"><summary>The numbers, ${byDay?'by the day':'by the hour'}</summary><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${head}</th><th class="num">Most at once</th><th class="num">Mean</th><th class="num">Fewest</th><th class="num">Counts</th></tr></thead><tbody>
    ${rows.map(b=>`<tr><td>${esc(name(b))}</td><td class="num">${fig(b.hi)}</td><td class="num">${fig(b.n)}</td><td class="num">${fig(b.lo)}</td><td class="num">${fig(b.c)}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function aohBody(now){
  const w=H.w,d=H.d;
  if(!d)return H.err?`<p class="err">${esc(H.err)}</p>`:'<div class="aoh-wait"><span class="lz-dot" aria-hidden="true"></span> Reading the counts…</div>';
  const since=Number(d.since)||0;
  const note=`<p class="hint aoh-note">Counted by the server every five minutes, whether or not anyone has the portal open; a gap in the line is a time no count was made.${since?` Counting began ${esc(dm(since,{y:1}))}, ${esc(hm(since))}.`:''} Times are ${esc(zoneName(zone()))}.</p>`;
  const err=H.err?`<p class="err">${esc(H.err)}</p>`:'';
  if(!d.sum||!d.sum.c){H.v=null;return `${err}<div class="aoh-head"><b class="aoh-name">${esc(w.name)}</b></div><p class="aoh-none">No counts in this span.${since&&since>w.end?` The server began counting ${esc(dm(since,{y:1}))}.`:''}</p>${note}`;}
  const c=aohChart(d,w,now);
  return `${err}${aohTiles(d,w,now,c.tr,c.last,c.busy)}${c.html}${aohTable(H.v)}${note}`;
}

/* ── reading the counts: one span at a time, each kept a minute (a span in the past for good) ── */
const aohKey=w=>w.r==='day'?'day:'+w.day:w.r;
function aohLoad(force){
  const now=Date.now(),w=aohWin(H.r,now,H.day),k=aohKey(w),c=H.got.get(k);
  H.w=w;H.err='';
  if(c&&!force&&(!w.live||now-c.got<FRESH)){H.d=c.d;H.dk=k;H.busy=false;H.seq++;aohDraw();return;}
  /* meanwhile: what was kept of this span, or the chart already shown when it is this span's; else a wait */
  if(c){H.d=c.d;H.dk=k;}else if(H.dk!==k)H.d=null;
  H.busy=true;aohDraw();
  const seq=++H.seq;
  /* a span that has ended stops short of its end: a count at midnight is the next day's */
  adminRequest({op:'onlineRange',from:w.from,to:w.live?w.end:w.end-1,pf:w.pf,pt:w.pt-1}).then(r=>{
    if(r&&typeof r==='object'){H.got.set(k,{d:r,got:Date.now()});if(H.got.size>40)H.got.delete(H.got.keys().next().value);}
    if(seq===H.seq){H.d=r;H.dk=k;}
  },e=>{if(seq===H.seq)H.err=(e&&e.message)||'The counts could not be read. Try again in a moment.';})
    .finally(()=>{if(seq===H.seq){H.busy=false;aohDraw();}});
}
function aohDraw(){
  const g=document.getElementById('ao-hist');if(!g||!g.open)return;
  const now=Date.now(),since=H.d&&Number(H.d.since)||0,today=ymd(now),lo=since?ymd(since):'';
  for(const b of g.querySelectorAll('[data-aoh-r]'))b.setAttribute('aria-pressed',String(H.r===b.dataset.aohR));
  const inp=g.querySelector('[data-aoh-day]');
  if(inp){inp.max=today;if(lo)inp.min=lo;if(document.activeElement!==inp)inp.value=H.r==='day'?H.day:'';inp.closest('.aoh-date').classList.toggle('on',H.r==='day');}
  const cur=H.r==='day'?H.day:today;
  for(const b of g.querySelectorAll('[data-aoh-step]'))b.disabled=+b.dataset.aohStep>0?(H.r!=='day'||cur>=today):!!(H.r==='day'&&lo&&cur<=lo);
  const out=g.querySelector('[data-aoh-out]');if(out){out.innerHTML=aohBody(now);out.setAttribute('aria-busy',String(H.busy));out.classList.toggle('busy',H.busy&&!!H.d);}
  const say=g.querySelector('[data-aoh-say]'),s=H.d&&H.d.sum;
  if(say)say.textContent=H.busy?'Reading the counts…':H.w?`${H.w.name}: ${s&&s.c?`most at once ${s.hi}, mean ${s.avg}`:'no counts'}.`:'';
  const again=g.querySelector('[data-aoh-again]');if(again){again.disabled=H.busy;again.textContent=H.busy?'Counting…':'Count again';}
}
/* a day further on or back from the date shown (from today when a span is shown) */
function aohStep(n){
  const now=Date.now(),base=H.r==='day'&&H.day?H.day:ymd(now),x=/^(\d{4})-(\d{2})-(\d{2})$/.exec(base);if(!x)return;
  const t=Date.UTC(+x[1],+x[2]-1,+x[3]+n),v=new Date(t).toISOString().slice(0,10);
  if(v>ymd(now))return;H.r='day';H.day=v;aohLoad(false);
}

/* ── the pointer over the chart: the nearest point, read out ── */
function aohTip(pl,cx){
  const v=H.v,tip=pl.querySelector('.aoh-tip'),cur=pl.querySelector('.aoh-cur'),d1=pl.querySelector('.aoh-cd'),d2=pl.querySelector('.aoh-cd2');
  if(!v||!tip)return;
  const r=pl.getBoundingClientRect(),f=r.width?Math.min(1,Math.max(0,(cx-r.left)/r.width)):-1,t=v.w.from+f*(v.w.to-v.w.from);
  const list=v.days||v.pts,key=v.days?'mid':'t',near=v.days?0.6*DAY:v.step?HOUR:6*MIN;
  let b=null;for(const p of list)if(!b||Math.abs(p[key]-t)<Math.abs(b[key]-t))b=p;
  const hide=()=>{tip.hidden=cur.hidden=d1.hidden=d2.hidden=true;};
  if(!b||f<0||Math.abs(b[key]-t)>near){hide();return;}
  const l=(b[key]-v.w.from)/(v.w.to-v.w.from)*100,pv=x=>(x/v.top*100).toFixed(2)+'%';
  cur.style.left=tip.style.left=d1.style.left=d2.style.left=l.toFixed(2)+'%';
  d1.style.bottom=pv(b.n);d2.style.bottom=pv(b.hi);d2.hidden=!v.days;
  tip.classList.toggle('l',l<14);tip.classList.toggle('r',l>86);
  const now=Date.now();
  tip.innerHTML=v.days?`<b>${esc(dm(b.t,{wd:1}))}</b> most at once <b>${fig(b.hi)}</b> · mean <b>${fig(b.n)}</b> · fewest ${fig(b.lo)}`
    :v.step?`<b>${esc(dm(b.t,{wd:1}))}, ${esc(hm(b.t))}–${esc(hm(b.t+HOUR))}</b> mean <b>${fig(b.n)}</b> · ${fig(b.lo)} to ${fig(b.hi)}`
    :`<b>${esc(when(b.t,now))}</b> · <b>${fig(b.n)}</b> online`;
  tip.hidden=cur.hidden=d1.hidden=false;
}

function open(){
  /* the Overview card's last 24 hours, when fresh, so the dialog opens drawn */
  if(AOH&&AOH.d&&AOH.d.sum&&!H.got.has('24')&&Date.now()-AOH.at<FRESH)H.got.set('24',{d:AOH.d,got:AOH.at});
  const seg=AOH_R.map(([k,l])=>`<button type="button" class="aoh-r" data-aoh-r="${k}" aria-pressed="${H.r===k}">${l}</button>`).join('');
  const g=aoDlg('ao-hist','<p class="eyebrow">Players</p><h2 id="ao-hist-h" tabindex="-1">Online over time</h2>',
    `<div class="aoh-ctl"><div class="aoh-seg" role="group" aria-label="Time span">${seg}</div>
      <div class="aoh-date"><button type="button" class="btn ghost small aoh-step" data-aoh-step="-1" aria-label="The day before">‹</button><label><span>Any date</span><input class="input" type="date" data-aoh-day></label><button type="button" class="btn ghost small aoh-step" data-aoh-step="1" aria-label="The day after">›</button></div></div>
    <p class="u-sr" role="status" data-aoh-say></p><div class="aoh-out" data-aoh-out></div>`,
    '<button type="button" class="btn ghost small" data-act="adm-tab" data-v="admin-online">Who is online now</button><button type="button" class="btn ghost small" data-aoh-again>Count again</button>');
  if(!g)return;
  g.classList.add('aoh');
  g.addEventListener('click',e=>{const t=e.target;
    const r=t.closest('[data-aoh-r]');if(r){H.r=r.dataset.aohR;aohLoad(false);return;}
    const s=t.closest('[data-aoh-step]');if(s&&!s.disabled){aohStep(+s.dataset.aohStep);return;}
    if(t.closest('[data-aoh-again]'))aohLoad(true);});
  g.addEventListener('change',e=>{const t=e.target;if(!t.matches('[data-aoh-day]'))return;
    if(/^\d{4}-\d{2}-\d{2}$/.test(t.value)&&t.value<=ymd(Date.now())){H.r='day';H.day=t.value;aohLoad(false);}});
  for(const k of ['pointermove','pointerdown'])g.addEventListener(k,e=>{const pl=e.target.closest&&e.target.closest('[data-aoh-plot]');
    if(pl)aohTip(pl,e.clientX);else for(const x of g.querySelectorAll('.aoh-tip,.aoh-cur,.aoh-cd,.aoh-cd2'))x.hidden=true;},{passive:true});
  g.addEventListener('pointerleave',()=>{for(const x of g.querySelectorAll('.aoh-tip,.aoh-cur,.aoh-cd,.aoh-cd2'))x.hidden=true;});
  /* a span that ends now is counted again each minute while the dialog is open (the dialog stops it on closing) */
  g._tick=setInterval(()=>{if(!document.hidden&&H.w&&H.w.live&&!H.busy)aohLoad(true);},FRESH);
  aohLoad(false);
}
return {open,test:{aohWin,aohPts,aohGroup,aohTrend,aohScale,aohXTicks,aohPath,aohVs,aohBusyHour,aohTiles,at,ymd,wall,H}};
};
