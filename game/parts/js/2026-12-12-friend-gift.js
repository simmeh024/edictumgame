/* ───────── Invite a friend to found a nation: the Forget-me-not set ─────────
   The owner (12 December 2026): the ambition Invite a friend to found a nation (rec, in the Ledger of ambitions) pays
   REC_GIFT (200) of every material, and three things nothing else gives, for the forget-me-not, the flower friends give:
     the Forget-me-not map colour  #BAB6FF, a periwinkle (the task's mapc: Settings and Your map look offer it, locked
                                   with how to earn it until then). Composited over the land as the map draws it, it
                                   stands at least 12.5 ΔE from every other map colour, light and dark
     the Forget-me-nots pattern    p-forgetmenot, for the nation card: two stems twined together, a cluster of flowers
                                   on each, and single flowers drifting off to the left (the task's u)
     the Forget-me-not crown       headwear for the leader's portrait, w30, after the Paper crown (26), the Ushanka (27)
                                   and the Spartan Pack's two (28, 29) (the task's pt; earned in play, PT_LOCK, kept in
                                   n.ptu)
   The materials stand even above the storage limit, like the milestone gifts' (the tutorial's rewards pay a task marked
   xs that way; xsMax, below, allows it once the task is on the record). A nation that had done the task when it paid 20
   goods is given the rest once (TUT_V5, in the rewards). The pattern and the crown are read from the record
   (n.tut.lc), so they are the nation's on every device; other players see the pattern through n.cz.u like every design. */
UNLOCKS['p-forgetmenot']={k:'pattern',n:'Forget-me-nots',src:'tut'};

/* a forget-me-not's outline: five round petals with a notch between each, r the tip's distance from the middle, a the
   first petal's angle (radians), f the number format */
function fmFlowerD(x,y,r,a,f){
  let d='';for(let i=0;i<40;i++){const t=a+i/40*Math.PI*2,k=Math.pow(Math.abs(Math.cos(5*(t-a)/2)),.7),rr=r*(.5+.5*k);
    d+=(i?'L':'M')+f(x+Math.cos(t)*rr)+','+f(y+Math.sin(t)*rr);}
  return d+'Z';
}

/* ── the card pattern (1000 × 320, anchored right like every pattern) ── */
function fmPatBody(seed){
  const q=v=>(+v).toFixed(1),r=rng(seed||11);let o='';
  const fl=(x,y,s,a)=>`<path d="${fmFlowerD(x,y,s,a,q)}"/><circle cx="${q(x)}" cy="${q(y)}" r="${q(s*.24)}"/><circle cx="${q(x)}" cy="${q(y)}" r="${q(s*.08+.6)}" fill="currentColor" stroke="none"/>`;
  const bud=(x,y,s)=>`<ellipse cx="${q(x)}" cy="${q(y)}" rx="${q(s)}" ry="${q(s*.78)}"/>`;
  const leaf=(x,y,a,len,w)=>{const c=Math.cos(a),s=Math.sin(a),tx=x+len*c,ty=y+len*s,mx=x+len/2*c,my=y+len/2*s;
    return `<path d="M${q(x)},${q(y)}Q${q(mx-s*w)},${q(my+c*w)} ${q(tx)},${q(ty)}Q${q(mx+s*w)},${q(my-c*w)} ${q(x)},${q(y)}Z"/><path d="M${q(x)},${q(y)}L${q(x+len*.8*c)},${q(y+len*.8*s)}" stroke-width=".7"/>`;};
  /* two stems from the foot, twined round each other, each up to its own cluster */
  o+='<path d="M800,330C818,266 884,250 874,200S822,130 850,96"/><path d="M932,330C914,268 846,252 860,206S966,196 946,154"/>';
  o+=leaf(868,236,-2.6,44,9)+leaf(884,222,-.5,40,8)+leaf(858,168,-2.3,32,7)+leaf(912,196,-.2,34,7)+leaf(826,300,-2.9,30,6)+leaf(922,286,-.3,30,6);
  /* the clusters: a flower at the tip, three round it, buds curling away */
  for(const [x,y,s,a] of [[850,92,17,.2],[876,68,12,.9],[824,70,11,1.4],[878,106,9,.5],[946,150,17,.6],[972,128,12,1.1],[924,128,11,.3],[966,174,10,1.6]])o+=fl(x,y,s,a);
  for(const [x,y,s] of [[852,52,3.6],[838,46,2.8],[896,54,3],[958,110,3.4],[986,150,3],[940,108,2.6]])o+=bud(x,y,s);
  /* single flowers drifting off to the left, more of them near the clusters */
  for(let i=0;i<18;i++){const x=770-Math.pow(r(),1.35)*700,y=18+r()*284,s=4+r()*6;o+=r()<.22?bud(x,y,s*.45):fl(x,y,s,r()*Math.PI);}
  return o;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-forgetmenot')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${fmPatBody(seed)}</g></svg>`;
})(czPatSVG);

