/* ───────── more heraldry: five shields, five tinctures, three divisions and two lines (17 December 2026) ─────────
   The owner chose these from a sheet drawn with the arms' own renderer (16 December 2026) and asked for all of them.
     shields     the Pavise, a crossbowman's standing shield, its ridge proud at top and foot (earned with Curtain
                 Wall); the Dipylon, the figure-of-eight shield of Bronze Age Greece (free); the Capsule, a re-entry
                 capsule, narrow at the hatch and broad at its heat shield (earned with One Small Step); the Baroque, a
                 palace cartouche with gilt scrolls (the 1,000-nation gift, CZ_SH_GIFT, in its own file); the
                 Sweetheart, a heart (the Valentine's Pack, in its own file)
     tinctures   Copper, a metal (Seams of Iron); Sanguine, heraldry's blood-red stain (Three Fronts); Indigo (Silk
                 Road); Olive (Magnanimous); Nacre, a pale metal with a slow pearly shimmer (the 1,000-nation gift).
                 Each sits with the earned ones at the end of the row, and falls back to a free neighbour (CZ_TN_FB)
                 on a nation that does not hold it
     divisions   Bendy (of six, and it takes a line), Lozengy, and Vairy: vair in the shield's own two tinctures
     lines       Nebuly, round cloud lobes that swell past their necks, and Dovetailed, tabs that widen at their ends.
                 Both double back along the edge, so they are drawn from a list of corners a period (MH_LNV) rather
                 than the offset of czLnSeg's other lines
   The shields' outlines are drawn in the 100 × 120 box every shield uses; where a charge stands on each is MH_POS. */

/* ── the shields ── */
const MH_SH={
  pavise:'M8,12L41,8.5V3H59V8.5L92,12L87,107L59,110.5V117H41V110.5L13,107Z',
  dipylon:'M50,4C77,4 94,20 94,44A12,12 0 0 0 94,68C94,98 76,116 50,116C24,116 6,98 6,68A12,12 0 0 0 6,44C6,20 23,4 50,4Z',
  capsule:'M36,5H64Q68,5 69,9L91,88Q93,96 90,102Q72,116 50,116Q28,116 10,102Q7,96 9,88L31,9Q32,5 36,5Z',
  baroque:'M50,9C44,3 34,9 24,6C13,3 4,9 6,19C7.5,26 14,26 13.5,33C13,44 9,52 10.5,64C12.5,80 22,92 31,99C39,105 45,109 50,117C55,109 61,105 69,99C78,92 87.5,80 89.5,64C91,52 87,44 86.5,33C86,26 92.5,26 94,19C96,9 87,3 76,6C66,9 56,3 50,9Z',
  heart:'M50,28C50,13 39,4 27,4C13,4 4,15 4,30C4,58 29,82 50,116C71,82 96,58 96,30C96,15 87,4 73,4C61,4 50,13 50,28Z'
};
/* drawn over the tinctures, as the Icicle shield's glints and the Hoplon's rim are: the pavise's ridge, the capsule's
   heat-shield seam and hatch rivets, the cartouche's gilt scrolls and fleuron */
