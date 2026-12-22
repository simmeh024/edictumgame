/* ───────── Order a parade: once a week, for mandate and 30% of a day's output (3 December 2026) ─────────
   Asked by the owner: an "Order a parade system, costs lots of food/oil and goods, depending on the size of your
   nation", PD_SHARE of what the nation makes in a day, ordered once a week, which "also lowers war weariness by 40 at
   100 and 60 if at 120, at 110 just do 50": the nation has its vigour back.
   - Where it lives: a decree on the Government page, in its own tab, Government Actions, after Laws (the owner's
     word, 3 December 2026: "add a new link, next to laws", at 2 mandate). It takes its price from MD_COST as the
     other decrees do, so the Mandate card on the Overview lists it with its cost and sends a reader to that tab. The
     war office's weariness card names it among the ways the number can come down, with a link to the same tab.
   - What it costs: PD_SHARE of a day's food, oil and goods, read off what the nation produces rather than off its
     budget, so a parade in a great nation costs a great deal and one in a small nation costs little. PD_MIN is the
     floor, so a nation that makes almost nothing still pays for the bunting. It comes off the stockpile, and a
     parade the stores cannot pay for is refused outright: no part payment, nothing on credit.
   - What it gives: PD_MOOD on the mood of every city the nation founded and still holds, for PD_DAYS days (n.pdb,
     added to cxMood below, so it tells in peace as well as in war, unlike an edict's wmb), a little happiness and
     culture, and the vigour: PD_WW points off war weariness, and one more for every whole point past 100, which
     only an overrule can put there. So 40 at 100, 50 at 110 and 60 at the ceiling of 120, and never more than there
     is to take. Below 100 it is the flat 40, which clears most of what an ordinary war builds up. The overrule ends
     with the parade, since the nation no longer needs holding in the war: the room it borrowed goes back.
   - Once a week (PD_GAP, kept on n.pdk), in the private half of the record as the tax clocks are. */
const PD_GAP=7*DAY,PD_SHARE=0.3,PD_RES=['food','oil','goods'],PD_MIN={food:25,oil:6,goods:15},
      PD_MOOD=8,PD_DAYS=3,PD_WW=40,PD_FX={happy:2,culture:1,mil:1};
/* the mood a parade of this nation gives: PD_MOOD, and what its research adds */
const pdMoodOf=n=>PD_MOOD+(rsFxN(n).pm|0);
/* a third of what the nation makes in a day, resource by resource, never under the floor */
function pdCost(n,now){
  const o={};
  try{const E=economy();let i=E.byDoc.get(n);if(i===undefined)i=E.T.byId[myId()];
    if(i!==undefined){for(const r of PD_RES)o[r]=Math.max(PD_MIN[r],Math.ceil(E.prod[r][i]*PD_SHARE));return o;}}catch(e){}
  for(const r of PD_RES)o[r]=PD_MIN[r];
  return o;
}
/* how long until the next parade may be ordered, in ms (0: now) */
function pdWait(n,now){const t=+((n&&n.pdk)||0);return t?Math.max(0,t+PD_GAP-(now||Date.now())):0;}
const pdWaitText=(n,now)=>`One parade a week: the next in ${fmtWait(pdWait(n,now))}.`;
/* the weariness a parade takes off: PD_WW, and a point more for every whole point past 100 (40 at 100, 50 at 110,
   60 at the ceiling of 120), never more than the nation carries */
function pdWwCut(n,now){
  let v=wrWeary(n);try{v=wwState(n,now).v;}catch(e){}
  return Math.min(Math.floor(v),PD_WW+clamp(Math.floor(v)-100,0,WW_OR_EXTRA));
}
/* everything the card and the order itself need: the price, what the stores are short of, the week's clock, the
   mandate, and the points of weariness it would lift */
function pdPlan(n,now){
  now=now||Date.now();
  const cost=pdCost(n,now),st=stockNow(n,now),short=lacking(cost,st),wait=pdWait(n,now),md=mdOk(n,'parade',now);
  return {cost,st,short,wait,md,c:mdCost(n,'parade'),ww:pdWwCut(n,now),ok:!wait&&!short.length&&md};
}
function pdOrder(){
  const now=Date.now(),n0=S.nation;if(!n0)return;
  const P=pdPlan(n0,now);S.pdAsk=false;
  if(P.wait>0){S.pdMsg=pdWaitText(n0,now);render();return;}
  if(P.short.length){S.pdMsg=`The stores cannot pay for it: the parade is short of ${list(P.short)}.`;render();return;}
  if(!P.md){S.pdMsg=mdShort(n0,'parade',now);render();return;}
  const n=clone(n0);
  gvDecree(n);mdSpend(n,'parade',now);
  /* the stores pay for it, as a dam edict's dmst does */
  const st=stockNow(n,now);for(const r of PD_RES)st[r]=Math.max(0,num0(st[r])-P.cost[r]);
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  /* the vigour: weariness falls at once, and an overrule hands back the room it borrowed. wwyAt is left alone, as an
     edict's wwy leaves it: the save hook (COMMIT_HOOKS, "war weariness … at each save") still owes the climb or the
     fall since the last save, and stamping it now would forgive the one and throw away the other */
  if(P.ww>0){const v=Math.round(Math.max(0,wrWeary(n)-P.ww)*100)/100;if(v)n.wwy=v;else delete n.wwy;delete n.wwo;}
  n.pdb={v:pdMoodOf(n),u:now+PD_DAYS*DAY};n.pdk=now;
  applyEffects(n,PD_FX);
  n.log.unshift({t:now,k:'parade',a:String(P.ww)});n.log=n.log.slice(0,60);
  S.pdMsg='';commit(n);
  toast(`The parade fills ${n.capital||'the capital'}: city mood +${pdMoodOf(n)} for ${PD_DAYS} days${P.ww>0?`, and war weariness falls ${P.ww}`:''}.`);
  render();
}
/* the mood a parade is giving every city the nation founded and still holds */
function pdBoon(n,now){const b=n&&n.pdb;return b&&b.u>(now||Date.now())&&b.v?clamp(Math.round(b.v),0,pdMoodOf(n)):0;}
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);let d=0;
  try{const T=ct.tT,hi=T?T.owner[ct.c]:-1,x=hi>=0?T.list[hi]:null;
    /* a city held under occupation does not cheer for its occupier's parade */
    if(x&&!x.npc&&(ct.npc||T.byId[ct.fid]===hi))d=pdBoon(x.n,now||Date.now());}catch(e){d=0;}
  if(!d)return m;
  let v=55;for(const [q] of m.parts)v+=q;v+=d;m.parts.push([d,'The parade']);
  m.v=clamp(Math.round(v),0,100);return m;
})(cxMood);
/* the war office reads the parade as one of the ways weariness comes down */
wwLevers=(f=>function(W){
  const out=W&&W.at?f.apply(this,arguments):[];
  try{const n=S.nation,now=Date.now();if(n){const P=pdPlan(n,now);
    if(P.ww>0)out.unshift(['A parade, ordered under <button type="button" class="linkish" data-act="go" data-v="government" data-gv-tab="actions">Government Actions</button>',P.wait>0?`−${P.ww} at once, in ${esc(fmtWait(P.wait))}`:`−${P.ww} at once`]);}}catch(e){}
  return out;
})(wwLevers);
/* the Government Actions tab: what the government can order outright. At the top, what an order draws on and what it
   would move (the owner's word, 3 December 2026: "show stats like war weariness and the number of materials"): the
   mandate, war weariness with its meter and the way it is going, the week's clock on the parade, and the stores of
   every material, with the parade's price set against them so a shortfall shows before the button refuses */
function gvActFigs(n,now){
  const v=mdNow(n,now),W=wwState(n,now),w=Math.round(W.v),P=pdPlan(n,now);
  const ww=W.at?(w>=W.cl?'The government is suing for peace':`<span class="dn">▲ ${fmt1(W.rate)}</span> a day while at war`)
    :w>=1?`<span class="up">▼ ${WW_PEACE}</span> a day at peace`:'None: the nation is at peace';
  const next=P.wait>0?`<span class="fig-v"><b class="num" data-mvcd="${Math.round(now+P.wait)}">${esc(fmtWait(P.wait))}</b></span><span class="fig-s">One parade a week</span>`
    :`<span class="fig-v">Ready</span><span class="fig-s">${P.short.length?`Short of ${esc(list(P.short))}`:!P.md?'Not enough mandate yet':`For ${P.c} mandate`}</span>`;
  return `<div class="figs gv-figs3" id="gv-act-figs">
    <div class="fig"><span class="lbl">Mandate</span><span class="fig-v">${mdFmt(v)} <small class="fig-s">of ${mdCap(n)}</small></span>${mdMeter(v,'gv-md-sm',mdCap(n))}</div>
    <div class="fig"><span class="lbl">War weariness</span><span class="fig-v">${w} <small class="fig-s">of ${W.max}</small></span>${wwMeter(W)}<span class="fig-s">${ww}</span></div>
    <div class="fig"><span class="lbl">Next parade</span>${next}</div>
  </div>
  ${c3Strip(n,now,{compact:true,need:P.cost,h:'Materials in the stores'})}`;
}
function gvActions(n,now){
  let figs='';try{figs=gvActFigs(n,now);}catch(e){}
  return `<section class="section" id="gv-act" aria-labelledby="gv-act-h"><h2 class="h2" id="gv-act-h">Government Actions</h2>
    <p class="gv-md-lead">Orders the government can give outright, paid for from its mandate.</p>${figs}</section>
    ${(()=>{try{return pdCard(n,now);}catch(e){return '';}})()}`;
}
/* the parade's card on that tab: what it costs today, what it gives, and the week's clock */
function pdCard(n,now){
  const P=pdPlan(n,now),gone=P.wait>0;
  const cost=`<dl class="ww-cost">${PD_RES.map(r=>`<div><dt>${esc(cap1(resName(r)))}</dt><dd>${fmt0(P.cost[r])}</dd></div>`).join('')}</dl>`;
  const gain=`<dl class="ww-cost pd-gain"><div><dt>City mood, every city of your own</dt><dd>+${pdMoodOf(n)} for ${PD_DAYS} days</dd></div>
    <div><dt>War weariness, at once</dt><dd>${P.ww>0?'−'+P.ww:'none to lift'}</dd></div>
    <div><dt>Happiness</dt><dd>+${PD_FX.happy}</dd></div><div><dt>Culture</dt><dd>+${PD_FX.culture}</dd></div></dl>`;
  const why=gone?pdWaitText(n,now):P.short.length?`The stores are short of ${list(P.short)}.`:!P.md?mdShort(n,'parade',now):'';
  const act=S.pdAsk
    ?`<div class="pol-conf"><p><b>Order the parade?</b> It takes ${costText(P.cost)} from the stores and ${P.c} mandate${P.ww>0?`, and lifts ${P.ww} points of war weariness`:''}. The next one can be ordered in a week.</p>
      <div class="row"><button class="btn solid small-btn" data-act="pd-order">Order it</button><button class="btn ghost small-btn" data-act="pd-no">Not now</button></div></div>`
    :`<div class="row"><button type="button" class="btn${P.ok?' solid':''} small-btn" data-act="pd-ask"${P.ok?'':' disabled'}>Order a parade ${gvCost(P.c)}</button>${why?`<span class="hint">${esc(why)}</span>`:''}</div>`;
  return `<section class="section gv-pd" id="gv-pd" aria-labelledby="gv-pd-h"><h2 class="h2" id="gv-pd-h">A parade</h2>
    <p class="gv-md-lead">Bands, banners and the whole army down the main street of ${esc(n.capital||'your capital')}. It takes ${Math.round(PD_SHARE*100)}% of a day’s food, oil and goods, so the bigger the nation the bigger the bill, and it can be ordered once a week.</p>
    ${S.pdMsg?`<p class="war-msg" role="status">${esc(S.pdMsg)}</p>`:''}
    <p class="eyebrow">What it takes from the stores today</p>${cost}
    <p class="eyebrow" style="margin-top:12px">What the nation gets</p>${gain}
    <p class="hint" style="margin-top:9px">A worn-out nation gets the most out of it: ${PD_WW} points of weariness, and one more for every point past 100, so ${PD_WW+WW_OR_EXTRA} at the ceiling of ${WW_OR_TOP} an overrule holds. A parade also ends the overrule, since nobody needs holding in the war any longer.</p>
    ${act}</section>`;
}
/* what the record keeps: the week's clock and the mood the parade is still giving */
NORM_HOOKS.push((n,d)=>{
  const now=Date.now(),ok=v=>typeof v==='number'&&isFinite(v)&&v>0;
  if(ok(d.pdk)&&d.pdk<=now+60000)n.pdk=d.pdk;
  if(d.pdb&&typeof d.pdb==='object'&&ok(d.pdb.u)&&d.pdb.u>now&&d.pdb.u<=now+PD_DAYS*DAY+60000)n.pdb={v:clamp(Math.round(+d.pdb.v||0),0,PD_MOOD+RS_FX_CAP.pm),u:d.pdb.u};
});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='pd-ask'){S.pdAsk=true;S.pdMsg='';render();const b=document.querySelector('#gv-pd .pol-conf .btn');if(b)b.focus({preventScroll:true});}
  else if(a==='pd-no'){S.pdAsk=false;render();const b=document.querySelector('[data-act="pd-ask"]');if(b)b.focus({preventScroll:true});}
  else if(a==='pd-order')pdOrder();
});
for(const [k,v] of Object.entries({'A parade':'Un défilé','Order a parade':'Ordonner un défilé','Order the parade?':'Ordonner le défilé ?','Order it':'L’ordonner','Not now':'Pas maintenant',
  'What it takes from the stores today':'Ce qu’il prend aujourd’hui dans les réserves','What the nation gets':'Ce que la nation y gagne','War weariness, at once':'Lassitude de guerre, aussitôt',
  'City mood, every city of your own':'Humeur, dans chacune de vos villes','none to lift':'rien à alléger','The parade':'Le défilé','Happiness':'Bonheur','Culture':'Culture','Government Actions':'Actions du gouvernement','Next parade':'Prochain défilé','Materials in the stores':'Matériaux en réserve'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
/* the browser check's window into the parade (test/parade-page.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.pd={plan:(n,t)=>pdPlan(n||S.nation,t),cost:(n,t)=>pdCost(n||S.nation,t),cut:(n,t)=>pdWwCut(n||S.nation,t),wait:(n,t)=>pdWait(n||S.nation,t),
  boon:(n,t)=>pdBoon(n||S.nation,t),order:()=>pdOrder(),card:(n,t)=>pdCard(n||S.nation,t||Date.now()),K:{PD_GAP,PD_SHARE,PD_RES,PD_MIN,PD_MOOD,PD_DAYS,PD_WW}};}catch(e){}

/* ───────── the Spartan Pack: thirty pieces of Laconia, €1.49 ─────────
   The owner asked (3 December 2026) for a Spartan pack of thirty pieces at €1.49, with half off for its first week.
   One or more piece for every part of Customise that takes pieces:
     the arms    sh-hoplon, the round hoplon with its bronze rim; c-lambda, the Lakedaimonian Λ; c-corinth, a
                 Corinthian helmet seen from the front, its crest over the dome
     the flag    e-lambda and e-corinth (the same two, as emblems) and fp-phalanx, rows of shields in close order
                 with a hedge of spears above them
     the banner  f-meander (a Greek key frame), p-greekkey (the key as a banner pattern), p-blackfig (a band of
                 palmettes and lotus, as on a black-figure vase) and pn-chalkioikos, the Bronze House by the capital
     portraits   rp-corinth (headwear 28: the helmet, pushed back off the face), rp-pilos (headwear 29: the felt cap)
                 and rp-cloak (detail 20: the crimson cloak pinned at the shoulder)
     decrees     s-laconic, "SO BE IT" between two lambdas
     passport    in-laconia, the inscription; ps-hoplon, the entry stamp as a round shield
     finery      cd-blackfig, the Black-Figure Krater card
     the map     te-olive, olive terraces on every hex; tb-spears, the border as a line of standing spears; and two
                 map colours, hx-crimson and hx-bronze
     letters     lp-i-skytale (the ribbon off the message rod) and lp-i-ostrakon (a potsherd) papers, ls-s-lambda
                 (the Λ pressed in crimson wax), lm-runner (the Day-Runner's postage) and lg-s-laconic (a terse
                 sign-off over the Λ monogram)
     money       cn-obol, iron spits engraved over the note; cm-bronze, burnished bronze for the coin
     colour      a-crimson, Laconian Crimson; and the epithet t-laconic, "the Laconic"
   Nothing here repeats a piece of the Old Republic Pack: that one is a senate's, this one an army's. */
const SP_Q=v=>(Math.round(v*10)/10).toString();
/* the meander (Greek key): one tile of the band, drawn as one stroked path inside w × h */
function spMeander(w,h,m){const u=(h-2*m)/4;let d='';
  for(let i=0;i<Math.ceil(w/(u*6))+1;i++){const x=i*u*6+m,y=m;
    d+=`M${SP_Q(x)},${SP_Q(y+u*4)}V${SP_Q(y)}H${SP_Q(x+u*5)}V${SP_Q(y+u*3)}H${SP_Q(x+u*2)}V${SP_Q(y+u)}H${SP_Q(x+u*4)}V${SP_Q(y+u*2)}H${SP_Q(x+u*3)}`;}
  return d;}
/* a palmette: seven leaves standing out of a heart, each its own leaf with daylight between them, as a black-figure
   painter lays one out; s is the height of the middle leaf, up turns the palmette over */
function spPalmette(x,y,s,up){const o=up?-1:1;let d='';
  for(let i=-3;i<=3;i++){const a=(i/3)*1.28,L=s*(1-Math.abs(i)*.17),w=s*.075*(1-Math.abs(i)*.12);
    const ux=Math.sin(a),uy=Math.cos(a)*o,px=-uy,py=ux;
    const bx=x+ux*s*.13,by=y+uy*s*.13,tx=x+ux*L,ty=y+uy*L,mx=bx+ux*L*.52,my=by+uy*L*.52;
    d+=`M${SP_Q(bx)},${SP_Q(by)}Q${SP_Q(mx+px*w)},${SP_Q(my+py*w)} ${SP_Q(tx)},${SP_Q(ty)}Q${SP_Q(mx-px*w)},${SP_Q(my-py*w)} ${SP_Q(bx)},${SP_Q(by)}Z`;}
  d+=`M${SP_Q(x-s*.17)},${SP_Q(y)}Q${SP_Q(x)},${SP_Q(y+o*s*.22)} ${SP_Q(x+s*.17)},${SP_Q(y)}Q${SP_Q(x)},${SP_Q(y-o*s*.05)} ${SP_Q(x-s*.17)},${SP_Q(y)}Z`;
  return d;}


/* ── the Hoplon: the round shield of the phalanx, its face a disc and its rim a band of bronze, drawn over the
   tinctures as the Icicle shield's glints are ── */
const SP_HOP='M3,56A47,47 0 1 1 97,56A47,47 0 1 1 3,56Z';
const SP_HOP_RIM='<g fill="none" stroke="#b5873f" stroke-opacity=".9"><circle cx="50" cy="56" r="44.4" stroke-width="4.4"/><circle cx="50" cy="56" r="41.4" stroke-width="1" stroke-opacity=".55"/><circle cx="50" cy="56" r="36.6" stroke-width="1.3" stroke-opacity=".5"/></g><path d="M18,34A45,45 0 0 1 44,13" fill="none" stroke="#fff" stroke-width="2.4" stroke-opacity=".3" stroke-linecap="round"/>';
CZ_SHIELDS.hoplon='Hoplon';CZ_SH_SHOP.hoplon='sh-hoplon';
czShieldPath=(f=>function(s){return s==='hoplon'?SP_HOP:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);if(!a||a.s!=='hoplon')return h;return h.replace(/(<path d="[^"]*" class="cz-ol"[^>]*\/>)/,m=>m+SP_HOP_RIM);})(czArmsSVG);

/* ── the Lambda, the letter the Lakedaimonians painted on their shields, and the Corinthian helmet from the front,
   its crest arched over the dome; both charges for the arms and, through czEmblemSVG, emblems for the flag ── */
const SP_LAM='M50,10L86,100H69L50,52L31,100H14Z';
const SP_HELM_B='M50,13C68,13 79,29 79,50V64C79,79 73,92 63,99H58V77C58,71 54,68 50,68C46,68 42,71 42,77V99H37C27,92 21,79 21,64V50C21,29 32,13 50,13Z';
/* the eye slots, cut right through the bowl (fill-rule evenodd), so the field shows through them at any size */
const SP_HELM_EYE='M29.4,48.6C35.6,43.6 43,44.8 45.8,49.6C43,55 35.6,55.8 29.4,53.6ZM70.6,48.6C64.4,43.6 57,44.8 54.2,49.6C57,55 64.4,55.8 70.6,53.6Z';
const SP_HELM_CR='M24.6,42C24.6,15.6 36,0 50,0C64,0 75.4,15.6 75.4,42C75.4,24 64,14.4 50,14.4C36,14.4 24.6,24 24.6,42Z';
czCharge=(f=>function(k,c,d,flat){
  if(k!=='lambda'&&k!=='corinth')return f.apply(this,arguments);
  if(k==='lambda')return czSil([[SP_LAM,0]],c,d,flat);
  return czSil([[SP_HELM_CR,0],[SP_HELM_B+SP_HELM_EYE,0,'fill-rule="evenodd"']],c,d,flat)
    +`<path d="M24.6,42C24.6,24 36,14.4 50,14.4C64,14.4 75.4,24 75.4,42" fill="none" stroke="${d}" stroke-width="1.6" stroke-linecap="round"/>`
    +`<path d="M22.4,58.6H77.6M37,99C33,90 31.6,80 32,70M63,99C67,90 68.4,80 68,70" fill="none" stroke="${d}" stroke-width="1.2" stroke-linecap="round"/>`;
})(czCharge);
CZ_CHB.lambda='a lambda';CZ_CHB.corinth='a Corinthian helmet';
for(const [e,k,n] of [['e-lambda','lambda','Lambda'],['e-corinth','corinth','Corinthian Helmet']]){EMBLEMS[e]=n;if(!CZ_EMBS.includes(e))CZ_EMBS.push(e);FG_EU.add(e);}
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-lambda'&&e!=='e-corinth')return f.apply(this,arguments);
  const s=r/(e==='e-lambda'?52:54),art=e==='e-lambda'?`<path d="${SP_LAM}" fill="${col}"/>`
    :`<path d="${SP_HELM_CR}" fill="${col}"/><path d="${SP_HELM_B+SP_HELM_EYE}" fill="${col}" fill-rule="evenodd"/>`;
  return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-(e==='e-lambda'?55:50)*s).toFixed(2)}) scale(${s.toFixed(4)})">${art}</g>`;})(czEmblemSVG);

/* ── the Phalanx, a flag pattern: four ranks of shields in close order, each rank a little behind the one before, a
   hedge of spears standing over them, in the flag's own second and third colours ── */
FG_PAT.phalanx=(a,b,c,d,R)=>{const c2=c||b;let sh='',sp='',lam='';
  const ranks=[[0,34,1,.96],[1,86,0,.88],[0,138,1,.8],[1,186,0,.72]];
  for(const [off,y,dark,op] of ranks){const r=28*(op>.9?1:op*1.04);
    for(let i=-1;i<7;i++){const x=i*50+(off?25:0);sh+=`<circle cx="${SP_Q(x)}" cy="${y}" r="${SP_Q(r)}" fill="${dark?c2:b}" fill-opacity="${op}" stroke="${dark?b:c2}" stroke-width="1.6"/>`;
      lam+=`<path d="M${SP_Q(x)},${SP_Q(y-r*.52)}L${SP_Q(x+r*.4)},${SP_Q(y+r*.5)}M${SP_Q(x)},${SP_Q(y-r*.52)}L${SP_Q(x-r*.4)},${SP_Q(y+r*.5)}" fill="none" stroke="${dark?b:c2}" stroke-width="2.1" stroke-linecap="round" stroke-opacity=".85"/>`;}}
  for(let i=-1;i<11;i++){const x=i*30+8;sp+=`<path d="M${SP_Q(x)},6V40" stroke="${c2}" stroke-width="3" stroke-opacity=".85"/><path d="M${SP_Q(x)},0L${SP_Q(x+4.2)},9L${SP_Q(x)},14L${SP_Q(x-4.2)},9Z" fill="${c2}" fill-opacity=".9"/>`;}
  return [R(0,0,300,200,a)+sp+sh+lam,150,60,.34];};
PATTERNS.phalanx=['Phalanx',3];FG_PU.phalanx='fp-phalanx';FG_PFB.phalanx='bi-h';FG_UNDER.phalanx=0;

/* ── the Meander, a frame round the flag: a Greek key running right round it in crimson on bleached linen, with a
   fine rule inside and out ── */
CZ_FR['f-meander']=[18,18,264];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-meander')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(2),band=11,key=spMeander(320,band,1.2);
  const run=(x,y,rot,len)=>`<g transform="translate(${q(x)},${q(y)}) rotate(${rot})"><g clip-path="url(#${id}c${rot})"><path d="${key}" fill="none" stroke="#8e2232" stroke-width="2" stroke-linejoin="miter"/></g></g>`
    ,clip=rot=>`<clipPath id="${id}c${rot}"><rect width="${q(rot===0||rot===180?300:H)}" height="${band}"/></clipPath>`;
  return [`<defs>${clip(0)}${clip(90)}${clip(180)}${clip(270)}</defs><rect width="300" height="${q(H)}" fill="#f2ece0"/>`
    +`<rect x="1" y="1" width="298" height="${q(H-2)}" fill="none" stroke="#8e2232" stroke-width="1.4"/><rect x="16.4" y="16.4" width="267.2" height="${q(H-32.8)}" fill="none" stroke="#8e2232" stroke-width="1.4"/>`
    +run(0,3.5,0)+run(300,0,90)+run(300,H-3.5,180)+run(0,H,270),''];
})(czFrameArt);

/* ── the Greek Key and the Black-Figure Band, two banner patterns: the key as a running band over a quiet ground, and
   a chain of palmettes and lotus buds between two rules, as it runs round the shoulder of a vase ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-greekkey'&&p!=='p-blackfig')return f.apply(this,arguments);
  const id='czp'+(++czSeq),head=`<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">`;
  if(p==='p-greekkey'){const tile=spMeander(132,44,3);
    return head+`<defs><pattern id="${id}" width="132" height="60" patternUnits="userSpaceOnUse"><path d="${tile}" fill="none" stroke="currentColor" stroke-width="5.4" stroke-linejoin="miter"/><path d="M0,52H132M0,56.6H132" stroke="currentColor" stroke-width="1.4" stroke-opacity=".5"/></pattern></defs><rect width="1000" height="320" fill="url(#${id})"/>`+'</svg>';}
  let b='';for(const [x,up] of [[0,1],[80,0]])b+=`<path d="${spPalmette(x+40,up?96:24,54,up)}" fill="currentColor"/>`;
  return head+`<defs><pattern id="${id}" width="160" height="120" patternUnits="userSpaceOnUse">${b}<path d="M0,3H160M0,8.4H160M0,111.6H160M0,117H160" stroke="currentColor" stroke-width="3"/></pattern></defs><rect width="1000" height="320" fill="url(#${id})"/>`+'</svg>';
})(czPatSVG);

/* ── the Bronze House beside the capital: the temple of Athena Chalkioikos, whose walls were sheets of bronze — a
   stylobate of two steps, five Doric columns, the architrave and the pediment, with the goddess's spear on the ridge.
   In the Shop as SVG (the marker's box, its foot at y 46), on the map from the same paths ── */
const SP_TMP=(()=>{const cols=[];for(let i=0;i<5;i++){const x=47.4+i*6.1;cols.push([`M${SP_Q(x)},40.6H${SP_Q(x+3.1)}V28H${SP_Q(x)}Z`,'#c98f3f']);}
  return [['M44,46H76V42.8H44Z','#b9833a'],['M45.4,42.8H74.6V40.6H45.4Z','#cf9a49'],...cols,['M45.6,28H74.4V24.6H45.6Z','#d9a856'],['M44,24.6L60,14.4L76,24.6Z','#e0b464']];})();
