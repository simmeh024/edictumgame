/* ── the Assembly's chamber and count, a visual upgrade (2026-12-18: the owner's picks 1-13, 19 and 21 of 22) ──
   The chamber (asmChamber, moved here from 0200): each seat is its member's flag in a ring of its vote's colour (plain
   dots once a chamber is too big for flags), on tiers of benches round a stone floor, with two tiers from eight seats so a
   small region fills its chamber; the Delegate sits on a rostrum in the middle, gavel beside; the region's banner (or an
   emblem) and motto stand over it; the For and Against sides are shaded; seats are told apart by more than colour (an
   abstention carries a dash, a seat still to vote a faint dashed ring, a computer nation is square) and your own is
   ringed. A seat shows a card when pointed at, focused or tapped; a click (or Enter) finds it in the list below, and a
   row of the list pointed at lights its seat; the key counts each group and shows one alone.
   The count (asmVoteCard): once, in the chamber; above it a provisional stamp and the time left; the bar has the mark the
   resolution must pass (half, or two thirds for a condemnation, sanctions or a vetoed resolution) with the votes still out
   between For and Against, and says whether they could still turn it; under the chamber, how the count built up over
   the three days. Styles in css/2026-12-18-assembly-look.css. */
const ASMLK={pin:'',hl:'',foc:'',rows:new Map(),at:new Map(),st:null,memo:new Map(),pt:'mouse',stamp:''};
const ASMLK_G=['y','a','u','u','n'],ASMLK_VB=[-114,-114,228,134];
const ASMLK_EMB='<svg class="asm-ch-em" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 2.5 8h19z"/><path d="M4.5 9.5h2.4v8.5H4.5zm4.2 0h2.4v8.5H8.7zm4.2 0h2.4v8.5h-2.4zm4.2 0h2.4v8.5h-2.4zM2.5 19h19v2.5h-19z"/></svg>';
const asmLkN=v=>+(+v).toFixed(2);
/* a seat's group: 0 for, 1 abstains, 2 a computer nation not yet declared, 3 a player with no vote yet, 4 against */
const asmLkGrp=r=>r.v===null?2:r.v>0?0:r.v<0?4:(r.npc||r.t)?1:3;
const asmLkWord=r=>r.v===null?'not yet declared':r.v>0?'for':r.v<0?'against':(r.npc||r.t)?'abstains':'has not voted';

/* seats in tiers of a half circle round the floor (the count and the rostrum sit inside): one tier up to seven seats,
   two up to 24, more beyond; each tier's seats in proportion to its length, none at the very ends; sorted from the
   left. Each seat [x, y, angle, tier]; dr: a seat's radius; R: the tiers' radii (of 100) */
