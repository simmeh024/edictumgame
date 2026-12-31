/* ──── the Mountain of Faces, drawn (docs/mountain-of-faces.md) ─────────
   One picture that grows with the work: the bare mountain, the chalk lines, the road, the camp and the forge, the scaffold,
   five blocks blown free, then the five leaders, forehead first, each from the leader's own portrait (ptBust), with the
   expression its nation asked for; eyes, hats and beards, collars, names, lamps. The rock is light on a height map: SVG
   filters read how dark each line of a portrait is as how deep it was cut. That is slow to paint (up to half a second on a
   phone), so mofPic draws it once on a canvas and shows the picture of that, kept by what is on it (mofKey); a flat drawing
   (mofFlat) stands there until it is ready, and everywhere the mountain is small.
   mofScene(o): o = {d: phases finished, frac: how far the next is, W: the two decisions, faces: [{p, x, n}], seams: the
   phases whose gold was struck, dusk: evening}. What moves lies over the picture (live, below). */
(window.EdictumLazy || (window.EdictumLazy = {})).mountain = function (G) {
  'use strict';
  const { S, OBS, reg, esc, ptBust, mofLayers, more, mofW, mofSeams, mofSnap, mofState, mofGave, mofCost, mofTot, mofTotal, mofIron, mofCapOf, mofShareOf, mofLandAt, mofHandsAt, mofLive, mofRewarded, mofLandOf, mofName, allNations, shopDark, gwsHash,
    N, PH, VOTE, ISSUES, TOP, RAR, XPR, DAY, MD, RES, HANDS, c3Strip, stockNow, costText, resName, fmt0, fmtAmt, fmtTime, dayTail, fmtDate, cap1, list, ordinal, nationLink, obsWord, pastAll, backSvg, flagSVG, LP_X, mofPh, sound, mofWall, emblemSVG, czCharge, syncInbox } = G;
  /* where the five stand: centre, top of the portrait's square, scale. The first is the largest and in the middle */
  const MOF_AT=[[478,-8,4.9],[286,112,3.9],[676,92,3.9],[116,222,3.05],[846,212,3.05]];
  let mofSeed=7;const mofRnd=()=>{mofSeed=(mofSeed*16807)%2147483647;return mofSeed/2147483647;},mofF=v=>Math.round(v*10)/10;
  /* a line of rock through the points, uneven by j */
  const mofCrag=(pts,j)=>{let d='M'+pts[0];for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,e]=pts[i],n=5;for(let k=1;k<=n;k++){const t=k/n,r=()=>k<n?(mofRnd()-.5)*j:0;d+=`L${mofF(a+(c-a)*t+r())},${mofF(b+(e-b)*t+r())}`;}}return d;};
  let mofRock=null;
  function mofRocks(){
    if(mofRock)return mofRock;mofSeed=7;
    const peak=mofCrag([[-14,304],[50,236],[112,214],[168,206],[206,130],[262,96],[330,92],[384,34],[470,14],[548,26],[590,78],[650,84],[724,100],[768,186],[842,190],[908,222],[974,290]],14)+'L974,554L-14,554Z';
    let cracks='';for(let i=0;i<26;i++){const x=mofRnd()*960,y=400+mofRnd()*110;cracks+=mofCrag([[x,y],[x+(mofRnd()-.5)*30,y+14+mofRnd()*34]],8);}
    let trees='';for(let i=0;i<150;i++){const x=mofRnd()*980-10,y=478+mofRnd()*58,h=16+mofRnd()*20*(y-440)/60;trees+=`<path d="M${mofF(x)},${mofF(y-h)}l${mofF(h*.26)},${mofF(h)}h${mofF(-h*.52)}z" fill="${['#2f4a3a','#28402f','#3a5a45'][i%3]}"/>`;}
    const far=mofCrag([[-10,360],[120,290],[240,330],[420,250],[640,300],[800,240],[960,310]],14)+'L960,540H0Z';
    /* a block of rock blown free, round each head */
    const blocks=MOF_AT.map(([x,y,k])=>{const w=26*k,t=y+14*k,b=y+84*k;return mofCrag([[x-w,t+w*.5],[x-w*.5,t],[x+w*.45,t+w*.06],[x+w,t+w*.7],[x+w*.92,b-w*.3],[x+w*.4,b],[x-w*.6,b-w*.05],[x-w*1.05,b-w*.6],[x-w,t+w*.5]],9)+'Z';});
    return mofRock={peak,cracks,trees,far,blocks};
  }
  /* ── a leader as stone ── */
  /* the lines of the face as ptBust draws them on a skin colour, and what each expression makes of them: [brow, eye, upper lid,
     lower lid, mouth, one more line]. x: where the brow meets the nose. '' leaves a line out, null keeps it */
  const MOF_LINE=['M57.8 38.9Q','M59.1 41.5Q','M58.9 41.5Q','M59.3 42Q','M61.3 51.5Q'];
  const mofCut=(d,w)=>`<path class="m" d="${d}" stroke-width="${w}"/>`;
  const MOF_CARVE=[null,
   x=>[mofCut(`M57.2 37.7Q60 38.3 ${x} 40.4`,1.35),null,mofCut('M58.8 41.4L62.1 41.7',.95),null,mofCut('M60.7 52.5Q62.3 50.8 64 52',.95),mofCut('M59.8 51Q60.1 52.1 59.6 53.2M62.6 37.4L63.2 39',.32)],
   x=>[mofCut(`M57.6 38.1Q60 36.4 ${x} 37.9`,1),null,null,mofCut('M59 42.3Q60.5 41.2 62 42',.55),mofCut('M58.6 50Q60.8 53.9 64.2 50.9',1),mofCut('M57.3 47.9Q58.4 48.7 58.4 50M57.6 42.9L56.4 43.6',.34)],
   x=>[mofCut(`M57.6 39.4Q60.2 38.4 ${x} 39`,1),'',mofCut('M58.5 41Q60.4 43.2 62.2 41.3',1.15),mofCut('M59.1 42.1L58.4 43.1M60.3 42.6L60.1 43.8M61.5 42.2L61.9 43.2',.5),mofCut('M58.9 50.2Q60.9 53.2 64 51.1',.95),mofCut('M57.6 48.2Q58.6 49 58.6 50.1',.34)],
   x=>[mofCut(`M57.2 36.6Q59.6 33 ${x} 35.6`,1.25),null,mofCut('M58.8 41Q60.5 39.4 62.1 40.8',.8),null,mofCut('M60.9 51.7L64 51.2',.9),mofCut('M58.4 34.2Q60 32.4 61.8 33.2',.4)]];
  const mofBusts=new Map(),mofMarks=new Map();
  /* {d: the silhouette, tr: how it stands, face, hair, dress: its layers, look: without them (a head with no eyes yet)} */
  function mofBust(f){
    const p=f.p||{},L=Object.assign({},p.l||{},{s:1,mf:1}),key=p.s+'|'+JSON.stringify(L)+'|'+(p.o?1:0)+'|'+(f.x|0)+'|'+(more());if(mofBusts.has(key))return mofBusts.get(key);
    /* where the layers of the hair, the beard, the dress and the hat begin and end (mofLayers, 2027-01-02-mountain-page.js) */
    const mk=key.replace(/\|\d+\|\d$/,''),M={},b=mofLayers((k,i)=>{M[k]=i;},()=>ptBust(p.s,L,!!p.o));
    if(M.h!=null)mofMarks.set(mk,M);const m=mofMarks.get(mk)||{h:b.list.length,h2:b.list.length};
    let bx='62.6';const C=MOF_CARVE[f.x|0],at=MOF_LINE.map(s=>b.list.findIndex(h=>h.includes('d="'+s)));
    const br=at[0]>=0&&b.list[at[0]].match(/ ([\d.]+) [\d.]+"/);if(br)bx=br[1];
    const list=b.list.slice(),blank=b.list.slice(),lines=C?C(bx):[];
    at.forEach((i,k)=>{if(i<0)return;if(lines[k]!=null)list[i]=lines[k];if(k===1||k===2||k===3)blank[i]='';});
    if(C&&at[4]>=0)list[at[4]]+=lines[5];
    /* the hair begins after the face (its last line but the clothes'), as h tells for the hair's own pieces */
    const end=m.h2||b.list.length,e2=m.e2||end,x2=m.x2||e2,o={d:b.d,tr:(b.f?'matrix(-1 0 0 1 100 0) ':'')+(b.s!==1?`translate(50 92) scale(${b.s}) translate(-50 -92)`:''),
      blank:blank.slice(0,at[4]>=0?at[4]+3:end).join(''),face:list.slice(0,at[4]>=0?at[4]+3:end).join(''),hair:list.slice(0,e2).join('')+list.slice(x2).join(''),all:list.join('')};
    mofBusts.set(key,o);if(mofBusts.size>60)mofBusts.delete(mofBusts.keys().next().value);return o;
  }
  /* how a head stands in the picture: made larger, or cut off at the chin, by the region's second vote */
  function mofPlace(i,W){let [x,y,k]=MOF_AT[i];if(mofW(W,1)===0){y-=60*k*.1;k*=1.1;}return [x,y,k];}
  const MOF_CSS='.st{color:#aaa399}.st .k{fill:#77716a}.st .s,.st .c{fill:#aaa399}.st .F{fill:#bdb6ab}.st .g{fill:#958e85}.st .l{fill:none;stroke:#c4bdb2}.st .f{fill:none;stroke:#c4bdb2}.st path.f{fill:#c4bdb2;stroke:none}.st .m{fill:none;stroke:#5f5850;stroke-linecap:round}.st .n{fill:none;stroke:#5a544d}.st [fill="#f3dccb"],.st [fill="#f7f0e6"]{fill:#c0b9ae}.st [fill="#a3705a"]{fill:#6d655d}';
  /* the goat, the size of a goat at 1 */
  const MOF_GOAT='<path d="M2 9C2 6.6 3.4 5.6 6 5.7L12.6 5.6L14.6 2.6L13.6 .6L15.2 1.6L16 .2L16.4 2L19 3.4L18.8 4.8L16.6 5.2L16.4 8.2L15.4 10.2L15.8 14.6H14.6L13.8 10.8H6.4L5.4 14.6H4.2L4.2 10.6L2.8 9.6L1.4 11Z"/><path d="M17 5.2L16.8 7.2L16 5.4Z"/>';
  function mofScene(o){
    const R=mofRocks(),d=o.d,W=o.W,F=o.faces||[],up=k=>d>=k,chin=mofW(W,1)===2,polish=up(26),big=mofW(W,1)===0;mofSeed=99;
    const dusk=!!o.dusk,sky=dusk?['#101a35','#3c4a72','#c98d63']:['#6f9cc4','#cfdde4','#f3e3c8'];
    /* how much of head i is out of the rock */
    const out=i=>up(16+i)?1:d===15+i?Math.max(.06,Math.min(1,o.frac||0)):0;
    let heads='',chalk='',blocks='',names='',lamps='';
    for(let i=MOF_AT.length-1;i>=0;i--){
      const [x,y,k]=mofPlace(i,W),f=F[i],r=out(i),at=`translate(${mofF(x-50*k)},${mofF(y)}) scale(${mofF(k*10)/10})`;
      if(up(10+i)&&r<1)blocks+=`<path d="${R.blocks[i]}" fill="#b3aca1"/>`;
      if(!f)continue;const b=mofBust(f);
      if(r>0){const body=up(23)?b.all:up(22)?b.hair:up(21)?b.face:b.blank;
        heads+=`<g${r<1?` clip-path="url(#mof-r${i})"`:''}><g mask="url(#mof-fade)" transform="${at}"><g filter="url(#mof-head)"><g class="st" transform="${b.tr}"><path d="${b.d}" class="s"/>${body}</g></g></g></g>`;}
      if(up(2)&&r<1)chalk+=`<g transform="${at}" mask="url(#mof-fade)"><path transform="${b.tr}" d="${b.d}" fill="none" stroke="#fffdf4" stroke-opacity=".88" stroke-width="${mofF(26/k)/10}" stroke-dasharray="${mofF(60/k)/10} ${mofF(34/k)/10}"/></g>`;
      if(up(25)&&f.n){const t=String(f.n).toUpperCase(),w=[190,150,150,150,150][i],fs=Math.min([17,14,14,13,13][i],w/(t.length*.72)),ny=[446,470,470,498,498][i];
        names+=`<g><rect x="${mofF(x-w/2-8)}" y="${ny-15}" width="${w+16}" height="22" rx="2" fill="#b9b2a6"/><rect x="${mofF(x-w/2-8)}" y="${ny-15}" width="${w+16}" height="22" rx="2" fill="none" stroke="#6f685f" stroke-opacity=".7"/><text x="${mofF(x)}" y="${ny+mofF(fs*.36)-4}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="${mofF(fs)}" letter-spacing=".08em" fill="#f3ecdd" transform="translate(.8,.9)">${esc(t)}</text><text x="${mofF(x)}" y="${ny+mofF(fs*.36)-4}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="${mofF(fs)}" letter-spacing=".08em" fill="#4c463f">${esc(t)}</text></g>`;}
      if(up(29))lamps+=`<ellipse cx="${mofF(x+4*k)}" cy="${mofF(y+68*k)}" rx="${mofF(34*k)}" ry="${mofF(50*k)}" fill="url(#mof-lamp)" opacity="${dusk?.95:.2}"/><circle cx="${mofF(x+6*k)}" cy="${mofF(y+(chin?70:84)*k)}" r="${mofF(.9*k)}" fill="#ffe9a8"/>`;
    }
    /* the scaffold, fixed to the cliff behind the heads */
    let scaf='';
    if(up(7)&&!up(27)){const top=up(8)?96:290;let v='',h='',x2='';for(let x=36;x<940;x+=48)v+=`M${x},480V${top}`;for(let y=462;y>=top;y-=28)h+=`M20,${y}H940`;for(let x=36,i=0;x<890;x+=96,i++)for(let y=462-28*(i%2);y>top+28;y-=84)x2+=`M${x},${y}l48,-28`;
      scaf=`<g clip-path="url(#mof-in)" fill="none"><path d="${v+h}" stroke="#2a1e12" stroke-opacity=".35" stroke-width="3" transform="translate(3,4)"/><path d="${v}" stroke="#7d5a34" stroke-width="2.4"/><path d="${h}" stroke="#94703f" stroke-width="2.8"/><path d="${x2}" stroke="#6b4c2b" stroke-width="1.4"/></g>`;}
    /* gold, where a seam was struck */
    const veins=[[[566,396],[584,360],[572,330],[592,300]],[[188,300],[204,262],[196,236],[222,204]],[[768,360],[752,322],[770,296],[762,262]]];
    const gold=(o.seams||[]).map(i=>{mofSeed=31+i*7;const l=mofCrag(veins[i],16);return `<path d="${l}" fill="none" stroke="#7a5310" stroke-width="6" stroke-linejoin="round"/><path d="${l}" fill="none" stroke="#f0c14a" stroke-width="3.4" stroke-linejoin="round"/><path d="${l}" fill="none" stroke="#fff3c0" stroke-width="1" stroke-linejoin="round"/>`;}).join('');
    /* what stands at the foot */
    const hut=(x,y,s,c,extra)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0V-13H26V0Z" fill="${c}"/><path d="M-3,-12L13,-23L29,-12Z" fill="#5c3d26"/><path d="M10,0V-8H16V0Z" fill="#2c1f15"/>${extra||''}</g>`;
    let foot='';
    if(up(3))foot+=`<path d="M-10,534L150,522L64,508L214,500L140,488L262,482" fill="none" stroke="#5d5343" stroke-width="8" stroke-linejoin="round"/><path d="M-10,534L150,522L64,508L214,500L140,488L262,482" fill="none" stroke="#c9b692" stroke-width="5.4" stroke-linejoin="round"/>`;
    if(up(4)&&!up(28))foot+=hut(26,502,.95,'#a8845a')+hut(58,494,.8,'#9a7750')+hut(84,532,1.1,'#b08d62')+hut(182,530,1,'#a8845a');
    if(up(5)&&!up(28))foot+=hut(232,526,1.1,'#7c6a5c',`<path d="M20,-18V-36H26V-14Z" fill="#574a40"/><path d="M23,-40c-7,-6 6,-9 0,-16c-5,-7 6,-9 2,-17" fill="none" stroke="${dusk?'#8c8f9c':'#e9e4da'}" stroke-opacity=".8" stroke-width="4" stroke-linecap="round"/><path d="M9,-1V-9H17V-1Z" fill="#ff9d3b"/>`);
    if(up(9)&&!up(15))foot+=`<g transform="translate(884,520)"><path d="M0,0V-17H34V0Z" fill="#8d877d"/><path d="M-4,-16H38L32,-25H2Z" fill="#6d665c"/><path d="M13,0V-10H21V0Z" fill="#2b2622"/><path d="M36,0V-46" stroke="#4a3624" stroke-width="2"/><path d="M36,-46L54,-40L36,-34Z" fill="#c0392b"/></g>`;
    if(up(10)&&!up(28)){const n=up(15)?1:Math.min(5,d-9);let rub='';mofSeed=5;for(let i=0;i<n*16;i++){const x=300+mofRnd()*(90+n*64),y=528-mofRnd()*(10+n*3),s=5+mofRnd()*9;rub+=`<path d="M${mofF(x)},${mofF(y)}l${mofF(s*.6)},${mofF(-s*.8)}l${mofF(s*.9)},${mofF(s*.2)}l${mofF(s*.2)},${mofF(s*.7)}z" fill="${['#8f887d','#a29b90','#7b746a'][i%3]}"/>`;}foot+=rub;}
    if(up(15)&&!up(28))foot+=`<path d="M300,532H960" stroke="#3b332b" stroke-width="2"/><path d="M300,536H960" stroke="#3b332b" stroke-width="1.4" stroke-dasharray="3 7"/>`+[0,1,2,3].map(i=>`<g transform="translate(${600+i*46},530)"><path d="M0,-4L4,-17H34L38,-4Z" fill="#6a4a33"/><path d="M5,-17L12,-25L20,-21L27,-26L33,-17Z" fill="#a29b90"/><circle cx="9" cy="-1" r="3.4" fill="#26201b"/><circle cx="29" cy="-1" r="3.4" fill="#26201b"/></g>`).join('');
    const rope=up(6)&&!up(27)?`<path d="M622,506L590,82" stroke="#2c2620" stroke-width="1.6"/><path d="M586,70h10v14h-10z" fill="#54402c"/><g transform="translate(${mofF(604+(d%3)*4)},${mofF(270+(d%3)*52)})"><path d="M-8,0H8L5,13H-5Z" fill="#54402c"/><path d="M-8,0Q0,-14 8,0" fill="none" stroke="#2c2620" stroke-width="1.4"/><path d="M-6,0L-2,-5L3,-3L6,0Z" fill="#a29b90"/></g>`:'';
    const goat=up(8)?`<g transform="translate(${up(27)?'500,2':'392,259'}) scale(1.15)" fill="${dusk?'#d9d4c8':'#fbf8f0'}" stroke="#3a332b" stroke-width=".5">${MOF_GOAT}</g>`:'';
    /* the stair and the terrace in front */
    let stair='';if(up(28)){for(let i=0;i<9;i++){const y=540-i*5.4,w=86-i*5;stair+=`<path d="M${mofF(480-w)},${mofF(y)}H${mofF(480+w)}V${mofF(y-5.4)}H${mofF(480-w)}Z" fill="${i%2?'#b7afa2':'#cbc4b8'}"/>`;}
      stair=`<path d="M300,496H660V506H300Z" fill="#8d867b"/><path d="M300,496H660V499H300Z" fill="#d8d1c5"/>${Array.from({length:19},(_,i)=>`<path d="M${304+i*19.6},496v-9" stroke="#cbc4b8" stroke-width="3"/>`).join('')}<path d="M300,486H660" stroke="#d8d1c5" stroke-width="2.6"/>`+stair+`<path d="M394,540L442,494M566,540L518,494" stroke="#3b332b" stroke-width="2.2"/>`;}
    let fete='';if(up(30)){const c=['#c0392b','#e2b13c','#2f6f9f','#3f8a55','#8e5aa0'];for(let i=0;i<24;i++){const x=300+i*15,t=(i%8)/7;fete+=`<path d="M${mofF(x)},${mofF(487+Math.sin(t*Math.PI)*5)}h9l-4.5,10z" fill="${c[i%5]}"/>`;}for(const x of [372,584])fete+=`<path d="M${x},506V402" stroke="#4a3624" stroke-width="2.4"/><path d="M${x},402q9,-5 18,0t18,0v15q-9,5 -18,0t-18,0z" fill="${x<450?'#2f6f9f':'#c0392b'}"/>`;
      fete+=[[214,58],[236,46],[640,40],[664,52],[688,38],[806,120]].map(([x,y])=>`<path d="M${x},${y}q5,-6 9,0q4,-6 9,0" fill="none" stroke="${dusk?'#cfd6e6':'#2c2f38'}" stroke-width="1.8" stroke-linecap="round"/>`).join('');}
    const clips=MOF_AT.map((p,i)=>{const r=out(i);if(!(r>0&&r<1))return '';const [x,y,k]=mofPlace(i,W),b=y+(-4+(chin?72:98)*r)*k;mofSeed=77+i;return `<clipPath id="mof-r${i}"><path d="M${x-70*k},-80H${x+70*k}V${mofF(b)}${mofCrag([[x+70*k,b],[x+20*k,b+3*k],[x-20*k,b-2*k],[x-70*k,b+2*k]],12).replace('M','L')}Z"/></clipPath>`;}).join('');
    const low=chin?[.6,.68]:[.62,.9];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540"><style>${MOF_CSS}</style><defs>
  <linearGradient id="mof-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
  <linearGradient id="mof-fd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="${low[0]}" stop-color="#fff"/><stop offset="${low[1]}" stop-color="#000"/></linearGradient><mask id="mof-fade" maskUnits="userSpaceOnUse" x="-30" y="-30" width="160" height="140"><rect x="-30" y="-12" width="160" height="112" fill="url(#mof-fd)"/></mask>
  <linearGradient id="mof-sh" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#fff2d8" stop-opacity=".26"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1d2533" stop-opacity=".42"/></linearGradient>
  <radialGradient id="mof-lamp"><stop offset="0" stop-color="#ffe6ae" stop-opacity=".62"/><stop offset=".45" stop-color="#ffc068" stop-opacity=".3"/><stop offset="1" stop-color="#ffc068" stop-opacity="0"/></radialGradient>
  <clipPath id="mof-in"><path d="${R.peak}"/></clipPath>${clips}
  <filter id="mof-rel" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .62 .62 .62 0 -.35" result="h0"/><feGaussianBlur in="h0" stdDeviation="1.1" result="h"/><feTurbulence type="fractalNoise" baseFrequency=".013 .03" numOctaves="5" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.1 0 0 0 -.1" result="na"/><feComposite in="h" in2="na" operator="arithmetic" k1="0" k2="1" k3=".34" k4="0" result="hm"/><feDiffuseLighting in="hm" surfaceScale="13" diffuseConstant="1.12" lighting-color="#f6ead6" result="lit"><feDistantLight azimuth="228" elevation="48"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="1.1" k2="0" k3=".08" k4="0" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in"/></filter>
  <filter id="mof-head" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .5 .5 .5 0 -.2" result="h0"/><feGaussianBlur in="h0" stdDeviation=".32" result="h"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.8" result="v"/><feGaussianBlur in="SourceAlpha" stdDeviation="9" result="v2"/><feComposite in="v" in2="v2" operator="arithmetic" k2=".5" k3=".62" result="v3"/><feTurbulence type="fractalNoise" baseFrequency=".05 .11" numOctaves="4" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 -.1" result="na"/><feComposite in="h" in2="v3" operator="arithmetic" k2=".34" k3=".48" result="a"/><feComposite in="a" in2="na" operator="arithmetic" k2="1" k3="${polish?.03:.1}" result="hm"/><feDiffuseLighting in="hm" surfaceScale="11.5" diffuseConstant="${polish?1.28:1.18}" lighting-color="#f8ecd8" result="lit"><feDistantLight azimuth="228" elevation="46"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="1.14" k3=".08" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in"/></filter>
  <filter id="mof-lift" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="5"/><feOffset dx="9" dy="9"/><feComponentTransfer><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <rect width="960" height="540" fill="url(#mof-sky)"/>${dusk?Array.from({length:46},(_,i)=>`<circle cx="${(i*211)%960}" cy="${(i*67)%190}" r="${i%5?.8:1.4}" fill="#fff" opacity="${.35+(i%4)*.15}"/>`).join(''):''}<path d="${R.far}" fill="${dusk?'#4b5877':'#9fb0bd'}"/>
  <g filter="url(#mof-rel)"><path d="${R.peak}" fill="#a39c92"/>${blocks}<path d="${R.cracks}" fill="none" stroke="#8d867c" stroke-width="1.6"/></g>${gold}${scaf}${rope}<g filter="url(#mof-lift)">${heads}</g>${chalk}<path d="${R.peak}" fill="url(#mof-sh)"/>${R.trees}${foot}${stair}${dusk?`<rect width="960" height="540" fill="#0c1433" opacity="${up(29)?.5:.36}"/>`:''}${lamps}${names}${goat}${fete}</svg>`;
  }
  /* the mountain small and flat: a card, a front page. The heads are shapes in three tones */
  function mofFlat(o){
    const R=mofRocks(),d=o.d,W=o.W,F=o.faces||[],up=k=>d>=k,chin=mofW(W,1)===2;let h='',c='';
    for(let i=MOF_AT.length-1;i>=0;i--){const f=F[i],[x,y,k]=mofPlace(i,W);if(!f)continue;const b=mofBust(f),t=`translate(${mofF(x-50*k)},${mofF(y)}) scale(${mofF(k*10)/10})`;
      if(up(16+i))h+=`<g transform="${t}"><g transform="${b.tr}" clip-path="url(#mof-f${chin?1:0})"><path d="${b.d}" fill="#6f685f" transform="translate(1.6,1.6)" opacity=".6"/><g class="mof-st">${up(23)?b.all:up(22)?b.hair:up(21)?b.face:`<path d="${b.d}" class="s"/>`}</g></g></g>`;
      else if(up(2))c+=`<g transform="${t}"><path transform="${b.tr}" d="${b.d}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".9" stroke-dasharray="2.4 1.6"/></g>`;}
    return `<svg class="mof-flat" viewBox="0 0 960 540" aria-hidden="true"><clipPath id="mof-f0"><path d="M-30-30H130V84L98 88L60 86L20 89L-30 85Z"/></clipPath><clipPath id="mof-f1"><path d="M-30-30H130V62L98 64L60 63L20 66L-30 62Z"/></clipPath><rect width="960" height="540" fill="#a9c3d6"/><path d="${R.far}" fill="#9fb0bd"/><path d="${R.peak}" fill="#a39c92"/><path d="M590,78L650,84L724,100L768,186L842,190L908,222L960,286V540H560L620,300Z" fill="#8b847a" opacity=".55"/>${h}${c}${R.trees}</svg>`;
  }
  /* for the newspaper, whose dots swallow anything between light and dark: white heads on a dark rock, in black lines
     (.mof-pr), three to two like its plates. boom: the blast it is about, 0 to 4 */
  function mofPrint(o,boom){
    const R=mofRocks(),d=o.d,W=o.W,F=o.faces||[],up=k=>d>=k,chin=mofW(W,1)===2;let h='';
    for(let i=MOF_AT.length-1;i>=0;i--){const f=F[i],[x,y,k]=mofPlace(i,W);if(!f)continue;const b=mofBust(f),t=`translate(${mofF(x-50*k)},${mofF(y)}) scale(${mofF(k*10)/10})`;
      if(up(16+i))h+=`<g transform="${t}"><g transform="${b.tr}" clip-path="url(#mof-f${chin?1:0})"><path d="${b.d}" fill="#111" transform="translate(2.4,1.2)"/><path d="${b.d}" fill="#fff" stroke="#000" stroke-width="3.4" stroke-linejoin="round"/><g class="mof-pr">${up(23)?b.all:up(22)?b.hair:up(21)?b.face:''}</g></g></g>`;
      else if(up(2))h+=`<g transform="${t}"><path transform="${b.tr}" d="${b.d}" fill="none" stroke="#fff" stroke-width="2.2" clip-path="url(#mof-f0)"/></g>`;}
    let bang='';if(boom>=0&&MOF_AT[boom]){const [x,y,k]=MOF_AT[boom],cx=Math.max(210,Math.min(750,x)),cy=y+50*k,pt=(r,n,a0)=>Array.from({length:n},(_,i)=>{const a=a0+i*2*Math.PI/n,q=r*(i%2?.62:1)*(1+((i*37)%10-5)/34);return mofF(cx+Math.cos(a)*q*1.25)+','+mofF(cy+Math.sin(a)*q);}).join(' ');
      bang=`<polygon points="${pt(215,26,.1)}" fill="#111"/><polygon points="${pt(190,26,.1)}" fill="#fff"/><text x="${cx}" y="${mofF(cy+34)}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="104" fill="#111" transform="rotate(-6 ${cx} ${mofF(cy)})">BOOM</text>`+Array.from({length:14},(_,i)=>{const a=i*.449+.2,r=235+(i*53)%70;return `<path d="M${mofF(cx+Math.cos(a)*r*1.2)},${mofF(cy+Math.sin(a)*r*.8)}l9,-11l13,3l4,11l-11,9z" fill="${i%2?'#111':'#fff'}" stroke="#111" stroke-width="2"/>`;}).join('');}
    return `<svg viewBox="42 0 876 584"><clipPath id="mof-f0"><path d="M-30-30H130V84L98 88L60 86L20 89L-30 85Z"/></clipPath><clipPath id="mof-f1"><path d="M-30-30H130V62L98 64L60 63L20 66L-30 62Z"/></clipPath><rect x="0" y="-60" width="960" height="640" fill="#fff"/><path d="${R.peak}" fill="#7a7a7a"/><path d="M590,78L650,84L724,100L768,186L842,190L908,222L960,286V540H560L620,300Z" fill="#666"/><path d="${R.peak}" fill="none" stroke="#111" stroke-width="5"/>${h}${R.trees.replace(/fill="#\w+"/g,'fill="#111"')}<rect x="0" y="536" width="960" height="44" fill="#111"/>${bang}</svg>`;
  }
  /* ── the picture, painted once ── */
  const mofShots=new Map();let mofBusy='';
  const mofDusk=()=>{try{return shopDark();}catch(e){return false;}};
  /* what is on the picture, for a tally */
  function mofFaces(T){
    const live=id=>{const x=T.who.find(w=>w.id===id)||allNations().find(w=>w.id===id);return x&&(x.n&&x.n.name||x.name)||'';};
    if(T.cv)return T.cv.f.map(f=>({i:f.i,p:f.p,x:f.x,l:f.l,n:live(f.i)}));
    return T.who.slice(0,5).map(x=>{const s=mofSnap(x);return {i:s.i,p:s.p,x:s.x,l:s.l,n:s.n};});
  }
  function mofArt(T,rid){
    const L=mofSeams(rid||reg().id);
    return {d:T.done,frac:T.done>=15&&T.done<20?Math.round(T.frac*10)/10:0,W:T.W,faces:mofFaces(T),seams:[0,1,2].filter(i=>T.done>L[i]),dusk:mofDusk()};
  }
  /* the newer pieces of a portrait come from a file of their own (2026-12-19-portrait-ten.js): a picture drawn before it is in
     is drawn again after */
  const mofKey=o=>JSON.stringify([o.d,o.frac,o.W,o.seams,o.dusk?1:0,more(),o.faces.map(f=>[f.p.s,f.p.l||0,f.p.o||0,f.x|0,o.d>=25?f.n:0])]);
  function mofPaint(o,key){
    if(mofBusy===key||mofShots.has(key))return;mofBusy=key;
    const wide=Math.min(1440,Math.max(720,Math.round((window.innerWidth||960)*(window.devicePixelRatio||1)))),im=new Image(),done=u=>{if(mofBusy===key)mofBusy='';if(!u)return;mofShots.set(key,u);
      if(mofShots.size>6){const [k,v]=mofShots.entries().next().value;mofShots.delete(k);if(v.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(v),4000);}
      for(const el of document.querySelectorAll('[data-mof-pic]'))if(el.dataset.mofPic===mofHashOf(key)){el.innerHTML=mofImg(u,1);}};
    const svg=mofScene(o).replace('width="960" height="540">',`width="${wide}" height="${Math.round(wide*.5625)}">`),src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    im.onload=()=>{try{const c=document.createElement('canvas');c.width=wide;c.height=Math.round(wide*.5625);c.getContext('2d').drawImage(im,0,0,c.width,c.height);c.toBlob(b=>done(b?URL.createObjectURL(b):src),'image/webp',.86);}catch(e){done(src);}};
    im.onerror=()=>done('');im.src=src;
  }
  const mofHashOf=k=>gwsHash(k).toString(36);
  const mofImg=(u,fresh)=>`<img src="${u}" alt="" width="960" height="540"${fresh?' class="mof-in"':''}>`;
  /* the picture for a page: the painted one, or the flat one until it is painted */
  function mofPic(T,rid){
    const o=mofArt(T,rid),key=mofKey(o),u=mofShots.get(key);if(!u)setTimeout(()=>mofPaint(o,key),30);
    return `<span class="mof-pic" data-mof-pic="${mofHashOf(key)}" aria-hidden="true">${u?mofImg(u):mofFlat(o)}</span>`;
  }
  /* a head by itself, for the picker of an expression: the leader's own, with each */
  const mofHead=(f,x)=>{const b=mofBust(Object.assign({},f,{x}));return `<svg class="mof-hd" viewBox="22 14 56 58" aria-hidden="true"><g class="mof-st" transform="${b.tr}"><path d="${b.d}" class="s"/>${b.all}</g></svg>`;};

  /* ── the page: the mountain across it, with who stands where; what there is to do (give, press, choose an expression) on
     the left, the race, the prizes and the rules on the right; then the thirty phases and the seven wonders before it ── */
  const place=k=>['first','second','third','fourth','fifth'][k]||ordinal(k+1),low=t=>t.replace(/^[A-Z]/,c=>c.toLowerCase());
  const medal=k=>`<span class="wd-mt mof-mt mof-mt${k+1}">${ordinal(k+1)}</span>`;
  function row(T,open){
    if(!T.who.length)return '<p class="hint mof-none">Nobody has given anything yet, so the mountain still looks like itself. The first five nations to give are chalked on it at once.</p>';
    const faces=mofFaces(T);
    return `<ol class="mof-row" aria-label="The faces, from left to right">${[3,1,0,2,4].filter(i=>faces[i]).map(i=>{const f=faces[i],x=T.who.find(w=>w.id===f.i);return `<li class="${x&&x.me?'me':''}">${medal(i)}<b>${f.n?esc(f.l):'A leader whose nation is no more'}</b><span class="hint">${f.n?nationLink(f.i,f.n,!!(x&&x.me)):''}</span></li>`;}).join('')}</ol>`;
  }
  /* ── what moves, over the picture: the forge's smoke, stone falling from under the chisels, the fuse, birds, the lamps, and
     fireworks for three days after the unveiling. Drawn in the picture's own measure (960 × 540); nothing of it is needed to
     read the page, and none of it is there with reduced motion (mountain.css) ── */
  function live(T,now){
    const d=T.done,W=T.W,dusk=mofDusk();let h='';
    if(d>=5&&d<28)h+=[0,1,2].map(i=>`<circle class="mof-smk" style="--d:${i*1.7}s" cx="257" cy="480" r="7" fill="${dusk?'#9a9dab':'#f4f0e8'}"/>`).join('');
    const at=d>=15&&d<20?[d-15]:d>=20&&d<26?[0,1,2,3,4]:[];
    for(const i of at){if(!T.who[i])continue;const [x,y,k]=mofPlace(i,W),b=y+(d<20?(-4+(mofW(W,1)===2?72:98)*Math.max(.12,T.frac)):[41,30,86,60,86,60][d-20]||60)*k,n=at.length>1?3:9;
      for(let j=0;j<n;j++){const a=((j*37+i*13)%60-30)*k/3;h+=`<path class="mof-chp" style="--d:${((j*.37+i*.53)%2.6).toFixed(2)}s;--x:${(((j*29+i*11)%40)-20)}px" d="M${mofF(x+a)},${mofF(b)}l${3+j%3},-3l3,${3+j%2}l-4,2z" fill="${j%3?'#d9d2c5':'#8d867b'}"/>`;}
      h+=`<ellipse class="mof-dst" style="--d:${i*.4}s" cx="${mofF(x)}" cy="${mofF(Math.min(500,b+26*k))}" rx="${mofF(17*k)}" ry="${mofF(6*k)}" fill="#efe8da"/>`;}
    if(T.ready){const i=d-9,[x,y,k]=MOF_AT[i]||MOF_AT[0],b=y+52*k;const c=`M900,500Q${mofF((900+x)/2)},${mofF(b+120)} ${mofF(x)},${mofF(b)}`;h+=`<path class="mof-cord" d="${c}"/><path class="mof-fuse" d="${c}" pathLength="100"/><g transform="translate(${mofF(x)},${mofF(b)})"><circle class="mof-tnt" r="26" fill="#ff7a2f"/>${[-9,-3,3].map(a=>`<path d="M${a},-10h5v20h-5z" fill="#c0392b" stroke="#5a1710" stroke-width=".8"/>`).join('')}<path d="M-10,-3h20v5h-20z" fill="#3a2c1c"/></g>`;}
    if(d>=29&&dusk)for(let i=0;i<5;i++){const [x,y,k]=mofPlace(i,W);h+=`<ellipse class="mof-lit" style="--d:${i*.9}s" cx="${mofF(x)}" cy="${mofF(y+62*k)}" rx="${mofF(30*k)}" ry="${mofF(44*k)}" fill="#ffc65c"/>`;}
    if(d>=N)h+=[0,1,2].map(i=>`<g class="mof-brd" style="--d:${i*7}s;--y:${40+i*34}px"><path d="M0,0q7,-8 12,0q5,-8 12,0" fill="none" stroke="${dusk?'#cfd6e6':'#2c2f38'}" stroke-width="2" stroke-linecap="round"/></g>`).join('');
    if(d>=N&&T.at&&now-T.at<3*DAY)h+=[[120,90],[250,50],[470,-2],[700,46],[850,96]].map(([x,y],i)=>`<g transform="translate(${x},${y+34})"><g class="mof-fwk" style="--d:${(i*.83%2.6).toFixed(2)}s">${Array.from({length:12},(_,j)=>{const a=j*Math.PI/6,c=['#ffd45e','#ff8d6b','#8fd0ff','#c9f29b','#ffb3e0'][i];return `<path d="M${mofF(Math.cos(a)*10)},${mofF(Math.sin(a)*10)}L${mofF(Math.cos(a)*34)},${mofF(Math.sin(a)*34)}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;}).join('')}</g></g>`).join('');
    return h?`<svg class="mof-live" viewBox="0 0 960 540" aria-hidden="true">${h}</svg>`:'';
  }
  /* a tag on each head, for whoever points at it (the row under the picture says the same to everyone) */
  function tags(T){
    if(T.done<2)return '';return mofFaces(T).map((f,i)=>{const [x,y,k]=mofPlace(i,T.W);return `<span class="mof-hot" style="left:${((x-24*k)/9.6).toFixed(1)}%;top:${(Math.max(0,y+12*k)/5.4).toFixed(1)}%;width:${(48*k/9.6).toFixed(1)}%;height:${(74*k/5.4).toFixed(1)}%" aria-hidden="true"><span><b>${ordinal(i+1)}</b> ${esc(f.n?f.l:'A leader whose nation is no more')}${f.n?`<i>${esc(f.n)}</i>`:''}</span></span>`;}).join('');
  }
  /* the thirty phases as one strip: what is done, where it blew up, where there was gold, where the region decides */
  function strip(T,seams){
    return `<div class="mof-tk" aria-hidden="true">${PH.map((_,i)=>{const p=mofPh(i,T.W),dn=i<T.done,b=mofHandsAt(i,T.W,0,1)>0,g=dn&&seams.includes(i),v=VOTE.findIndex(x=>x.at===i+1);return `<i class="${dn?'dn':i===T.done?'nw':''}${b?' bl':''}${g?' au':''}" title="${i+1}. ${esc(p[0])}${g?' (gold)':''}"${i===T.done?` style="--p:${(T.frac*100).toFixed(0)}%"`:''}></i>${v>=0?'<em title="The region decides"></em>':''}`;}).join('')}</div>
      <p class="mof-key hint"><span><i class="dn"></i>finished</span><span><i class="bl"></i>blasted</span>${seams.some(i=>i<T.done)?'<span><i class="dn au"></i>gold found</span>':''}<span><em></em>the region decides</span></p>`;
  }
  /* ── the wall under the picture: a stone for every nation that gave, its emblem cut into it (mofWall); this nation's own is
     inlaid with gold, and falls into place when it is new. The wall behind them is of blank stones (mountain.css) ── */
  const STONE=['#b0a89a','#a69e91','#b7afa2','#9f978a','#aca396'];
  function cut(c,me){
    const one=col=>c[0]===':'?`<text x="50" y="${c.length>2?69:73}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="${c.length>2?54:68}" fill="${col}">${esc(c.slice(1))}</text>`:/^c-/.test(c)?czCharge(c.slice(2),col,col,true):emblemSVG(c,50,50,42,col);
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(3 3.4)" opacity=".7">${one('#efe8da')}</g>${one(me?'#c08a1e':'#575047')}</svg>`;
  }
  function wall(T,open,now){
    const L=mofWall(T);if(!L.length)return '';const mine=T.who.find(x=>x.me);
    return `<ol class="mof-wall${mofDusk()?' dk':''}" aria-label="The wall at the foot: a stone for every nation that gave, in the order in which they came"><li class="mof-by" aria-hidden="true"><b>Built by</b></li>${L.map(s=>{
      const [i,g,c]=s.split('|'),w=T.who.find(x=>x.id.startsWith(i)),x=w||allNations().find(x=>x.id.startsWith(i)),nm=x?x.name||x.n&&x.n.name||'':'',me=!!(x&&x.me),t=nm?nm+(w?`: ${fmt0(w.sum)}`:''):'A nation that has left the region',pic=cut(c,me);
      return `<li class="${me?'me':''}${me&&w&&now-w.t0<5000?' fresh':''}" style="--g:${g};--c:${STONE[gwsHash(i)%5]}">${nm?`<button type="button" data-act="${me?'go':'visit'}" ${me?'data-v="nation"':`data-id="${esc(x.id)}"`} aria-label="${esc(t)}" data-n="${esc(t)}">${pic}</button>`:`<span role="img" aria-label="${esc(t)}" data-n="${esc(t)}">${pic}</span>`}</li>`;}).join('')}${!mine&&!open&&!OBS?'<li class="mof-yrs"><span>Your stone?</span></li>':''}</ol>`;
  }
  function plunger(T,now){
    const d=T.done,W=T.W,L=mofLive(T,now),need=mofHandsAt(d,W,T.rx,now),me=L.find(x=>x.me),left=Math.max(0,need-L.length),next=need>2?T.rx+(Math.floor((now-T.rx)/DAY)+1)*DAY:0;
    return `<section class="wd-box mof-plg" id="mof-plunger"><h2 class="h2">The powder is laid</h2><div class="mof-plg-in">
      <button type="button" class="mof-hdl${me?' down':''}${me&&now-me.t<4000?' fresh':''}" data-act="mof-press"${me||OBS?' disabled':''} aria-label="${me?'Your hand is on the plunger':'Press the plunger'}"><svg viewBox="0 0 90 96" aria-hidden="true"><path d="M14 52H76V90H14Z" fill="#7a4a2a"/><path d="M14 52H76V59H14Z" fill="#94603a"/><path d="M20 66H70M20 78H70" stroke="#5b351c" stroke-width="2"/><g class="mof-t"><path d="M41 16H49V54H41Z" fill="#b8bcc2"/><path d="M16 8H74a5 5 0 0 1 0 11H16a5 5 0 0 1 0-11Z" fill="#c0392b"/><path d="M16 10.5H74" stroke="#e98b80" stroke-width="2.4" stroke-linecap="round"/></g><path d="M34 48H56V56H34Z" fill="#3d2616"/><path d="M76 84q14 0 14 12" fill="none" stroke="#2c2620" stroke-width="2.4"/></svg><span>${me?'Held down':'Press'}</span></button>
      <div><p><b>${L.length} of ${need}</b> nations have their hand on the plunger${left?`; ${left===1?'one more and it goes':`it goes when ${left} more press it`}`:''}.</p>
      <p class="hint">${me?`Yours counts until ${esc(fmtTime(me.t+DAY)+dayTail(me.t+DAY,now))}.`:'A hand counts for one day, so agree on a time in the region chat.'}${next?` If nothing happens, one hand fewer is enough from ${esc(fmtTime(next)+dayTail(next,now))}.`:''}</p>
      ${L.length?`<p class="mof-hands">${L.map(x=>nationLink(x.id,x.name,x.me)).join(', ')}</p>`:''}</div></div></section>`;
  }
  function giveBox(n,T,w,now){
    const d=T.done,W=T.W,st=stockNow(n,now),g=mofGave(w,d),cap=mofCapOf(d,W),room=Math.max(0,cap-g),sh=mofShareOf(d,W),c=mofLandAt(d,W);
    const rows=RES.filter(r=>(T.need[r]||0)>0).map(r=>{const left=T.need[r],have=Math.floor(st[r]),b=(k,l)=>{const v=Math.min(k,left,have,room);return `<button type="button" class="btn ${k===Infinity?'':'ghost '}sm" data-act="mof-give" data-r="${r}" data-v="${k===Infinity?'max':k}"${v<1?' disabled':''}>${l}</button>`;};
      return `<div class="wd-give"><span class="wd-gr"><b>${esc(cap1(resName(r)))}</b><span class="hint">${fmtAmt(left)} still needed · you have ${have}</span></span><span class="wd-gb">${b(50,'Give 50')}${b(200,'Give 200')}${b(Infinity,'Give what I can')}</span></div>`;}).join('');
    return `<section class="wd-box"><h2 class="h2">Give to this phase</h2>
      <p class="hint">${g>=sh?`You have given ${fmt0(g)} to this phase: its ${c} land credits are yours when it is finished.`:`Give ${fmt0(sh-g)} more to this phase (${fmt0(sh)} in all) to earn its ${c} land credits when it is finished.`} ${room>=1?`You may give ${fmt0(room)} more to it; no nation may give more than ${fmt0(cap)}.`:'That is all one nation may give to it; the rest must come from other nations.'}</p>
      <p class="hint">${T.hands?`${T.hands===1?'One nation has':`${T.hands} nations have`} given to this phase`:'No nation has given to this phase yet'}${T.hands<HANDS?`: it needs at least ${HANDS} before it can be finished`:''}.</p>${rows}</section>`;
  }
  /* the two votes: the one that is open, with what each answer does and how it stands; what was decided */
  function votes(n,T,w){
    return VOTE.map((V,k)=>{
      const n0=T.votes[k].map(a=>a.length),all=n0[0]+n0[1]+n0[2],mine=w&&w.v&&w.v[k+1],here=n&&T.done>=V.at&&T.done<V.to&&(syncInbox(n,Date.now()).inbox||[]).some(x=>x.id===V.id),is=ISSUES.find(i=>i.id===V.id);
      if(T.done<V.at)return '';
      if(T.done>=V.to)return `<section class="wd-box mof-vote done"><h2 class="h2">${esc(V.n)}: decided</h2><p><b>${esc(V.o[mofW(T.W,k)])}</b>. ${esc(V.say[mofW(T.W,k)])}</p><p class="hint">${all?`${esc(V.o.map((o,i)=>`${o} ${n0[i]}`).join(', '))}.`:'Nobody voted, so it stays as it was drawn.'}</p></section>`;
      const best=Math.max(...n0);
      return `<section class="wd-box mof-vote" id="mof-vote"><h2 class="h2">The region decides: ${esc(low(V.n))}</h2><p>The edict “${esc(is.t)}” is on every nation’s desk. The answer most nations give is followed, and the vote closes when phase ${V.to} is finished.</p>
        <ul class="mof-vl">${V.o.map((o,i)=>`<li class="${mine&&mine.o===i?'me':''}${best&&n0[i]===best?' top':''}"><span class="mof-vt"><b>${esc(o)}</b>${mine&&mine.o===i?'<span class="chip you">Your vote</span>':''}<span class="num">${n0[i]}</span></span><span class="bar" aria-hidden="true"><i style="width:${all?Math.round(n0[i]/all*100):0}%"></i></span><span class="hint">${esc(V.say[i])}</span></li>`).join('')}</ul>
        ${mine?'':here?'<button type="button" class="btn sm" data-act="go" data-v="issues">Answer it on your desk</button>':OBS?'':'<p class="hint">Your vote is your answer to the edict.</p>'}</section>`;}).join('');
  }
  function faceBox(n,T,me,w){
    const x=(w&&w.x)|0;
    if(me<0||me>4)return `<section class="wd-box mof-fc"><h2 class="h2">Your leader’s expression</h2><p class="hint">The five in front choose how their leader looks: stern, smiling, winking or with one eyebrow raised. ${me>4?`You are ${ordinal(me+1)}: ${fmt0(Math.floor(T.who[4].sum-T.who[me].sum)+1)} more would put you in fifth place.`:T.who.length>=5?`It takes more than ${fmt0(T.who[4].sum)} to push somebody off.`:'There is still room for you.'}</p></section>`;
    const f={p:mofSnap(T.who[me]).p};
    return `<section class="wd-box mof-fc"><h2 class="h2">Your leader’s expression</h2><p class="hint">${esc(n.name)} stands ${place(me)}, so your leader is on the mountain. How should they look? You can change it until the unveiling.</p>
      <div class="mof-xs" role="group" aria-label="Expression">${XPR.map((t,i)=>`<button type="button" class="mof-x${i===x?' on':''}" data-act="mof-face" data-x="${i}" aria-pressed="${i===x}">${mofHead(f,i)}<span>${esc(t)}</span></button>`).join('')}</div></section>`;
  }
  function race(T,open){
    if(!T.who.length)return '';
    const me=T.who.findIndex(x=>x.me),up=me>0?T.who[me-1]:null,dn=me>=0?T.who[me+1]:null,gap=(a,b)=>fmt0(Math.floor(a.sum-b.sum)+1);
    const where=open||me<0?'':`<p class="mof-gap">${up?`<b>${gap(up,T.who[me])}</b> more and you pass ${nationLink(up.id,up.name,false)}.`:'Nobody has given more than you.'}${dn?` ${nationLink(dn.id,dn.name,false)} is ${fmt0(T.who[me].sum-dn.sum)} behind you.`:''}</p>`;
    return `<section class="wd-box"><h2 class="h2">${open?'Who built it':'The race for the rock'}</h2>${where}<ol class="wd-who mof-who">${T.who.slice(0,12).map((x,i)=>`<li class="${x.me?'me ':''}${i===4||i===9?'mof-cut':''}"><span>${nationLink(x.id,x.name,x.me)}${i<5?' '+medal(i):''}</span><span class="hint num">${fmt0(x.sum)}</span></li>`).join('')}</ol>${T.who.length>12?`<p class="hint">And ${T.who.length-12} more.</p>`:''}
      <p class="hint">${open?'The first five are carved in the order of what they gave, and stay whatever their nations do later.':'The first five are carved, the largest in the middle; the first ten win the flag design and the card back. The order can change until the last phase is finished.'}</p></section>`;
  }
  function prizes(n,k,open){
    const flag=Object.assign({},n&&n.flag||{c:['#f4efe2','#4b4f57','#c9a24a']},{p:'cliff',e:'none'}),sw=i=>`<span class="lp-sw lpx lp-mof-${i}" aria-hidden="true"><i></i><i></i><i></i></span>`;
    return `<section class="wd-box mof-pz"><h2 class="h2">${k?'What you won':open?'What the first ten won':'What the first ten win'}</h2><ol class="mof-pl">${TOP.map((c,i)=>`<li class="${k===i+1?'me':''}">${sw(i+1)}<span><b>${ordinal(i+1)}: ${c} land credits</b><span class="hint">The letter paper ${esc(LP_X['lp-mof-'+(i+1)].n)}, <i class="mof-r mof-r${i+1}">${RAR[i]}</i></span></span></li>`).join('')}</ol>
      <div class="mof-ten${k?' me':''}"><span class="mof-fl" aria-hidden="true">${flagSVG(flag,'')}</span><span class="mof-bk" aria-hidden="true">${backSvg('mountain')}</span><span><b>All ten</b><span class="hint">The flag design Cliff Face, in your own colours, and the Par Pari card back Carved in Stone.</span></span></div>
      ${k?'<p class="hint">The papers and the flag design are in Customise, the card back in Par Pari’s Card Studio.</p>':'<p class="hint">None of it is sold or given anywhere else.</p>'}</section>`;
  }
  function view(now){
    const n=S.nation;if(!n)return '';
    const M=mofState(),T=M.T,d=T.done,open=d>=N,W=T.W,me=T.who.findIndex(x=>x.me),w=n.mof&&n.mof.r===reg().id?n.mof:null,seams=mofSeams(reg().id),k=w&&w.k||0;
    const wl=wall(T,open,now);
    const line=i=>{const [t,ds]=mofPh(i,W),st=i<d?'done':i===d?'now':'later',g=mofGave(w,i),sh=mofShareOf(i,W),ed=ISSUES.find(x=>x.at===i+1),c=mofLandAt(i,W),vote=i>=20&&W[1]==null?1:i>=10&&i<20&&W[0]==null?0:-1;
      return `<li class="wd-ph ${st}"><span class="wd-ph-n num" aria-hidden="true">${i<d?'✓':i+1}</span><span class="wd-ph-b"><b>${esc(t)}</b><span class="hint">${esc(ds)}</span><span class="wd-ph-c">${esc(costText(mofCost(i,W)))}${vote>=0?' <i class="mof-may">may change by vote</i>':''}</span>${i<d&&seams.includes(i)?'<span class="wd-ph-r mof-au">There was gold in it: 10 bars for those who gave</span>':''}${g>0?`<span class="wd-ph-r">You gave ${fmt0(g)}${g>=sh?`: ${c} land credits ${i<d?'earned':'when it is finished'}`:`; ${fmt0(sh)} earns ${c} land credits`}</span>`:''}${ed?`<span class="wd-ph-r mof-ed">When it is finished: the edict “${esc(ed.t)}”${ed.mv?', in which the region decides about the mountain':''}</span>`:''}${st==='now'?`<span class="bar" role="img" aria-label="${Math.floor(T.frac*100)}% supplied"><i style="width:${(T.frac*100).toFixed(1)}%"></i></span>`:''}</span></li>`;};
    const range=(a,b)=>Array.from({length:Math.max(0,b-a)},(_,i)=>line(a+i)).join('');
    const earned=w?mofLandOf(w):0,bonus=MD[mofW(W,1)];
    const fin=open?`<section class="wd-box"><h2 class="h2">It is finished</h2><p>${k?`${esc(n.name)} gave the ${['most','second most','third most','fourth most','fifth most'][k-1]||ordinal(k)+' most'} towards it.`:me>=0?`${esc(n.name)} gave ${fmt0(T.who[me].sum)} towards it.`:'Your nation gave nothing towards it. The faces are too polite to mention it, but they have noticed.'}${earned?` It has earned your nation ${earned} land credits.`:''}${me>=0?' Its stone stays in the wall at the foot.':''}</p><p>Every nation of ${esc(reg().the)} has room for ${bonus} more mandate for as long as it stands, which is expected to be a while.</p></section>`:'';
    const todo=open||OBS?'':(T.ready?plunger(T,now):giveBox(n,T,w,now));
    const obs=!open&&OBS?`<section class="wd-box"><h2 class="h2">Gifts</h2><p class="hint">The players of ${esc(reg().the)} give to this phase from here. ${obsWord()}, you see it as they do.</p></section>`:'';
    if(!open||T.ft[13])setTimeout(()=>boomOnce(T),900);
    const rules=`<section class="wd-box gw-rules"><h2 class="h2">${open?'How it was built':'How it is built'}</h2><ul class="lt-rl">
        <li>Thirty phases: ${fmt0(mofTotal(W))} resources in all, ${fmt0(mofIron(W))} of them iron.</li>
        <li>No nation may give more than 30% of a phase, so it takes at least ${HANDS} nations to finish one.</li>
        <li>Every nation that gives anything has a stone with its emblem in the wall at the foot, wider the more it gave.</li>
        <li>Every finished phase pays ${mofLandAt(12,W)===3?'2 land credits, and 3 in phases 11 to 20,':'2 land credits'} to each nation that gave at least 5% of it.</li>
        <li>${mofHandsAt(12,W,0,1)?`Phases 10 to 14 are blasted: once a phase has all it needs, ${W[0]===2?'five nations, and seven from phase 11 on,':'five nations'} must press the plunger within a day.`:'Phase 10 was blasted. The rest is done by hand, as the region asked.'}</li>
        <li>Three phases strike gold. Nobody knows which, and everybody who gave at least 5% of one shares its 10 gold bars.</li>
        <li>Two of its edicts, after phases 5 and 15, change what comes next. The answer most nations give is followed.</li></ul></section>`,left=T.ready||open||OBS;
    return `<header class="vh"><p class="eyebrow">The eighth wonder of ${esc(reg().the)}</p><h1>${esc(mofName())}</h1><p>${open?'Five leaders look out over the region from a mountain that used to be a different shape.':'The leaders of the five nations that give the most are carved into a mountain, each from their own portrait, hat and all. Whoever gives most is the largest and stands in the middle; whoever is overtaken is chiselled off again.'}</p></header>
    <figure class="mof-fig paper${T.ready?' lit':''}${wl?' wl':''}"><div class="mof-stage">${mofPic(T)}${live(T,now)}${tags(T)}</div>${wl}${strip(T,seams)}<figcaption><span class="mof-cap"><span class="lbl">${open?'Finished':`Phase ${d+1} of ${N}`}</span><b>${esc(open?'The unveiling':mofPh(d,W)[0])}</b><span class="hint">${open?(T.at?esc(fmtDate(T.at)):''):T.ready?'Everything has been carried up. It waits for the plunger.':esc(mofPh(d,W)[1])}</span>${open||T.ready?'':`<span class="bar mof-bar" role="img" aria-label="${Math.floor(T.frac*100)}% supplied"><i style="width:${(T.frac*100).toFixed(1)}%"></i></span>`}</span></figcaption>${row(T,open)}</figure>${open||OBS?'':c3Strip(n,now)}
    <div class="mof-grid"><div class="wd-side">${fin}${todo}${obs}${open||OBS?'':faceBox(n,T,me,w)}${votes(n,T,w)}${left?rules:''}</div>
    <div class="wd-side">${race(T,open)}${prizes(n,k,open)}${left?'':rules}</div></div>
    <section class="wd-box wd-phs"><h2 class="h2">Thirty phases</h2>${d?`<details class="wd-pd mof-dn"><summary>${d===1?'One phase is':`${d} phases are`} finished</summary><ol class="wd-phl">${range(0,d)}</ol></details>`:''}${open?'':`<ol class="wd-phl mof-nx">${range(d,Math.min(N,d+4))}</ol>${d+4<N?`<details class="wd-pd mof-dn"><summary>${N-d-4===1?'The last phase':`The ${N-d-4} phases after those`}</summary><ol class="wd-phl">${range(d+4,N)}</ol></details>`:''}`}</section>
    ${pastAll(n,'')}`;
  }
  /* ── a blast: the picture shakes, there is dust, and rocks come down over it. Everyone who opens the page within three days
     of one sees it once (kept on the device) ── */
  const BKEY='edictum.mof.boom';
  const still=()=>{try{return document.documentElement.getAttribute('data-motion')==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
  function boom(d){
    try{localStorage.setItem(BKEY,reg().id+':'+d);}catch(e){}
    const fig=document.querySelector('.mof-fig');if(!fig||fig.querySelector('.mof-boom'))return;
    const at=MOF_AT[Math.max(0,Math.min(4,d-9))],box=document.createElement('span');box.className='mof-boom'+(still()?' still':'');box.setAttribute('aria-hidden','true');box.style.setProperty('--x',Math.max(22,Math.min(78,at[0]/9.6)).toFixed(1)+'%');box.style.setProperty('--y',((at[1]+55*at[2])/5.4).toFixed(1)+'%');
    let h='<b>BOOM</b>';if(!still())for(let i=0;i<22;i++)h+=`<i style="--a:${(i*47)%200-100};--b:${(i*31)%90+30};--s:${(i%5)*4+8}px;--r:${(i*83)%540-270}deg;--d:${(i%7)*.045}s"></i>`;
    box.innerHTML=h;const st=fig.querySelector('.mof-stage');if(!st)return;st.appendChild(box);rumble();if(!still())fig.classList.add('mof-shake');
    setTimeout(()=>{fig.classList.remove('mof-shake');box.remove();},2600);
  }
  /* the sound of it: a thump that sinks, and stones that take their time. Under the switch of the stamp's sound */
  function rumble(){
    const [c,v]=sound();if(!c)return;try{const t=c.currentTime+.02,out=c.createGain();out.gain.value=.34*v;out.connect(c.destination);
      const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(30,t+.9);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(1,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+1.2);o.connect(g);g.connect(out);o.start(t);o.stop(t+1.25);
      const n=Math.ceil(c.sampleRate*2),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);let z=0;for(let i=0;i<n;i++){z=(z+(Math.random()*2-1)*.09)/1.018;const q=i/n;a[i]=z*3.4*Math.pow(1-q,2.2)*(q>.25&&Math.random()<.0009?3:1);}
      const s=c.createBufferSource(),f=c.createBiquadFilter();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(1800,t);f.frequency.exponentialRampToValueAtTime(260,t+1.6);s.connect(f);f.connect(out);s.start(t);}catch(e){}
  }
  function boomOnce(T){
    if(S.view!=='wonder')return;let last=-1;for(const i of [9,10,11,12,13])if(T.done>i&&T.ft[i]>Date.now()-3*DAY&&mofHandsAt(i,T.W,0,1))last=i;if(last<0)return;
    let was='';try{was=localStorage.getItem(BKEY)||'';}catch(e){}const [r,i]=was.split(':');if(r===reg().id&&+i>=last)return;boom(last);
  }
  return { view, boom, live, print: mofPrint, scene: mofScene, flat: mofFlat, bust: mofBust, art: mofArt, head: mofHead, pic: mofPic, LINE: MOF_LINE, shots: () => mofShots.size };
};