/* ── the crown for the leader's portrait: flowers along the band the laurel wreath follows, a leaf between each, and
   the wreath's ribbons down the back of the head ── */
const FM_PT='w30',FM_W=30,FM_CROWNS=new Map();
if(PT_ROW_BY.w&&Array.isArray(PT_ROW_BY.w[2])&&PT_ROW_BY.w[2].length===FM_W)PT_ROW_BY.w[2].push('Forget-me-not crown');
PT_HAT_S[FM_W]=.96;
PT_LOCK[FM_PT]=['Invite a friend to found a nation, an ambition on your Nation page',n=>tutLcOf(n).includes('rec')];
function fmCrown(bk){
  const k=ptR2(bk);if(FM_CROWNS.has(k))return FM_CROWNS.get(k);
  const P=ptQ([35.2+bk*.6,39.2],[46.6,29.6],[61.8,31.6],7);let fl='',ct='',lv='';
  P.forEach((p,i)=>{const s=i%2?1.9:2.4;fl+=fmFlowerD(p.x,p.y,s,(i*.7)%1.26,cvF);ct+=ptC(p.x,p.y,s*.3);
    if(i<P.length-1){const m=P[i+1];lv+=ptLeaf((p.x+m.x)/2,(p.y+m.y)/2-.6,p.a-130,3.6,1)+ptLeaf((p.x+m.x)/2,(p.y+m.y)/2+.4,p.a+120,3,.85);}});
  const rb=`M${cvF(36+bk*.6)} 39.4C${cvF(32.6+bk*.6)} 43 32.8 47.4 30.4 52.4C31.4 52.8 32.2 53 33 52.8C34.2 48.8 35 45 ${cvF(37.4+bk*.6)} 40.4ZM${cvF(36.2+bk*.6)} 39.8C35.6 44.6 36.6 49.6 35.4 55.6C36.4 55.8 37.2 55.6 37.8 55.2C38.4 50 37.8 45 ${cvF(37.8+bk*.6)} 40Z`;
  const out=[ptK(rb),ptL(rb,.5,.85),ptL(`M${cvF(P[0].x)} ${cvF(P[0].y)}Q46.6 29.6 61.8 31.6`,.5,.75),ptK(lv),ptL(lv,.4,.85),ptK(fl),ptL(fl,.35,.9),`<path class="f" d="${ct}"/>`];
  if(FM_CROWNS.size>40)FM_CROWNS.clear();FM_CROWNS.set(k,out);return out;
}
ptBust=(f=>function(seed,look,old){
  const L=look||{};if(L.w!==FM_W)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,w:0},old),c=fmCrown(ptBase(seed).bk);
  return {...o,lay:o.lay+c.join(''),list:[...o.list,...c],s:PT_HAT_S[FM_W]};
})(ptBust);
/* its chip beside the ambition's rewards: three flowers on a band */
TUT_PT_ART[FM_PT]=(()=>{const f=v=>(+v).toFixed(2),fl=(x,y,r)=>`<path d="${fmFlowerD(x,y,r,.3,f)}" fill="#7f78e0"/><circle cx="${x}" cy="${y}" r="${f(r*.3)}" fill="#f3c64a"/>`;
  return `<svg class="tut-pt-i" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M2.5 17Q12 6.5 21.5 17" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>${fl(5,14,3.4)+fl(12,9.6,4)+fl(19,14,3.4)}</svg>`;})();

/* ── the materials above the storage limit: the record may hold that much over it once the task is paid ── */
xsMax=(f=>function(n){let x=0;try{const lc=tutLcOf(n);for(const s of TUT_ALL)if(s.xs&&lc.includes(s.k))x+=Math.max(0,...Object.values(s.gift||{}).map(v=>+v||0));}catch(e){x=0;}
  return f.apply(this,arguments)+x;})(xsMax);

/* the browser tests' window into it */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.fm={fmPatBody,fmCrown,xsMax:n=>xsMax(n),tutRw:s=>tutRw(s),rec:()=>TUT_BY.rec};}catch(e){}