function asmLkPos(D){
  if(ASMLK.memo.has(D))return ASMLK.memo.get(D);
  const tiers=D<8?1:D<=24?2:Math.max(3,Math.min(9,Math.round(Math.sqrt(D/4)))),R=[];
  for(let i=0;i<tiers;i++)R.push(tiers===1?0.8:0.62+0.34*i/(tiers-1));
  const sum=R.reduce((a,b)=>a+b,0),cnt=R.map(r=>Math.floor(D*r/sum));let left=D-cnt.reduce((a,b)=>a+b,0);
  for(let i=tiers-1;left>0;i=(i+tiers-1)%tiers){cnt[i]++;left--;}
  let gap=tiers>1?0.34/(tiers-1):0.4;const out=[];
  R.forEach((r,i)=>{const c=cnt[i];if(c>0)gap=Math.min(gap,Math.PI*r/c);for(let j=0;j<c;j++)out.push({a:Math.PI*(1-(j+0.5)/c),r,i});});
  out.sort((p,q)=>q.a-p.a||p.r-q.r);
  const res=out.map(p=>[asmLkN(100*p.r*Math.cos(p.a)),asmLkN(-100*p.r*Math.sin(p.a)),p.a,p.i]);
  res.dr=asmLkN(Math.min(D<=40?10.5:9,100*gap*0.4));res.R=R;
  if(ASMLK.memo.size>30)ASMLK.memo.clear();ASMLK.memo.set(D,res);
  return res;
}
/* a flag drawn inside the chamber's own drawing, filling a square */
function asmLkFlag(f,x,y,s){
  return flagSVG(f,'').replace(/^<svg /,`<svg x="${x}" y="${y}" width="${s}" height="${s}" aria-hidden="true" focusable="false" `).replace(/ role="img" aria-label="[^"]*"/,'');
}
/* a seat's shape: a circle, or a rounded square for a computer nation */
const asmLkShape=(sq,x,y,r,a)=>sq?`<rect x="${asmLkN(x-r)}" y="${asmLkN(y-r)}" width="${asmLkN(2*r)}" height="${asmLkN(2*r)}" rx="${asmLkN(r*0.3)}"${a}/>`:`<circle cx="${x}" cy="${y}" r="${asmLkN(r)}"${a}/>`;
function asmLkSeat(r,x,y,rad,key,flags,tab){
  const g=ASMLK_G[asmLkGrp(r)],sq=!!r.npc,fl=flags&&r.n&&r.n.flag,nm=(r.n&&r.n.name)||'A nation',id=String(r.id);
  const lab=`${nm}: ${asmLkWord(r)}${r.npc?', a third of a vote':r.w>1?`, ${asmW(r.w)} votes`:''}${r.del?', the Delegate':''}${r.me?' (you)':''}`;
  let body='';
  if(fl){
    const sw=g==='u'?1.1:Math.max(1.3,rad*0.22),cid='asmlk-c'+key;
    body=`<clipPath id="${cid}">${asmLkShape(sq,x,y,rad,'')}</clipPath><g clip-path="url(#${cid})">${asmLkFlag(r.n.flag,asmLkN(x-rad),asmLkN(y-rad),asmLkN(2*rad))}${g==='u'?asmLkShape(sq,x,y,rad,' class="asm-wash"'):''}</g>${asmLkShape(sq,x,y,rad-sw/2,` class="asm-rg" stroke-width="${asmLkN(sw)}"`)}`;
    if(g==='a'){const bx=x+rad*0.7,by=y+rad*0.7,br=Math.max(2.2,rad*0.36);body+=`<circle class="asm-bd" cx="${asmLkN(bx)}" cy="${asmLkN(by)}" r="${asmLkN(br)}"/><path class="asm-ds" d="M${asmLkN(bx-br*0.55)} ${asmLkN(by)}h${asmLkN(br*1.1)}" stroke-width="${asmLkN(Math.max(0.7,br*0.32))}"/>`;}
  }else{
    body=asmLkShape(sq,x,y,g==='u'?rad-0.45:rad,' class="asm-dt"');
    if(g==='a')body+=`<path class="asm-ds" d="M${asmLkN(x-rad*0.5)} ${y}h${asmLkN(rad)}" stroke-width="${asmLkN(Math.max(0.6,rad*0.3))}"/>`;
  }
  if(r.me)body+=asmLkShape(sq,x,y,rad+1.7,' class="asm-me"');
  body+=asmLkShape(sq,x,y,rad+(r.me?3.2:1.9),' class="asm-fr"');
  return `<g class="asm-seat ${g}${sq?' npc':''}${r.me?' me':''}${r.del?' del':''}" data-seat="${esc(id)}" data-g="${g}" role="button" tabindex="${tab?0:-1}" aria-label="${esc(lab)}">${body}</g>`;
}
/* a shaded slice of the benches, from angle a1 down to a2 */
function asmLkWedge(a1,a2,r0,r1,cls){
  if(!(a1-a2>0.001))return '';
  const P=(r,a)=>`${asmLkN(r*Math.cos(a))} ${asmLkN(-r*Math.sin(a))}`;
  return `<path class="asm-wd ${cls}" d="M${P(r1,a1)}A${r1} ${r1} 0 0 1 ${P(r1,a2)}L${P(r0,a2)}A${r0} ${r0} 0 0 0 ${P(r0,a1)}Z"/>`;
}
/* the rostrum: the Delegate's seat on a desk, the gavel beside; an empty chair when nobody holds it */
function asmLkRostrum(d,tab){
  const seat=d?asmLkSeat(d,0,-9.5,8.5,'d',true,tab):'<circle class="asm-ech" cx="0" cy="-9.5" r="8"/>';
  return `<g class="asm-ros"><g aria-hidden="true"><path class="asm-dk" d="M-21 0H21L17.5 13H-17.5Z"/><rect class="asm-lip" x="-24" y="-1.6" width="48" height="2.4" rx="1"/>
    <text class="asm-dk-t" x="0" y="8.4" text-anchor="middle">${d?'Delegate':'Chair empty'}</text>
    <ellipse class="asm-gb" cx="19.6" cy="-2.2" rx="3.6" ry="1"/><g class="asm-gv" transform="translate(18.8 -6.4) rotate(-24)"><rect x="-3.3" y="-1.45" width="6.6" height="2.9" rx=".8"/><rect x="-.5" y="1.2" width="1" height="5.6" rx=".45"/></g></g>${seat}</g>`;
}
/* over the chamber: the region's banner (else an emblem), its name and its motto */
function asmLkHead(now){
  let I={};try{I=asmIdent(now)||{};}catch(e){}
  const bn=I.fl&&I.fl.flag?`<span class="asm-ch-bn">${flagSVG(I.fl.flag,'The banner of '+REG.name)}</span>`:ASMLK_EMB;
  return `<figcaption class="asm-ch-h">${bn}<span class="asm-ch-ht"><span class="asm-ch-reg">The ${esc(REG.name)} Assembly <span class="asm-ch-on">in session</span></span>${I.sc?`<span class="asm-ch-scr">${asmScrLine(I,REG.name)}</span>`:''}${I.mo&&I.mo.x?`<span class="asm-ch-mo">“${esc(I.mo.x)}”</span>`:''}</span></figcaption>`;
}
/* the key: each group with its count, a button that shows it alone; then what a ring and a square mean */
function asmLkKey(all){
  const c=g=>all.filter(r=>ASMLK_G[asmLkGrp(r)]===g).length;
  const b=(g,l)=>`<button type="button" class="asm-kb ${g}" data-asmlk="hl" data-g="${g}" aria-pressed="${ASMLK.hl===g}"><i class="asm-sw ${g}"></i>${l} <b class="num">${c(g)}</b></button>`;
  const me=all.some(r=>r.me),np=all.some(r=>r.npc);
  return `<div class="asm-ch-k"><div class="asm-kg" role="group" aria-label="Show one group of seats">${b('y','For')}${b('n','Against')}${b('a','Abstains')}${b('u','Still to vote')}</div>${me||np?`<div class="asm-kx">${me?'<span><i class="asm-sw me"></i>You</span>':''}${np?'<span><i class="asm-sw npc"></i>Computer nation, ⅓ vote</span>':''}</div>`:''}</div>`;
}
/* a seat's card: who, how it voted and with what weight, and why */
function asmLkCard(id){
  const r=ASMLK.rows.get(id),at=ASMLK.at.get(id);if(!r||!at)return '';
  const st=ASMLK.st,g=ASMLK_G[asmLkGrp(r)],nm=(r.n&&r.n.name)||'A nation',o=st&&st.DD&&st.DD.info&&st.DD.info.get(r.id);
  const vote={y:'<span class="chip ok">For</span>',n:'<span class="chip war">Against</span>',a:'<span class="chip">Abstains</span>',u:`<span class="chip">${r.v===null?'Undeclared':'Not yet'}</span>`}[g];
  const w=r.npc?'a third of a vote':r.w>1?`counts ${asmW(r.w)} times`:'one vote';
  let vbw='';try{vbw=r.vb&&st?asmVbWords(r,st):'';}catch(e){}
  const tags=`${r.me?'<span class="chip you">You</span>':''}${r.del?'<span class="chip asm-sc-d">Delegate</span>':''}${r.npc?'<span class="chip">Computer nation</span>':''}${o&&o.ab?'<span class="chip">Absent</span>':''}`;
  return `<div class="asm-sc${ASMLK.pin===id?' pin':''}" style="--x:${at[0]}%;--y:${at[1]}%;--r:${at[2]}%" aria-hidden="true">
    <p class="asm-sc-n">${asmFlag(r.n)}<b>${esc(nm)}</b></p>${tags?`<p class="asm-sc-t">${tags}</p>`:''}
    <p class="asm-sc-v">${vote}<span class="hint">${w}</span></p>${vbw?`<p class="hint">${esc(vbw)}</p>`:''}${r.x&&(r.t||r.v)?`<q class="asm-vx">${esc(r.x)}</q>`:''}
    <button type="button" class="linkish small" data-asmlk="find" data-id="${esc(id)}" tabindex="-1">Find in the list</button></div>`;
}
/* the chamber: every seat of the count, for on the left and against on the right */
function asmChamber(st,now){
  const V=st.V;if(!V||!V.rows.length)return '';now=now||Date.now();
  const all=V.rows.slice().sort((a,b)=>asmLkGrp(a)-asmLkGrp(b)||(a.npc?1:0)-(b.npc?1:0)||asmCmp(String(a.id),String(b.id)));
  const d=all.find(r=>r.del)||null,rows=all.filter(r=>r!==d),pos=asmLkPos(rows.length),dr=pos.dr,flags=dr>=5;
  ASMLK.rows=new Map(all.map(r=>[String(r.id),r]));ASMLK.at=new Map();ASMLK.st=st;
  if(ASMLK.pin&&!ASMLK.rows.has(ASMLK.pin))ASMLK.pin='';
  const [vx,vy,vw,vh]=ASMLK_VB,pc=(x,y,r)=>[asmLkN((x-vx)/vw*100),asmLkN((y-vy)/vh*100),asmLkN(r/vh*100)];
  const tabId=ASMLK.rows.has(ASMLK.foc)?ASMLK.foc:String((rows[0]||d||{}).id);
  const seats=rows.map((r,i)=>{const rad=dr*(r.npc?0.72:1);ASMLK.at.set(String(r.id),pc(pos[i][0],pos[i][1],rad));return asmLkSeat(r,pos[i][0],pos[i][1],rad,i,flags,String(r.id)===tabId);}).join('');
  if(d)ASMLK.at.set(String(d.id),pc(0,-9.5,8.5));
  /* the floor, the benches tier by tier, the wall; the sides' shading, tier by tier, to the last For seat and from the
     first Against (the seats are in group order from the left, so in each tier too) */
  const R=pos.R,f=asmLkN(R[0]*100-dr-4),wl=asmLkN(Math.min(111,R[R.length-1]*100+dr+4.5)),arc=(r,cls,a)=>`<path class="${cls}" d="M${-r} 0A${r} ${r} 0 0 1 ${r} 0"${a||''}/>`;
  const benches=R.map(r=>arc(asmLkN(r*100),'asm-bn',` stroke-width="${asmLkN(2*dr+4)}"`)).join('')+R.map(r=>arc(asmLkN(r*100+dr+2),'asm-be')).join('');
  const wedges=R.map((r,t)=>{
    const ix=rows.map((x,i)=>i).filter(i=>pos[i][3]===t),gr=ix.map(i=>asmLkGrp(rows[i])),m=ix.length,ang=k=>pos[ix[k]][2];
    const r0=asmLkN(t?(R[t-1]+r)*50:r*100-dr-3),r1=asmLkN(t<R.length-1?(r+R[t+1])*50:r*100+dr+3);
    const ky=gr.filter(g=>g===0).length,kn=gr.filter(g=>g===4).length;
    return (ky?asmLkWedge(Math.PI,ky===m?0:(ang(ky-1)+ang(ky))/2,r0,r1,'y'):'')+(kn?asmLkWedge(kn===m?Math.PI:(ang(m-kn-1)+ang(m-kn))/2,0,r0,r1,'n'):'');
  }).join('');
  const ys=asmW(V.y),ns=asmW(V.n),len=ys.length+ns.length+3,fs=len<=5?19:len<=7?16.5:len<=9?14:12;
  const cnt=g=>all.filter(r=>ASMLK_G[asmLkGrp(r)]===g).length;
  const label=`The chamber, ${all.length} seats: ${cnt('y')} for, ${cnt('n')} against, ${cnt('a')} abstaining, ${cnt('u')} still to vote.${d?` The Delegate, ${(d.n&&d.n.name)||'a member'}, sits on the rostrum.`:''}`;
  return `<figure class="asm-ch${flags?' fl':''}" data-hl="${ASMLK.hl}">${asmLkHead(now)}
    <div class="asm-ch-f"><svg viewBox="${ASMLK_VB.join(' ')}" role="group" aria-label="${esc(label)}">
      <defs><radialGradient id="asmlk-fg" cx=".5" cy="1" r="1"><stop offset="0" class="asm-g0"/><stop offset="1" class="asm-g1"/></radialGradient>
        <pattern id="asmlk-vn" width="46" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><path class="asm-vn" d="M0 22C9 17 15 25 24 18S38 9 46 13M4 6c6 3 10-1 15 1M28 27c4-2 9 0 12-2"/></pattern></defs>
      <g aria-hidden="true"><path class="asm-fl" d="M${-f} 0A${f} ${f} 0 0 1 ${f} 0Z" fill="url(#asmlk-fg)"/><path class="asm-fl" d="M${-f} 0A${f} ${f} 0 0 1 ${f} 0Z" fill="url(#asmlk-vn)"/>
        ${benches}${arc(wl,'asm-wl')}${wedges}</g>
      <g class="asm-seats">${seats}</g>
      <text class="asm-ch-n" x="0" y="-31" text-anchor="middle" style="--fs:${fs}px"><tspan class="y">${ys}</tspan><tspan class="d"> – </tspan><tspan class="n">${ns}</tspan></text>
      <text class="asm-ch-s" x="0" y="-22.5" text-anchor="middle">for · against</text>
      ${asmLkRostrum(d,!!d&&String(d.id)===tabId)}
    </svg><div class="asm-sc-slot">${ASMLK.pin?asmLkCard(ASMLK.pin):''}</div></div>
    ${asmLkKey(all)}</figure>`;
}

