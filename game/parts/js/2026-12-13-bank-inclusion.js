/* ───────── Why unemployment moved (13 December 2026) ─────────
   A player who is an economist asked why a law giving everyone a bank account cost jobs and output. The banking answers
   were retuned that day (Prosperity up, Economic Freedom down less, the People’s Bank law takes 0.2 points off
   unemployment and 3 rather than 8 off monetary credibility), and the result page now says what moved unemployment:
   the adviser's list gains a line after "Unemployment a → b now" that names each cause and its share, in points.
   Edictum does not simulate an economy; unemployment is worked out from a few figures (unempOf, unempNow), and saying
   which ones keeps a result that looks odd from reading as a mistake. The line appears only when its parts add up to
   the change shown (within 0.1 point), so a clamp at either end never makes it disagree with the figure above it. */
function bkWhyParts(R){
  const a=R&&R.before,b=R&&R.after,P=[];if(!a||!b)return P;
  const fig=(k,w)=>{const m=(+b[k]||0)-(+a[k]||0);if(Math.abs(m)>=0.05)P.push([`${STATS[k].n} ${m>0?'+':'−'}${Math.abs(m).toFixed(1)}`,-m*w]);};
  fig('econ',0.06);fig('wealth',0.05);
  const en=R.enacted||[],re=R.repealed||[];
  const law=(k,v)=>{if(!POLICIES[k])return;const nm=(k==='conscription'?'':'the ')+POLICIES[k][0];
    if(en.includes(k))P.push([nm,v]);else if(re.includes(k))P.push([`the end of ${nm}`,-v]);};
  law('minimumWage',0.8);for(const k in EDW_LAW_JOBS)law(k,EDW_LAW_JOBS[k]);
  const ta=+a.tax||0,tb=+b.tax||0;if((ta>70)!==(tb>70))P.push([`income tax ${tb>70?'above':'below'} 70%`,tb>70?-1:1]);
  const j=EDW_JOBS[R.id+':'+R.o];if(j)P.push([j<0?'the hiring this answer brings':'the lay-offs this answer brings',j]);
  return P;
}
function bkWhy(R){
  const J=R&&R.jobs;if(!J||!Number.isFinite(J.a)||!Number.isFinite(J.b))return '';
  const d=J.b-J.a;if(Math.abs(d)<0.05)return '';
  const P=bkWhyParts(R).filter(p=>Math.abs(p[1])>=0.005),sum=P.reduce((s,p)=>s+p[1],0);
  if(!P.length||Math.abs(sum-d)>0.1)return '';
  const pts=v=>{const x=Math.abs(v);return x>=1?x.toFixed(1):String(+x.toFixed(2));};
  const said=P.map(([l,v],i)=>`${l} ${v>0?'added':'took off'} ${pts(v)}${i?'':' points'}`);
  return `Why: ${list(said)}. Unemployment follows Prosperity and Economic Freedom, and some laws, works and edicts add jobs (Help › Works, jobs and unemployment).`;
}
edwForecast=(f=>function(R,n){
  const h=f.apply(this,arguments);
  try{if(!h)return h;const w=bkWhy(R);if(!w)return h;const i=h.indexOf('<li>Unemployment ');if(i<0)return h;
    const j=h.indexOf('</li>',i)+5;return h.slice(0,j)+`<li class="bk-why">${esc(cap1(w))}</li>`+h.slice(j);}catch(e){return h;}
})(edwForecast);