SHOP_PIN['pn-chalkioikos']=SP_TMP.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/>`).join('')
  +'<path d="M60,14.4V9.4" stroke="currentColor" stroke-width=".8"/><path d="M60,8L61.6,11.2H58.4Z" fill="#8e2232"/>'
  +'<path d="M48.9,28V40.6M55,28V40.6M61.1,28V40.6M67.2,28V40.6M73.3,28V40.6" stroke="#8a5a20" stroke-width=".45" stroke-opacity=".8"/>'
  +'<path d="M50,22.4L60,16.2L70,22.4" fill="none" stroke="#8a5a20" stroke-width=".5" stroke-opacity=".7"/>';
let SP_TMPP=null;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-chalkioikos')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    if(!SP_TMPP)SP_TMPP={parts:SP_TMP.map(([d,c])=>[new Path2D(d),c]),flag:new Path2D('M60,8L61.6,11.2H58.4Z')};
    const k=0.52*u;g.save();g.translate(bx-44*k,by-46*k);g.scale(k,k);g.lineJoin='round';
    g.strokeStyle=M.col.sheet;g.lineWidth=3.6;for(const [p] of SP_TMPP.parts)g.stroke(p);
    for(const [p,c] of SP_TMPP.parts){g.fillStyle=c;g.fill(p);}
    g.strokeStyle=M.col.ink;g.lineWidth=1;for(const [p] of SP_TMPP.parts)g.stroke(p);
    g.beginPath();g.moveTo(60,14.4);g.lineTo(60,9.4);g.lineWidth=.8;g.stroke();g.fillStyle='#8e2232';g.fill(SP_TMPP.flag);g.restore();});
}});

/* ── So Be It, the stamp on every decree: the whole of a Spartan answer, in crimson, a lambda either side ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-laconic')return f.apply(this,arguments);
  const lam=(x,y,h)=>`M${SP_Q(x)},${SP_Q(y-h)}L${SP_Q(x+h*.42)},${SP_Q(y)}M${SP_Q(x)},${SP_Q(y-h)}L${SP_Q(x-h*.42)},${SP_Q(y)}`;
  return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-4 88 48)"><g fill="none" stroke="#8e2232"><rect x="4" y="4" width="168" height="88" rx="4" stroke-width="3"/><rect x="10" y="10" width="156" height="76" fill="none" stroke-width="1.1"/>
<path d="${lam(22,64,18)+lam(154,64,18)}" stroke-width="3" stroke-linecap="round"/></g>
<g fill="#8e2232" text-anchor="middle"><text x="88" y="28" font-family="'IBM Plex Mono',monospace" font-weight="600" font-size="8.4" letter-spacing="2.2">ENACTED BY DECREE</text><text x="88" y="60" class="cz-st-big" font-size="19" letter-spacing="1.4">SO BE IT</text><text x="88" y="80" font-family="'IBM Plex Mono',monospace" font-size="7" letter-spacing="1.6">NOTHING FURTHER WAS SAID</text></g></g></svg>`;
})(czStampArt);

/* ── the Black-Figure Krater card: terracotta and slip-black, the krater drawn along its foot (--sp-krater) ── */
{const kr=(x,y,s)=>`<path transform='translate(${SP_Q(x)} ${SP_Q(y)}) scale(${s})' d='M-34,-96H34L30,-88H-30ZM-30,-88H30C30,-56 18,-34 10,-24H-10C-18,-34 -30,-56 -30,-88ZM-6,-24H6L8,-8H-8ZM-20,-4H20L22,0H-22Z' fill='#120d0a'/>`
  +`<path transform='translate(${SP_Q(x)} ${SP_Q(y)}) scale(${s})' d='M-30,-86C-44,-82 -46,-66 -34,-58C-36,-68 -34,-78 -28,-80ZM30,-86C44,-82 46,-66 34,-58C36,-68 34,-78 28,-80Z' fill='#120d0a'/>`
  +`<path transform='translate(${SP_Q(x)} ${SP_Q(y)}) scale(${s})' d='M-28,-78H28V-62H-28Z' fill='#c76a33'/>`;
  const svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 150' preserveAspectRatio='xMidYMax slice'>`
    +kr(70,112,.86)+kr(570,112,.86)
    +`<path d='M0,112H640V150H0Z' fill='#120d0a' fill-opacity='.94'/><path d='${spMeander(680,32,5)}' transform='translate(-10 116)' fill='none' stroke='#d9803f' stroke-width='3.6' stroke-linejoin='miter'/></svg>`;
  try{const el=document.createElement('style');el.id='sp-krater';el.textContent=`:root{--sp-krater:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`;document.head.appendChild(el);}catch(e){}}

/* ── Olive Terraces, the land on the map: the hill cut into steps, two terrace walls lying across every hex and an
   olive tree on each step when the map is close ── */
const SP_TER=[[-.52,-.2,.5,-.42],[.46,.12,-.5,.34]],SP_OLIVE=[[-.3,-.34],[.26,-.1],[-.1,.3],[.44,.44],[-.5,.14]];
CTG_TE.push('te-olive');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-olive')return f.apply(this,arguments);
  const R=HEX_R;g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  g.globalAlpha=0.16;g.fillStyle='#d9d08a';g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.fill();
  if(M.draft||M.s*HEX_W<7){g.globalAlpha=1;return;}
  g.lineCap='round';
  for(const pass of [0,1]){g.beginPath();for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];
    for(const [x0,y0,x1,y1] of SP_TER){g.moveTo(x+x0*R,y+y0*R+(pass?0:R*.06));g.lineTo(x+x1*R,y+y1*R+(pass?0:R*.06));}}
    g.globalAlpha=pass?.75:.28;g.strokeStyle=pass?'#8d7a46':ctgMix(col,-0.5);g.lineWidth=Math.max(R*.09,1.2/M.s);g.stroke();}
  if(M.s*HEX_W>=11){const r=Math.max(.5/M.s,R*.07);g.beginPath();for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];for(const [u,v] of SP_OLIVE){g.moveTo(x+u*R+r,y+v*R);g.arc(x+u*R,y+v*R,r,0,Math.PI*2);}}
    g.globalAlpha=.8;g.fillStyle='#5f7544';g.fill();}
  g.globalAlpha=1;
})(ctgFinish);
/* ── the Spear Line, the border on the map: a bronze line with the shafts of a standing rank crossing it ── */
CTG_TB.push('tb-spears');
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-spears')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R,line=ctgMix(col,ctgDark(M.col.sheet)?0.55:-0.6);
  g.lineJoin='round';g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.lineCap='round';
  g.strokeStyle=M.col.sheet;g.globalAlpha=.8;g.lineWidth=Math.max(R*.48,(mine?6.2:5.2)/s);g.stroke();g.globalAlpha=1;
  g.strokeStyle=line;g.lineWidth=Math.max(R*.34,(mine?4.4:3.8)/s);g.stroke();
  g.strokeStyle='#b5873f';g.lineWidth=Math.max(R*.2,(mine?2.4:2)/s);g.stroke();
  g.setLineDash([Math.max(R*.05,.8/s),Math.max(R*.3,4.4/s)]);g.strokeStyle='#f0e4c8';g.lineWidth=Math.max(R*.44,(mine?5.6:4.8)/s);g.stroke();g.setLineDash([]);
})(ctgBorder);
/* ── two colours for the territory on the world map ── */
CTG_MC['#8E2232']=['hx-crimson','Laconian Crimson'];CTG_MC['#9A6A2E']=['hx-bronze','Burnished Bronze'];

/* ── two letter papers: the Skytale Strip, the ribbon as it came off the message rod, its writing running across the
   turns; and the Ostrakon, a potsherd with the sherd's own edge and grain ── */
function spSkytaleURI(){const r=rng(hash('skytale'));let d='';
  for(let i=0;i<26;i++){const x=i*16;d+=`M${x},0L${SP_Q(x+36)},200`;}
  let m='';for(let i=0;i<60;i++)m+=`<rect x='${SP_Q(r()*380)}' y='${SP_Q(r()*190)}' width='${SP_Q(3+r()*7)}' height='1.6' fill='#8a6a3e' fill-opacity='${SP_Q(.1+r()*.16)}' transform='rotate(14)'/>`;
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200' preserveAspectRatio='none'><path d='${d}' fill='none' stroke='#b89a63' stroke-width='1.1' stroke-opacity='.32'/>${m}</svg>`);}
function spOstrakonURI(){const r=rng(hash('ostrakon'));let d='';
  for(let i=0;i<40;i++){const x=r()*400,y=r()*200;d+=`M${SP_Q(x)},${SP_Q(y)}q${SP_Q(8+r()*20)},${SP_Q(-4+r()*8)} ${SP_Q(20+r()*40)},${SP_Q(-6+r()*12)}`;}
  let sp='';for(let i=0;i<120;i++)sp+=`<circle cx='${SP_Q(r()*400)}' cy='${SP_Q(r()*200)}' r='${SP_Q(.6+r()*1.5)}' fill='#7c3b18' fill-opacity='${SP_Q(.1+r()*.22)}'/>`;
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200' preserveAspectRatio='none'><path d='${d}' fill='none' stroke='#8c4a22' stroke-width='1.3' stroke-opacity='.4'/>${sp}</svg>`);}
LP_X['lp-i-skytale']={n:'Skytale Strip',bg:'#f4ead3',ink:'#2d2412',bd:'#b89a63',acc:'#8e2232',g:'Λ',ff:'Georgia,serif',
  pat:`url("${spSkytaleURI()}"),linear-gradient(100deg,rgba(142,34,50,.07),transparent 40%)`,ps:'100% 100%,auto',pr:'no-repeat,no-repeat'};
LP_X['lp-i-ostrakon']={n:'Ostrakon',bg:'#e3b48c',ink:'#33210f',bd:'#a86a3c',acc:'#6d2018',g:'Λ',ff:'Georgia,serif',
  pat:`url("${spOstrakonURI()}"),radial-gradient(120% 100% at 15% 0%,rgba(255,255,255,.3),transparent 55%),linear-gradient(170deg,#e9bf99,#cf9168)`,ps:'100% 100%,auto,auto',pr:'no-repeat,no-repeat,no-repeat'};
{let css='';for(const id of ['lp-i-skytale','lp-i-ostrakon']){const v=LP_X[id];css+=`.${id}{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff}}`;}
  try{const el=document.createElement('style');el.id='lp-papers-sp';el.textContent=css;document.head.appendChild(el);}catch(e){}}
/* ── the Lambda seal: crimson wax with the letter pressed into it ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-s-lambda'||!n)return f.apply(this,arguments);
  return `<span class="dm-wax ls-s-lambda" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12,4L17.4,19M12,4L6.6,19" fill="none" stroke="#f6e2cf" stroke-width="2.6" stroke-linecap="round" stroke-opacity=".85"/></svg></span>`;})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-s-lambda']='#8E2232';
/* ── the Day-Runner's postage: the hemerodromos who ran from Sparta to Athens in two days, on the flag stamp's paper ── */
const SP_RUN=(()=>{const man='<path d="M30,8C32.2,8 34,9.8 34,12C34,14.2 32.2,16 30,16C27.8,16 26,14.2 26,12C26,9.8 27.8,8 30,8Z"/><path d="M29,17L34,19L39,15" stroke-width="3.2"/><path d="M29,17L22,22L16,20" stroke-width="3.2"/><path d="M30,17L31,27L38,34" stroke-width="3.4"/><path d="M30,20L24,28L24,36" stroke-width="3.4"/>';
  return `<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="#c76a33"/><rect x="3" y="3" width="54" height="34" fill="#e0a06a"/><path d="M0,34H60V40H0Z" fill="#8e2232"/>`
    +`<g fill="#1a120c" stroke="#1a120c" stroke-linecap="round">${man}</g><path d="M6,8H18M6,12H14" stroke="#8e2232" stroke-width="1.4" stroke-linecap="round"/><path d="M44,30L50,8" stroke="#1a120c" stroke-width="1.6"/><path d="M50,5L52.4,10H47.6Z" fill="#1a120c"/></svg>`;})();
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-runner')return f.apply(this,arguments);
  return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-runner').replace(/<span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span>/,()=>`<span class="dm-pm-in">${SP_RUN}<small>DAY-RUNNER</small></span>`);})(dmStampN);
/* ── the Laconic sign-off: as few words as will carry the matter, over the nation's lambda monogram ── */
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-s-laconic')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc"><span class="dm-sig-c">So much, and no more.</span>${who}</span>`;})(dmSignN);
/* ── Iron Spits, a banknote engraving: the obeloi of Laconia, bundled in sixes over fine rules ── */
CU_PATS.obol='Iron Spits';CU_LOCK.pat.obol='cn-obol';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='obol')return f.apply(this,arguments);
  const spit=(x,y,a)=>`<g transform="rotate(${a} ${x} ${y})"><path d="M${x},${y-10}V${y+10}" stroke="${ink}" stroke-width=".9" stroke-linecap="round"/><path d="M${x},${y-13.6}l2.1,3.6h-4.2Z" fill="${ink}"/><path d="M${x-1.9},${y+9.6}h3.8v2.2h-3.8Z" fill="${ink}"/></g>`;
  return `<pattern id="${id}" width="34" height="30" patternUnits="userSpaceOnUse"><path d="M0 5h34M0 25h34" stroke="${ink}" stroke-width=".45" stroke-opacity=".75"/>${spit(9,15,-13)+spit(14.5,15,-3)+spit(20,15,7)+spit(29,15,-8)}</pattern>`;
})(cuPattern);
/* ── Burnished Bronze, for the coin ── */
CU_METALS.bronze=['Burnished bronze','#C58B46','#6B3F15'];CU_LOCK.met.bronze='cm-bronze';
/* ── Laconian Crimson (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-crimson')CZ.disp.acc='a-crimson';}catch(e){}

/* ── the passport's inscription: the line a Spartan mother is said to have given with the shield, in bronze inside an
   engraved border, on the last page ── */
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-laconia')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],br=dark?'#e0a96a':'#8a4a1c',lt=dark?'#b58a52':'#b5873f',txt=dark?'#e6dad0':'#4d4038';
  const lam=(x,y,hh)=>`M${x},${y-hh}L${x+hh*.44},${y}M${x},${y-hh}L${x-hh*.44},${y}`;
  const box=`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".94" stroke="${br}" stroke-width="1.6"/><rect x="26.5" y="132.5" width="247" height="57" fill="none" stroke="${lt}" stroke-width=".6" stroke-dasharray="1 1.5"/>
<text x="150" y="152" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="7.6" letter-spacing="1.1" fill="${br}">WITH THIS SHIELD, OR UPON IT</text><path d="M94,161H138M162,161H206" stroke="${lt}" stroke-width=".6"/><path d="${lam(150,166,11)}" fill="none" stroke="${br}" stroke-width="2.4" stroke-linecap="round"/>
<text x="150" y="182" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-style="italic" font-size="11" fill="${txt}">The bearer is held to the discipline of ${esc(String(n&&n.name||'the nation').slice(0,22))}.</text></g>`;
  return h.replace(/(<svg x="168" y="300")/,()=>box+'<svg x="168" y="300"');
})(ppObsSVG);

/* ── the portraits: the Corinthian helmet pushed back off the face (headwear 28), the felt pilos (29) and the crimson
   cloak pinned at the shoulder (detail 20), drawn over the bust in the engraving's own ink ── */
if(PT_ROW_BY.w&&Array.isArray(PT_ROW_BY.w[2])&&PT_ROW_BY.w[2].length===28){PT_ROW_BY.w[2].push('Corinthian helmet');PT_ROW_BY.w[2].push('Pilos cap');}
if(PT_ROW_BY.x&&Array.isArray(PT_ROW_BY.x[2])&&PT_ROW_BY.x[2].length===20)PT_ROW_BY.x[2].push('Pinned cloak');
PT_HAT_S[28]=.9;PT_HAT_S[29]=.95;
PT_SHOP.w28='rp-corinth';PT_SHOP.w29='rp-pilos';PT_SHOP.x20='rp-cloak';
PT_SHOP_BY['rp-corinth']='w28';PT_SHOP_BY['rp-pilos']='w29';PT_SHOP_BY['rp-cloak']='x20';
const SP_CORINTH=(()=>{
  const dome='M33,35C30.6,22 37,11.4 49,9.2C61,11.4 68.4,21 67.4,34C67.2,37 65,39.4 62,39L60,30C58.2,25.2 54,23 49,23C44,23 39.8,25.2 38,30L36,39C34,39.4 33.2,37 33,35Z';
  const crest='M35,17C40.6,2.4 58,2.4 64,17C57.6,9 41.4,9 35,17Z';
  const nose='M46.6,23.4L49,8.6L51.4,23.4Z';
  const cheek='M33.4,33.4L30.4,47.4L36.2,45.6Z',cheek2='M66.6,33.4L69.6,47.4L63.8,45.6Z';
  const R=rng(hash('corinth'));let pl='';
  for(let i=0;i<26;i++){const t=R(),x=35.6+t*28.4,y=17.4-Math.sin(t*Math.PI)*8+R()*2.2;pl+=`M${SP_Q(x)} ${SP_Q(y)}l${SP_Q((R()-.5)*1.6)} ${SP_Q(1.4+R())}`;}
  return `<path class="k" d="${crest}"/>`+ptL(pl,.42,.6)+`<path class="k" d="${dome}"/>`+ptL(dome,.8,.85)
    +`<path class="F" d="${nose}"/><path class="n" d="${nose}" fill="none" stroke-width=".55"/>`
    +`<path class="k" d="${cheek}"/><path class="k" d="${cheek2}"/>`+ptL(cheek+cheek2,.5,.8)
    +ptL('M38,30C43,27 55,27 60,30',.55,.75)+`<path class="k" d="${ptC(49,13.6,1.3)}"/>`;})();
const SP_PILOS=(()=>{
  const cap='M35.4,34.6C34.8,22.6 41,14 49,12.4C57,14 63.2,22.6 62.6,34.6C53.4,31.6 44.4,31.6 35.4,34.6Z';
  const brim='M34.6,34.4C44,31 54,31 63.4,34.4L63,38.2C54,34.8 44,34.8 35,38.2Z';
  const R=rng(hash('pilos'));let f='';
  for(let i=0;i<34;i++){const x=36+R()*26,y=14+R()*20;if(y<13.6+Math.abs(x-49)*.52)continue;f+=`M${SP_Q(x)} ${SP_Q(y)}l${SP_Q((R()-.5)*1.3)} ${SP_Q(1.1)}`;}
  return `<path class="k" d="${cap}"/>`+ptL(f,.4,.55)+ptL(cap,.75,.85)
    +`<path class="F" d="${brim}"/><path class="n" d="${brim}" fill="none" stroke-width=".55"/>`+ptL('M49,12.6V32',.45,.5);})();
const SP_CLOAK=(()=>{
  const body='M36,67.2C40.6,63.4 45,61.8 48.6,61.8C52.4,61.8 56.6,63.4 61.4,67.2L64.6,93.4H32.8Z';
  const fold='M44.6,64.6L41,93.4M52.6,64.4L56.4,93.4';
  let dr='';for(let y=70;y<=90;y+=3.4)dr+=`M${SP_Q(34+(y-68)*.12)} ${SP_Q(y)}q${SP_Q(7)} ${SP_Q(1.6)} ${SP_Q(14)} 0q${SP_Q(7)} ${SP_Q(-1.6)} ${SP_Q(14)} 0`;
  return `<path class="F" d="${body}"/><path class="n" d="${body}" fill="none" stroke-width=".65"/>`
    +`<path class="n" d="${dr}" fill="none" stroke-width=".32" stroke-opacity=".6"/><path class="n" d="${fold}" fill="none" stroke-width=".5" stroke-opacity=".8"/>`
    +`<path class="k" d="${ptC(58.8,66.4,2.6)}"/><path class="F" d="${ptC(58.8,66.4,1.1)}"/><path class="n" d="${ptC(58.8,66.4,2.6)}" fill="none" stroke-width=".4"/>`;})();
ptBust=(f=>function(seed,look,old){
  const L=look||{};if(L.w!==28&&L.w!==29&&L.x!==20)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,w:(L.w===28||L.w===29)?0:L.w,x:L.x===20?0:L.x},old);
  const add=(L.x===20?SP_CLOAK:'')+(L.w===28?SP_CORINTH:L.w===29?SP_PILOS:'');
  return {...o,lay:o.lay+add,list:[...o.list,add],s:L.w===28?.9:L.w===29?.95:o.s};
})(ptBust);

/* ── the Shop: the pack's card, its drawer and what of it the nation is wearing ── */
function shopSpArms(n,c){const a=Object.assign({s:'heater',d:'plain',t:['gules','argent'],c:'',ct:'argent',m:0,on:1},cz(n).a||{});return czArmsSVG({...a,s:'hoplon',c:c||'c-lambda',t:['gules','argent'],ct:'argent',d:'plain'});}
function shopSpFlag(n,frame){const f=flagSVG(Object.assign({},n.flag||{},{p:'phalanx',e:'e-lambda'}),'');return frame?czFramed('f-meander',f):f;}
function shopSpArt(n){try{return `<span class="shop-bf-art mini">${shopSpArms(n)}</span>`;}catch(e){return '';}}
/* what of the pack the nation wears: the shield, the charge, the emblem, the flag pattern, the banknote engraving and
   the coin's metal, whatever sits in its Customise slots, and the portrait pieces */
function shopSpWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{},f=n.flag||{},mc=safeColor(n.mapc,'');
  return [...new Set([c.a&&c.a.s==='hoplon'?'sh-hoplon':'',c.a&&c.a.c==='c-lambda'?'c-lambda':'',c.a&&c.a.c==='c-corinth'?'c-corinth':'',f.e==='e-lambda'?'e-lambda':'',f.e==='e-corinth'?'e-corinth':'',f.p==='phalanx'?'fp-phalanx':'',
    N.pat==='obol'?'cn-obol':'',K.met==='bronze'?'cm-bronze':'',(CTG_MC[mc]||[])[0]||'',
    ...SHOP_IDS.sparpack.filter(id=>Object.values(c).includes(id)),...shopPtWorn(n).filter(id=>SHOP_IDS.sparpack.includes(id))].filter(Boolean))];}
const SP_ITEMS=[['Hoplon shield','the round shield of the phalanx, its bronze rim catching the light'],['Lambda','the letter the Lakedaimonians painted on their shields, as a charge on your arms (and your cities’ crests)'],
  ['Corinthian Helmet','the bowl, the nose-guard and the crest, as a charge on your arms'],['Lambda on your flag','the same letter as a flag emblem'],['Corinthian Helmet on your flag','the helmet as a flag emblem'],
  ['Phalanx','a flag pattern of four ranks of shields in close order, under a hedge of spears, in your flag’s own colours'],['Meander','a Greek key running right round your banner'],
  ['Greek Key','the key as a banner pattern, band upon band'],['Black-Figure Band','a chain of palmettes between two rules, as it runs round the shoulder of a vase'],
  ['the Bronze House','the temple of Athena Chalkioikos, whose walls were sheets of bronze, beside your capital on the map'],
  ['Corinthian helmet','the helmet pushed back off the face, for any portrait in your government'],['Pilos cap','the plain felt cap of the later ranks'],['Pinned cloak','a cloak drawn over the shoulders and pinned with a fibula'],
  ['So Be It','the whole of a Spartan answer, stamped on every edict you sign'],['Laconian inscription','“With this shield, or upon it”, on the last page of your passport'],['Round Shield','the entry stamp your visitors get in their passports'],
  ['Black-Figure Krater','terracotta and slip-black for your nation card, with the key and the krater along its foot'],['Olive Terraces','the hillside cut into steps, with an olive on each, over all your land on the map'],
  ['Spear Line','your border as a rank of spears standing in the ground'],['Laconian Crimson','your territory in crimson on the world map'],['Burnished Bronze','your territory in bronze on the world map'],
  ['Skytale Strip','letter paper as the ribbon came off the message rod'],['Ostrakon','letter paper with the grain and the colour of a potsherd'],['Lambda Seal','crimson wax pressed with the letter'],
  ['Day-Runner Post','a postage stamp of the hemerodromos, who ran to Athens in two days'],['Laconic sign-off','as few words as will carry the matter, over your name'],
  ['Iron Spits','a banknote engraving of the obeloi Laconia used for money'],['Burnished bronze','a bronze that has been handled, for your coin'],
  ['Laconian Crimson','an accent colour, the crimson of the cloak'],['“the Laconic”','an epithet after your nation’s name']];
function shopSpPack(n,t){
  const own=shopOwns('sparpack'),off=shopSaleOff('sparpack',t),nm=n.name,cap=n.capital||'the capital',seed=hash(nm||'')%9973;
  const sl=(shopCat()||{}).sale,end=off&&sl?Date.parse(sl.until):0,left=end-t,d=Math.floor(left/DAY),h=Math.floor(left%DAY/36e5);
  const fig=(x,c,cls)=>x?`<figure${cls?` class="${cls}"`:''}>${x}<figcaption>${esc(c)}</figcaption></figure>`:'';
  let arms='',arms2='',flag='',card='',land='',stamp='',note='',coin='',pat='',pass='',letter='';
  try{arms=shopSpArms(n);arms2=czArmsSVG({s:'hoplon',d:'plain',t:['or','sable'],c:'c-corinth',ct:'sable',m:0,on:1});flag=shopSpFlag(n,true);stamp=czStampArt('s-laconic',n);}catch(e){}
  try{card=`<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:'cd-blackfig',p:'p-greekkey',t:'t-laconic',a:'a-crimson'}))}</div>`;}catch(e){}
  try{land=ctgLandSVG(n,{big:1,te:'te-olive',tb:'tb-spears'});}catch(e){}
  try{note=cuNoteSVG(n,shopCbCur(n,{pat:'obol'},{}),{cls:'shop-cb-n1',label:'A banknote in the Iron Spits engraving'});}catch(e){}
  try{coin=cuCoinSVG(n,shopCbCur(n,{},{met:'bronze'}),{label:'A coin in burnished bronze'});}catch(e){}
  try{pat=czPatSVG('p-blackfig',seed);}catch(e){}
  try{pass=`<svg viewBox="0 0 122 66" class="shop-sp-ps" aria-hidden="true">${ppStampBody({sh:'ps-hoplon',bd:'pb-single',ink:'pi-red',ic:'',t1:nm,t2:'ADMITTED',nm},t,'spps'+(++czSeq),false)}</svg>`;}catch(e){}
  try{letter=shopEmbLetter(n,'lp-i-skytale','ls-s-lambda','lg-s-laconic','lm-runner',`From ${cap}: send the grain by the coast road. Our runner waits for your answer, and he has been told not to wait long.`);}catch(e){}
  const pin=`<svg viewBox="40 6 40 44" class="shop-or-pin" aria-hidden="true">${SHOP_PIN['pn-chalkioikos']}</svg>`;
  return `<section class="shop-item shop-sparpack" aria-labelledby="shop-sp-h"><p class="shop-sp-band" aria-hidden="true">Laconia</p>
    <div class="shop-head"><div><p class="eyebrow">Permanent · one payment · thirty pieces${off?` · ${off}% off this week`:''}</p><h2 class="h2" id="shop-sp-h">Spartan Pack</h2></div><p class="shop-price" id="shop-sparpack-price">${shopWas('sparpack')}${esc(shopPrice('sparpack'))}<span>once</span>${shopLocalTag('sparpack')}</p></div>
    <p>Thirty pieces of Laconia, one or more for every part of ${esc(nm)}: the arms and the flag, the portraits, the banner and the decrees, the card and the map, the letters, the passport, the money and the colour of the game itself. Say little; be seen. All yours for good.</p>
    <div class="shop-pv-box shop-sp-box"><p class="shop-pv-l">Your card, in Black-Figure Krater with the Greek Key banner and “the Laconic”</p>${card}</div>
    <div class="shop-sp-pv" aria-label="Preview on ${esc(nm)}">${fig(arms,'Hoplon shield, with the Lambda')}${fig(arms2,'The Corinthian Helmet, on any shield')}${fig(flag?`<span class="shop-sp-fr">${flag}</span>`:'','The Phalanx and the Lambda, in the Meander frame','wide')}
      ${fig(stamp?`<span class="shop-sp-paper">${stamp}</span>`:'','So Be It')}${fig(pin,'The Bronze House on the map')}${fig(land?`<span class="shop-sp-land">${land}</span>`:'','Olive Terraces and the Spear Line','wide')}
      ${fig(pass?`<span class="shop-sp-paper">${pass}</span>`:'','Round Shield entry stamp')}${fig('<span class="cz-asw" data-a="crimson"></span>','Laconian Crimson')}${fig(coin,'Burnished bronze')}</div>
    <div class="shop-pv-box shop-sp-box"><p class="shop-pv-l">Your letters on Skytale Strip, sealed with the Lambda and run to the door by the Day-Runner</p><div class="emb-letters">${letter}</div></div>
    <div class="shop-pv-box shop-sp-box"><p class="shop-pv-l">Your banner in the Black-Figure Band, and the ${esc((()=>{try{return cuOf(n).nm;}catch(e){return 'currency';}})())} engraved in Iron Spits</p><div class="shop-sp-two"><span class="shop-sp-pat">${pat}</span>${note}</div></div>
    ${shopPtSec(n,'sparpack')}
    <ul class="shop-list">${SP_ITEMS.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${off?`<p class="shop-deadline">Half price until <time datetime="${esc(new Date(end).toISOString())}">${esc(new Date(end-1000).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}))}, 23:59 UTC</time>. ${left<2*DAY?`<b>${d?d+' day'+(d===1?'':'s')+' and ':''}${h} hour${h===1?'':'s'} left.</b>`:`${d} days left.`} After that it is its usual price, and it stays in the Shop.</p>`:''}
    ${own?shopOwned('sparpack'):`<div class="row shop-row">${shopCta('sparpack','Buy the Spartan Pack · '+shopPay('sparpack'))}</div>`}${shopGiftHTML('sparpack')}
  </section>`;
}
/* the browser check's window into the pack (test/spartan-pack.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.sp={arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),pinArt:id=>SHOP_PIN[id],stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),
  pass:(s,t)=>ppStampBody(s,t,'sppv'+(++czSeq),false),note:(n,pat)=>cuNoteSVG(n,shopCbCur(n,{pat},{}),{cls:'sp-note-n',label:'Iron Spits'}),coin:(n,met)=>cuCoinSVG(n,shopCbCur(n,{},{met}),{label:'Burnished bronze'}),
  med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,lp,ls,lg,lm,x)=>shopEmbLetter(n,lp,ls,lg,lm,x),cz:n=>cz(n),defArms:n=>czDefaultArms(n),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},
  drawer:(n,t)=>shopSpPack(n,t),cards:(n,t)=>shopCards(n,t),worn:n=>shopSpWorn(n,cz(n)),saleOff:(p,t)=>shopSaleOff(p,t),mine:()=>[...czMine()].filter(id=>SHOP_IDS.sparpack.includes(id)),
  names:()=>({sh:CZ_SHIELDS.hoplon,pat:PATTERNS.phalanx&&PATTERNS.phalanx[0],cu:CU_PATS.obol,met:CU_METALS.bronze&&CU_METALS.bronze[0],emb:EMBLEMS['e-lambda'],w28:PT_ROW_BY.w[2][28],w29:PT_ROW_BY.w[2][29],x20:PT_ROW_BY.x[2][20]})};}catch(e){}

/* ───────── the region's next wonders: a vote, then the Grand Arena, the Regional Mint and the Great Exchange (3 December 2026) ─────────
   The owner, once the first Hall of Edicts opened: "do 7, but the vote on the wonder page, Grand Arena, regional mint and
   great exchange, with a vague blueprint of each and what it brings, votes opens for 7 days, people see the votes, do
   this automatically after each hall of edicts building is done, so other regions might choose something else ... Then
   after that is done, another vote for the remaining 2 options, and then when that one is done, the final one. So each
   building gets built but in the order the players choose (they don't know that)", and "25 phases for each building,
   each new building needs more resources".
   So, region by region: once its Hall of Edicts is open, the wonder page puts three designs to a vote for GWS_VOTE (seven
   days); the most votes wins, and that wonder is built. Once it opens, the two left go to a second vote, and once the
   second winner opens, the last one is built with no vote. None of the pages says that the losers come later. Every
   wonder has twenty-five phases, and what it costs is set by its place in the region's order, not by which it is: the
   fifth wonder needs GWS_TOTAL[0], the sixth GWS_TOTAL[1], the seventh GWS_TOTAL[2] (the Hall needed 35,000).
   Like the four before them, all of it is worked out from what every player nation keeps in its own record (public):
   n.gws = {r: region id, t: its last vote or gift, v: {1: {c: wonder, t}, 2: {c, t}} its votes, w: {arena|mint|exch:
   {s: the wonder's place (1-3) when it first gave, p: {phase: {resource: amount}}, ph: phases it has seen finished, t,
   t0, h: its latest gifts, fx: {phase: time} the phases its gift finished, k: 1-5 its place among the five biggest
   givers at the opening, kn: 1 once it saw the opening ranked lower}}}; n.gwsx = {l: land credits earned in another
   region, k: {wonder: place}} after a move. A vote counts if it was cast before the vote closed; the winner is the one
   with most votes, a tie going to the design that reached its count first, and a vote with no votes at all to a draw
   seeded by the region. Once anybody has given to the winner, the winner stays, whatever records come and go.
   Rewards as at the Hall: GWS_LAND credits for every finished phase a nation gave GWS_SHARE of, GWS_TOP more for the five
   biggest givers at the opening, a unique icon for the first, and an edict every five phases in the wonder's own colour.
   Once open: the Arena lifts city mood and makes Games training cheaper, the Mint lifts the economy of every nation of
   the region, the Exchange gives every nation more deal slots. */