const MH_OVER={
  pavise:'<path d="M41,8.5V110.5M59,8.5V110.5" fill="none" stroke="#000" stroke-opacity=".26" stroke-width="1.1"/><path d="M46,3.8V116.2" stroke="#fff" stroke-opacity=".22" stroke-width="4"/>',
  capsule:'<path d="M9.4,93.5Q30,104 50,104Q70,104 90.6,93.5" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.4"/><path d="M30,16H70" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1.1"/><g fill="#000" fill-opacity=".28"><circle cx="35" cy="11" r="1"/><circle cx="43" cy="11" r="1"/><circle cx="50" cy="11" r="1"/><circle cx="57" cy="11" r="1"/><circle cx="65" cy="11" r="1"/></g>',
  baroque:'<g fill="none" stroke="#b5873f" stroke-width="2.2" stroke-linecap="round" stroke-opacity=".95"><path d="M13.5,31C8.5,30.5 6.5,24 10,19.5C13.5,15 20,17.5 19.5,22.5C19,26 15,26.5 14.2,23.6"/><path d="M86.5,31C91.5,30.5 93.5,24 90,19.5C86.5,15 80,17.5 80.5,22.5C81,26 85,26.5 85.8,23.6"/><path d="M50,9V2.5M46,8.5L41.5,3.5M54,8.5L58.5,3.5" stroke-width="1.8"/></g><circle cx="50" cy="2.2" r="2" fill="#b5873f"/>'
};
/* where the charge stands, [x, y, scale], as czChargePos keeps it for the other shields that need their own */
const MH_POS={pavise:[50,58,.56],dipylon:[50,58,.5],capsule:[50,62,.52],baroque:[50,56,.52],heart:[50,52,.5]};
Object.assign(CZ_SHIELDS,{pavise:'Pavise',dipylon:'Dipylon',capsule:'Capsule',baroque:'Baroque',heart:'Sweetheart'});
/* earned with an achievement, through the same lock as the Pelta and the Engrailed shield (CZ_SH_SHOP, src 'ach') */
CZ_SH_SHOP.pavise='sh-pavise';CZ_SH_SHOP.capsule='sh-capsule';
/* the Sweetheart is sold in the Valentine's Pack (sh-heart, src 'valpack'); the Baroque came in the 1,000-nation gift's
   regalia (n.m1000, m1000Got), kept once chosen like the gifts' shields before it */