/* ── the count ── */
/* the votes still out: computer nations not yet declared, and players with no vote on record */
function asmLkOut(V){let o=0;for(const r of V.rows)if(r.v===null||(!r.npc&&!r.t))o+=r.w;return Math.round(o*100)/100;}
/* where the count stands against its mark: decided either way whatever the votes still out do, or not yet */
function asmLkSway(V,two){
  const y=V.y,n=V.n,o=asmLkOut(V),cut=two?2/3:1/2;
  const pass=two?y>n+o&&y>=2*(n+o):y>n+o,fail=two?!(y+o>n&&y+o>=2*n):y+o<n;
  return {y,n,o,T:y+n+o,cut,dec:pass?'pass':fail?'fail':''};
}
function asmLkSwayWords(V,two){
  const s=asmLkSway(V,two),k=`${asmW(s.o)} ${s.o===1?'vote':'votes'}`;
  if(!(s.o>0))return '';
  if(!(s.y+s.n))return `${k} still out.`;
  return s.dec==='pass'?`It carries even if all ${k} still out go against.`:s.dec==='fail'?`It cannot pass now, even if all ${k} still out go for.`:`${k} still out, enough to turn it.`;
}
/* the bar: For from the left, Against from the right, the votes still out between, and the mark to pass */
function asmLkBar(V,two){
  const s=asmLkSway(V,two),p=v=>s.T?asmLkN(v/s.T*100):0;
  return `<div class="asm-barw"><div class="asm-bar asm-bar3" role="img" aria-label="${asmW(s.y)} for, ${asmW(s.n)} against, ${asmW(s.o)} still out. To pass, For must reach ${two?'two thirds':'half'} of the votes.">${s.T?`<i class="y" style="width:${p(s.y)}%"></i><i class="o" style="width:${p(s.o)}%"></i><i class="n" style="width:${p(s.n)}%"></i>`:''}</div><b class="asm-cut" style="left:${asmLkN(s.cut*100)}%" aria-hidden="true"><span>${two?'⅔':'½'}</span></b></div>`;
}
/* how the count stands, as a provisional stamp */
function asmLkStamp(V,mk){
  const two=mk==='x'||mk==='s'||!!V.vt,tot=V.y+V.n,tie=tot>0&&Math.abs(V.y-V.n)<1e-9;
  const [k,t]=!tot?['none','No votes yet']:V.cv||V.ok?['up','Passing']:tie?(two?['down','Tied, so failing']:['tie','Tied: the Delegate decides']):V.y>V.n?['down','Short of two to one']:['down','Failing'];
  const was=ASMLK.stamp;ASMLK.stamp=k+t;
  return `<span class="asm-pst ${k}${was&&was!==k+t?' new':''}"><b>${t}</b><small>as things stand</small></span>`;
}
/* how the count built up: For and Against, vote by vote, from the opening to now (abstentions left out) */
function asmLkTimeline(st,now){
  const V=st.V,t0=asmT0(st.c),t1=st.t1,T=Math.min(now||Date.now(),t1);
  if(!V||!(t1>t0)||!(T>t0))return '';
  const ev=V.rows.filter(r=>r.v&&r.t>=t0&&r.t<=T).sort((a,b)=>a.t-b.t);if(!ev.length)return '';
  const X=t=>asmLkN((t-t0)/(t1-t0)*300),my=ev.reduce((a,r)=>a+(r.v>0?r.w:0),0),mn=ev.reduce((a,r)=>a+(r.v<0?r.w:0),0),mx=Math.max(my,mn,1),Y=v=>asmLkN(58-v/mx*50);
  let y=0,n=0;const py=['M0 58'],pn=['M0 58'];
  for(const r of ev){const x=X(r.t);if(r.v>0){y+=r.w;py.push(`H${x}V${Y(y)}`);}else{n+=r.w;pn.push(`H${x}V${Y(n)}`);}}
  const xe=X(T),ly=py.join('')+`H${xe}`,ln=pn.join('')+`H${xe}`,days=Math.max(1,Math.round((t1-t0)/DAY));
  const marks=Array.from({length:days-1},(x,i)=>`<path class="asm-tl-d" d="M${X(t0+(i+1)*DAY)} 0V60"/>`).join('');
  return `<figure class="asm-tl"><figcaption class="lbl">How the count built up <span class="asm-tl-k y">For</span><span class="asm-tl-k n">Against</span></figcaption>
    <svg viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label="How the count built up over the ${days} days: ${asmW(my)} for and ${asmW(mn)} against so far.">${marks}<path class="asm-tl-ya" d="${ly}V58Z"/><path class="asm-tl-na" d="${ln}V58Z"/><path class="asm-tl-y" d="${ly}"/><path class="asm-tl-n" d="${ln}"/>${T<t1?`<path class="asm-tl-now" d="M${xe} 0V60"/>`:''}</svg>
    <div class="asm-tl-x" aria-hidden="true" style="--days:${days}">${Array.from({length:days},(x,i)=>`<span>Day ${i+1}</span>`).join('')}</div></figure>`;
}