/* gws-core */
const GWS_IDS=['arena','mint','exch'],GWS_RES=['food','timber','iron','oil','goods'];
const GWS_N=25,GWS_CAP=0.3,GWS_HANDS=4,GWS_VOTE=7*864e5,GWS_TOTAL=[45000,56000,70000];
/* no vote opens before the release (regions whose hall opened earlier vote from then); a test may move it */
let GWS_FROM=Date.UTC(2026,11,4,1,45);
const GWS_PH={
arena:[
  ['The competition','Thirty architects send in drawings. The jury chooses the oval one, after a long afternoon on the merits of a triangle.',{food:400,timber:150,goods:700}],
  ['Staking the oval','Surveyors mark out the ellipse with pegs and string, and walk it twice in each direction to be sure it closes.',{food:500,timber:400,iron:100,goods:300}],
  ['The drains','An arena is a bowl, and a bowl holds rain. Pipes are laid under the field to carry it off to the river.',{food:450,timber:200,iron:500,oil:150,goods:300}],
  ['The stone yard','Blocks for twelve thousand seats arrive by cart and are numbered in chalk, so that each one finds its row.',{food:500,timber:600,iron:200,goods:400}],
  ['The foundations','A ring of footings, deep and wide, for a building that will be stamped on by crowds.',{food:450,timber:300,iron:600,oil:150,goods:350}],
  ['The piers','Eighty piers stand in a ring around the field, like a crowd that arrived early.',{food:400,timber:300,iron:550,oil:100,goods:550}],
  ['The first arcade','Arches spring from pier to pier, and the arena has a ground floor with a way in every few steps.',{food:400,timber:450,iron:500,oil:100,goods:500}],
  ['The vaulted corridors','Corridors under the stands where the crowd can walk all the way round, and often does, looking for its seat.',{food:400,timber:500,iron:450,oil:100,goods:450}],
  ['The gates','Nine numbered gates and a great one in the middle, so that every ticket can tell its holder where to queue.',{food:350,timber:400,iron:650,oil:100,goods:450}],
  ['The lower stands','Stone benches in rows, close enough to the field to hear the players complain.',{food:400,timber:750,iron:300,oil:100,goods:400}],
  ['The second arcade','A second ring of arches on the first, lighter and more ornamental, as second floors tend to be.',{food:350,timber:450,iron:550,oil:150,goods:450}],
  ['The statues','A marble athlete in every arch of the second arcade, each of them modelled, the sculptor insists, on nobody in particular.',{food:300,timber:200,iron:350,oil:150,goods:850}],
  ['The upper stands','Steeper benches for the cheap seats, with the best view of the whole field and the worst of any one player.',{food:350,timber:750,iron:400,oil:100,goods:350}],
  ['The third arcade','The top ring of arches, open to the wind and to the pigeons.',{food:350,timber:450,iron:600,oil:150,goods:400}],
  ['The attic','A solid wall round the top, carved with the region’s motto and pierced with small windows for the stairs.',{food:350,timber:400,iron:600,oil:150,goods:450}],
  ['The masts','Tall timber masts round the rim, ready to carry an awning over the crowd on hot days and over the players on wet ones.',{food:300,timber:850,iron:450,oil:100,goods:300}],
  ['The awning','Striped canvas on ropes from mast to mast, hauled out by sailors borrowed from the lighthouse.',{food:300,timber:300,iron:300,oil:200,goods:850}],
  ['The field','Sand from the coast, sieved, rolled and raked flat, then raked again because somebody walked on it.',{food:650,timber:300,iron:200,oil:150,goods:600}],
  ['The running track','A red cinder track round the arena, measured to the centimetre and argued about to the millimetre.',{food:400,timber:200,iron:400,oil:450,goods:500}],
  ['The box of honour','A balcony over the great gate for the region’s leaders, with a canopy and a cushion for every one of them.',{food:300,timber:450,iron:300,oil:150,goods:750}],
  ['The flame bowl','A bronze bowl on three legs above the attic, to be lit when the games begin and put out, with ceremony, when they end.',{food:250,timber:150,iron:750,oil:550,goods:300}],
  ['The banners','Long banners in the colours of every nation of the region, hung from the top arcade and straightened daily.',{food:300,timber:200,iron:200,oil:200,goods:1050}],
  ['The ticket halls','Two pavilions at the gates with turnstiles, windows and a sign saying that there are no more tickets.',{food:400,timber:550,iron:450,oil:200,goods:400}],
  ['Lamps and plane trees','Lamps along the track for evening games, and plane trees for the crowds who come early to sit under them.',{food:400,timber:550,iron:350,oil:450,goods:300}],
  ['The opening games','The flame is lit, the gates open, and the first race is run in front of every nation of the region, twice, because of a false start.',{food:1000,timber:200,iron:250,oil:400,goods:600}]],
mint:[
  ['The competition','Designs for a building that must look honest, keep things in and keep people out. The winner manages all three, and a clock.',{food:400,timber:150,iron:200,goods:500}],
  ['The walled yard','A wall round the site before anything else, because a mint is the one building where the builders are searched on the way out.',{food:450,timber:300,iron:300,goods:250}],
  ['The weighbridge','Site huts and a weighbridge at the gate, where every cart is weighed coming in and again going out.',{food:450,timber:450,iron:350,oil:100,goods:250}],
  ['The foundations','A slab thicker than any in the region, poured for presses that will thump all day for a century.',{food:400,timber:250,iron:700,oil:200,goods:300}],
  ['The strongroom','Vaults under the square behind a round steel door as thick as a dictionary, with a combination known to three people, two of whom have forgotten it.',{food:350,timber:150,iron:900,oil:200,goods:300}],
  ['The ground floor','Rough-cut stone, rusticated, so that the building looks as if it could not be robbed and would be offended if you tried.',{food:400,timber:300,iron:600,oil:100,goods:500}],
  ['The great gate','An arched gate with an iron grille, wide enough for a cart of silver and narrow enough for nothing else.',{food:300,timber:200,iron:850,oil:150,goods:400}],
  ['The guardhouses','Two striped sentry boxes either side of the gate, and two guards, who have been told not to smile at the coins.',{food:450,timber:500,iron:300,oil:100,goods:450}],
  ['The upper floor','Tall windows for the offices of the Master of the Mint, the assayers and the ledgers, which outnumber everyone.',{food:350,timber:500,iron:500,oil:100,goods:500}],
  ['The cornice','A deep stone cornice, for shade, for dignity and for pigeons with an interest in finance.',{food:300,timber:300,iron:500,oil:100,goods:650}],
  ['The roof','Slate on oak, with gutters wide enough to carry off a storm.',{food:300,timber:750,iron:450,oil:100,goods:300}],
  ['The furnace house','A brick house for the furnaces, where the metal is melted, poured into bars and watched very closely.',{food:350,timber:300,iron:600,oil:400,goods:300}],
  ['The chimney','A tall brick chimney, the first thing anyone sees of the mint and the last thing the smoke sees of it.',{food:300,timber:200,iron:500,oil:500,goods:450}],
  ['The rolling mill','A long shed where the bars are rolled into strips of exactly the right thickness, by people who dream in fractions of a millimetre.',{food:350,timber:400,iron:700,oil:350,goods:200}],
  ['The press hall','A hall of brick and glass for the presses, with north lights in the roof so that nobody works in their own shadow.',{food:350,timber:500,iron:600,oil:200,goods:350}],
  ['The steam engine','An engine with a flywheel taller than a person, to drive the presses, the rollers and, on Fridays, the canteen’s potato peeler.',{food:250,timber:150,iron:850,oil:650,goods:200}],
  ['The coining presses','Eight presses that strike a coin with every stroke, two strokes a second, and stop for nothing but lunch.',{food:300,timber:200,iron:900,oil:350,goods:300}],
  ['The die cutters’ studio','Rooms in the roof with good light, where the engravers cut the dies backwards, in steel, with a magnifying glass and no hurry.',{food:350,timber:400,iron:350,oil:150,goods:750}],
  ['The clock tower','A tower over the gate, so that the mint can keep time as carefully as it keeps everything else.',{food:350,timber:450,iron:500,oil:150,goods:500}],
  ['The clock','A clock in the tower under a copper cupola, regulated by the assayers, who check it against the sun and find the sun wanting.',{food:300,timber:250,iron:550,oil:250,goods:650}],
  ['The medallion','The region’s coin carved large in stone over the gate, gilded, and polished every spring by a man on a very long ladder.',{food:300,timber:200,iron:300,oil:200,goods:1000}],
  ['The balustrade','A stone balustrade along the roof, with Justice holding scales at one end and Prudence holding a ledger at the other.',{food:350,timber:250,iron:400,oil:150,goods:800}],
  ['The railings','Iron railings in front of the mint, spiked, painted and ornamental, in that order of importance.',{food:300,timber:200,iron:950,oil:250,goods:300}],
  ['Lamps and the garden','Lamps at the gate, clipped box hedges in the forecourt and a bench for those waiting for their change.',{food:450,timber:450,iron:300,oil:450,goods:350}],
  ['The first strike','The Master of the Mint pulls the lever, the presses thump, and the region’s first coin rings on the tray in front of every nation of the region.',{food:900,timber:200,iron:400,oil:450,goods:600}]],
exch:[
  ['The competition','Designs for a trading hall arrive with prices attached. The jury chooses the one with the most glass, and asks for a discount.',{food:400,timber:200,goods:700}],
  ['Clearing the old market','The fish market moves to the quay, the cloth market to the bridge, and the square is paved for traders in better shoes.',{food:500,timber:350,oil:100,goods:350}],
  ['The cellars','Cellars under the square for strongboxes and wine, both counted daily, one more carefully than the other.',{food:450,timber:400,iron:400,oil:100,goods:300}],
  ['The foundations','Footings for a hall that will hold a thousand traders, all of them standing and most of them shouting.',{food:450,timber:300,iron:650,oil:150,goods:350}],
  ['The arcade','A row of arches along the square, with shops in them that sell mainly umbrellas and newspapers.',{food:400,timber:450,iron:400,oil:100,goods:600}],
  ['The trading floor','A floor of oak blocks, marked with brass circles where each trade has its pitch.',{food:400,timber:800,iron:250,oil:100,goods:400}],
  ['The corner pavilions','Two pavilions at the corners, one for the bankers and one for the insurers, who have agreed never to speak.',{food:400,timber:450,iron:500,oil:150,goods:450}],
  ['The upper galleries','Galleries round the hall for the clerks, who look down on the floor and write down everything it says.',{food:350,timber:550,iron:450,oil:100,goods:500}],
  ['The great arch','A window two storeys high over the doors, so that the floor is lit by daylight and nobody can say it was done in the dark.',{food:300,timber:300,iron:550,oil:200,goods:650}],
  ['The iron ribs','A vault of iron ribs over the floor, riveted in the air by men who do not look down.',{food:300,timber:150,iron:1000,oil:300,goods:250}],
  ['The glass roof','Six thousand panes on the ribs, each puttied by hand, and two broken by a seagull with no head for business.',{food:300,timber:250,iron:400,oil:300,goods:750}],
  ['The pavilion domes','Copper domes on the corner pavilions, so that the bankers and the insurers can each claim the taller one.',{food:300,timber:300,iron:650,oil:200,goods:500}],
  ['The cornice','A stone cornice and parapet along the front, carved with the motto “Trust and Trade”, in that order.',{food:350,timber:300,iron:450,oil:150,goods:700}],
  ['The clock tower','A tower over the hall, high enough to be seen from the quay, so that ships know when the market opens.',{food:350,timber:500,iron:550,oil:150,goods:400}],
  ['The clock','A clock face on every side of the tower, all four set by the same clerk and all four a minute apart.',{food:300,timber:250,iron:550,oil:250,goods:600}],
  ['The bell','A bronze bell to open and close the day’s trading, rung once, firmly, by whoever made the most money that week.',{food:250,timber:200,iron:800,oil:300,goods:400}],
  ['The price board','A great black board over the doors where the day’s prices are chalked up, rubbed out and chalked up again.',{food:350,timber:500,iron:250,oil:150,goods:700}],
  ['The flagpoles','A flagpole on the parapet for every nation of the region, and a rule about whose flag goes in the middle.',{food:300,timber:600,iron:400,oil:150,goods:500}],
  ['The weather vane','A gilded ship on top of the tower, which tells the traders the wind and the merchants when to worry.',{food:250,timber:200,iron:500,oil:300,goods:700}],
  ['The bronze doors','Bronze doors cast with ships, sheaves and scales, heavy enough that nobody leaves in a hurry.',{food:250,timber:150,iron:850,oil:350,goods:350}],
  ['The steps','Broad steps up from the square, where the traders smoke, the messengers run and the pigeons do business of their own.',{food:400,timber:300,iron:400,oil:150,goods:700}],
  ['The statues','Commerce with a ship and Plenty with a sheaf, on pedestals either side of the steps, both glancing at the price board.',{food:300,timber:200,iron:350,oil:200,goods:950}],
  ['The telegraph','Wires on poles from the roof to the edge of the region, so that a price in one port is a price in every port by teatime.',{food:300,timber:500,iron:700,oil:300,goods:250}],
  ['Lamps and kiosks','Lamps along the front and two kiosks selling newspapers, which print yesterday’s prices for those who missed them.',{food:450,timber:500,iron:350,oil:450,goods:300}],
  ['The opening bell','The bell rings, the doors open, and the first trade is struck on the floor in front of every nation of the region, at a price nobody will admit to.',{food:900,timber:200,iron:300,oil:450,goods:650}]]};
const gwsAmt=v=>{const x=Number(v);return Number.isFinite(x)&&x>0?Math.min(x,50000):0;},gwsTm=v=>typeof v==='number'&&isFinite(v)&&v>0?v:0;
const gwsPlace=s=>Math.max(1,Math.min(3,s|0||1));
/* what phase d of wonder id costs when it is the region's s-th new wonder (1-3): the written costs scaled to
   GWS_TOTAL[s-1], each resource to the nearest 10, and the rounding put right on the last phase's largest one */
const gwsCostMemo={};
function gwsCosts(id,s){
  const k=id+'|'+gwsPlace(s);if(gwsCostMemo[k])return gwsCostMemo[k];
  const P=GWS_PH[id],base=P.reduce((t,p)=>t+GWS_RES.reduce((u,r)=>u+(p[2][r]||0),0),0),want=GWS_TOTAL[gwsPlace(s)-1],f=want/base;
  const C=P.map(p=>{const o={};for(const r of GWS_RES)if(p[2][r])o[r]=Math.max(10,Math.round(p[2][r]*f/10)*10);return o;});
  const got=C.reduce((t,o)=>t+Object.values(o).reduce((u,v)=>u+v,0),0),last=C[C.length-1],big=GWS_RES.filter(r=>last[r]).sort((a,b)=>last[b]-last[a])[0];
  last[big]+=want-got;return gwsCostMemo[k]=C;
}
const gwsCost=(id,s,d)=>gwsCosts(id,s)[d]||{};
const gwsTot=(id,s,d)=>{const c=gwsCost(id,s,d);return GWS_RES.reduce((t,r)=>t+(c[r]||0),0);};
const gwsTotal=(id,s)=>{let t=0;for(let d=0;d<GWS_N;d++)t+=gwsTot(id,s,d);return t;};
const gwsCapOf=(id,s,d)=>Math.floor(gwsTot(id,s,d)*GWS_CAP),gwsShareOf=(id,s,d)=>Math.ceil(gwsTot(id,s,d)*0.05);
const gwsW=(x,id)=>{const g=x&&x.n&&x.n.gws;const w=g&&g.w&&typeof g.w==='object'?g.w[id]:null;return w&&typeof w==='object'?w:null;};
const gwsGave=(w,d)=>{const o=w&&w.p&&typeof w.p==='object'?w.p[d]:null;return o&&typeof o==='object'?GWS_RES.reduce((t,r)=>t+gwsAmt(o[r]),0):0;};
const gwsSumW=w=>w&&w.p&&typeof w.p==='object'?Object.keys(w.p).reduce((t,k)=>t+gwsGave(w,k),0):0;
/* a small, steady number from a string: the draw when a vote has no votes at all */
const gwsHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
/* one wonder of a region, built as its s-th new wonder, from its player nations' records L ([{id, n: {name, gws}, me}]):
   as the hall's tally (phases done with ph as a floor, what the phase still needs, the givers biggest first, ft: when each
   phase was first seen finished, at: when it opened) */
function gwsTally(id,s,L){
  const P=Array.from({length:GWS_N},()=>({})),H=Array.from({length:GWS_N},()=>0),ft=Array.from({length:GWS_N},()=>0),who=[];let floor=0,start=0,end=0;
  for(const x of L){const w=gwsW(x,id);if(!w)continue;
    floor=Math.max(floor,Number.isInteger(w.ph)?Math.max(0,Math.min(GWS_N,w.ph)):0);let sum=0;const c={};
    for(let i=0;i<GWS_N;i++){const o=w.p&&typeof w.p==='object'?w.p[i]:null;
      if(o&&typeof o==='object'){let t=0;for(const r of GWS_RES){const v=gwsAmt(o[r]);if(v>0){P[i][r]=(P[i][r]||0)+v;c[r]=(c[r]||0)+v;t+=v;}}if(t>0){H[i]++;sum+=t;}}
      const f=w.fx&&typeof w.fx==='object'?gwsTm(w.fx[i]):0;if(f>0&&(!ft[i]||f<ft[i]))ft[i]=f;}
    if(sum>0){const t0=gwsTm(w.t0)||gwsTm(w.t);who.push({id:x.id,name:x.n.name,me:!!x.me,sum,c,t0});if(t0>0&&(!start||t0<start))start=t0;end=Math.max(end,gwsTm(w.t));}}
  const full=d=>{const q=gwsCost(id,s,d);return H[d]>=GWS_HANDS&&GWS_RES.every(r=>(P[d][r]||0)+1e-6>=(q[r]||0));};
  let done=Math.min(GWS_N,floor);while(done<GWS_N&&full(done))done++;
  const need={},cur=done<GWS_N?gwsCost(id,s,done):{};let want=0,have=0;
  for(const r of GWS_RES){const q=cur[r]||0;if(!q)continue;const got=Math.min(q,P[done][r]||0);need[r]=Math.round((q-got)*10)/10;want+=q;have+=got;}
  who.sort((a,b)=>b.sum-a.sum||a.t0-b.t0||(a.id<b.id?-1:a.id>b.id?1:0));
  for(let i=0;i<done;i++)if(!ft[i])ft[i]=end||start;
  return {id,s,done,need,frac:want?have/want:1,hands:done<GWS_N?H[done]:0,who,start,end:done>=GWS_N?end:0,ft,at:done>=GWS_N?ft[GWS_N-1]||end||start||1:0};
}
/* the votes cast in vote st for the designs cands, before it closed, earliest first */
function gwsVotes(L,st,cands,close){
  const by={};for(const c of cands)by[c]=[];
  for(const x of L){const g=x&&x.n&&x.n.gws,v=g&&g.v&&typeof g.v==='object'?g.v[st]:null;if(!v||typeof v!=='object'||!cands.includes(v.c))continue;
    const t=gwsTm(v.t);if(!t||(close&&t>close))continue;by[v.c].push({id:x.id,name:x.n.name,me:!!x.me,t});}
  for(const c of cands)by[c].sort((a,b)=>a.t-b.t||(a.id<b.id?-1:a.id>b.id?1:0));
  return by;
}
/* the winner: the most votes; then the design that reached its count first; then a draw seeded by the region */
function gwsWinner(by,cands,seed){
  return cands.map(c=>({c,n:by[c].length,last:by[c].length?by[c][by[c].length-1].t:Infinity,r:gwsHash(seed+':'+c)}))
    .sort((a,b)=>b.n-a.n||a.last-b.last||a.r-b.r)[0].c;
}
/* a design some nation has already given to as the region's st-th wonder: it was chosen, whatever the votes say now */
function gwsGifted(L,st,cands){
  let best=null,bt=Infinity;
  for(const x of L)for(const c of cands){const w=gwsW(x,c);if(!w||w.s!==st||!(gwsSumW(w)>0))continue;const t=gwsTm(w.t0)||gwsTm(w.t)||Infinity;if(t<bt||(t===bt&&best&&c<best)){bt=t;best=c;}}
  return best;
}
/* the region's plan, from its records L, the time its hall opened (0: not open) and now: the order chosen so far, a tally
   for each wonder in it, the votes, and what the page shows now (mode: '' nothing yet, 'soon' a vote about to open,
   'vote', 'build' or 'done'), with until: when it next changes by the clock alone */
function gwsPlanOf(L,hallAt,now,seed){
  const out={order:[],T:{},votes:[],stage:0,mode:'',id:'',until:Infinity};
  if(!hallAt)return out;
  let at=Math.max(hallAt,GWS_FROM),left=GWS_IDS.slice();
  for(let st=1;st<=3;st++){
    let pick=null;
    if(left.length>1){
      const close=at+GWS_VOTE,by=gwsVotes(L,st,left,close);pick=gwsGifted(L,st,left);
      if(!pick&&now<at){out.stage=st;out.mode='soon';out.until=at;out.votes.push({st,open:at,close,cands:left.slice(),by,pick:null});return out;}
      if(!pick&&now>=close)pick=gwsWinner(by,left,seed+':'+st);
      out.votes.push({st,open:at,close,cands:left.slice(),by,pick});
      if(!pick){out.stage=st;out.mode='vote';out.until=close;return out;}
    }else pick=left[0];
    const T=gwsTally(pick,st,L);out.order.push(pick);out.T[pick]=T;
    if(T.done<GWS_N){out.stage=st;out.mode='build';out.id=pick;return out;}
    at=T.at;left=left.filter(c=>c!==pick);
  }
  out.stage=4;out.mode='done';out.id=out.order[2];return out;
}
/* gws-core end */
const GWS_LAND=2,GWS_SHARE=0.05,GWS_HAP_N=10,GWS_TOP=[20,15,10,5,3],GWS_MEDAL=['gold','silver','bronze','fourth','fifth'];
const gwsMine=n=>!!(n&&n.gws&&n.gws.r===REG.id);
let gwsMemo={k:'',v:null,u:0};
function gwsHallAt(){try{return halDone()?halState().at||0:0;}catch(e){return 0;}}
function gwsPlan(now){
  now=now||Date.now();
  const L=allNations().filter(x=>!x.npc&&x.n&&gwsMine(x.n)),h=gwsHallAt();
  const key=REG.id+'|'+h+'|'+GWS_FROM+'|'+L.map(x=>{const g=x.n.gws,w=g.w||{};return x.id+':'+(g.t||0)+':'+GWS_IDS.map(i=>(w[i]&&w[i].ph)||0).join('.')+(x.me?'*':'');}).join(',');
  if(gwsMemo.k===key&&now<gwsMemo.u)return gwsMemo.v;
  const v=gwsPlanOf(L,h,now,REG.id);gwsMemo={k:key,v,u:v.until};return v;
}
const gwsActive=()=>{try{return gwsHallAt()>0;}catch(e){return false;}};
const gwsOpenHere=id=>{try{if(!gwsActive())return false;const T=gwsPlan().T[id];return !!T&&T.done>=GWS_N;}catch(e){return false;}};
/* the record's own place for a wonder it gave to, and the land credits its gifts have earned */
const gwsRecPlace=w=>gwsPlace(w&&w.s);
const gwsRewarded=(w,id)=>{if(!w)return [];const o=[],s=gwsRecPlace(w);for(let i=0;i<Math.min(w.ph||0,GWS_N);i++)if(gwsGave(w,i)>=gwsShareOf(id,s,i))o.push(i);return o;};
const gwsLandOf=g=>{if(!g||!g.w)return 0;let l=0;for(const id of GWS_IDS){const w=g.w[id];if(!w)continue;l+=GWS_LAND*gwsRewarded(w,id).length+(w.k>=1&&w.k<=5?GWS_TOP[w.k-1]:0);}return l;};
const gwsLand=n=>n&&!n.npc?(n.gws?gwsLandOf(n.gws):0)+(n.gwsx&&Number.isInteger(n.gwsx.l)?n.gwsx.l:0):0;
const gwsTop=(n,id)=>{if(!n||n.npc)return 0;const a=n.gws&&n.gws.w&&n.gws.w[id]&&n.gws.w[id].k,b=n.gwsx&&n.gwsx.k&&n.gwsx.k[id];return Math.min(a>=1&&a<=5?a:9,b>=1&&b<=5?b:9)%9;};
function gwsKeep(n){
  const x=n.gwsx||{l:0},k=Object.assign({},x.k||{});
  for(const id of GWS_IDS){const w=n.gws&&n.gws.w&&n.gws.w[id];if(w&&w.k>=1&&w.k<=5)k[id]=Math.min(k[id]||9,w.k);}
  n.gwsx={l:(x.l||0)+gwsLandOf(n.gws)};if(Object.keys(k).length)n.gwsx.k=k;
}
/* a record sees phases of a wonder finish: each one it gave GWS_SHARE of pays GWS_LAND land credits (log 'gwsr', a
   'wonder:phase'); at the opening its place among the five biggest givers is kept (k, log 'gwsk', a 'wonder:place') */