CZ_SH_SHOP.heart='sh-heart';CZ_SH_GIFT.baroque=1000;
czShieldPath=(f=>function(s){return MH_SH[s]||f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);if(!a||!MH_OVER[a.s])return h;return h.replace(/(<path d="[^"]*" class="cz-ol"[^>]*\/>)/,m=>m+MH_OVER[a.s]);})(czArmsSVG);
czChargePos=(f=>function(a){
  const p=a&&MH_POS[a.s];if(!p)return f.apply(this,arguments);
  let [x,y,s]=p;if(a.d==='chief'){y+=13;s*=.8;}else if(a.d==='bordure')s*=.8;else if(CZ_ORD[a.d])s*=.92;
  return {x,y,s};
})(czChargePos);

/* ── the tinctures: four earned with achievements here, Nacre with the 1,000-nation gift (its unlock is in that file) ── */
Object.assign(CZ_TINCT,{copper:['Copper','#B87333'],sanguine:['Sanguine','#8C1C13'],indigo:['Indigo','#3B2F8F'],olive:['Olive','#6B7A2A'],nacre:['Nacre','#E9E4F0']});
CZ_METAL.copper=1;CZ_METAL.nacre=1;
Object.assign(CZ_TN_U,{copper:'tn-copper',sanguine:'tn-sanguine',indigo:'tn-indigo',olive:'tn-olive',nacre:'tn-nacre'});
Object.assign(CZ_TN_FB,{copper:'or',sanguine:'gules',indigo:'azure',olive:'vert',nacre:'argent'});
/* Nacre: mother of pearl, pale bands of rose, sky, lilac and sage drifting slowly across it. Like Past Green it moves
   only where the arms are shown as themselves, and keeps still for reduced motion */
function czNacreDef(gid,still){
  const mv=!still&&!mfxRM();
  return `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="180" y2="220" spreadMethod="reflect" gradientTransform="translate(-30 -40)"><stop offset="0" stop-color="#F4EFE6"/><stop offset=".22" stop-color="#E2EDF5"/><stop offset=".42" stop-color="#F0E1F0"/><stop offset=".6" stop-color="#FFFFFF"/><stop offset=".78" stop-color="#E3F1E6"/><stop offset="1" stop-color="#F1E9D8"/>${mv?'<animateTransform attributeName="gradientTransform" type="translate" values="-30 -40;-120 -150;-30 -40" dur="11s" repeatCount="indefinite"/>':''}</linearGradient>`;
}

/* ── the rewards: two shields and four tinctures for achievements that had none ── */
Object.assign(UNLOCKS,{'sh-pavise':{k:'shield',n:'Pavise shield',src:'ach'},'sh-capsule':{k:'shield',n:'Capsule shield',src:'ach'},
  'tn-copper':{k:'tinct',n:'Copper',src:'ach'},'tn-sanguine':{k:'tinct',n:'Sanguine',src:'ach'},'tn-indigo':{k:'tinct',n:'Indigo',src:'ach'},'tn-olive':{k:'tinct',n:'Olive',src:'ach'}});
const MH_ACH=[['war-wall3','sh-pavise'],['sp-moon','sh-capsule'],['land-ore5','tn-copper'],['war-fronts3','tn-sanguine'],['fun-silk','tn-indigo'],['dip-return','tn-olive']];
for(const [a,u] of MH_ACH){const A=ACH_BY_ID[a];if(A&&!A.u){A.u=u;ACH_BY_U[u]=A;}}

/* ── the divisions ── */
Object.assign(CZ_DIVS,{bendy:'Bendy',lozengy:'Lozengy',vairy:'Vairy'});
CZ_LN_NO.lozengy=1;CZ_LN_NO.vairy=1;
/* bendy of six: bends running from dexter chief, every other one in the second tincture; each band a shape of four
   corners whose long sides take the line, so bendy wavy and bendy indented draw as the paly ones do */
const MH_BENDY_W=26,MH_BENDY_U0=-85;
function mhBendy(){const P=(k,t)=>[k+t,t],out=[];for(const i of [1,3,5]){const k1=(MH_BENDY_U0+i*MH_BENDY_W)*Math.SQRT2,k2=(MH_BENDY_U0+(i+1)*MH_BENDY_W)*Math.SQRT2;
  out.push([[...P(k1,-30),1],[...P(k1,150),0],[...P(k2,150),1],[...P(k2,-30),0]]);}return out;}
/* lozengy: two lattices of lozenges that share their edges; the second tincture fills one, the field shows as the other */
const MH_LOZ=(()=>{const w=20,h=24,q=v=>Math.round(v*10)/10;let d='';
  for(let j=-1;j<6;j++)for(let i=-1;i<6;i++){const x=i*w,y=j*h+h/2;d+=`M${q(x)},${q(y-h/2)}L${q(x+w/2)},${q(y)}L${q(x)},${q(y+h/2)}L${q(x-w/2)},${q(y)}Z`;}
  return d;})();
/* vairy: the bells of the game's vair (czFurTile), twice as large, in the second tincture over the field */
const MH_VAIRY=(()=>{const k=2,bell=(x,y)=>`M${x},${y+10*k}L${x+2*k},${y+8*k}V${y+3*k}L${x+5*k},${y+.6*k}L${x+8*k},${y+3*k}V${y+8*k}L${x+10*k},${y+10*k}Z`;let d='';
  for(let r=0;r<7;r++)for(let x=-10*k+(r%2?5*k:0);x<110;x+=10*k)d+=bell(x,r*10*k-4);return d;})();
czDivBody=(f=>function(d,b,sp){
  if(d==='bendy')return mhBendy().map(p=>`<path d="M${p.map(c=>c[0].toFixed(1)+','+c[1].toFixed(1)).join('L')}Z" fill="${b}"/>`).join('');
  if(d==='lozengy')return `<path d="${MH_LOZ}" fill="${b}"/>`;
  if(d==='vairy')return `<path d="${MH_VAIRY}" fill="${b}"/>`;
  return f.apply(this,arguments);
})(czDivBody);
czDivPolys=(f=>function(d){return d==='bendy'?mhBendy():f.apply(this,arguments);})(czDivPolys);
/* the blazon counts bendy's pieces, as it does paly's and barry's: bendy of six, bendy wavy of six */
czBlazon=(f=>function(a){
  const s=f.apply(this,arguments);if(!a||a.d!=='bendy')return s;
  const ln=a.ln&&czHas(CZ_LN,a.ln)?' '+CZ_LN[a.ln].toLowerCase():'',head='bendy'+ln+' ';
  /* czBlazon hands it back with a capital, Bendy */
  return s.toLowerCase().startsWith(head)?s.slice(0,head.length)+'of six '+s.slice(head.length):s;
})(czBlazon);

/* ── the lines: each a list of [t, y] corners for one period, t along the edge (a fraction of the period, and it may
   step back, which is what lets a lobe or a tab overhang) and y across it (a fraction of the depth) ── */
const MH_LNV={
  dovetailed:[[.3,-1],[.2,1],[.8,1],[.7,-1]],
  /* two lobes a period, one each side: arcs of a circle wider than their necks, so they swell like clouds */
  nebuly:(()=>{const r=.3536,h=.25,top=h+r,o=[],N=10;
    for(let i=0;i<=N;i++){const a=(225-270*i/N)*Math.PI/180;o.push([.25+r*Math.cos(a),(h+r*Math.sin(a))/top]);}
    for(let i=1;i<N;i++){const a=(225-270*i/N)*Math.PI/180;o.push([.75+r*Math.cos(a),-(h+r*Math.sin(a))/top]);}
    return o.map(([t,y])=>[Math.round(t*1e4)/1e4,Math.round(y*1e4)/1e4]);})()
};
Object.assign(CZ_LN,{nebuly:'Nebuly',dovetailed:'Dovetailed'});
/* [period, depth, corners a period]: nebuly's depth keeps its lobes round (the lobe's height over its period) */
Object.assign(CZ_LNP,{nebuly:[12,7.25,20],dovetailed:[14,3.2,4]});
czLnSeg=(f=>function(A,B,ln,inw){
  const V=MH_LNV[ln];if(!V)return f.apply(this,arguments);
  const [P,Am]=CZ_LNP[ln],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);if(L<.01)return [[A[0],A[1]],[B[0],B[1]]];
  /* measured along the edge's own direction, left to right or downwards, as the other lines are, so a fess's two
     edges run in step; at a corner inside the shield the depth eases to nothing */
  const ux=dx/L,uy=dy/L,fl=ux<-1e-9||(Math.abs(ux)<=1e-9&&uy<0),cx=fl?-ux:ux,cy=fl?-uy:uy,nx=-cy,ny=cx;
  const s0=A[0]*cx+A[1]*cy,s1=B[0]*cx+B[1]*cy,ds=s1-s0;
  const inS=p=>p[0]>1&&p[0]<99&&p[1]>1&&p[1]<119,ea=inS(A),eb=inS(B),tw=P*.6;
  const pt=(v,y)=>{const u=(v-s0)/ds;let w=1;if(ea)w=Math.min(w,u*L/tw);if(eb)w=Math.min(w,(1-u)*L/tw);const o=Am*y*Math.max(0,w);return [A[0]+dx*u+nx*o,A[1]+dy*u+ny*o];};
  const lo=Math.min(s0,s1),hi=Math.max(s0,s1),ps=[];
  for(let k=Math.floor(lo/P)-1;k*P<hi+P;k++)for(const [t,y] of V){const v=(k+t)*P;if(v>lo+1e-6&&v<hi-1e-6)ps.push([v,y]);}
  if(ds<0)ps.reverse();
  return [[A[0],A[1]],...ps.map(([v,y])=>pt(v,y)),[B[0],B[1]]];
})(czLnSeg);

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.MHP=()=>({MH_SH,MH_POS,MH_ACH,MH_LNV,CZ_SHIELDS,CZ_SH_SHOP,CZ_SH_GIFT,CZ_TINCT,CZ_TN_U,CZ_TN_FB,CZ_METAL,CZ_DIVS,CZ_LN,CZ_LNP,czShOk,czShHow,czTnOk,czArmsSVG,czBlazon,czChargePos,czDivBody,czLnSeg,unlocksOf,unlockHow,ACH_BY_ID});}catch(e){}