/* ── pointing at, tapping and keys ── */
const asmLkFig=el=>el&&el.closest?el.closest('.asm-ch'):null;
function asmLkShow(fig,id){
  const slot=fig&&fig.querySelector('.asm-sc-slot');if(!slot)return;
  const h=id?asmLkCard(id):'';if(slot.innerHTML!==h)slot.innerHTML=h;
  fig.querySelectorAll('.asm-seat.on').forEach(s=>s.classList.remove('on'));
  if(id){const s=fig.querySelector(`.asm-seat[data-seat="${CSS.escape(id)}"]`);if(s)s.classList.add('on');}
}
/* a row of the list pointed at lights its seat */
function asmLkLight(id,on){
  const fig=document.querySelector('.asm-ch');if(!fig)return;
  fig.querySelectorAll('.asm-seat.lit').forEach(s=>s.classList.remove('lit'));fig.classList.toggle('lit1',!!on);
  if(on){const s=fig.querySelector(`.asm-seat[data-seat="${CSS.escape(id)}"]`);if(s)s.classList.add('lit');else fig.classList.remove('lit1');}
}
/* a seat found in the list below: scrolled to, focused and flashed */
function asmLkFind(id){
  const li=document.querySelector(`.asm-vl li[data-seat="${CSS.escape(id)}"]`);if(!li)return;
  let rm=false;try{rm=matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
  li.scrollIntoView({block:'center',behavior:rm?'auto':'smooth'});
  if(!li.hasAttribute('tabindex'))li.setAttribute('tabindex','-1');try{li.focus({preventScroll:true});}catch(e){}
  li.classList.remove('asm-flash');void li.offsetWidth;li.classList.add('asm-flash');setTimeout(()=>li.classList.remove('asm-flash'),2300);
}
try{
  const seatOf=e=>e.target&&e.target.closest?e.target.closest('.asm-seat'):null,rowOf=e=>e.target&&e.target.closest?e.target.closest('.asm-vl li[data-seat]'):null;
  document.addEventListener('pointerdown',e=>{
    ASMLK.pt=e.pointerType||'mouse';
    if(ASMLK.pin&&!(e.target&&e.target.closest&&e.target.closest('.asm-ch'))){ASMLK.pin='';asmLkShow(document.querySelector('.asm-ch'),'');}
  },true);
  document.addEventListener('pointerover',e=>{
    if(e.pointerType&&e.pointerType!=='mouse')return;
    const s=seatOf(e);if(s){asmLkShow(asmLkFig(s),s.dataset.seat);return;}
    const li=rowOf(e);if(li)asmLkLight(li.dataset.seat,true);
  });
  document.addEventListener('pointerout',e=>{
    if(e.pointerType&&e.pointerType!=='mouse')return;
    const to=e.relatedTarget,s=seatOf(e);
    if(s&&!(to&&s.contains(to))&&!(to&&to.closest&&to.closest('.asm-seat'))){const f=asmLkFig(s);if(!(f&&f.contains(document.activeElement)&&document.activeElement.closest('.asm-seat')))asmLkShow(f,ASMLK.pin);}
    const li=rowOf(e);if(li&&!(to&&li.contains(to)))asmLkLight(li.dataset.seat,false);
  });
  document.addEventListener('focusin',e=>{
    const s=seatOf(e);if(s){ASMLK.foc=s.dataset.seat;asmLkShow(asmLkFig(s),s.dataset.seat);return;}
    const li=rowOf(e);if(li)asmLkLight(li.dataset.seat,true);
  });
  document.addEventListener('focusout',e=>{
    const to=e.relatedTarget,s=seatOf(e);
    if(s&&!(to&&to.closest&&to.closest('.asm-seat')))asmLkShow(asmLkFig(s),ASMLK.pin);
    const li=rowOf(e);if(li&&!(to&&li.contains(to)))asmLkLight(li.dataset.seat,false);
  });
  document.addEventListener('click',e=>{
    const t=e.target&&e.target.closest?e.target.closest('[data-asmlk],.asm-seat'):null;if(!t)return;
    if(t.classList.contains('asm-seat')){
      const id=t.dataset.seat;
      if(ASMLK.pt==='mouse'){asmLkFind(id);return;}
      ASMLK.pin=ASMLK.pin===id?'':id;asmLkShow(asmLkFig(t),ASMLK.pin);return;
    }
    const k=t.dataset.asmlk,f=asmLkFig(t);
    if(k==='hl'){ASMLK.hl=ASMLK.hl===t.dataset.g?'':t.dataset.g;if(f){f.dataset.hl=ASMLK.hl;f.querySelectorAll('[data-asmlk="hl"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g===ASMLK.hl)));}}
    else if(k==='find'){ASMLK.pin='';asmLkShow(f,'');asmLkFind(t.dataset.id);}
  });
  /* the seats are one stop for Tab; the arrows walk them, Enter finds one in the list, Escape puts the card away */
  document.addEventListener('keydown',e=>{
    const s=seatOf(e);if(!s)return;
    const f=asmLkFig(s),all=[...f.querySelectorAll('.asm-seat')],i=all.indexOf(s);let j=-1;
    if(e.key==='ArrowRight'||e.key==='ArrowDown')j=Math.min(all.length-1,i+1);
    else if(e.key==='ArrowLeft'||e.key==='ArrowUp')j=Math.max(0,i-1);
    else if(e.key==='Home')j=0;else if(e.key==='End')j=all.length-1;
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();asmLkFind(s.dataset.seat);return;}
    else if(e.key==='Escape'){ASMLK.pin='';asmLkShow(f,'');return;}
    if(j<0)return;e.preventDefault();
    all.forEach(x=>x.setAttribute('tabindex','-1'));all[j].setAttribute('tabindex','0');ASMLK.foc=all[j].dataset.seat;all[j].focus();
  });
}catch(e){}