function gwsRaise(n,P,now){
  const out=[],t=now||Date.now();if(!n||!n.gws||!n.gws.w||!P)return out;n.log=n.log||[];
  for(const id of P.order){const w=n.gws.w[id],T=P.T[id];if(!w||!T)continue;const d=T.done,was=w.ph||0;
    if(!(d>was)&&!(d>=GWS_N&&!w.k&&!w.kn))continue;
    w.ph=Math.max(was,d);const s=gwsRecPlace(w);
    for(let i=was;i<d&&i<GWS_N;i++)if(gwsGave(w,i)>=gwsShareOf(id,s,i)){n.log.unshift({t,k:'gwsr',a:id+':'+i});out.push(gwsRewardText(id,i));}
    if(d>=GWS_N&&!w.k&&!w.kn){const i=T.who.findIndex(x=>x.me);
      if(i>=0&&i<5){w.k=i+1;n.log.unshift({t,k:'gwsk',a:id+':'+(i+1)});out.push(gwsTopText(id,i+1));}else if(i>=5)w.kn=1;}}
  n.log=n.log.slice(0,60);return out;
}

/* what each design is, what it brings once open, and how it is named in the region */
const GWS_DEF={
  arena:{n:'The Grand Arena of the Meridian Reach',short:'Grand Arena',the:'the arena',word:'arena',col:'arena',
    pitch:'An arena of three arcades round a field and a running track, for the region’s Games and for every crowd that wants to shout at something together.',
    brings:['City mood +4 in every city of every nation of the region.','Games training costs a quarter less for every nation of the region.'],
    intro:'An oval arena of three arcades round a sand field and a running track, with stands for the whole region and a bronze flame bowl on the rim.',
    open:'Its flame is lit, its stands are full on Games days, and every city of the region is in a better mood for it.',
    icon:'amphi',iconN:'Amphitheatre',iconB:'an amphitheatre'},
  mint:{n:'The Regional Mint of the Meridian Reach',short:'Regional Mint',the:'the mint',word:'mint',col:'mint',
    pitch:'A mint with a strongroom, a furnace house and a hall of presses, to strike the region’s own coin and keep its trade honest.',
    brings:['Economy +5% for every nation of the region.','The region’s own coin, struck with the names of the five nations that gave the most.'],
    intro:'A stone mint behind iron railings, with a strongroom under the square, a furnace house, a hall of coining presses and a clock over the gate.',
    open:'Its presses strike the region’s coin all day, and every nation of the region trades a little richer for it.',
    icon:'mintmark',iconN:'Mint Mark',iconB:'a coin of the mint'},
  exch:{n:'The Great Exchange of the Meridian Reach',short:'Great Exchange',the:'the exchange',word:'exchange',col:'exch',
    pitch:'A trading hall of iron and glass with a price board and a bell, where the region’s merchants meet to strike their deals.',
    brings:['Three more deal slots on the Board of Trade for every nation of the region.'],
    intro:'A trading hall under a glass roof on iron ribs, with corner pavilions, a clock tower, a price board over the doors and a bell to open the day.',
    open:'Its bell opens the day’s trading, and every nation of the region has room on the Board of Trade for three more deals.',
    icon:'tradebell',iconN:'Exchange Bell',iconB:'the bell of the exchange'}};
const GWS_MOOD=4,GWS_TRAIN=0.75,GWS_ECON=0.05,GWS_SLOTS=3;
const gwsName=id=>regText(GWS_DEF[id].n),gwsThe=id=>gwsName(id).replace(/^The /,'the ');
const gwsShort=id=>GWS_DEF[id].short;

/* ── giving and voting ── */
function gwsFresh(n){
  /* a record from another region: what it earned there is kept (n.gwsx), and it starts again here */
  if(n.gws&&!gwsMine(n)){gwsKeep(n);delete n.gws;}
  if(!n.gws)n.gws={r:REG.id,v:{},w:{},t:0};
  n.gws=Object.assign({},n.gws,{v:Object.assign({},n.gws.v),w:Object.assign({},n.gws.w)});
  return n.gws;
}
function gwsVote(c){
  const n0=S.nation;if(!n0||n0.npc||OBS)return;
  const P=gwsPlan(),V=P.votes[P.votes.length-1];
  if(P.mode!=='vote'||!V||!V.cands.includes(c)){toast('There is no vote open on the next wonder.');return;}
  const now=Date.now(),was=gwsMine(n0)&&n0.gws.v&&n0.gws.v[V.st];
  if(was&&was.c===c){toast(`${n0.name} has already voted for ${gwsThe(c)}.`);return;}
  const n=clone(n0),g=gwsFresh(n);g.v[V.st]={c,t:now};g.t=now;
  commit(n);toast(was?`${n.name} has changed its vote to ${gwsThe(c)}. The vote closes ${gwsWhen(V.close)}.`:`${n.name} voted for ${gwsThe(c)}. You may change your vote until it closes, ${gwsWhen(V.close)}.`);
  render();
}
const gwsWhen=t=>`on ${fmtDate(t)} at ${fmtTime(t)}`;
const gwsAt=t=>`${fmtDate(t)} at ${fmtTime(t)}`;
function gwsGive(r,amt){
  const n0=S.nation;if(!n0||n0.npc||OBS||!RES.includes(r))return;
  /* a refusal redraws the page too: what it showed may be older than the record (a save refused, the server's copy back) */
  const no=m=>{toast(m);render();};
  const P=gwsPlan();if(P.mode!=='build'){no(P.mode==='vote'?'The region has not chosen its next wonder yet.':'There is no wonder being built.');return;}
  const id=P.id,s=P.stage,W=P.T[id],d=W.done;
  const left=W.need[r]||0;if(left<=0){no(`This phase needs no more ${resName(r)}.`);return;}
  const mineW=gwsMine(n0)&&n0.gws.w&&n0.gws.w[id];
  const room=gwsCapOf(id,s,d)-(mineW?gwsGave(mineW,d):0);
  if(room<1){no(`${n0.name} has given all it may to this phase: no nation may give more than ${Math.round(GWS_CAP*100)}% of one. The rest must come from other nations.`);return;}
  const now=Date.now(),st=stockNow(n0,now),give=Math.floor(Math.min(amt,left,room,st[r]));if(give<1){no(`You have no ${resName(r)} to spare.`);return;}
  const n=clone(n0),g=gwsFresh(n),w=g.w[id]?clone(g.w[id]):{s,p:{},ph:0,t:0};
  st[r]-=give;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  w.p=Object.assign({},w.p);const pd=w.p[d]=Object.assign({},w.p[d]);pd[r]=Math.round((num0(pd[r])+give)*10)/10;
  if(!w.t0)w.t0=now;w.t=now;if(!w.s)w.s=s;
  const h=(Array.isArray(w.h)?w.h:[]).map(e=>({...e,c:{...e.c}})),top=h[0];
  if(top&&!top.f&&top.d===d&&now-top.t<WND_HAP_JOIN){top.c[r]=Math.round((num0(top.c[r])+give)*10)/10;top.t=now;}
  else h.unshift({t:now,d,c:{[r]:give}});
  w.h=h.slice(0,GWS_HAP_N);g.w[id]=w;g.t=now;
  commit(n);const after=gwsPlan(now),A=after.T[id]||W;
  if(A.done>d){const m=clone(S.nation),mw=m.gws.w[id]=clone(m.gws.w[id]);if(mw.h&&mw.h[0])mw.h[0].f=1;mw.fx=Object.assign({},mw.fx,{[d]:now});m.gws.t=now;
    const got=gwsRaise(m,gwsPlan(now),now);commit(m);
    toast(A.done>=GWS_N?`${gwsName(id)} is open, and ${n.name} finished it.${got.length?' '+got.join(' '):''}`:`Phase ${A.done} of ${GWS_N} of ${gwsThe(id)} is finished: ${GWS_PH[id][d][0].toLowerCase()}. Next: ${GWS_PH[id][A.done][0].toLowerCase()}.${got.length?' '+got.join(' '):''}`);}
  else{const mine=gwsGave(w,d),sh=gwsShareOf(id,s,d);
    toast(`${n.name} gave ${give} ${resName(r)} to ${gwsThe(id)}.${mine>=sh?'':` Give ${fmt0(sh-mine)} more to this phase to earn its ${GWS_LAND} land credits.`}`);}
  render();
}
const gwsRewardText=(id,i)=>`Phase ${i+1} of ${GWS_N} of ${gwsThe(id)} is finished. For your part: ${GWS_LAND} land credits.`;
const gwsTopText=(id,k)=>`${gwsName(id)} is open, and your nation gave the ${['most','second most','third most','fourth most','fifth most'][k-1]} towards it: its name is on the plaque in ${GWS_MEDAL[k-1]}, with ${GWS_TOP[k-1]} more land credits${k===1?`, and the ${GWS_DEF[id].iconN} is yours for your arms and your flag in Customise`:''}.`;
landEarned=(f=>function(n){return f.apply(this,arguments)+gwsLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+gwsLand(n);})(earnedAt);
COMMIT_HOOKS.push((n,prev,now)=>{if(!gwsMine(n)||n.npc||!n.gws.w)return [];try{return gwsRaise(n,gwsPlan(now),now);}catch(e){return [];}});
NORM_HOOKS.push((n,d)=>{
  const g=d&&d.gws;if(!g||typeof g!=='object'||typeof g.r!=='string'||g.r.length>40)return;
  const amts=o=>{const a={};for(const r of RES){const v=gwsAmt(o&&o[r]);if(v>0)a[r]=v;}return a;};
  const o={r:g.r,v:{},w:{},t:gwsTm(g.t)};
  if(g.v&&typeof g.v==='object')for(const st of [1,2]){const v=g.v[st];if(v&&typeof v==='object'&&GWS_IDS.includes(v.c)&&gwsTm(v.t))o.v[st]={c:v.c,t:v.t};}
  if(g.w&&typeof g.w==='object')for(const id of GWS_IDS){const w=g.w[id];if(!w||typeof w!=='object')continue;
    const x={s:gwsPlace(w.s),p:{},ph:Number.isInteger(w.ph)?clamp(w.ph,0,GWS_N):0,t:gwsTm(w.t)};
    if(w.p&&typeof w.p==='object'&&!Array.isArray(w.p))for(const [k,v] of Object.entries(w.p)){const i=+k;if(!Number.isInteger(i)||i<0||i>=GWS_N||!v||typeof v!=='object')continue;const a=amts(v);if(Object.keys(a).length)x.p[i]=a;}
    if(gwsTm(w.t0))x.t0=w.t0;
    if(Array.isArray(w.h)){const h=[];for(const e of w.h.slice(0,GWS_HAP_N)){if(!e||typeof e!=='object'||!gwsTm(e.t))continue;const c=amts(e.c);if(!Object.keys(c).length)continue;
      const y={t:e.t,d:Number.isInteger(e.d)?clamp(e.d,0,GWS_N-1):0,c};if(e.f===1)y.f=1;h.push(y);}if(h.length)x.h=h;}
    if(w.fx&&typeof w.fx==='object'&&!Array.isArray(w.fx)){const fx={};for(const [k,v] of Object.entries(w.fx)){const i=+k;if(Number.isInteger(i)&&i>=0&&i<GWS_N&&gwsTm(v))fx[i]=v;}if(Object.keys(fx).length)x.fx=fx;}
    if(w.kn===1)x.kn=1;if(Number.isInteger(w.k)&&w.k>=1&&w.k<=5)x.k=w.k;
    o.w[id]=x;}
  n.gws=o;
});
NORM_HOOKS.push((n,d)=>{const x=d&&d.gwsx;if(!x||typeof x!=='object')return;n.gwsx={l:Number.isInteger(x.l)?clamp(x.l,0,999):0};
  if(x.k&&typeof x.k==='object'){const k={};for(const id of GWS_IDS)if(Number.isInteger(x.k[id])&&x.k[id]>=1&&x.k[id]<=5)k[id]=x.k[id];if(Object.keys(k).length)n.gwsx.k=k;}});

/* ── what an open wonder does for every nation of its region ── */
/* the Arena: GWS_MOOD more mood in every city a player nation of the region holds */
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);if(!gwsOpenHere('arena'))return m;
  try{const T=ct.tT,hi=T?T.owner[ct.c]:-1,x=hi>=0?T.list[hi]:null;if(!x||x.npc)return m;}catch(e){return m;}
  let v=55;for(const [q] of m.parts)v+=q;v+=GWS_MOOD;m.parts.push([GWS_MOOD,'The Grand Arena']);m.v=clamp(Math.round(v),0,100);return m;
})(cxMood);
/* ... and Games training a quarter cheaper */
gmTrCost=(f=>function(ev,used){const c=f.apply(this,arguments);if(!gwsOpenHere('arena'))return c;const o={};for(const r in c)o[r]=Math.max(1,Math.round(c[r]*GWS_TRAIN));return o;})(gmTrCost);
/* the Mint: the economy of every player nation of the region GWS_ECON higher */
economy=(f=>function(){const v=f.apply(this,arguments);if(v&&!v._gws){v._gws=true;try{if(gwsOpenHere('mint'))v.T.list.forEach((x,i)=>{const e=v.eff[i];if(e&&!x.npc)e.prosper*=1+GWS_ECON;});}catch(e){}}return v;})(economy);
/* the Exchange: GWS_SLOTS more deal slots */
maxDeals=(f=>function(){return f.apply(this,arguments)+(gwsOpenHere('exch')?GWS_SLOTS:0);})(maxDeals);
trSlotsLine=(f=>function(){const h=f.apply(this,arguments);return gwsOpenHere('exch')?h.replace(`(${MAX_DEALS} base`,`(${MAX_DEALS} base, ${GWS_SLOTS} from the Great Exchange`):h;})(trSlotsLine);

/* ── the wonders' edicts: one every five phases, in the wonder's own colour (the Arena terracotta, the Mint gold, the
   Exchange green), to every player nation of the region. They come after every other edict in ISSUES, since a record
   keeps the numbers of the edicts it has seen (test/edict-order.test.mjs) ── */
const GWS_ISSUES=[
{id:'arena-seats',c:'society',gws:'arena',at:5,t:'Seats for Whom?',q:'Five phases into the Grand Arena, the organisers are dividing the seats among the nations of the region, and {N} has been given a block of its own. The {D} sports federation, the schools and the newspapers all want it, and each has sent a letter longer than the last.',o:[
 {t:'“Give them to the schools,” says games teacher Marguerite Okonkwo-Bell. “A child who sees a race in that arena runs home faster.”',h:'gave its seats to schoolchildren',e:{health:2,happy:2,edu:1,dmst:{goods:-40}},fx:'{N}’s block at the Grand Arena is full of schoolchildren, who cheer for everybody'},
 {t:'“Sell them, and sell them dearly,” says Finance Minister {FIN}. “Nobody values a free seat.”',h:'sold its seats to the highest bidders',e:{econ:2,equal:-2},fx:'{N} sold its seats at the Grand Arena to the highest bidders, who mostly send their assistants'},
 {t:'“The cabinet must be seen,” says Interior Minister {INT}. “A row of ministers in the stands is worth ten speeches.”',h:'kept its seats for the cabinet',e:{pol:1,corrupt:1,happy:-1},fx:'{N}’s cabinet sits in a row at the Grand Arena, waving at the cameras whatever the score'}]},
{id:'arena-sport',c:'culture',gws:'arena',at:10,t:'Which Sport Opens It?',q:'Ten phases in, the region is choosing a sport for the Grand Arena’s opening games, and every nation may put one forward. The {D} committee has narrowed it to three, after a long argument about croquet.',o:[
 {t:'“Running,” says athletics coach Desmond Achterberg-Lowe. “Everyone understands it, and nobody needs a rulebook.”',h:'put athletics forward',e:{health:2,happy:1},fx:'{N} put athletics forward for the Grand Arena’s opening games, and its runners have been training on the beach'},
 {t:'“Our own game,” says Culture Minister {CUL}. “Let the region learn its rules. There are only forty of them.”',h:'put its national game forward, rules and all',e:{culture:2,weird:2,tour:1},fx:'{N} put its national game forward for the Grand Arena, and printed its forty rules in four languages'},
 {t:'“A tug of war, every nation on one rope,” says Foreign Minister {FOR}. “What could possibly go wrong?”',h:'put a tug of war between nations forward',e:{pol:1,mil:1,happy:1},fx:'{N} proposed a tug of war between the nations for the Grand Arena, and the rope is being made'}]},
{id:'arena-mascot',c:'culture',gws:'arena',at:15,t:'A Mascot for the Arena',q:'Fifteen phases in, the Grand Arena needs a mascot, and each nation may send one design. The {D} entries have been pinned to a wall in {CAP}, and a crowd has formed in front of the one with eyebrows.',o:[
 {t:'“A bear in running shoes,” says graphic designer Ottoline Sandoval-Reyes. “Children love it. Adults pretend not to.”',h:'sent a bear in running shoes',e:{happy:2,weird:2,tour:1},fx:'{N}’s bear in running shoes is the Grand Arena’s mascot, and sells out at every kiosk'},
 {t:'“A flame, drawn with three lines,” says Culture Minister {CUL}. “Elegant, timeless, and impossible to put in a costume.”',h:'sent a flame drawn in three lines',e:{culture:2,cons:1},fx:'{N}’s three-line flame is printed on every Grand Arena ticket, and nobody has tried to dress up as it'},
 {t:'“No mascot,” says Interior Minister {INT}. “A grown region does not need a cartoon to cheer for it.”',h:'sent a letter against mascots',e:{cons:2,happy:-1},fx:'{N} sent the Grand Arena a letter against mascots, which was read out by a man in a bear suit'}]},
{id:'arena-awning',c:'econ',gws:'arena',at:20,t:'The Awning Bill',q:'Twenty phases in, the awning over the Grand Arena has come in at twice its price, because the canvas had to be striped by hand. The builders have asked every nation of the region to help with the bill, and a canvas company has offered to pay it all, in return for its name on the stripes.',o:[
 {t:'“Pay our share, in goods, and quietly,” says Finance Minister {FIN}. “A wonder is not the place to haggle.”',h:'paid its share of the awning',e:{culture:2,pol:1,dmst:{goods:-60}},fx:'{N} paid its share of the Grand Arena’s awning, and a stripe of it is in {D} colours'},
 {t:'“Let the canvas company pay,” says business lobbyist Crispin Vandermeer. “A name on a stripe never hurt anyone.”',h:'let a canvas company pay for the awning',e:{econ:2,culture:-1,corrupt:1},fx:'{N} let a canvas company pay for the Grand Arena’s awning, and its name is on every stripe'},
 {t:'“Leave the awning off,” says engineer Babatunde Holloway. “The crowd will bring hats.”',h:'voted to leave the awning off',e:{econ:1,happy:-1,health:-1},fx:'{N} voted to leave the awning off the Grand Arena, and sunhats sell well on Games days'}]},
{id:'arena-flame',c:'culture',gws:'arena',at:25,t:'Who Lights the Flame?',q:'The Grand Arena is finished. Tomorrow its flame bowl is lit for the first time, and every nation of the region may send one person to carry the torch for a lap of the track. The organisers have asked {N} whom it will send.',o:[
 {t:'“Our oldest athlete,” says sports historian Philippa Mbatha-Greaves. “Ninety-one, and still faster than the Finance Minister.”',h:'sent its oldest athlete to carry the torch',e:{happy:3,culture:2,health:1},fx:'{N}’s oldest athlete carried the torch round the Grand Arena, and the crowd stood for the whole lap'},
 {t:'“A child from every province,” says Culture Minister {CUL}. “Let them share the lap, and the torch, and the photograph.”',h:'sent a child from every province to share the torch',e:{equal:2,happy:2,dmst:{food:-80}},fx:'{N} sent a child from every province to carry the torch round the Grand Arena, in turns, with a picnic after'},
 {t:'“The leader carries it,” says Interior Minister {INT}. “Who else would the cameras be pointing at?”',h:'sent its leader to carry the torch',e:{pol:2,civil:-1},fx:'{N}’s leader carried the torch round the Grand Arena, at a walk, waving'}]},
{id:'mint-metal',c:'econ',gws:'mint',at:5,t:'Gold, Silver or Copper?',q:'Five phases into the Regional Mint, the region is choosing what its commemorative coin will be struck in, and every nation has a say. The {D} treasury has views, the jewellers have opinions and the public would like to know whether it will fit in a parking meter.',o:[
 {t:'“Gold,” says bullion dealer Augustus Fairbairn-Osei. “A coin the region can be proud of, and a coin nobody spends.”',h:'asked for a gold coin',e:{wealth:1,culture:1,equal:-1,dmst:{goods:-50}},fx:'{N} asked for the Regional Mint’s coin to be struck in gold, and paid towards the gold'},
 {t:'“Silver,” says Finance Minister {FIN}. “Handsome, honest and only a little expensive.”',h:'asked for a silver coin',e:{econ:1,cons:1},fx:'{N} asked for the Regional Mint’s coin to be struck in silver, which everyone agreed was sensible'},
 {t:'“Copper, the people’s metal,” says trade unionist Rosalind Achebe-Thorne. “A coin you can actually spend on bread.”',h:'asked for a copper coin',e:{equal:2,happy:1},fx:'{N} asked for the Regional Mint’s coin to be struck in copper, and bakers across the region approve'}]},
{id:'mint-face',c:'gov',gws:'mint',at:10,t:'Whose Face on the Coin?',q:'Ten phases in, the die cutters of the Regional Mint have offered each nation of the region a face on one of the coin’s twelve designs. The {D} shortlist has three names on it, and one of them has already had a haircut.',o:[
 {t:'“The leader, in profile, looking wise,” says Interior Minister {INT}. “A coin should show who keeps the peace.”',h:'put its leader on the coin',e:{pol:2,civil:-1},fx:'{N}’s leader is on a coin of the Regional Mint, in profile, looking wise'},
 {t:'“A farmer nobody has heard of,” says historian Cornelius Abara-Whitlock. “Every coin should remind its owner who grew the bread.”',h:'put an unknown farmer on the coin',e:{equal:2,happy:1},fx:'{N} put an unknown farmer on a coin of the Regional Mint, and her village has never been prouder'},
 {t:'“Our greatest scientist,” says the President of the Academy. “Let the region pay for its bread with a face that understood it.”',h:'put its greatest scientist on the coin',e:{sci:2,edu:1},fx:'{N} put its greatest scientist on a coin of the Regional Mint, with her equation on the back'}]},
{id:'mint-forger',c:'gov',gws:'mint',at:15,t:'The Forger’s Offer',q:'Fifteen phases in, a {D} forger, out of prison last month, has written to the Regional Mint offering to help its die cutters. He says nobody knows better how a coin is copied. The Mint has asked {N}, as his nation, what it thinks.',o:[
 {t:'“Hire him,” says security expert Imogen Castellanos-Pryce. “The best lock is made by the best burglar.”',h:'recommended the forger to the mint',e:{sci:2,weird:1,safety:-1},fx:'a reformed {D} forger now checks every die at the Regional Mint, and has found two faults already'},
 {t:'“Certainly not,” says the Justice Minister. “He has had his chance, and he spent it on our banknotes.”',h:'refused to recommend the forger',e:{safety:1,cons:1},fx:'{N} refused to recommend the forger to the Regional Mint, who has taken up watercolours'},
 {t:'“Hire him to guard the gate,” says Interior Minister {INT}. “Keep him where we can see him.”',h:'put the forger on the mint’s gate',e:{safety:2,corrupt:1},fx:'a former {D} forger guards the gate of the Regional Mint, and recognises everybody'}]},
{id:'mint-smoke',c:'society',gws:'mint',at:20,t:'Smoke Over the Square',q:'Twenty phases in, the Regional Mint’s furnaces are lit for testing, and the smoke from its chimney has drifted over the square and onto the washing of three nations. The {D} residents’ association has written, with a sample.',o:[
 {t:'“Filters on the chimney,” says environmental engineer Henrietta Kowalczyk-Moss. “It costs oil, and it is worth every drop.”',h:'paid for filters on the mint’s chimney',e:{env:2,health:1,dmst:{oil:-50}},fx:'{N} paid for filters on the Regional Mint’s chimney, and the washing in the square is white again'},
 {t:'“Make the chimney taller,” says the Mint’s master builder. “Then the smoke lands on somebody further away.”',h:'asked for a taller chimney',e:{econ:1,env:-1},fx:'{N} asked for a taller chimney on the Regional Mint, which moved the smoke two villages along'},
 {t:'“Run the furnaces at night,” says Finance Minister {FIN}. “Nobody hangs out washing at night.”',h:'asked for the furnaces to run at night',e:{econ:1,happy:-1},fx:'{N} asked for the Regional Mint’s furnaces to run at night, and the square hums until dawn'}]},
{id:'mint-first',c:'culture',gws:'mint',at:25,t:'The First Coin',q:'The Regional Mint is finished. Tomorrow the Master of the Mint strikes the region’s first coin, and the nations must agree who keeps it. {N} has been asked what it would do with the first coin if it were given it.',o:[
 {t:'“Put it in a museum,” says Culture Minister {CUL}. “Under glass, with a guard and a long label.”',h:'asked for the first coin to go to a museum',e:{culture:3,tour:1},fx:'{N} asked for the Regional Mint’s first coin to go under glass, and the museum queue goes round the square'},
 {t:'“Auction it for the hospitals,” says charity director Florence Adeyemi-Holt. “One coin, worth a ward.”',h:'offered to auction the first coin for the hospitals',e:{equal:2,health:1,happy:1},fx:'{N} offered to auction the Regional Mint’s first coin for the hospitals, and the bidding is still going'},
 {t:'“Into the leader’s pocket, for luck,” says Interior Minister {INT}. “Tradition must start somewhere.”',h:'asked for the first coin for its leader’s pocket',e:{pol:1,corrupt:2,weird:1},fx:'{N}’s leader carries the Regional Mint’s first coin in a waistcoat pocket, and pats it in debates'}]},
{id:'exch-hours',c:'econ',gws:'exch',at:5,t:'When Does the Bell Ring?',q:'Five phases into the Great Exchange, the region is setting the hours of trading, and every nation may vote. The {D} merchants want to start early, the clerks want to start late, and somebody has proposed lunch.',o:[
 {t:'“Seven sharp,” says commodities trader Leopold Kingsley-Adomako. “The early merchant gets the timber.”',h:'voted to ring the bell at seven',e:{econ:2,happy:-1},fx:'{N} voted for the Great Exchange to open at seven, and its merchants arrive in the dark'},
 {t:'“Ten, after breakfast,” says the clerks’ union. “A rested trader is an honest trader.”',h:'voted to ring the bell at ten',e:{happy:2,econ:-1},fx:'{N} voted for the Great Exchange to open at ten, after breakfast, which is now a fixture of the floor'},
 {t:'“Open all day, close for lunch,” says Finance Minister {FIN}. “Two hours. Trade is hungry work.”',h:'voted for a long lunch at the exchange',e:{happy:1,culture:1,weird:1},fx:'{N} voted for a two-hour lunch at the Great Exchange, and the cafés round the square have doubled'}]},
{id:'exch-pitch',c:'econ',gws:'exch',at:10,t:'A Pitch on the Floor',q:'Ten phases in, every nation of the region has been given a brass circle on the Great Exchange’s floor, where its traders may stand. The {D} state trading office, the private merchants and the farmers’ cooperatives all want to stand in it.',o:[
 {t:'“The state trading office,” says Interior Minister {INT}. “One voice for the nation, and one ledger.”',h:'gave its pitch to the state trading office',e:{econ:1,cons:1,corrupt:1},fx:'{N}’s pitch at the Great Exchange is held by the state trading office, in grey suits'},
 {t:'“The private merchants,” says business lobbyist Crispin Vandermeer. “They know the prices. They set half of them.”',h:'gave its pitch to the private merchants',e:{econ:2,wealth:1,equal:-1},fx:'{N}’s pitch at the Great Exchange is held by its private merchants, who are louder than anyone'},
 {t:'“The cooperatives,” says farmer Abigail Nwosu-Hartley. “Let the people who grow it sell it.”',h:'gave its pitch to the farmers’ cooperatives',e:{equal:2,happy:1},fx:'{N}’s pitch at the Great Exchange is held by its farmers’ cooperatives, who bring samples'}]},
{id:'exch-rumour',c:'gov',gws:'exch',at:15,t:'The Rumour on the Floor',q:'Fifteen phases in, the half-built Great Exchange already has a trading floor, and the floor already has a rumour: that the {D} harvest has failed. It has not, but prices are moving, and traders from three nations are shouting about it.',o:[
 {t:'“Publish the harvest figures, all of them,” says the chief statistician, Agnieszka Brennan-Oyelaran. “A number beats a rumour.”',h:'published its harvest figures on the exchange floor',e:{civil:2,sci:1},fx:'{N} pinned its harvest figures to the Great Exchange’s board, and the rumour died by lunchtime'},
 {t:'“Find who started it,” says Interior Minister {INT}. “Then make an example of them.”',h:'hunted for whoever started the rumour',e:{safety:1,civil:-2},fx:'{N} hunted for whoever started the rumour on the Great Exchange floor, and found three people who blamed each other'},
 {t:'“Buy, while it is cheap,” says Finance Minister {FIN}. “We know the harvest is fine. They do not.”',h:'bought cheap on its own rumour',e:{econ:2,wealth:1,corrupt:2},fx:'{N} bought food cheap while the rumour lasted, and the other nations have noticed'}]},
{id:'exch-flags',c:'world',gws:'exch',at:20,t:'Whose Flag in the Middle?',q:'Twenty phases in, the flagpoles are up on the Great Exchange, one for every nation of the region, and there is a pole in the middle that is slightly taller than the others. The committee has asked each nation what should fly from it.',o:[
 {t:'“Ours,” says Foreign Minister {FOR}. “Somebody has to be in the middle, and we have the best flag.”',h:'asked for its own flag in the middle',e:{pol:1,mil:1,happy:-1},fx:'{N} asked for its own flag on the Great Exchange’s middle pole, and three other nations asked the same'},
 {t:'“The region’s flag,” says diplomat Theodora Achterberg. “The middle belongs to nobody, so it belongs to all of us.”',h:'asked for the region’s flag in the middle',e:{civil:1,happy:1,culture:1},fx:'{N} asked for the region’s flag on the Great Exchange’s middle pole, and the committee agreed with relief'},
 {t:'“Take turns, by trade,” says commodities trader Leopold Kingsley-Adomako. “Whoever trades the most that week flies in the middle.”',h:'proposed that the biggest trader of the week flies in the middle',e:{econ:2,weird:1},fx:'{N} proposed that the week’s biggest trader flies in the middle of the Great Exchange, and the flags now change on Mondays'}]},
{id:'exch-first',c:'econ',gws:'exch',at:25,t:'The First Trade',q:'The Great Exchange is finished. Tomorrow the bell rings and the first trade is struck on its floor, and the organisers have offered the honour to {N}. The cameras want to know what it will buy, and from whom.',o:[
 {t:'“Timber for the schools,” says Finance Minister {FIN}. “Something useful, for something lasting.”',h:'made the first trade, timber for the schools',e:{edu:2,econ:1,dmst:{goods:-40}},fx:'{N} struck the first trade on the Great Exchange, goods for timber for its schools, at a fair price'},
 {t:'“A single, very large cheese,” says Culture Minister {CUL}. “History remembers a first trade only if it is strange.”',h:'made the first trade, a very large cheese',e:{weird:3,happy:2,tour:1},fx:'{N} struck the first trade on the Great Exchange, for a cheese the size of a cartwheel, which is now on display'},
 {t:'“Give the honour to the smallest nation,” says diplomat Theodora Achterberg. “A first trade should make a friend.”',h:'gave the first trade to the smallest nation of the region',e:{civil:1,pol:1,happy:1},fx:'{N} gave the honour of the first trade on the Great Exchange to the region’s smallest nation, which nearly cried'}]}];
for(const is of GWS_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
/* the Office's crimson edict ("The Office", further up), numbered after these */
for(const is of OFC_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.ofc=1;}
/* due: an edict of a wonder of the region whose phase is finished, which this nation has neither on its desk nor seen;
   it lands dated when that phase finished, outside the edict clock (only if the desk has room for it to stay) */
function gwsDue(n){
  if(!n||n.npc||OBS||!Array.isArray(n.inbox)||!(n.founded>0)||!gwsActive())return [];
  let P;try{P=gwsPlan();}catch(e){return [];}if(!P.order.length)return [];
  const seen=issLast(n),on=new Set(n.inbox.map(x=>x.id)),out=[];
  for(const id of P.order){const T=P.T[id];if(!T||T.done<5)continue;
    for(const is of GWS_ISSUES)if(is.gws===id&&T.done>=is.at&&!on.has(is.id)&&!seen.has(is.id))out.push({id:is.id,at:Math.max(n.founded,T.ft[is.at-1]||Date.now())});}
  return out;
}
/* (the desk hook that lands them, gwsDue, sits before the inbox memo SI_KEEP, which wraps every other wrapper) */
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.gws&&GWS_DEF[is.gws]?`<span class="edict-gws edict-${is.gws}">${esc(gwsShort(is.gws))}</span>`:'');})(edictTopicBadge);
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!gwsMine(n)||!Array.isArray(n.answered))return [];
  const nm=nationLink(x.id,n.name,x.me),out=[];
  for(const a of n.answered){const is=ISSUE_BY_ID[a.id];if(!is||!is.gws||!(a.o>=0)||!(a.t<=now))continue;const o=is.o[a.o];if(o&&o.h)out.push({t:a.t,txt:`On the ${esc(gwsShort(is.gws))}’s “${esc(is.t)}”, ${nm} ${esc(o.h)}.`});}
  return out;});

/* ── drawing: each wonder phase by phase in a 240 × 320 box, as the hall is drawn (halSVG): every phase a list of layers
   [z, path, paint] drawn back to front by z; finished phases solid, the phase being built filling from the bottom, later
   ones faint outlines; a crane while it is built, and dusk with the lamps lit once it is open. The same layers, as white
   lines on blue, are the designs' blueprints on the vote ── */
const gwsR=halR,gwsA=halArch,gwsD=halDot,gwsF=halFig;
const gwsJ=a=>a.join('');
/* the architects' easel on the left, with the winning design on it, and the architect */
const gwsEasel=draw=>({x:[6,40],y:[258,292],g:gwsR(9,262,31,279),L:[[1,'M11,292L15,279M29,292L25,279M20,279V292M20,259V262','-#6b5a44:1.1'],[1,gwsR(9,262,31,279),'paper'],[1.1,draw,'-#3d5a80:.7'],[1.1,gwsF(36,292,13,1),'#4d5866']]});
const GWS_ART={};
/* the Grand Arena: three arcades of nine bays (centres AX, piers AP), an attic, the far stands seen over it, masts and an awning */
GWS_ART.arena=(()=>{
  const P=[],AX=[40,60,80,100,120,140,160,180,200],AP=[30,50,70,90,110,130,150,170,190,210];
  const rows=(y0,y1,c0,c1,n)=>{let s='';for(let k=1;k<n;k++){const f=k/n,y=y0+(y1-y0)*f,c=c0+(c1-c0)*f;s+=`M30,${y.toFixed(1)}Q120,${c.toFixed(1)} 210,${y.toFixed(1)}`;}return s;};
  const tier=(top,bot,aw,spring,z)=>[[z,gwsR(30,top,210,bot),'wall'],[z+0.05,gwsJ(AX.map(x=>gwsA(x,aw,spring,bot))),'arch'],[z+0.1,gwsJ(AP.map(x=>gwsR(x-1.5,top+1,x+1.5,bot))),'col'],[z+0.12,gwsJ(AP.map(x=>gwsR(x-2.3,spring-2,x+2.3,spring))),'stL']];
  /* 1 the competition: an oval on the easel */
  P.push(gwsEasel('M12,271a8,4 0 1 0 16,0a8,4 0 1 0 -16,0M14.5,271a5.5,2.2 0 1 0 11,0a5.5,2.2 0 1 0 -11,0M12,271V275M28,271V275M12,275a8,3 0 0 0 16,0'));
  /* 2 staking the oval: string and pegs on the square */
  {let pegs='';for(const x of [28,48,72,96,120,144,168,192,212]){const dy=7*Math.sqrt(Math.max(0,1-((x-120)/96)**2));pegs+=gwsR(x-.6,298-dy-2.6,x+.6,298-dy)+gwsR(x-.6,298+dy-2.6,x+.6,298+dy);}
    P.push({x:[22,218],y:[288,306],g:'',L:[[0.25,'M24,298a96,7 0 1 0 192,0a96,7 0 1 0 -192,0','-#a07a44:.6'],[0.26,pegs,'#6b5a44']]});}
  /* 3 the drains: a trench and a pipe across the square */
  P.push({x:[26,214],y:[304,314],g:'',L:[[0.21,gwsR(28,306,212,312),'#8d7a5c'],[0.22,'M30,309H210','-#5b5f66:2.2'],[0.23,gwsD(30,309,2.6)+gwsD(210,309,2.6),'iron']]});
  /* 4 the stone yard: numbered blocks and a derrick */
  P.push({x:[196,238],y:[260,292],g:gwsR(198,274,236,292),L:[[1,gwsR(198,282,212,292)+gwsR(212,282,226,292)+gwsR(205,274,219,282)+gwsR(226,286,236,292),'marble'],[1.05,'M228,292V262M228,262L214,270M228,262L238,266M214,270V276','-#6b5a44:1'],[1.06,gwsR(211,276,217,279),'marble']]});
  /* 5 the foundations: the plinth ring */
  P.push({x:[22,218],y:[284,292],g:gwsR(22,284,218,292),L:[[2,gwsR(22,284,218,292),'st'],[2.01,'M22,288H218','-#a99d84:.5']]});
  /* 6 the piers: the ground floor's wall */
  P.push({x:[30,210],y:[246,284],g:gwsR(30,246,210,284),L:[[2.1,gwsR(30,246,210,284),'wall'],[2.11,gwsJ(AP.map(x=>gwsR(x-3,246,x+3,284))),'shade']]});
  /* 7 the first arcade */
  {const t=tier(246,284,12,258,2.2);P.push({x:[30,210],y:[246,284],g:gwsJ(AX.map(x=>gwsA(x,12,258,284))),L:t.slice(1)});}
  /* 8 the vaulted corridors: the entablature, keystones and the vaults seen through the arches */
  P.push({x:[28,212],y:[242,284],g:gwsR(28,242,212,246),L:[[2.35,gwsR(28,242,212,246),'st'],[2.36,gwsJ(AX.map(x=>gwsR(x-1.5,250.5,x+1.5,253.5))),'stL'],[2.24,gwsJ(AX.map(x=>`M${x-6},267Q${x},262 ${x+6},267`)),'-#7a6a55:.5']]});
  /* 9 the gates: the great gate under a pediment, and the numbers over the others */
  P.push({x:[104,136],y:[236,284],g:'M105,246L120,236L135,246Z',L:[[2.5,gwsA(120,16,264,284),'arch'],[2.51,'M105,246L120,236L135,246Z','st'],[2.52,'M109,244.5L120,238L131,244.5','-#a69d89:.6'],
    ...AX.filter(x=>x!==120).map((x,i)=>[2.53,{x,y:249.6,fs:3.1,ls:0,c:'#5b4a38',t:['I','II','III','IV','V','VI','VII','VIII'][i]},'t'])]});
  /* 10 the lower stands: the far side of the bowl, seen over what is built */
  P.push({x:[30,210],y:[176,246],g:'M30,246V196Q120,176 210,196V246Z',L:[[1,'M30,246V196Q120,176 210,196V246Z','seat'],[1.01,rows(246,196,226,176,8),'-#8f8370:.45'],[1.02,'M70,246V190M120,246V186M170,246V190','-#a59a85:.4']]});
  /* 11 the second arcade */
  {const t=tier(208,242,11,220,2.6);P.push({x:[28,212],y:[204,242],g:gwsR(28,204,212,242),L:[...t,[2.75,gwsR(28,204,212,208),'st']]});}
  /* 12 the statues: an athlete in every arch of the second arcade but the middle one */
  P.push({x:[34,206],y:[228,242],g:'',L:[[2.8,gwsJ(AX.filter(x=>x!==120).map(x=>gwsR(x-3,240,x+3,242))),'stL'],[2.81,gwsJ(AX.filter(x=>x!==120).map((x,i)=>gwsF(x,240,12,i%2))),'marble']]});
  /* 13 the upper stands, up to the rim */
  P.push({x:[30,210],y:[122,196],g:'M30,196V146Q120,122 210,146V196Q120,176 30,196Z',L:[[1,'M30,196V146Q120,122 210,146V196Q120,176 30,196Z','seatU'],[1.01,rows(196,146,176,122,9),'-#8f8370:.45'],[1.03,'M30,146Q120,122 210,146','-#9c907a:1.6']]});
  /* 14 the third arcade */
  {const t=tier(172,204,10,183,2.9);P.push({x:[28,212],y:[168,204],g:gwsR(28,168,212,204),L:[...t,[3.05,gwsR(28,168,212,172),'st']]});}
  /* 15 the attic, with the motto */
  P.push({x:[27,213],y:[143,168],g:gwsR(27,143,213,168),L:[[3.2,gwsR(30,146,210,168),'st'],[3.21,gwsJ(AP.map(x=>gwsR(x-1.2,146,x+1.2,168))),'stD'],[3.22,gwsJ(AX.map(x=>gwsR(x-2.5,149.5,x+2.5,154.5))),'arch'],[3.23,gwsR(27,143,213,146),'stL'],
    [3.24,{x:120,y:164,fs:5,ls:1.5,c:'#7a6a55',t:'LVDI · GLORIA · REGIONIS'},'t']]});
  /* 16 the masts */
  P.push({x:[30,210],y:[112,143],g:'',L:[[3.3,gwsJ(AP.map(x=>`M${x},143V114`)),'-#6b5a44:1.2'],[3.31,gwsJ(AP.map(x=>gwsD(x,113.4,1))),'dark']]});
  /* 17 the awning: striped canvas swags from mast to mast */
  {let a='',b='';for(let i=0;i<9;i++){const x0=AP[i],x1=AP[i+1],m=(x0+x1)/2,s=`M${x0},115L${x1},115Q${m},129 ${x0},115Z`;if(i%2)b+=s;else a+=s;}
    P.push({x:[30,210],y:[114,129],g:'',L:[[3.25,a,'cloth'],[3.25,b,'sail'],[3.26,'M30,115H210','-#6b5a44:.5']]});}
  /* 18 the field: sand seen through the arches of the ground floor */
  P.push({x:[34,206],y:[276,284],g:'',L:[[2.21,gwsJ(AX.map(x=>gwsR(x-6,277,x+6,284))),'sand'],[2.515,gwsR(112.5,277,127.5,284),'sand']]});
  /* 19 the running track, in front */
  P.push({x:[0,240],y:[294,302],g:gwsR(0,294,240,302),L:[[0.3,gwsR(0,294,240,302),'track'],[0.31,'M0,296.7H240M0,299.3H240','-#f3e9dc:.45']]});
  /* 20 the box of honour over the great gate */
  P.push({x:[106,134],y:[211,242],g:gwsR(106,211,134,242),L:[[2.85,gwsR(108,237,132,242),'st'],[2.86,'M109,237V233M113,237V233M117,237V233M123,237V233M127,237V233M131,237V233M108,233H132','-#8a8070:.6'],[2.87,'M106,218L120,211L134,218Z','cloth'],[2.88,'M108,218H132V223Q120,227 108,223Z','cloth'],[2.89,'M108,223Q120,227 132,223','-#c9a24a:.8']]});
  /* 21 the flame bowl on the rim */
  P.push({x:[110,130],y:[122,143],g:'M110,125Q120,134 130,125Z',L:[[3.4,'M114,143L117,129M126,143L123,129M120,143V130','-#6b4a2a:1'],[3.41,'M110,125Q120,135 130,125Z','bz'],[3.42,'M110,125H130','-#c9a24a:.8']]});
  /* 22 the banners from the attic */
  P.push({x:[47,193],y:[168,194],g:'',L:[[3.06,gwsJ([50,150].map(x=>`M${x-3},168H${x+3}V194L${x},190.5L${x-3},194Z`))+gwsJ([90,190].map(x=>`M${x-3},168H${x+3}V194L${x},190.5L${x-3},194Z`)),'cloth'],[3.07,gwsJ([50,90,150,190].map(x=>gwsR(x-3,172,x+3,174))),'gold']]});
  /* 23 the ticket halls at the corners */
  P.push({x:[0,240],y:[264,292],g:gwsR(2,272,22,292)+gwsR(218,272,238,292),L:[[3.5,gwsR(2,272,22,292)+gwsR(218,272,238,292),'stL'],[3.51,'M0,272L12,264L24,272ZM216,272L228,264L240,272Z','roof'],[3.52,gwsR(6,277,18,284)+gwsR(222,277,234,284),'glass'],[3.53,gwsR(9.5,286,14.5,292)+gwsR(225.5,286,230.5,292),'wood']]});
  /* 24 lamps along the track and plane trees behind the ticket halls */
  P.push({x:[2,238],y:[250,293],g:'',L:[[0.9,gwsD(12,257,8)+gwsD(228,257,8),'tree'],[0.91,'M12,265V272M228,265V272','-#5c4630:1.4'],[3.6,'M66,293V276M174,293V276','-#2f2b27:1.2'],[3.61,gwsR(63.5,271,68.5,276)+gwsR(171.5,271,176.5,276),'lamp'],[3.62,'M63,271L66,268.5L69,271ZM171,271L174,268.5L177,271Z','dark']]});
  /* 25 the opening games: the flame lit, bunting and pennants on the masts, runners on the track */
  {let fl='',fg='';for(let i=0;i<9;i++){const x0=AP[i]+1,x1=AP[i+1]-1;for(let k=0;k<3;k++){const a=x0+(x1-x0)*k/3,b=x0+(x1-x0)*(k+0.8)/3,ya=131+2*Math.sin(Math.PI*k/3),yb=131+2*Math.sin(Math.PI*(k+0.8)/3);const t=`M${a.toFixed(1)},${ya.toFixed(1)}L${b.toFixed(1)},${yb.toFixed(1)}L${((a+b)/2).toFixed(1)},${((ya+yb)/2+3.5).toFixed(1)}Z`;if((i+k)%2)fg+=t;else fl+=t;}}
    P.push({x:[20,220],y:[100,302],g:'',L:[[3.27,'M30,131H210','-#6b5a44:.4'],[3.28,fl,'cloth'],[3.28,fg,'gold'],[3.32,gwsJ(AP.filter((x,i)=>i%3===0).map(x=>`M${x},113L${x+7},115L${x},117Z`)),'cloth'],
      [3.43,'M114,125Q116,114 120,107Q124,115 126,125Z','#f0a24c'],[3.44,'M117,125Q118.5,117 120,113Q121.5,118 123,125Z','#ffd98a'],[3.7,gwsF(84,301,9,0)+gwsF(98,301,9,0),'#8a3b2e'],[3.71,gwsF(70,301,9,0),'#3d5a80']]});}
  return P;
})();
/* the Regional Mint: a rusticated block with a gate, an upper floor and a clock tower, the furnace house and its chimney on
   the left, the press hall on the right, a strongroom drawn in section under the square and railings in front */
GWS_ART.mint=(()=>{
  const P=[],WX=[66,82,98,142,158,174];
  P.push(gwsEasel('M12,276V268H28V276ZM12,268L20,264L28,268M20,264V260M18.5,276V272A1.5,1.5 0 0 1 21.5,272V276M14,271H16M24,271H26'));
  /* 2 the walled yard: a wall along the front, with a gap for the gate */
  P.push({x:[0,240],y:[291,299],g:gwsR(0,293,104,299)+gwsR(136,293,240,299),L:[[3.9,gwsR(0,293,104,299)+gwsR(136,293,240,299),'brick'],[3.91,gwsR(0,291.5,104,293)+gwsR(136,291.5,240,293),'stL']]});
  /* 3 the weighbridge: a site hut and the weighing plate */
  P.push({x:[168,230],y:[264,296],g:gwsR(198,274,226,292),L:[[1,gwsR(198,274,226,292),'wood'],[1.01,'M195,274L212,266L229,274Z','roof'],[1.02,gwsR(208,281,216,292),'#5c4630'],[1.03,gwsR(170,289.5,197,292),'iron']]});
  /* 4 the foundations */
  P.push({x:[50,190],y:[287,293],g:gwsR(50,288,190,293),L:[[2,gwsR(50,288,190,293),'st'],[2.01,'M50,290.5H190','-#a99d84:.5']]});
  /* 5 the strongroom, drawn in section under the square: vaults, bars of gold and the round door */
  {let bars='';for(const x of [76,82,88,100,106,112,124,130])bars+=gwsR(x,314.5,x+4.5,316.5);
    P.push({x:[66,174],y:[303,319],g:gwsR(66,303,174,319),L:[[0.3,gwsR(66,303,174,319),'vault'],[0.31,gwsA(85,14,310,317)+gwsA(109,14,310,317),'#57504a'],[0.32,bars,'gold'],[0.33,gwsD(152,311,6.5),'iron'],[0.34,gwsD(152,311,4),'bz'],
      [0.35,'M148,311H156M152,307V315M149.2,308.2L154.8,313.8M154.8,308.2L149.2,313.8','-#2f2b27:.6'],[0.36,'M66,303H174','-#2f2b27:.8']]});}
  /* 6 the ground floor, rusticated */
  {let j='';for(let k=0;k<6;k++){const y0=252+k*6,off=k%2?6:0;for(let x=54+off;x<186;x+=12)j+=`M${x},${y0}V${y0+6}`;}
    P.push({x:[54,186],y:[252,288],g:gwsR(54,252,186,288),L:[[2.1,gwsR(54,252,186,288),'st'],[2.11,'M54,258H186M54,264H186M54,270H186M54,276H186M54,282H186','-#a99d84:.7'],[2.12,j,'-#b5aa94:.45']]});}
  /* 7 the great gate: an arch with its grille */
  P.push({x:[108,132],y:[251,288],g:gwsA(120,22,266,288),L:[[2.2,gwsA(120,22,266,288),'arch'],[2.21,'M113,288V261M117,288V257M120,288V255M123,288V257M127,288V261M109.5,270H130.5M109.5,279H130.5','-#2f2b27:.8'],[2.22,gwsR(118,251,122,256),'stL']]});
  /* 8 the guardhouses: striped sentry boxes */
  P.push({x:[95,145],y:[263,288],g:gwsR(96,268,104,288)+gwsR(136,268,144,288),L:[[2.3,gwsR(96,268,104,288)+gwsR(136,268,144,288),'#efe8da'],[2.31,gwsR(96,271,104,274)+gwsR(96,278,104,281)+gwsR(136,271,144,274)+gwsR(136,278,144,281),'cloth'],
    [2.32,'M95,268L100,263L105,268ZM135,268L140,263L145,268Z','roof'],[2.33,gwsR(98.5,282,101.5,288)+gwsR(138.5,282,141.5,288),'arch']]});
  /* 9 the upper floor and its tall windows */
  P.push({x:[54,186],y:[216,252],g:gwsR(54,216,186,252),L:[[2.4,gwsR(54,216,186,252),'wall'],[2.41,gwsJ(WX.map(x=>gwsA(x,9,229,248))),'glass'],[2.42,gwsJ(WX.map(x=>gwsR(x-6,248,x+6,250))),'stL'],[2.43,gwsJ(WX.map(x=>`M${x},224.5V248M${x-4.5},236H${x+4.5}`)),'-#8a8070:.4']]});
  /* 10 the cornice */
  P.push({x:[50,190],y:[210,216],g:gwsR(50,210,190,216),L:[[2.6,gwsR(50,210,190,216),'stL'],[2.61,gwsJ(Array.from({length:35},(_,i)=>`M${52+i*4},214V215.6`)),'-#a69d89:.6']]});
  /* 11 the roof, slate */
  P.push({x:[54,186],y:[190,210],g:'M54,210L68,190H172L186,210Z',L:[[2.5,'M54,210L68,190H172L186,210Z','slate'],[2.51,'M57.5,205H182.5M61,200H179M64.5,195H175.5','-#4d5560:.5']]});
  /* 12 the furnace house, brick, its door glowing */
  P.push({x:[3,53],y:[226,288],g:gwsR(6,240,50,288)+'M3,240L28,226L53,240Z',L:[[1.5,gwsR(6,240,50,288),'brick'],[1.51,'M3,240L28,226L53,240Z','roof'],[1.52,'M6,252H50M6,264H50M6,276H50','-#8a4a32:.45'],[1.53,gwsA(28,12,272,288),'forge'],[1.54,gwsR(12,246,18,254)+gwsR(38,246,44,254),'glass']]});
  /* 13 the chimney */
  P.push({x:[17,29],y:[112,230],g:gwsR(18,112,28,230),L:[[1.4,gwsR(18,112,28,230),'brick'],[1.41,gwsR(16.5,110,29.5,114)+gwsR(17,150,29,153),'stD'],[1.42,'M18,130H28M18,170H28M18,200H28','-#8a4a32:.4']]});
  /* 14 the rolling mill: its long roof and vents behind the main roof */
  P.push({x:[58,116],y:[179,196],g:'M58,196L66,184H108L116,196Z',L:[[2.45,'M58,196L66,184H108L116,196Z','roof'],[2.46,gwsR(74,179,78,184)+gwsR(92,179,96,184),'iron']]});
  /* 15 the press hall, brick and glass, with its north lights */
  {let gl='';for(const x of [198,206,214,222,230])gl+=gwsR(x-1.2,232.5,x,244);
    P.push({x:[190,236],y:[232,288],g:gwsR(190,232,236,288),L:[[1.5,gwsR(190,244,236,288),'brick'],[1.51,'M190,244L198,232V244L206,232V244L214,232V244L222,232V244L230,232V244L236,236V244Z','roof'],[1.52,gl,'glass'],[1.53,'M190,256H236M190,270H236','-#8a4a32:.45']]});}
  /* 16 the steam engine: the flywheel through the great window, and the exhaust on the roof */
  P.push({x:[212,234],y:[220,286],g:gwsA(222,16,264,286),L:[[1.6,gwsA(222,16,264,286),'glass'],[1.61,gwsD(222,270,7.5),'-#2f2b27:1.3'],[1.62,'M214.5,270H229.5M222,262.5V277.5M216.7,264.7L227.3,275.3M227.3,264.7L216.7,275.3','-#2f2b27:.7'],[1.55,'M232,236V221','-#4a4f57:1.8']]});
  /* 17 the coining presses, seen through two windows */
  P.push({x:[193,211],y:[256,268],g:gwsR(193,256,201,268)+gwsR(203,256,211,268),L:[[1.63,gwsR(193,256,201,268)+gwsR(203,256,211,268),'glass'],[1.64,'M195,266H199M197,266V259M194.5,259H199.5M205,266H209M207,266V259M204.5,259H209.5','-#2f2b27:1']]});
  /* 18 the die cutters' studio: dormers in the roof */
  P.push({x:[74,166],y:[193,206],g:'M74,206V198L80,193L86,198V206ZM154,206V198L160,193L166,198V206Z',L:[[2.55,'M74,206V198L80,193L86,198V206ZM154,206V198L160,193L166,198V206Z','stL'],[2.56,gwsR(77.5,199,82.5,205)+gwsR(157.5,199,162.5,205),'glass']]});
  /* 19 the clock tower over the gate */
  P.push({x:[110,130],y:[160,210],g:gwsR(110,160,130,210),L:[[2.7,gwsR(110,160,130,210),'st'],[2.71,gwsA(120,8,194,206),'arch'],[2.72,gwsR(110,160,112,210)+gwsR(128,160,130,210),'stD']]});
  /* 20 the clock, under a copper cupola */
  P.push({x:[108,132],y:[134,180],g:'M108,160Q120,140 132,160Z',L:[[2.74,'M108,160Q120,140 132,160Z','cu'],[2.75,gwsR(107,158,133,161),'stL'],[2.76,gwsD(120,174,6.5),'paper'],[2.77,'M120,174V169M120,174L123.5,176','-#2f2b27:.8'],[2.78,gwsD(120,174,6.5),'-#8a8070:.6'],[2.73,gwsR(117.5,143,122.5,150),'stL'],[2.79,'M120,143V136','-#2f2b27:.7'],[2.8,gwsD(120,135,1.3),'gold']]});
  /* 21 the medallion: the region's coin over the gate */
  P.push({x:[110,130],y:[226,246],g:gwsD(120,236,10),L:[[2.9,gwsD(120,236,10),'gold'],[2.91,gwsD(120,236,7.6),'-#8a6a20:.7'],[2.92,'M120,230.5L121.6,234.6L126,234.8L122.6,237.5L123.8,241.7L120,239.3L116.2,241.7L117.4,237.5L114,234.8L118.4,234.6Z','#e8c96a']]});
  /* 22 the balustrade, with Justice and Prudence */
  P.push({x:[44,196],y:[180,210],g:gwsR(50,203,190,210),L:[[2.65,gwsR(50,203,190,210),'stL'],[2.66,gwsJ(Array.from({length:34},(_,i)=>`M${54+i*4},204.2V209`)),'-#a69d89:.7'],[2.67,gwsR(50,196,58,210)+gwsR(182,196,190,210),'st'],
    [2.68,gwsF(54,196,14,0)+gwsF(186,196,14,1),'marble'],[2.69,'M47,185H53M48,185L47,188H49ZM52,185L51,188H53ZM190.5,190H194V184H190.5Z','-#c9a24a:.8']]});
  /* 23 the railings on the wall, with the gate posts */
  {let r='';for(let x=2;x<104;x+=4)r+=`M${x},293V282`;for(let x=138;x<240;x+=4)r+=`M${x},293V282`;
    P.push({x:[0,240],y:[276,299],g:'',L:[[4,r+'M0,284H104M136,284H240','-#2f2b27:.75'],[4.01,gwsR(101,276,106,299)+gwsR(134,276,139,299),'st'],[4.02,gwsD(103.5,275,2)+gwsD(136.5,275,2),'gold']]});}
  /* 24 lamps at the gate and hedges along the wall */
  P.push({x:[4,236],y:[262,306],g:'',L:[[4.1,'M90,299V268M150,299V268','-#2f2b27:1.2'],[4.11,gwsR(87.5,263,92.5,268)+gwsR(147.5,263,152.5,268),'lamp'],[4.12,'M87,263L90,260.5L93,263ZM147,263L150,260.5L153,263Z','dark'],
    [4.2,'M2,306V302Q2,299.5 5,299.5H95Q98,299.5 98,302V306ZM142,306V302Q142,299.5 145,299.5H235Q238,299.5 238,302V306Z','hedge']]});
  /* 25 the first strike: bunting on the cornice, a flag on the cupola, smoke from the chimney and the first coin held up at the gate */
  {let fl='',fg='';for(let i=0;i<14;i++){const a=54+i*9.4,b=a+7.5,t=`M${a.toFixed(1)},216L${b.toFixed(1)},216L${(a+3.75).toFixed(1)},221Z`;if(i%2)fg+=t;else fl+=t;}
    P.push({x:[20,190],y:[86,306],g:'',L:[[2.95,fl,'cloth'],[2.95,fg,'gold'],[2.81,'M120,135V127','-#2f2b27:.6'],[2.82,'M120,127L128,129.5L120,132Z','cloth'],[1.39,gwsD(24,104,5)+gwsD(31,95,6)+gwsD(40,86,7),'smoke'],
      [4.3,gwsF(118,306,12,0),'#3a3550'],[4.31,gwsD(124,292.5,3.2),'gold']]});}
  return P;
})();
/* the Great Exchange: an arcade of seven bays with galleries over it, the great arch in the middle with the price board and
   the doors, corner pavilions under copper domes, a glass vault on iron ribs behind the parapet, and the clock tower */
GWS_ART.exch=(()=>{
  const P=[],EX=[48,72,96,144,168,192],PI=[36,60,84,108,132,156,180,204];
  P.push(gwsEasel('M12,276H28M13,276V270M27,276V270M13,270A7,5 0 0 1 27,270M20,265V270M15.5,266.5L20,270M24.5,266.5L20,270'));
  /* 2 clearing the old market: the square paved */
  {const per=(xb,y)=>(120+(xb-120)*(y-262)/58).toFixed(1);
    P.push({x:[0,240],y:[292,320],g:'',L:[[0.2,[-160,-60,20,70,120,170,220,300,400].map(x=>`M${per(x,292)},292L${x},320`).join('')+'M0,296.5H240M0,302H240M0,309H240M0,317.5H240','-#a99d84:.6']]});}
  /* 3 the cellars, in section under the square: barrels and strongboxes */
  P.push({x:[60,180],y:[303,319],g:gwsR(60,303,180,319),L:[[0.3,gwsR(60,303,180,319),'vault'],[0.31,gwsD(74,313,4.5)+gwsD(86,313,4.5)+gwsD(98,313,4.5)+gwsD(80,305.8,3),'wood'],[0.32,'M74,308.5V317.5M86,308.5V317.5M98,308.5V317.5','-#5c4630:.5'],
    [0.33,gwsR(128,309,142,318)+gwsR(146,309,160,318)+gwsR(137,302.5,151,309),'iron'],[0.34,gwsR(133.5,312,136.5,314)+gwsR(151.5,312,154.5,314)+gwsR(142.5,304.8,145.5,306.8),'gold'],[0.36,'M60,303H180','-#2f2b27:.8']]});
  /* 4 the foundations */
  P.push({x:[32,208],y:[288,293],g:gwsR(32,289,208,293),L:[[2,gwsR(32,289,208,293),'st'],[2.01,'M32,291H208','-#a99d84:.5']]});
  /* 5 the arcade along the square */
  P.push({x:[36,204],y:[254,289],g:gwsR(36,254,204,289),L:[[2.05,gwsR(36,254,204,289),'st'],[2.1,gwsJ(EX.map(x=>gwsA(x,14,267,289))),'arch'],[2.15,gwsJ(PI.map(x=>gwsR(x-1.6,256,x+1.6,289))),'col'],[2.16,gwsJ(PI.map(x=>gwsR(x-2.5,265,x+2.5,267))),'stL']]});
  /* 6 the trading floor, busy through the arches */
  P.push({x:[40,200],y:[278,289],g:'',L:[[2.11,gwsJ(EX.map(x=>gwsR(x-7,283,x+7,289))),'floorW'],[2.12,gwsJ(EX.map((x,i)=>gwsF(x-2.5,289,7,i%2)+gwsF(x+3,289,6.4,(i+1)%2))),'dark']]});
  /* 7 the corner pavilions */
  P.push({x:[12,228],y:[196,293],g:gwsR(12,196,38,293)+gwsR(202,196,228,293),L:[[2.3,gwsR(12,196,38,293)+gwsR(202,196,228,293),'st'],[2.31,gwsA(25,10,214,234)+gwsA(215,10,214,234)+gwsA(25,12,262,288)+gwsA(215,12,262,288),'glass'],
    [2.32,gwsR(12,196,14.5,293)+gwsR(35.5,196,38,293)+gwsR(202,196,204.5,293)+gwsR(225.5,196,228,293),'stD'],[2.33,gwsR(12,244,38,247)+gwsR(202,244,228,247),'stL']]});
  /* 8 the upper galleries: paired windows over the arcade */
  P.push({x:[36,204],y:[222,254],g:gwsR(36,222,204,254),L:[[2.2,gwsR(36,222,204,254),'wall'],[2.21,gwsJ(EX.map(x=>gwsA(x-4.5,6,233,249)+gwsA(x+4.5,6,233,249))),'glass'],[2.22,gwsR(36,251.5,204,254),'stL']]});
  /* 9 the great arch over the doors, two storeys high */
  P.push({x:[107,133],y:[223,289],g:gwsA(120,26,236,289),L:[[2.4,gwsA(120,26,236,289),'glass'],[2.41,'M113.5,236V289M120,223V289M126.5,236V289M107,250H133M107,236H133M120,236L110.8,226.8M120,236L129.2,226.8','-#6b6f75:.55'],[2.42,gwsA(120,26,236,289),'-#8a8070:1.4']]});
  /* 10 the iron ribs of the vault behind the parapet */
  {let rb='';for(let a=15;a<180;a+=15){const t=a*Math.PI/180;rb+=`M120,206L${(120-70*Math.cos(t)).toFixed(1)},${(206-44*Math.sin(t)).toFixed(1)}`;}
    P.push({x:[50,190],y:[162,206],g:'M50,206A70,44 0 0 1 190,206Z',L:[[1.5,rb+'M50,206A70,44 0 0 1 190,206M72,206A48,30 0 0 1 168,206','-#4a4f57:1']]});}
  /* 11 the glass on the ribs */
  P.push({x:[50,190],y:[162,206],g:'',L:[[1.45,'M50,206A70,44 0 0 1 190,206Z','glassR'],[1.47,'M61,206A59,37 0 0 1 179,206M83,206A37,23 0 0 1 157,206','-#9fb6c2:.45']]});
  /* 12 the pavilion domes */
  P.push({x:[10,230],y:[176,197],g:'M10,196Q25,174 40,196ZM200,196Q215,174 230,196Z',L:[[2.35,'M10,196Q25,174 40,196ZM200,196Q215,174 230,196Z','cu'],[2.36,gwsR(10,194,40,197)+gwsR(200,194,230,197),'stL'],[2.37,'M25,185V178M215,185V178','-#2f2b27:.7'],[2.38,gwsD(25,177,1.4)+gwsD(215,177,1.4),'gold']]});
  /* 13 the cornice and the parapet, with the motto */
  P.push({x:[34,206],y:[206,222],g:gwsR(34,206,206,222),L:[[2.5,gwsR(34,216,206,222),'stL'],[2.6,gwsR(36,206,204,216),'st'],[2.61,{x:120,y:213.4,fs:5,ls:1.4,c:'#7a6a55',t:'FIDES · MERCATVRA'},'t']]});
  /* 14 the clock tower, rising from the vault */
  P.push({x:[110,130],y:[100,206],g:gwsR(112,120,128,206)+'M110,120L120,100L130,120Z',L:[[1.8,gwsR(112,120,128,206),'st'],[1.81,gwsR(110,118,130,121),'stL'],[1.82,'M110,118L120,100L130,118Z','slate'],[1.83,gwsR(112,120,114,206)+gwsR(126,120,128,206),'stD']]});
  /* 15 the clock */
  P.push({x:[112,128],y:[164,180],g:gwsD(120,172,6.5),L:[[1.85,gwsD(120,172,6.5),'paper'],[1.86,gwsD(120,172,6.5),'-#8a8070:.6'],[1.87,'M120,172V167.5M120,172L123,174','-#2f2b27:.8']]});
  /* 16 the bell in the belfry */
  P.push({x:[114,126],y:[131,150],g:gwsA(120,9,137,151),L:[[1.88,gwsA(120,9,137,151),'arch'],[1.9,'M116.5,148Q116.5,140 120,139.5Q123.5,140 123.5,148L125,149.5H115Z','bz']]});
  /* 17 the price board over the doors */
  P.push({x:[108,132],y:[253,266],g:gwsR(108,253,132,266),L:[[2.45,gwsR(108,253,132,266),'board'],[2.46,gwsR(108,253,132,266),'-#8a6a20:.8'],[2.47,{x:120,y:258.3,fs:3.1,ls:.2,c:'#f3efe6',t:'FOOD 8·2 ▲'},'t'],[2.47,{x:120,y:263.6,fs:3.1,ls:.2,c:'#f3efe6',t:'IRON 31 ▼'},'t']]});
  /* 18 the flagpoles on the parapet */
  {const fc=['#8a3b2e','#3d5a80','#2f6b4f','#c9a24a','#6e3f8f','#a0673a'];
    P.push({x:[44,196],y:[190,206],g:'',L:[[2.65,gwsJ(EX.map(x=>`M${x},206V191`)),'-#2f2b27:.7'],...EX.map((x,i)=>[2.66,`M${x},191.5L${x+7},193L${x+7},197L${x},195.5Z`,fc[i]])]});}
  /* 19 the weather vane: a gilded ship */
  P.push({x:[114,126],y:[82,100],g:'',L:[[1.95,'M120,100V89','-#2f2b27:.7'],[1.96,'M114.5,89.5H125.5L123.5,92.5H116.5Z','gold'],[1.97,'M120,89.5V83L124,88.5Z','gold']]});
  /* 20 the bronze doors */
  P.push({x:[110,130],y:[268,289],g:gwsR(110,268,130,289),L:[[2.48,gwsR(110,268,130,289),'bz'],[2.49,'M120,268V289M112.5,272H117.5V284H112.5ZM122.5,272H127.5V284H122.5Z','-#5f3f1f:.6'],[2.5,gwsD(118.6,279,.8)+gwsD(121.4,279,.8),'gold']]});
  /* 21 the steps */
  P.push({x:[24,216],y:[293,301],g:gwsR(28,293,212,297)+gwsR(24,297,216,301),L:[[3,gwsR(28,293,212,297)+gwsR(24,297,216,301),'stL'],[3.01,'M28,297H212M24,301H216','-#a99d84:.6']]});
  /* 22 the statues: Commerce and Plenty on their pedestals */
  P.push({x:[17,223],y:[270,301],g:'',L:[[3.1,gwsR(19,286,31,301)+gwsR(209,286,221,301),'st'],[3.11,gwsF(25,286,14,0)+gwsF(215,286,14,1),'marble'],[3.12,'M27.5,276.5H33L32,278.5H28.5ZM30.2,276.5V272.5L32.5,275.5ZM210,276V270M209,271L210,269L211,271M208,272.5L210,270.5L212,272.5','-#a69d89:.8']]});
  /* 23 the telegraph: a pole and wires from the pavilion dome */
  P.push({x:[200,240],y:[160,293],g:'',L:[[3.2,'M235,293V162','-#5c4630:1.2'],[3.21,'M231,166H239M231,171H239','-#5c4630:.9'],[3.22,'M215,184Q226,172 231,166M215,186Q227,176 231,171M239,166L240,165.8M239,171L240,170.8','-#2f2b27:.4']]});
  /* 24 lamps along the front and the newspaper kiosks */
  P.push({x:[0,240],y:[262,293],g:'',L:[[3.3,gwsR(1,277,11,293)+gwsR(229,277,239,293),'cloth'],[3.31,'M0,277Q6,268 12,277ZM228,277Q234,268 240,277Z','cu'],[3.32,gwsR(2.5,281,9.5,286)+gwsR(230.5,281,237.5,286),'paper'],[3.4,'M58,293V272M182,293V272','-#2f2b27:1.2'],[3.41,gwsR(55.5,267,60.5,272)+gwsR(179.5,267,184.5,272),'lamp'],[3.42,'M55,267L58,264.5L61,267ZM179,267L182,264.5L185,267Z','dark']]});
  /* 25 the opening bell: bunting along the cornice, banners on the pavilions and the bell ringing */
  {let fl='',fg='';for(let i=0;i<18;i++){const a=37+i*9.3,b=a+7.4,t=`M${a.toFixed(1)},222L${b.toFixed(1)},222L${(a+3.7).toFixed(1)},227Z`;if(i%2)fg+=t;else fl+=t;}
    P.push({x:[34,206],y:[134,230],g:'',L:[[2.7,fl,'cloth'],[2.7,fg,'gold'],[2.71,'M21,200H29V226L25,222L21,226ZM211,200H219V226L215,222L211,226Z','cloth'],[1.98,'M109,140q-3,3 0,6M105,138q-5,5 0,10M131,140q3,3 0,6M135,138q5,5 0,10','-#c9a24a:.8']]});}
  return P;
})();
const GWS_COL={arena:'#a5492f',mint:'#b8862b',exch:'#2e6f57'};
/* where the crowd stands at the opening: [x, y, scale, colour], in a fixed shuffle; the arena also fills its far stands */
const gwsSpots=id=>{const o=[],keep=x=>id==='arena'||x<58||x>182;
  for(const [y,s,x0,x1,dx] of [[306,.9,6,114,7.5],[312,1,4,116,8.5],[318.5,1.12,8,112,9.5]])for(let x=x0;x<=x1;x+=dx){const j=(y*3)%4;if(keep(x+j))o.push([+(x+j).toFixed(1),y,s]);if(keep(240-x-j))o.push([+(240-x-j).toFixed(1),y,s]);}
  if(id==='arena')for(let x=38;x<=202;x+=6.5){const t=(x-120)/90,y=146-12*(1-t*t)-3;o.push([+x.toFixed(1),+y.toFixed(1),.42]);o.push([+(x+3).toFixed(1),+(y+7).toFixed(1),.42]);}
  if(id==='exch')for(let x=34;x<=206;x+=8.5)if(x<104||x>136)o.push([+x.toFixed(1),300.5,.7]);
  return o.map((p,i)=>[...p,(i*5+Math.round(p[0]))%7,(i*7919)%97]).sort((a,b)=>a[4]-b[4]).map(p=>p.slice(0,4));};
const GWS_SPOTS={arena:gwsSpots('arena'),mint:gwsSpots('mint'),exch:gwsSpots('exch')};
function gwsSVG(id,done,frac,o){
  o=o||{};const sid='gw'+(++czSeq),open=done>=GWS_N,dusk=open,PARTS=GWS_ART[id];
  const F={st:`url(#${sid}a)`,stL:'#f4efe4',stD:'#c6bca7',wall:`url(#${sid}w)`,col:`url(#${sid}c)`,cu:`url(#${sid}u)`,glass:`url(#${sid}g)`,glassR:`url(#${sid}r)`,bz:`url(#${sid}b)`,brick:`url(#${sid}k)`,
    shade:'rgba(70,58,36,.14)',gold:'#c9a24a',roof:'#8e8b86',slate:'#5d6670',wood:'#9c7a52',paper:'#fbf7ec',marble:'#f3efe6',hedge:'#6c8b57',tree:'#5f804b',iron:'#4a4f57',dark:'#2f2b27',
    sand:'#e6cf9a',track:'#b4553a',seat:'#cdc3ad',seatU:'#d8cfbb',vault:'#3b3631',board:'#24302a',floorW:dusk?'#e9b866':'#c99a5a',smoke:'rgba(226,226,230,.85)',sail:'#f4efe2',
    cloth:GWS_COL[id],arch:dusk?'#f0c063':'#4e4438',forge:dusk?'#ffb35a':'#5a3b2a',lamp:dusk?'#ffd98a':'#e9e4d6'};
  const one=(l,cls)=>{const p=l[2];if(l[1]&&typeof l[1]==='object'){const T=l[1];return `<text x="${T.x}" y="${T.y}" text-anchor="middle" font-family="Georgia,serif" font-size="${T.fs}" letter-spacing="${T.ls}" fill="${T.c}" class="${cls}">${esc(T.t)}</text>`;}
    if(p[0]==='-'){const [c,w]=p.slice(1).split(':');return `<path d="${l[1]}" class="${cls}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;}
    return `<path d="${l[1]}" class="${cls}" fill="${F[p]||p}"${p==='shade'||p==='smoke'?'':' stroke="#7d7464" stroke-width=".45"'}/>`;};
  const all=[];PARTS.forEach((P,i)=>{P.L.forEach((l,j)=>all.push({l,i,k:j}));if(P.g)all.push({l:[P.L[0][0]-0.001,P.g,'ghost'],i,k:-1});});all.sort((a,b)=>a.l[0]-b.l[0]||a.i-b.i||a.k-b.k);
  let body='',clip='';
  if(done<GWS_N){const P=PARTS[done],cut=P.y[1]-(P.y[1]-P.y[0])*frac;clip=`<clipPath id="${sid}q"><rect x="0" y="${cut.toFixed(1)}" width="240" height="320"/></clipPath>`;}
  for(const {l,i} of all){
    if(l[2]==='ghost'){if(i>=done)body+=`<path d="${l[1]}" class="wd-ghost"/>`;}
    else if(i<done)body+=one(l,'wd-on');
    else if(i===done)body+=`<g clip-path="url(#${sid}q)">${one(l,'wd-on')}</g>`;}
  let site='';
  if(done>=4&&done<GWS_N-1){const P=PARTS[done],hx=Math.max(54,Math.min(196,(P.x[0]+P.x[1])/2)),hy=Math.max(66,P.y[0]-10);
    let lat='';for(let y=292;y>66;y-=10)lat+=`M224,${y}L232,${y-10}M232,${y}L224,${y-10}`;
    site+=`<g class="wd-crane"><path d="M224,292V56M232,292V56M224,56H232${lat}"/><path d="M228,48L50,56M228,48L238,56M228,40V48M228,40L60,56M228,40L238,56M50,56H238"/>`
      +`<rect x="232" y="56" width="6" height="7"/><path d="M${hx},56V${hy}"/><rect x="${hx-2.5}" y="${hy}" width="5" height="3"/><rect x="${hx-4}" y="${hy+3}" width="8" height="4" fill="#f3efe6" stroke="#c8902a" stroke-width=".7"/></g>`;
    if(P.x[1]-P.x[0]<200&&P.y[1]<=292&&P.y[1]-P.y[0]>=14){const x0=P.x[0]-3,x1=P.x[1]+3,y0=Math.max(60,P.y[0]-4);let s=`M${x0},292V${y0}M${x1},292V${y0}`;for(let y=P.y[1];y>=y0;y-=10)s+=`M${x0-2},${y}H${x1+2}`;
      site+=`<g class="wd-crane" opacity=".6"><path d="${s}"/></g>`;}}
  const SP=GWS_SPOTS[id];let crowd='';const ppl=open?SP.length:done===GWS_N-1?Math.round(SP.length*frac):0,PC=[GWS_COL[id],'#3d5a80','#8a3b2e','#4d5866','#7a6a3a','#2f5d50','#a0673a'];
  for(const [x,y,s,c] of SP.slice(0,ppl).sort((a,b)=>a[1]-b[1]||a[0]-b[0]))
    crowd+=`<g transform="translate(${x},${y}) scale(${s})"><path d="M-3,0C-3,-5 3,-5 3,0Z" fill="${PC[c]}"/><circle cx="0" cy="-6.3" r="1.9" fill="#3a332c"/></g>`;
  const sky=dusk?`<stop offset="0" stop-color="#27304a"/><stop offset=".55" stop-color="#5a4f6b"/><stop offset="1" stop-color="#e3a86d"/>`:`<stop offset="0" stop-color="#cfe0ea"/><stop offset="1" stop-color="#f1efe6"/>`;
  let stars='';if(dusk)for(let i=0;i<14;i++)stars+=`<circle cx="${(i*67)%232+4}" cy="${(i*41)%96+8}" r="${i%3?.6:.9}" fill="#fff" opacity=".8"/>`;
  const clouds=dusk?'':`<path d="M24,58a9,6 0 0 1 16,-5a11,8 0 0 1 20,2a7,5 0 0 1 3,10H26a5,4 0 0 1 -2,-7Z" fill="#fff" opacity=".75"/><path d="M170,34a7,5 0 0 1 12,-4a9,7 0 0 1 16,2a6,4 0 0 1 2,8H172a4,4 0 0 1 -2,-6Z" fill="#fff" opacity=".6"/>`;
  const city=`<path d="M0,292V252H9V246H17V252H24V240L29,235L34,240V252H44V247H54V292ZM186,292V249H195V243H203V249H214V238L219,232L224,238V249H233V245H240V292Z" fill="${dusk?'#3c3f55':'#bfc5b4'}"/>`
    +(dusk?`<path d="${[[5,256],[13,250],[30,244],[38,262],[49,258],[191,255],[199,247],[219,243],[229,252],[236,262]].map(([x,y])=>gwsR(x,y,x+2,y+2.4)).join('')}" fill="#ffd98a" opacity=".85"/>`:'');
  const glow=dusk?`<ellipse cx="120" cy="300" rx="110" ry="22" fill="url(#${sid}p)"/>`:'';
  const lab=o.label||`${gwsName(id)}: ${open?'open':`phase ${done+1} of ${GWS_N}, ${Math.floor(frac*100)}% built`}`;
  return `<svg class="wd-svg${o.cls?' '+o.cls:''}" viewBox="0 0 240 320" role="img" aria-label="${esc(lab)}"><defs>
    <linearGradient id="${sid}s" x1="0" y1="0" x2="0" y2="1">${sky}</linearGradient>
    <linearGradient id="${sid}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${dusk?'#efe2c8':'#f3eee3'}"/><stop offset="1" stop-color="${dusk?'#b9a98c':'#d0c7b3'}"/></linearGradient>
    <linearGradient id="${sid}w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${dusk?'#c9b79a':'#d6cdb9'}"/><stop offset="1" stop-color="${dusk?'#9f8f74':'#bdb39e'}"/></linearGradient>
    <linearGradient id="${sid}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bdb39f"/><stop offset=".32" stop-color="#fbf7ee"/><stop offset=".6" stop-color="#e4dccb"/><stop offset="1" stop-color="#a49b87"/></linearGradient>
    <linearGradient id="${sid}u" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9d2c2"/><stop offset=".55" stop-color="#6e9e8e"/><stop offset="1" stop-color="#47705f"/></linearGradient>
    <linearGradient id="${sid}g" x1="0" y1="0" x2="1" y2="1">${dusk?'<stop offset="0" stop-color="#fff0b8"/><stop offset="1" stop-color="#f0a24c"/>':'<stop offset="0" stop-color="#e8f1f4"/><stop offset=".5" stop-color="#b9cfd8"/><stop offset="1" stop-color="#8fa9b6"/>'}</linearGradient>
    <linearGradient id="${sid}r" x1="0" y1="0" x2="0" y2="1">${dusk?'<stop offset="0" stop-color="#fff2c4" stop-opacity=".95"/><stop offset="1" stop-color="#f0b45a" stop-opacity=".9"/>':'<stop offset="0" stop-color="#eef6f8" stop-opacity=".95"/><stop offset="1" stop-color="#a9c3cf" stop-opacity=".9"/>'}</linearGradient>
    <linearGradient id="${sid}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b98a4f"/><stop offset=".45" stop-color="#8d6233"/><stop offset="1" stop-color="#5f3f1f"/></linearGradient>
    <linearGradient id="${sid}k" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${dusk?'#9c5a3e':'#b8694a'}"/><stop offset="1" stop-color="${dusk?'#6e3a28':'#8c4a32'}"/></linearGradient>
    <radialGradient id="${sid}p"><stop offset="0" stop-color="#ffd98a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>${clip}</defs>
    <rect width="240" height="320" fill="url(#${sid}s)"/>${stars}${clouds}
    <path d="M0,246Q40,228 80,240T160,236T240,240V292H0Z" fill="${dusk?'#4b4c63':'#c9cdb9'}"/>${city}
    <path d="M0,292H240V320H0Z" fill="${dusk?'#a8987d':'#ddd5c3'}"/>${glow}${body}${site}${crowd}</svg>`;
}
/* a design's blueprint: every layer of every phase as faint white lines on blue, the outlines a little firmer, a grid,
   a dimension line and the Office's title block; vague on purpose, since nothing is built yet */
function gwsPrint(id,o){
  o=o||{};const sid='gp'+(++czSeq),PARTS=GWS_ART[id];let lines='',ghosts='';
  for(const P of PARTS){if(P.g)ghosts+=P.g;for(const l of P.L)if(typeof l[1]==='string')lines+=l[1];}
  let grid='';for(let x=10;x<240;x+=10)grid+=`M${x},0V320`;for(let y=10;y<320;y+=10)grid+=`M0,${y}H240`;
  return `<svg class="gv-print${o.cls?' '+o.cls:''}" viewBox="0 0 240 320" role="img" aria-label="${esc(o.label||'A blueprint of '+gwsThe(id))}"><defs><radialGradient id="${sid}v" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#2a6496"/><stop offset="1" stop-color="#173d63"/></radialGradient></defs>
    <rect width="240" height="320" fill="url(#${sid}v)"/><path d="${grid}" stroke="#cfe3f5" stroke-opacity=".09" stroke-width=".4"/>
    <rect x="5" y="5" width="230" height="310" fill="none" stroke="#e8f1f8" stroke-opacity=".55" stroke-width=".7"/>
    <path d="${lines}" fill="none" stroke="#e8f1f8" stroke-opacity=".42" stroke-width=".45" stroke-dasharray="2.2 1.1" stroke-linecap="round"/>
    <path d="${ghosts}" fill="none" stroke="#f4f9fd" stroke-opacity=".85" stroke-width=".65"/>
    <path d="M20,72H220M20,68V76M220,68V76M226,100V290M222,100H230M222,290H230" stroke="#e8f1f8" stroke-opacity=".6" stroke-width=".5" fill="none"/>
    <text x="120" y="66" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="6" fill="#e8f1f8" fill-opacity=".7">a hundred and twenty paces, more or less</text>
    <rect x="128" y="292" width="102" height="20" fill="#173d63" stroke="#e8f1f8" stroke-opacity=".6" stroke-width=".5"/>
    <text x="179" y="300.5" text-anchor="middle" font-family="Georgia,serif" font-size="6" letter-spacing=".6" fill="#f4f9fd">${esc(GWS_DEF[id].short.toUpperCase())}</text>
    <text x="179" y="308" text-anchor="middle" font-family="Georgia,serif" font-size="3.6" letter-spacing=".5" fill="#e8f1f8" fill-opacity=".75">OFFICE OF MONUMENTS · PROPOSAL</text></svg>`;
}
/* the Mint's coin, once open: the region's name round the medallion on one face, the five biggest givers on the other */
/* a laurel branch under the star on the coin's face, k=1 the right one, k=-1 the left: a curved stem with leaves on both sides */
const gwsLaurel=k=>{
  const P=t=>[60+k*(3+34*t*(1-t)*.6+19*t*t),85-30*t*t+4*t*(1-t)],out=[];
  let stem='';for(let i=0;i<=10;i++){const [x,y]=P(i/10);stem+=(i?'L':'M')+x.toFixed(1)+','+y.toFixed(1);}
  for(let i=1;i<=6;i++){const t=i/6.6,[x,y]=P(t),[x2,y2]=P(t+.02),a=Math.atan2(y2-y,x2-x)*180/Math.PI;
    for(const side of [-1,1])out.push(`<ellipse cx="0" cy="0" rx="3.6" ry="1.35" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(a+side*38).toFixed(0)}) translate(3.2,0)"/>`);}
  return `<path d="${stem}" fill="none" stroke="#8a6a20" stroke-width=".8"/><g fill="#c49a3c" stroke="#8a6a20" stroke-width=".4">${out.join('')}</g>`;};
function gwsCoinSVG(names,o){
  o=o||{};const sid='gc'+(++czSeq),reg=String(REG.name||'').toUpperCase().slice(0,26),rfs=Math.min(7.8,100/Math.max(1,reg.length*.74)).toFixed(1),nm=(names||[]).slice(0,5);
  const face=(cx,inner)=>`<circle cx="${cx}" cy="60" r="52" fill="url(#${sid}m)" stroke="#8a6a20" stroke-width="1.6"/><circle cx="${cx}" cy="60" r="45" fill="none" stroke="#8a6a20" stroke-width=".7" stroke-dasharray="1.4 1.6"/>${inner}`;
  return `<svg class="gw-coin${o.cls?' '+o.cls:''}" viewBox="0 0 240 120" role="img" aria-label="${esc(o.label||'The coin of '+gwsThe('mint'))}"><defs>
    <radialGradient id="${sid}m" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#f6e2a0"/><stop offset=".6" stop-color="#d6ae4e"/><stop offset="1" stop-color="#a77d2a"/></radialGradient>
    <path id="${sid}t" d="M23,60A37,37 0 0 1 97,60"/><path id="${sid}b" d="M25,61A35,35 0 0 0 95,61"/></defs>
    ${face(60,`<text font-family="Georgia,serif" font-size="${rfs}" letter-spacing=".9" fill="#6b4f16"><textPath href="#${sid}t" startOffset="50%" text-anchor="middle">${esc(reg)}</textPath></text>
      <text font-family="Georgia,serif" font-size="6.4" letter-spacing="1.4" fill="#6b4f16"><textPath href="#${sid}b" startOffset="50%" text-anchor="middle" dominant-baseline="hanging">REGIONAL MINT</textPath></text>
      <path d="M60,40L64.1,50.4L75.2,50.8L66.5,57.7L69.5,68.5L60,62.3L50.5,68.5L53.5,57.7L44.8,50.8L55.9,50.4Z" fill="#f3d27a" stroke="#8a6a20" stroke-width=".8"/>
      ${gwsLaurel(1)}${gwsLaurel(-1)}`)}
    ${face(180,`<text x="180" y="30" text-anchor="middle" font-family="Georgia,serif" font-size="7" letter-spacing="1" fill="#6b4f16">STRUCK FOR</text>`
      +nm.map((x,i)=>`<text x="180" y="${45+i*11}" text-anchor="middle" font-family="Georgia,serif" font-size="${i?7.4:8.6}" fill="#4f3a10">${esc(String(x).slice(0,18))}</text>`).join('')
      +(nm.length?'':`<text x="180" y="64" text-anchor="middle" font-family="Georgia,serif" font-size="7" fill="#4f3a10">ITS BUILDERS</text>`))}</svg>`;
}

/* ── the page: the vote with its three (then two) designs, or the wonder being built, and every past project below ── */
const gwsMedal=k=>k>=1&&k<=5?`<span class="wd-mt wd-mt${Math.min(k,3)}">${cap1(GWS_MEDAL[k-1])}</span>`:'';
const gwsGaveTxt=c=>esc(costText(Object.fromEntries(RES.filter(r=>c[r]>0).map(r=>[r,Math.round(c[r])]))));
function gwsPlaque(id,T,open){
  if(!T.who.length)return '<p class="hint">No nation has given anything yet. The first gift puts your name at the top of the plaque.</p>';
  return `<ol class="wd-who">${T.who.slice(0,12).map((x,i)=>`<li class="${x.me?'me ':''}${i<3?'wd-m'+(i+1):''}"><span>${nationLink(x.id,x.name,x.me)}${i<5?' '+gwsMedal(i+1):''}</span><span class="hint">${gwsGaveTxt(x.c)}</span></li>`).join('')}</ol>${T.who.length>12?`<p class="hint">And ${T.who.length-12} more.</p>`:''}
    <p class="hint">${open?`The five biggest givers when it opened are named on the plaque, and the first of them has the ${GWS_DEF[id].iconN} for its arms and its flag.`:`When it opens, the five biggest givers are named on the plaque and earn ${list(GWS_TOP.map(String))} more land credits; the first of them also earns the ${GWS_DEF[id].iconN}, an icon for its arms and its flag that nothing else gives.`}</p>`;
}
const gwsOr=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' or '+a[a.length-1];
/* how a closed vote went, in a line: "The region chose the Regional Mint with 9 votes; the Grand Arena had 4 and the Great Exchange 2." */
function gwsVoteLine(V){
  if(!V||!V.pick)return '';const n=c=>V.by[c].length,rest=V.cands.filter(c=>c!==V.pick),all=V.cands.reduce((t,c)=>t+n(c),0);
  if(!all)return `No nation voted, so the Office of Monuments drew lots, and drew ${gwsThe(V.pick)}.`;
  const k=n(V.pick),tie=rest.some(c=>n(c)===k),w=x=>x?String(x):'none';
  const others=rest.map((c,i)=>`the ${gwsShort(c)}${i?'':' had'} ${w(n(c))}`).join(' and ');
  return `The region chose ${gwsThe(V.pick)} with ${k} ${k===1?'vote':'votes'}${tie?', reaching its count first':''}; ${others}.`;
}
function gwsVoteCard(id,V,now,mine){
  const by=V.by[id],all=V.cands.reduce((t,c)=>t+V.by[c].length,0),top=Math.max(...V.cands.map(c=>V.by[c].length)),pct=all?by.length/all*100:0,me=mine===id;
  const can=!OBS&&!!S.nation&&!S.nation.npc&&pgAvailable(S.nation,'wonder');
  const who=by.length?`<p class="gv-who"><span>${by.map(x=>nationLink(x.id,x.name,x.me)).join(', ')}</span></p>`:'<p class="gv-who hint">No votes yet.</p>';
  return `<article class="gv-card${me?' mine':''}${by.length&&by.length===top?' lead':''}" data-gws="${id}">
    <figure class="gv-bp">${gwsPrint(id)}</figure>
    <div class="gv-b"><h2 class="h3">${esc(gwsShort(id))}</h2><p class="hint">${esc(GWS_DEF[id].pitch)}</p>
      <p class="lbl">What it brings</p><ul class="gv-brings">${GWS_DEF[id].brings.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>
      <p class="hint">Twenty-five phases, ${fmt0(gwsTotal(id,V.st))} resources in all.</p>
      <div class="gv-count"><b class="num">${by.length} ${by.length===1?'vote':'votes'}</b><span class="bar" role="img" aria-label="${by.length} of ${all} votes"><i style="width:${pct.toFixed(1)}%"></i></span></div>
      ${who}
      ${can?`<button type="button" class="btn${me?'':' ghost'}" data-act="gv-vote" data-c="${id}"${me?' aria-pressed="true"':''}>${me?'Your vote':`Vote for the ${esc(gwsShort(id))}`}</button>`:''}</div></article>`;
}
function gwsVoteView(P,now){
  const n=S.nation,V=P.votes[P.votes.length-1],st=V.st,mine=gwsMine(n)&&n.gws.v&&n.gws.v[st]?n.gws.v[st].c:'';
  const voters=V.cands.reduce((t,c)=>t+V.by[c].length,0),players=allNations().filter(x=>!x.npc&&x.n&&x.n.name).length;
  const prev=st===1?'The Hall of Edicts':gwsName(P.order[P.order.length-1]);
  const soon=P.mode==='soon';
  const intro=st===1?`${prev} is open, and the Office of Monuments has drawn up three designs for the region’s next wonder. This time it is the region that chooses: every nation has one vote, and the design with the most votes when the vote closes is built.`
    :`${cap1(prev.replace(/^The /,'the '))} is open, and the Office of Monuments has put two designs before the region for its next wonder. Every nation has one vote, and the design with the most votes when the vote closes is built.`;
  return `<header class="vh"><p class="eyebrow">A wonder of ${esc(REG.the)}</p><h1>The next wonder</h1><p>${esc(intro)}</p></header>
  <section class="wd-box gv-clock" aria-live="polite">${soon?`<p><b>The vote opens ${esc(gwsWhen(V.open))}.</b> The designs are below.</p>`:`<p><b>The vote is open until ${esc(gwsAt(V.close))}</b>, ${esc(fmtWait(Math.max(0,V.close-now)))} from now.</p>
    <p class="hint">${voters===1?'One nation has':`${voters} nations have`} voted, of ${players} in the region. Every vote is public, and a nation may change its vote until the vote closes.${mine?` ${esc(n.name)} voted for ${esc(gwsThe(mine))}.`:OBS?'':' Your nation has not voted yet.'}</p>`}</section>
  <div class="gv-grid gv-n${V.cands.length}">${V.cands.map(id=>gwsVoteCard(id,V,now,mine)).join('')}</div>
  <section class="wd-box gv-rules"><h2 class="h2">How the vote works</h2><ul class="lt-rl">
    <li>The vote is open for seven days. Every player nation of the region has one vote, and may change it until the vote closes.</li>
    <li>The design with the most votes is built. If two have the same number, the one that reached it first is built.</li>
    <li>Whichever is chosen is built in twenty-five phases, as the Hall was: no nation may give more than ${Math.round(GWS_CAP*100)}% of a phase, every finished phase pays ${GWS_LAND} land credits to each nation that gave at least ${Math.round(GWS_SHARE*100)}% of it, and the five biggest givers earn ${list(GWS_TOP.map(String))} more when it opens.</li></ul></section>
  ${gwsPastAll(n,'')}`;
}
function gwsBuildView(P,id,now){
  const n=S.nation,T=P.T[id],s=P.order.indexOf(id)+1,open=T.done>=GWS_N,d=T.done,mine=T.who.find(x=>x.me),w=gwsMine(n)&&n.gws.w&&n.gws.w[id];
  const my=i=>w?gwsGave(w,i):0,earned=w?gwsRewarded(w,id).length:0,V=P.votes.find(v=>v.pick===id);
  const ph=GWS_PH[id].map(([t,ds],i)=>{const st=i<d?'done':i===d?'now':'later',g=my(i),sh=gwsShareOf(id,s,i),ed=GWS_ISSUES.find(x=>x.gws===id&&x.at===i+1);
    return `<li class="wd-ph ${st}"><span class="wd-ph-n num" aria-hidden="true">${i<d?'✓':i+1}</span><span class="wd-ph-b"><b>${esc(t)}</b><span class="hint">${esc(ds)}</span><span class="wd-ph-c">${esc(costText(gwsCost(id,s,i)))}</span>${g>0?`<span class="wd-ph-r">You gave ${fmt0(g)}${g>=sh?`: ${GWS_LAND} land credits ${i<d?'earned':'when it is finished'}`:`; ${fmt0(sh)} earns ${GWS_LAND} land credits`}</span>`:''}${ed?`<span class="wd-ph-r gws-ed gws-ed-${id}">When it is finished: the edict “${esc(ed.t)}” for every nation of the region</span>`:''}${st==='now'?`<span class="bar" role="img" aria-label="${Math.floor(T.frac*100)}% built"><i style="width:${(T.frac*100).toFixed(1)}%"></i></span>`:''}</span></li>`;}).join('');
  let give='';
  if(!open&&!OBS&&n){const st=stockNow(n,now),g=my(d),cap=gwsCapOf(id,s,d),room=Math.max(0,cap-g),sh=gwsShareOf(id,s,d);
    const rows=RES.filter(r=>(T.need[r]||0)>0).map(r=>{const left=T.need[r],have=Math.floor(st[r]),b=(k,l)=>{const v=Math.min(k,left,have,room);return `<button type="button" class="btn ${k===Infinity?'':'ghost '}sm" data-act="gw-give" data-r="${r}" data-v="${k===Infinity?'max':k}"${v<1?' disabled':''}>${l}</button>`;};
      return `<div class="wd-give"><span class="wd-gr"><b>${esc(cap1(resName(r)))}</b><span class="hint">${fmtAmt(left)} still needed · you have ${have}</span></span><span class="wd-gb">${b(10,'Give 10')}${b(50,'Give 50')}${b(Infinity,'Give what I can')}</span></div>`;}).join('');
    give=`<section class="wd-box"><h2 class="h2">Give to this phase</h2>
      <p class="hint gw-share">${g>=sh?`You have given ${fmt0(g)} to this phase: its ${GWS_LAND} land credits are yours when it is finished.`:`Give ${fmt0(sh-g)} more to this phase (${fmt0(sh)} in all) to earn its ${GWS_LAND} land credits when it is finished.`} ${room>0?`You may give ${fmt0(room)} more to this phase; no nation may give more than ${fmt0(cap)}.`:'That is all one nation may give to this phase; the rest must come from other nations.'}${earned?` It has paid your nation ${GWS_LAND*earned} land credits so far.`:''}</p>
      <p class="hint gw-hands">${T.hands?`${T.hands===1?'One nation has':`${T.hands} nations have`} given to this phase`:'No nation has given to this phase yet'}${T.hands<GWS_HANDS?`: it needs at least ${GWS_HANDS} before it can be finished`:''}.</p>${rows}</section>`;}
  else if(!open)give=`<section class="wd-box"><h2 class="h2">Gifts</h2><p class="hint">The players of ${esc(REG.the)} give to this phase from here. ${obsWord()}, you see it as they do.</p></section>`;
  const k=gwsTop(n,id),fin=open?`<section class="wd-box"><h2 class="h2">Open</h2><p>${esc(GWS_DEF[id].open)} ${mine?`${esc(n.name)} is on the plaque${k?`, in ${GWS_MEDAL[k-1]} place${k===1?`, and the ${esc(GWS_DEF[id].iconN)} is in Customise for its arms and its flag`:''}`:''}${earned?`, and it paid your nation ${GWS_LAND*earned+(k?GWS_TOP[k-1]:0)} land credits`:''}.`:'Your nation gave nothing towards it, which the guides mention on every tour.'}</p></section>`:'';
  const coin=id==='mint'&&open?`<section class="wd-box gw-coinbox"><h2 class="h2">The region’s coin</h2>${gwsCoinSVG(T.who.slice(0,5).map(x=>x.name))}<p class="hint">Struck at the opening, with the five nations that gave the most on its reverse.</p></section>`:'';
  const prevName=s===1?'the Hall of Edicts':gwsThe(P.order[s-2]);
  const why=V?gwsVoteLine(V):`With ${prevName} open, the Office of Monuments has chosen the region’s next wonder.`;
  return `<header class="vh"><p class="eyebrow">A wonder of ${esc(REG.the)}</p><h1>${esc(gwsName(id))}</h1><p>${esc(GWS_DEF[id].intro)} ${esc(why)} It is built in twenty-five phases. No nation may give more than ${Math.round(GWS_CAP*100)}% of a phase, so every phase needs at least ${GWS_HANDS} nations.</p></header>${open||!n?'':c3Strip(n,now)}
  <div class="wd-grid">
    <figure class="wd-fig paper">${gwsSVG(id,d,T.frac,{cls:'wd-big'})}<figcaption><span class="lbl">${open?'Open':`Phase ${d+1} of ${GWS_N}`}</span><b>${esc(open?'Open':GWS_PH[id][d][0])}</b>${open?'':`<span class="hint">${Math.floor(T.frac*100)}% of this phase is built.</span>`}</figcaption></figure>
    <div class="wd-side">
      ${fin}${coin}${give}
      <section class="wd-box gw-rules"><h2 class="h2">How it is built</h2><ul class="lt-rl">
        <li>Twenty-five phases, from the architects’ competition to the opening: ${fmt0(gwsTotal(id,s))} resources in all.</li>
        <li>No nation may give more than ${Math.round(GWS_CAP*100)}% of a phase, so it takes at least ${GWS_HANDS} nations to finish one.</li>
        <li>Every finished phase pays ${GWS_LAND} land credits to each nation that gave at least ${Math.round(GWS_SHARE*100)}% of it.</li>
        <li>When it opens, the five biggest givers earn ${list(GWS_TOP.map(String))} more land credits and a place on the plaque, and the first of them the ${esc(GWS_DEF[id].iconN)} for its arms and its flag.</li>
        <li>Every five phases, an edict of the ${esc(gwsShort(id))} reaches the desk of every nation of the region, in its own colour.</li></ul>
        <p class="lbl">What it brings once open</p><ul class="gv-brings">${GWS_DEF[id].brings.map(b=>`<li>${esc(b)}</li>`).join('')}</ul></section>
      <section class="wd-box"><h2 class="h2">The plaque</h2>${gwsPlaque(id,T,open)}</section>
    </div>
  </div>
  <section class="wd-box wd-phs"><h2 class="h2">Twenty-five phases</h2><ol class="wd-phl">${ph}</ol></section>
  ${gwsPastAll(n,id)}`;
}
/* past projects: the region's new wonders that are open (newest first, but not the one on show), then the hall, the dam,
   the lighthouse and the statue */
function gwsPast(n,id,T){
  const mine=T.who.find(x=>x.me),w=gwsMine(n)&&n.gws.w&&n.gws.w[id],k=gwsTop(n,id),land=w?GWS_LAND*gwsRewarded(w,id).length+(k&&w.k?GWS_TOP[k-1]:0):0;
  return `<article class="wd-pp"><div class="wd-pp-fig">${gwsSVG(id,GWS_N,1,{label:`${gwsName(id)}: open`})}</div><div class="wd-pp-b">
    <h3 class="h3">${esc(gwsName(id))}</h3><p class="hint">Opened${T.at?' on '+fmtDate(T.at):''} · ${GWS_N} phases · ${T.who.length===1?'one nation':T.who.length+' nations'} on the plaque.</p>
    <p>${mine?`${esc(n.name)} gave ${gwsGaveTxt(mine.c)}${land?`, which earned it ${land} land credits`:''}${k?`, and is on the plaque in ${GWS_MEDAL[k-1]}`:''}.`:'Your nation gave nothing towards it.'}</p>
    <details class="wd-pd"><summary>The plaque</summary>${gwsPlaque(id,T,true)}</details></div></article>`;
}
function gwsHallPast(n){
  let L;try{L=halState();}catch(e){return '';}if(L.done<HAL_N)return '';
  const mine=L.who.find(x=>x.me),k=halTop(n),land=n&&halMine(n)?halLandOf(n.hal):0;
  return `<article class="wd-pp"><div class="wd-pp-fig">${halSVG(HAL_N,1,{label:`${halName()}: open`})}</div><div class="wd-pp-b">
    <h3 class="h3">${esc(halName())}</h3><p class="hint">Opened${L.at?' on '+fmtDate(L.at):''} · ${HAL_N} phases · ${L.who.length===1?'one nation':L.who.length+' nations'} on the plaque.</p>
    <p>It keeps every resolution the Assembly of ${esc(REG.the)} passes. Its rulebook now holds ${ASM_BOOK+1} resolutions.</p>
    <p>${mine?`${esc(n.name)} gave ${gwsGaveTxt(mine.c)}${land?`, which earned it ${land} land credits`:''}${k?`, and is on the plaque in ${HAL_MEDAL[k-1]}`:''}.`:'Your nation gave nothing towards it.'}</p>
    <details class="wd-pd"><summary>The plaque</summary>${halPlaque(L,true)}</details></div></article>`;
}
function gwsPastAll(n,shown){
  let P;try{P=gwsPlan();}catch(e){P=null;}
  const mine=P?P.order.filter(id=>id!==shown&&P.T[id]&&P.T[id].done>=GWS_N).reverse().map(id=>gwsPast(n,id,P.T[id])).join(''):'';
  const strip=h=>h.replace('<h2 class="h2">Past projects</h2>','').replace(' id="wd-past"','');
  return `<section class="wd-box wd-past" id="wd-past"><h2 class="h2">Past projects</h2>${mine}${gwsHallPast(n)}</section>${strip(damPast(n))}${strip(lthPast(n))}${strip(wndPast(n))}`;
}
function gwsView(now){
  if(!S.nation)return '';const P=gwsPlan(now);
  if(P.mode==='vote'||P.mode==='soon')return gwsVoteView(P,now);
  if(P.mode==='build'||P.mode==='done')return gwsBuildView(P,P.id,now);
  return halView(now);
}
VIEWS_EXT.wonder=(f=>now=>gwsActive()?gwsView(now):f(now))(VIEWS_EXT.wonder);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="gw-give"],[data-act="gv-vote"]');if(!el||!S.nation)return;
  if(el.dataset.act==='gv-vote')gwsVote(el.dataset.c);else gwsGive(el.dataset.r,el.dataset.v==='max'?Infinity:+el.dataset.v);});
const GWS_ICON={vote:NAV_SVG('<path d="M4 4.5h12l4 4v11H4Z"/><path d="M16 4.5v4h4"/><path d="M7.5 15.5 10 18l5-6"/>'),
  arena:NAV_SVG('<ellipse cx="12" cy="9" rx="9" ry="3.5"/><path d="M3 9v7c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5V9"/><path d="M7 12.3v5.6M12 12.6v6.4M17 12.3v5.6"/>'),
  mint:NAV_SVG('<path d="M3.5 20.5h17"/><path d="M5 20.5V10h14v10.5"/><path d="M10 20.5v-5a2 2 0 0 1 4 0v5"/><path d="M10 10V5.5h4V10"/><circle cx="12" cy="7.6" r=".9"/>'),
  exch:NAV_SVG('<path d="M3.5 20.5h17"/><path d="M4.5 20.5V12h15v8.5"/><path d="M5 12a7 5 0 0 1 14 0"/><path d="M12 7V3"/><path d="M8 20.5v-4.5M12 20.5v-4.5M16 20.5v-4.5"/>')};
const gwsNavId=()=>{const P=gwsPlan();return P.mode==='vote'||P.mode==='soon'?'':P.id;};
{const L0=Object.getOwnPropertyDescriptor(NAV_LABELS,'wonder'),I0=Object.getOwnPropertyDescriptor(NAV_ICONS,'wonder'),G0=Object.getOwnPropertyDescriptor(OFFICES['office-monuments'],'go'),D0=Object.getOwnPropertyDescriptor(DSP_GO,'wonder');
  const was=d=>d&&d.get?d.get():d?d.value:undefined;
  Object.defineProperty(NAV_LABELS,'wonder',{get:()=>{if(!gwsActive())return was(L0);const id=gwsNavId();return id?gwsShort(id):'Next wonder';},enumerable:true,configurable:true,set(){}});
  Object.defineProperty(NAV_ICONS,'wonder',{get:()=>{if(!gwsActive())return was(I0);const id=gwsNavId();return GWS_ICON[id||'vote'];},enumerable:true,configurable:true,set(){}});
  Object.defineProperty(OFFICES['office-monuments'],'go',{get:()=>{if(!gwsActive())return was(G0);const id=gwsNavId();return ['wonder',id?`Visit ${gwsThe(id).replace(/ of .*$/,'')}`:'Vote on the next wonder'];},enumerable:true,configurable:true,set(){}});
  Object.defineProperty(DSP_GO,'wonder',{get:()=>{if(!gwsActive())return was(D0);const id=gwsNavId();return id?`The ${gwsShort(id)}`:'The next wonder';},enumerable:true,configurable:true,set(){}});}
NAV_WORDS.wonder+=' vote next wonder arena mint coin exchange trade bell blueprint';
rgnStatueCard=(f=>function(){
  if(!gwsActive())return f.apply(this,arguments);let P;try{P=gwsPlan();}catch(e){return f.apply(this,arguments);}
  const link=!OBS&&!!S.nation&&pgAvailable(S.nation,'wonder'),built=['the Great Statue','the Great Lighthouse','the Great Dam','the Hall of Edicts',...P.order.filter(id=>P.T[id]&&P.T[id].done>=GWS_N).map(id=>'the '+gwsShort(id))];
  if(P.mode==='vote'||P.mode==='soon'){const V=P.votes[P.votes.length-1],all=V.cands.reduce((t,c)=>t+V.by[c].length,0);
    return `<section class="rgn-card" aria-labelledby="rgn-st-h"><p class="eyebrow">Region wonder</p><h2 class="h3" id="rgn-st-h">The next wonder</h2>
      <p>${P.mode==='soon'?`The vote opens ${esc(gwsWhen(V.open))}`:`The region is voting until ${esc(gwsAt(V.close))}`}: ${esc(gwsOr(V.cands.map(c=>'the '+gwsShort(c))))}.</p>
      <p class="hint">${all===1?'One vote':all+' votes'} so far: ${esc(V.cands.map(c=>`${gwsShort(c)} ${V.by[c].length}`).join(', '))}. ${esc(cap1(list(built)))} are finished.</p>
      ${link?'<button type="button" class="linkish small" data-act="go" data-v="wonder">See the designs and vote</button>':''}</section>`;}
  const id=P.id,T=P.T[id],open=T.done>=GWS_N,pct=Math.max(0,Math.min(100,Math.round((T.done+(open?0:T.frac))/GWS_N*100)));
  return `<section class="rgn-card" aria-labelledby="rgn-st-h"><p class="eyebrow">Region wonder</p><h2 class="h3" id="rgn-st-h">${esc(gwsName(id))}</h2>
    <p>${open?'Open.':`Phase ${T.done+1} of ${GWS_N}: ${esc(GWS_PH[id][T.done][0].replace(/^The /,'the '))}.`}</p>
    <div class="rgn-bar" role="progressbar" aria-label="How far it has risen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    <p class="hint">${pct}% built${T.who.length?` · ${T.who.length} ${T.who.length===1?'nation has':'nations have'} given towards it`:' · no nation has given towards it yet'}. ${esc(cap1(list(built.filter(b=>b!=='the '+gwsShort(id)))))} are finished.</p>
    ${link?`<button type="button" class="linkish small" data-act="go" data-v="wonder">${open?`See the ${esc(gwsShort(id))}`:'Give towards it'}</button>`:''}</section>`;
})(rgnStatueCard);

/* ── the icons of the biggest givers: the Amphitheatre, the Mint Mark and the Exchange Bell, each earned no other way ── */
for(const id of GWS_IDS){const D=GWS_DEF[id],k=D.icon;
  UNLOCKS['c-'+k]={k:'charge',n:D.iconN,src:'wonder'};UNLOCKS['e-'+k]={k:'emblem',n:D.iconN,src:'wonder'};
  EMBLEMS['e-'+k]=D.iconN;if(!CZ_EMBS.includes('e-'+k))CZ_EMBS.push('e-'+k);CZ_CHB[k]=D.iconB;}
UNLOCK_SOURCES.push({earned:n=>GWS_IDS.filter(id=>gwsTop(n,id)===1).flatMap(id=>['c-'+GWS_DEF[id].icon,'e-'+GWS_DEF[id].icon]),
  how:x=>{const id=GWS_IDS.find(i=>x==='c-'+GWS_DEF[i].icon||x==='e-'+GWS_DEF[i].icon);return id?`Give the most to your region’s ${gwsShort(id)} by the day it opens.`:null;}});
uxUnlockInfo=(f=>function(x){const id=GWS_IDS.find(i=>x==='c-'+GWS_DEF[i].icon||x==='e-'+GWS_DEF[i].icon);return id?{label:'See the wonders',view:'wonder',target:'.wd-who'}:f.apply(this,arguments);})(uxUnlockInfo);
czCharge=(f=>function(k,c,d,flat){
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if(k==='amphi'){/* an amphitheatre: an oval bowl of two arcades, the far rim showing over the near one, a flame on the rim */
    return czSil([['M8,40A42,13 0 0 1 92,40V80A42,13 0 0 1 8,80Z',0],['M46.5,26Q50,14 50,8Q55,17 53.5,26Z',0]],c,d,flat)
      +L('M8,40A42,13 0 0 0 92,40M8,60A42,13 0 0 0 92,60',1.3)+L('M14,42A36,9 0 0 1 86,42',1)
      +L([16,27,38,50,62,73,84].map(x=>{const y=40+13*Math.sqrt(Math.max(0,1-((x-50)/42)**2));return `M${x-3.5},${(y+19).toFixed(1)}V${(y+11).toFixed(1)}A3.5,3.5 0 0 1 ${x+3.5},${(y+11).toFixed(1)}V${(y+19).toFixed(1)}M${x-3},${(y+38).toFixed(1)}V${(y+30).toFixed(1)}A3,3 0 0 1 ${x+3},${(y+30).toFixed(1)}V${(y+38).toFixed(1)}`;}).join(''),1);}
  if(k==='mintmark'){/* a coin of the mint: a milled rim, a star in a wreath */
    return czSil([['M50,6A44,44 0 1 1 49.9,6Z',0]],c,d,flat)+L('M50,14A36,36 0 1 1 49.9,14Z',1.4)
      +L(Array.from({length:36},(_,i)=>{const a=i*Math.PI/18;return `M${(50+40*Math.cos(a)).toFixed(1)},${(50+40*Math.sin(a)).toFixed(1)}L${(50+43*Math.cos(a)).toFixed(1)},${(50+43*Math.sin(a)).toFixed(1)}`;}).join(''),1)
      +L('M50,30L55.3,43.6L69.8,44.1L58.5,53.2L62.4,67.3L50,59.2L37.6,67.3L41.5,53.2L30.2,44.1L44.7,43.6Z',1.6)
      +L('M27,62Q32,76 46,80M73,62Q68,76 54,80M29,69L33,67M33,74L37,71M71,69L67,67M67,74L63,71',1.2);}
  if(k==='tradebell'){/* the bell of the exchange: a bell on its yoke, banded, with its clapper */
    return czSil([['M30,22H70V28H30Z',0],['M48,14H52V22H48Z',0],['M36,28Q36,36 34,48Q31,66 18,78H82Q69,66 66,48Q64,36 64,28Z',0],['M14,78H86V85H14Z',0],['M45,85H55V90A5,5 0 0 1 45,90Z',0]],c,d,flat)
      +L('M33,52H67M30,62H70',1.3)+L('M23,73Q50,69 77,73',1)+L('M50,34V44',1);}
  return f.apply(this,arguments);
})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){const id=GWS_IDS.find(i=>e==='e-'+GWS_DEF[i].icon);if(!id)return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge(GWS_DEF[id].icon,col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);

/* ── on the map: each wonder on a land hex of its own a few steps from the Great Statue, chosen in a fixed order (arena,
   mint, exchange) whatever order the region builds them in, never on another wonder's hex or next to one ── */
let gwsCellMemo={m:null,c:null};
function gwsCells(){
  if(gwsCellMemo.m===MAP&&gwsCellMemo.c)return gwsCellMemo.c;const out={arena:-1,mint:-1,exch:-1};let from=-1;try{from=wndCell();}catch(e){from=-1;}
  if(from<0||!MAP||!MAP.nbr){gwsCellMemo={m:MAP,c:out};return out;}
  const taken=new Set([from]);for(const f of [()=>lthCell(),()=>damCell(),()=>halCell()])try{const c=f();if(c>=0)taken.add(c);}catch(e){}
  const near=c=>{for(let k=0;k<6;k++)if(taken.has(MAP.nbr[c*6+k]))return true;return false;};
  const ok=c=>c>=0&&MAP.T[c]>=2&&MAP.T[c]!==4&&!(MAP.chart&&MAP.chart[c]<0)&&!taken.has(c)&&!near(c);
  const ring=[];let front=[from];const seen=new Set([from]);
  for(let dist=1;dist<=9;dist++){const next=[];for(const c of front)for(let k=0;k<6;k++){const j=MAP.nbr[c*6+k];if(j>=0&&!seen.has(j)){seen.add(j);next.push(j);}}if(dist>=3)ring.push(...next.slice().sort((a,b)=>a-b));front=next;}
  for(const id of GWS_IDS){const c=ring.find(ok);if(c!=null){out[id]=c;taken.add(c);}}
  gwsCellMemo={m:MAP,c:out};return out;
}
const gwsCell=id=>{try{return gwsCells()[id];}catch(e){return -1;}};
/* the wonders that stand on the map: begun (someone has given) or open */
const gwsOnMap=()=>{if(!gwsActive())return [];let P;try{P=gwsPlan();}catch(e){return [];}return P.order.filter(id=>P.T[id]&&(P.T[id].who.length||P.T[id].done>=GWS_N)).map(id=>({id,T:P.T[id]}));};
function gwsMark(M,id,T){
  const c=gwsCell(id);if(c<0)return;const [x,y]=M.scr(c);if(x<-60||y<-50||x>M.w+60||y>M.h+30)return;
  const open=T.done>=GWS_N,d=T.done,g=M.g,ink=M.col.ink,st='#e9e3d4',col=GWS_COL[id],fillR=(x0,y0,w,h,f)=>{g.fillStyle=f;g.fillRect(x0,y0,w,h);g.strokeRect(x0,y0,w,h);};
  g.save();g.translate(x,y);g.lineJoin='round';g.strokeStyle=ink;g.lineWidth=.8;
  g.fillStyle='rgba(0,0,0,.16)';g.beginPath();g.ellipse(1.5,1.5,13,3,0,0,Math.PI*2);g.fill();
  if(open){const h=g.createRadialGradient(0,-10,0,0,-10,14);h.addColorStop(0,'rgba(255,226,150,.85)');h.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=h;g.beginPath();g.arc(0,-10,14,0,Math.PI*2);g.fill();}
  if(id==='arena'){const hgt=d>=14?12:d>=11?8:d>=6?4:1.5;
    g.fillStyle=st;g.beginPath();g.ellipse(0,0,12,4.5,0,0,Math.PI);g.lineTo(-12,-hgt);g.ellipse(0,-hgt,12,4.5,0,Math.PI,0,true);g.closePath();g.fill();g.stroke();
    g.fillStyle=d>=18?'#e6cf9a':'#cfc5b0';g.beginPath();g.ellipse(0,-hgt,12,4.5,0,0,Math.PI*2);g.fill();g.stroke();
    if(d>=10){g.fillStyle='#d8cfbb';g.beginPath();g.ellipse(0,-hgt,8.5,2.8,0,0,Math.PI*2);g.fill();g.stroke();}
    if(d>=7){g.strokeStyle='#8a8070';g.lineWidth=.7;g.beginPath();for(let i=-9;i<=9;i+=3){const yy=4.5*Math.sqrt(1-(i/12)**2);g.moveTo(i,yy-.5);g.lineTo(i,yy-hgt+1.5);}g.stroke();g.strokeStyle=ink;g.lineWidth=.8;}
    if(open){g.fillStyle='#f0a24c';g.beginPath();g.moveTo(-1.6,-hgt-4.5);g.quadraticCurveTo(0,-hgt-10,1.6,-hgt-4.5);g.closePath();g.fill();}}
  else if(id==='mint'){
    if(d>=12)fillR(-15,-7,6,8,'#b8694a');if(d>=13)fillR(-13.5,-20,2.6,13,'#b8694a');if(d>=15)fillR(9,-6,6,7,'#b8694a');
    fillR(-9,-1,18,2,d>=4?st:M.col.sheet);if(d>=6)fillR(-8,-6,16,5,st);if(d>=9)fillR(-8,-10,16,4,'#d6cdb9');
    if(d>=11){g.fillStyle='#5d6670';g.beginPath();g.moveTo(-8,-10);g.lineTo(-6,-13);g.lineTo(6,-13);g.lineTo(8,-10);g.closePath();g.fill();g.stroke();}
    if(d>=19)fillR(-1.6,-18,3.2,8,st);if(d>=20){g.fillStyle='#6e9e8e';g.beginPath();g.arc(0,-18,2,Math.PI,0);g.closePath();g.fill();g.stroke();}
    if(d>=21){g.fillStyle='#c9a24a';g.beginPath();g.arc(0,-8,1.3,0,Math.PI*2);g.fill();}
    if(open){g.fillStyle='rgba(226,226,230,.85)';for(const [a,b,r] of [[-12,-23,2],[-10,-26.5,2.6],[-7,-30,3]]){g.beginPath();g.arc(a,b,r,0,Math.PI*2);g.fill();}}}
  else{
    if(d>=7){fillR(-14,-11,5,12,st);fillR(9,-11,5,12,st);}
    fillR(-10,-1,20,2,d>=4?st:M.col.sheet);if(d>=5)fillR(-9,-5,18,4,st);if(d>=8)fillR(-9,-8,18,3,'#d6cdb9');
    if(d>=10){g.fillStyle=d>=11?'#cfe0e6':'rgba(0,0,0,0)';g.beginPath();g.ellipse(0,-8,7,5,0,Math.PI,0);g.closePath();g.fill();g.stroke();}
    if(d>=14)fillR(-1.4,-19,2.8,11,st);if(d>=19){g.fillStyle='#c9a24a';g.beginPath();g.moveTo(-1.8,-20.5);g.lineTo(1.8,-20.5);g.lineTo(0,-23);g.closePath();g.fill();}
    if(d>=12){g.fillStyle='#6e9e8e';g.beginPath();g.arc(-11.5,-11,2.5,Math.PI,0);g.arc(11.5,-11,2.5,Math.PI,0);g.fill();}}
  if(open){g.strokeStyle=ink;g.beginPath();g.moveTo(6,-14);g.lineTo(6,-21);g.stroke();g.fillStyle=col;g.beginPath();g.moveTo(6,-21);g.lineTo(9.6,-19.9);g.lineTo(6,-18.8);g.closePath();g.fill();}
  else if(d>=4){g.strokeStyle='#c8902a';g.lineWidth=.9;g.beginPath();g.moveTo(14,1);g.lineTo(14,-24);g.moveTo(-6,-22);g.lineTo(17,-22);g.moveTo(14,-24);g.lineTo(-4,-22);g.moveTo(2,-22);g.lineTo(2,-14);g.stroke();g.fillStyle='#c8902a';g.fillRect(15,-22,2.4,2);}
  if(M.s*HEX_W>=13){g.font='italic 600 11.5px '+MAP_FONT;g.textAlign='left';g.fillStyle=ink;g.fillText(open?`The ${gwsShort(id)}`:`The ${gwsShort(id)} · ${d}/${GWS_N}`,17,-6);}
  g.restore();
}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{for(const {id,T} of gwsOnMap())gwsMark(M,id,T);}});
const gwsAtCell=c=>c>=0?gwsOnMap().find(x=>gwsCell(x.id)===c)||null:null;
MAP_TIP.push(ctx=>{if(!(ctx.cell>=0)||!(ctx.kind==='main'||ctx.kind==='visit'))return null;const x=gwsAtCell(ctx.cell);return x?`${gwsName(x.id)} · ${x.T.done>=GWS_N?'open':`phase ${x.T.done+1} of ${GWS_N}`}`:null;});
MAP_PANEL.push(ctx=>{if(ctx.cell==null)return '';const x=gwsAtCell(ctx.cell);if(!x)return '';
  return `<div class="wd-pn"><p class="eyebrow">A wonder of the region</p><p><b>${esc(gwsName(x.id))}</b>: ${x.T.done>=GWS_N?'open.':`phase ${x.T.done+1} of ${GWS_N}, ${Math.floor(x.T.frac*100)}% built.`}</p><div class="row"><button type="button" class="btn ghost" data-act="go" data-v="wonder">See the wonders</button></div></div>`;});
MAP_LEGEND.push(()=>gwsOnMap().map(({id})=>`<span class="lg"><svg width="16" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">${GWS_ICON[id].replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg>The ${esc(gwsShort(id))}</span>`).join(''));

/* ── notices: the vote open and closed, a phase's land credits, the place on the plaque, a phase finished ── */
const gwsParse=a=>{const [id,v]=String(a||'').split(':');return GWS_DEF[id]&&Number.isInteger(+v)?[id,+v]:null;};
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>(l.k==='gwsr'||l.k==='gwsk')&&gwsParse(l.a)).map(l=>{const [id,v]=gwsParse(l.a);
  return l.k==='gwsr'?{t:l.t,k:'gwsr',kl:gwsShort(id),txt:gwsRewardText(id,v),go:'wonder'}:{t:l.t,k:'gwsk',kl:gwsShort(id),txt:gwsTopText(id,v),go:'wonder',links:v===1?[{kind:'unlock',id:'c-'+GWS_DEF[id].icon}]:[]};}));
NOTIF_SOURCES.push(n=>{
  if(!n||n.npc||!gwsActive())return [];let P;try{P=gwsPlan();}catch(e){return [];}const out=[],now=Date.now();
  for(const V of P.votes){if(V.open<=now)out.push({t:V.open,k:'gwsv',kl:'The next wonder',txt:`${REG.name} is choosing its next wonder: ${gwsOr(V.cands.map(c=>'the '+gwsShort(c)))}. The vote is open until ${gwsAt(V.close)}.`,go:'wonder'});
    if(V.pick&&V.close<=now)out.push({t:V.close,k:'gwsv',kl:'The next wonder',txt:gwsVoteLine(V)+` Work begins on ${gwsThe(V.pick)}.`,go:'wonder'});}
  const w=gwsMine(n)&&n.gws.w;if(w)for(const id of P.order){const T=P.T[id],mine=w[id];if(T&&mine&&T.done>(mine.ph||0))out.push({t:now,k:'gws',kl:gwsShort(id),txt:T.done>=GWS_N?`${gwsName(id)} is open.`:`Phase ${T.done} of ${GWS_N} of ${gwsThe(id)} is finished.`,go:'wonder'});}
  return out;});
{const g=NTF_GROUPS.find(x=>x[0]==='wnd');if(g){g[1]='The region’s wonders';g[2].push('gws','gwsr','gwsk','gwsv');}}
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!gwsMine(n))return [];const nm=nationLink(x.id,n.name,x.me),out=[];
  const go=t=>`<button type="button" class="linkish" data-act="go" data-v="wonder">${esc(t)}</button>`;
  for(const st of [1,2]){const v=n.gws.v&&n.gws.v[st];if(v&&v.t<=now)out.push({t:v.t,txt:`${nm} voted for ${go(gwsThe(v.c))} as the region’s next wonder.`});}
  for(const id of GWS_IDS){const w=n.gws.w&&n.gws.w[id];if(!w||!Array.isArray(w.h))continue;
    for(const e of w.h)if(e.t<=now)out.push({t:e.t,txt:`${nm} gave ${list(RES.filter(r=>e.c[r]>0).map(r=>fmt0(e.c[r])+' '+resName(r)))} to ${go(gwsThe(id))}.${e.f&&GWS_PH[id][e.d]?(e.d===GWS_N-1?' That opened it.':` That finished phase ${e.d+1} of ${GWS_N}: ${esc(GWS_PH[id][e.d][0].toLowerCase())}.`):''}`});}
  return out;});
if(typeof ST_LOG==='object'&&ST_LOG){ST_LOG.gwsr=['cult','Took a share of a wonder of the region'];ST_LOG.gwsk=['cult','Was named on the plaque of a wonder of the region'];}

/* ── the Office of Monuments writes: the vote open, its result and the rules, each opening; and the last wonder chosen
   by the office itself ── */
const gwsRulesText=(id,s)=>`It is built in twenty-five phases and needs ${fmt0(gwsTotal(id,s))} resources in all. No nation may give more than ${Math.round(GWS_CAP*100)}% of any phase, so every phase needs at least ${GWS_HANDS} nations. Every finished phase pays ${GWS_LAND} land credits to each nation that gave at least ${Math.round(GWS_SHARE*100)}% of it. When it opens, the five nations that gave the most earn ${list(GWS_TOP.map(String))} more, and the one that gave the most the ${GWS_DEF[id].iconN}, an icon for its arms and its flag that nothing else gives.

Once open, it brings: ${GWS_DEF[id].brings.map(b=>b.replace(/\.$/,'').replace(/^./,c=>c.toLowerCase())).join('; ')}.

Every five phases it will raise a question for every nation of the region. You will find it on your desk, in its own colour.`;
DM_SOURCES.push(n=>{
  if(!gwsActive())return [];let P;try{P=gwsPlan();}catch(e){return [];}const the=REG.the,now=Date.now(),out=[],sign=`The Office of Monuments and Public Works, ${REG.name}`;
  P.votes.forEach((V,i)=>{
    if(V.open<=now){const prev=V.st===1?'The Hall of Edicts':gwsName(P.order[V.st-2]);
      out.push({peer:'office-monuments',t:V.open+60000,x:`To every nation of ${the},

${cap1(prev.replace(/^The /,'the '))} is open. This office has drawn up ${V.cands.length===3?'three designs':'two designs'} for the region’s next wonder, and this time it asks the region to choose.

${V.cands.map(c=>`${gwsName(c)}: ${GWS_DEF[c].pitch} Once open: ${GWS_DEF[c].brings.map(b=>b.replace(/\.$/,'').replace(/^./,x=>x.toLowerCase())).join('; ')}.`).join('\n\n')}

The vote is open for seven days, until ${gwsAt(V.close)}. Every nation has one vote and may change it until the vote closes, and every vote is public. The design with the most votes is built.

See the designs and vote on the wonder page, under Abroad.

${sign}`});}
    if(V.pick&&V.close<=now)out.push({peer:'office-monuments',t:V.close,x:`To every nation of ${the},

The vote is closed. ${gwsVoteLine(V)}

Work begins on ${gwsThe(V.pick)}. ${GWS_DEF[V.pick].intro}

${gwsRulesText(V.pick,V.st)}

Give what your stores can spare on the wonder page, under Abroad.

${sign}`});});
  /* the last wonder: no vote, the office chooses */
  if(P.order.length===3){const id=P.order[2],T2=P.T[P.order[1]];if(T2&&T2.at)out.push({peer:'office-monuments',t:T2.at+60000,x:`To every nation of ${the},

${cap1(gwsThe(P.order[1]))} is open, and this office has chosen the region’s next wonder itself: ${gwsThe(id)}. ${GWS_DEF[id].intro}

${gwsRulesText(id,3)}

Give what your stores can spare on the wonder page, under Abroad.

${sign}`});}
  P.order.forEach((id,i)=>{const T=P.T[id];if(!T||T.done<GWS_N||!T.at)return;const top=T.who.slice(0,5),k=5+i;
    out.push({peer:'office-monuments',t:T.at,x:`To every nation of ${the},

${cap1(gwsThe(id))} is open. ${GWS_PH[id][GWS_N-1][1]}

${T.who.length===1?'One nation':T.who.length+' nations'} gave towards it.${top.length?` The plaque names ${list(top.map((x,j)=>`${x.name} in ${GWS_MEDAL[j]} place`))}.`:''}

${GWS_DEF[id].open}

This office has now built ${['five','six','seven'][i]} wonders${k<7?', and will write again about the region’s next one':''}.

${sign}`});});
  return out;
});

/* ── the Dispatch: the vote open and decided, work begun, each phase finished, and each opening on the front page ── */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id||!gwsActive())return [];let P;try{P=gwsPlan();}catch(e){return [];}
  const out=[],inW=t=>typeof t==='number'&&t>=ctx.from&&t<ctx.to&&t<=ctx.now;
  for(const V of P.votes){
    if(inW(V.open))out.push({k:'gws:vote:'+V.st,t:V.open,sec:'front',kick:'The next wonder',h:`${REG.name} chooses its next wonder`,b:`The Office of Monuments has put ${V.cands.length===3?'three designs':'two designs'} to the region, ${gwsOr(V.cands.map(c=>'the '+gwsShort(c)))}, and the nations have seven days to vote. Every vote is public.`,who:[],w:7,go:'wonder'});
    if(V.pick&&inW(V.close))out.push({k:'gws:pick:'+V.st,t:V.close,sec:'front',kick:'The next wonder',h:`The region chooses the ${gwsShort(V.pick)}`,b:gwsVoteLine(V)+' The first cartloads are expected within the day.',who:V.by[V.pick].slice(0,8).map(x=>x.id),w:8,go:'wonder'});}
  const players=allNations().filter(x=>!x.npc&&x.n&&x.n.name&&gwsMine(x.n));
  for(const id of P.order){const T=P.T[id];if(!T)continue;const name=gwsName(id),kick='The '+gwsShort(id),ph=new Map();
    for(const x of players){const w=x.n.gws.w&&x.n.gws.w[id],mv=x.n.mvAt||0;if(!w)continue;
      for(const [k,t] of Object.entries(w.fx||{})){const i=+k;if(!Number.isInteger(i)||i<0||i>=GWS_N||!inW(t)||t<mv)continue;const g=ph.get(i);ph.set(i,{t:g?Math.min(g.t,t):t});}}
    if(inW(T.start)){const f=players.find(x=>((x.n.gws.w&&x.n.gws.w[id]&&x.n.gws.w[id].t0)||0)===T.start);if(f)out.push({k:'gws:begun:'+id,t:T.start,sec:'culture',kick,h:`Work begins on ${name}`,b:`${dspClean(f.n.name,40)} has sent the first cartloads to the site near the Great Statue, where ${name.replace(/^The /,'the ')} is to stand. It has twenty-five phases, and the first is a competition for its design.`,who:[f.id],w:6,go:'wonder'});}
    for(const [i,g] of ph){const last=i===GWS_N-1,who=players.filter(x=>gwsGave(x.n.gws.w&&x.n.gws.w[id],i)>0).map(x=>x.id),top=last?T.who.slice(0,5):[];
      out.push({k:'gws:ph:'+id+':'+i,t:g.t,sec:last?'front':'culture',kick,h:last?`${cap1(name)} is open`:`The ${gwsShort(id)} reaches phase ${i+1} of ${GWS_N}: ${GWS_PH[id][i][0].toLowerCase()}`,
        b:`${GWS_PH[id][i][1]} ${who.length===1?'One nation':who.length+' nations'} gave to this phase.${top.length?` The plaque names ${list(top.map((x,k)=>`${dspClean(x.name,40)} in ${GWS_MEDAL[k]} place`))}.`:''}`,who:(top.length?top.map(x=>x.id):who).slice(0,8),w:last?9:(i+1)%5===0?6:4,go:'wonder'});}}
  return out;
});
dspPic=(f=>function(s,size,byId){
  const kick=s&&s.kick||'',id=GWS_IDS.find(i=>kick==='The '+gwsShort(i));
  if(!id&&kick!=='The next wonder')return f.apply(this,arguments);
  try{const fig=(cls,plate,cap)=>`<figure class="dsp-pic dsp-pic-${cls}">${plate}<figcaption class="dsp-cap">${cap}</figcaption></figure>`,k=size==='l'?'p':'s';
    if(!id){const P=gwsPlan(),V=P.votes.find(v=>s.k==='gws:vote:'+v.st||s.k==='gws:pick:'+v.st)||P.votes[P.votes.length-1];if(!V)return '';const c=V.pick||V.cands[0];
      return fig(k,dspPlate(k,dspFit(gwsPrint(c),...DSP_PLATE[k]),gwsName(c)),`${esc(V.pick?'The chosen design':'One of the designs')}: ${esc(gwsThe(c))}.`);}
    const T=gwsPlan().T[id];if(!T)return '';const d=Math.min(T.done,GWS_N);
    return fig(k,dspPlate(k,dspFit(gwsSVG(id,T.done,T.frac,{}),...DSP_PLATE[k]),gwsName(id)),`${esc(gwsName(id))}${d>=GWS_N?', open.':`, at phase ${d+1} of ${GWS_N}: ${esc(GWS_PH[id][d][0].toLowerCase())}.`}`);}catch(e){return '';}
})(dspPic);

/* ── help, achievements and the French words ── */
HELP_EXT.push({k:'wonders5',t:'The next wonders',body:()=>`<p>Once a region’s Hall of Edicts is open, the <button type="button" class="linkish" data-act="go" data-v="wonder">wonder page</button> under Abroad puts the designs for its next wonder to a vote: the Grand Arena, the Regional Mint and the Great Exchange. The vote is open for seven days, every player nation has one vote and may change it until it closes, and every vote is public; the design with the most votes is built, and if two have the same number, the one that reached it first. Each wonder has twenty-five phases. No nation may give more than ${Math.round(GWS_CAP*100)}% of a phase, so each phase needs at least ${GWS_HANDS} nations. Every finished phase pays ${GWS_LAND} land credits to each nation that gave at least ${Math.round(GWS_SHARE*100)}% of it, and when it opens the five that gave the most earn ${list(GWS_TOP.map(String))} more and a place on the plaque; the one that gave the most also earns an icon for its arms and its flag. Every five phases an edict of the wonder, in its own colour, reaches every nation of the region. Once open, the Grand Arena lifts the mood of every city of the region by ${GWS_MOOD} and makes Games training a quarter cheaper, the Regional Mint lifts the economy of every nation of the region by ${Math.round(GWS_ECON*100)}%, and the Great Exchange gives every nation ${GWS_SLOTS} more deal slots.</p>`});
{const c=HELP_CH.find(x=>x[0]==='reg');if(c&&!c[2].includes('wonders5')){const i=c[2].indexOf('hall');c[2].splice(i<0?c[2].length:i+1,0,'wonders5');}}
HELP_SUM.wonders5='After the Hall: the vote on the next wonder, and the wonders it builds.';
const aGws=(x,id)=>achM(x,'gws:'+id,()=>{const w=x.n&&x.n.gws&&x.n.gws.w&&x.n.gws.w[id];return w?gwsSumW(w):0;});
achDef('bld','bld-wvote','s','The Region Decides','Vote on your region’s next wonder.',1,x=>achYes(!!(x.n&&x.n.gws&&x.n.gws.v&&Object.keys(x.n.gws.v).length)),{fm:'bool'});
for(const id of GWS_IDS){const nm=gwsShort(id);
  achDef('bld','bld-'+id+'2000','g',`${nm} Builder`,`Give 2,000 resources towards the ${nm}.`,2000,x=>aGws(x,id));
  achDef('bld','bld-'+id+'top','g',`Top Five of the ${nm}`,`Be one of the five nations that gave the most when your region’s ${nm} opens.`,1,x=>achYes(gwsTop(x.n,id)>0),{fm:'bool'});}
achDef('bld','bld-wonders7','g','Seven Wonders','Give to every one of your region’s seven wonders, from the Great Statue to the last of the three that followed the Hall of Edicts.',1,x=>achYes(aGifts(x)>0&&aLth(x)>0&&aDam(x)>0&&aHal(x)>0&&GWS_IDS.every(id=>aGws(x,id)>0)),{fm:'bool'});
for(const [k,v] of Object.entries({'Next wonder':'Prochaine merveille','Grand Arena':'Grande Arène','Regional Mint':'Hôtel de la Monnaie','Great Exchange':'Grande Bourse','The next wonder':'La prochaine merveille','The region’s wonders':'Les merveilles de la région',
  'Vote on the next wonder':'Voter pour la prochaine merveille','See the wonders':'Voir les merveilles'}))if(!(k in FR_UI))FR_UI[k]=v;

/* the browser tests' window into the new wonders (EDICTUM_PROBE.gws) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.gws={plan:t=>gwsPlan(t),planOf:gwsPlanOf,tally:gwsTally,vote:gwsVote,give:gwsGive,active:gwsActive,openHere:gwsOpenHere,land:n=>gwsLand(n),top:(n,id)=>gwsTop(n,id),
  cost:gwsCost,total:gwsTotal,cap:gwsCapOf,share:gwsShareOf,PH:GWS_PH,N:GWS_N,IDS:GWS_IDS,DEF:GWS_DEF,ISSUES:GWS_ISSUES,due:gwsDue,cell:gwsCell,svg:gwsSVG,print:gwsPrint,coin:gwsCoinSVG,
  charge:id=>czCharge(GWS_DEF[id].icon,'#333','#000'),from:t=>{if(typeof t==='number')GWS_FROM=t;gwsMemo.k='';return GWS_FROM;},reset:()=>{gwsMemo.k='';},reg:()=>REG.id,
  slots:()=>maxDeals(),train:ev=>gmTrCost(ev,0),VOTE:GWS_VOTE};}catch(e){}

