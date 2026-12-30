/* ──── the Great Renovation, drawn (docs/great-renovation.md) ─────────
   One picture that changes with the work: the Great Statue as it stood for years, green, cracked and leaning; the jacks, the
   scaffold and the crane; bronze and gold coming back part by part; three ropes; the sheet; and the statue upright. The three
   camps stand on the right, the Mountain of Faces looks on from the horizon.
   It is flat, like the wonders before it (wndSVG, halSVG): a shape for each part, one soft run of colour from left to right, a thin
   outline and hardly a line inside. No filters, so it stands in the page as it is.
   scene(o): o = {d: phases finished by [plinth, bronze, gold], s: of the last four, lean: degrees, on: 1 once the work has begun,
   lag: the team furthest behind (the statue's shadow falls on its camp) or -1, sz: how many nations in each team, win: the team
   whose colour the cloak has, snail: 2 for the golden snail, dusk: evening, old: how it was before}. What moves lies over the
   picture (live, below). */
(window.EdictumLazy || (window.EdictumLazy = {})).renovation = function (G) {
  'use strict';
  const { S, OBS, reg, esc, shopDark, gwsHash, allNations, stockNow, costText, resName, fmt0, fmtAmt, fmtTime, fmtDate, dayTail, cap1, list, ordinal, nationLink, obsWord, pastAll, backSvg, flagSVG, c3Strip, sound, render, mountain,
    rnoState, rnoGave, rnoSum, rnoCost, rnoTot, rnoTotal, rnoShareOf, rnoCapOf, rnoRewarded, rnoLandOf, rnoTeamPrize, rnoBar, rnoLive, rnoHandsAt, rnoLookDay, rnoHasSpot, rnoSpotTeam, rnoSlot, rnoName, TEAM, PH, SPOT, XTRA, ISSUES, C } = G;
  const DAY=C.day,RES=['food','timber','iron','oil','goods'];
  /* rno-art */
  /* materials: light, middle and dark, from left to right, and the outline. The first wonder's own (wndSVG) and the Hall's */
  const MAT={v:['#8fb8a3','#5f8a74','#456d5b','#2e4a3f'],b:['#e2b184','#bd7f4d','#93592f','#5a3218'],g:['#fbe7a1','#e0b443','#b8861c','#7d5a0c'],s:['#efe8d6','#e0d7c1','#c4b89e','#7d715a'],o:['#c6bfab','#aea68f','#8f8770','#565040'],
   p:['#fbfaf5','#f3efe2','#dcd5c1','#7d715a'],k:['#f7f8f8','#e6eaee','#c3ccd4','#6b7783'],0:['#8fbbe0','#4b86b8','#2f6190','#1d4163'],1:['#8fd0b0','#3f9a74','#28704f','#184634'],2:['#f7d98c','#dfa335','#b5791a','#714a0a']};
  /* PR: for the newspaper, white in black lines */
  let PR=false,ID='rno';
  const L=(d,c,w,o)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o?` opacity="${o}"`:''}/>`;
  const fil=(d,c)=>`<path d="${d}" fill="${c}"/>`;
  /* a part: its shape in a material, and the few lines in it */
  const part=(m,d,x)=>PR?`<path d="${d}" fill="${m===0||m===1||m===2?'#bdbdbd':'#fff'}" stroke="#111" stroke-width="3.4" stroke-linejoin="round"/>`
   :`<path d="${d}" fill="url(#${ID}${m})" stroke="${MAT[m][3]}" stroke-width="2" stroke-linejoin="round"/>${x?L(x,MAT[m][3],1.5,.5):''}`;
  const mats=()=>Object.keys(MAT).map(k=>`<linearGradient id="${ID}${k}">${MAT[k].slice(0,3).map((c,i)=>`<stop offset="${[0,.5,1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('');
  const WREATH=Array.from({length:7},(_,i)=>{const a=(-168+i*26)*Math.PI/180,x=1+22*Math.cos(a),y=-292+20*Math.sin(a),t=a+Math.PI/2,c=Math.cos(t),s=Math.sin(t),p=(u,v)=>`${(x+u*c-v*s).toFixed(1)},${(y+u*s+v*c).toFixed(1)}`;return `M${p(-7,2)}Q${p(-2,-8)} ${p(8,-3)}Q${p(3,6)} ${p(-7,2)}Z`;}).join('');
  /* st: {d: [plinth, bronze, gold] phases done, win: the team whose colour the cloak has}. The same figure as the first wonder: a
     robe to the ground, a hand on the hip, the law held up in the other */
  function figure(st){
    const [,b,a]=st.d,cl=st.win!=null?st.win:b>=8?'b':'v',at=k=>b>=k?'b':'v',gold=k=>a>=k?'g':a>=2?'b':'v';
    return part(cl,'M-32,-246C-56,-226 -64,-184 -69,-128C-73,-88 -78,-54 -86,-24L-30,-16V-200ZM34,-246C50,-214 58,-152 64,-94C67,-66 71,-46 77,-24L30,-16V-200Z')
     +part(at(3),'M-44,0C-45,-12 -32,-17 -14,-14V0ZM12,0V-14C30,-17 43,-12 42,0Z')
     +part(at(3),'M-28,-180C-41,-130 -48,-70 -56,-10C-20,0 20,0 58,-10C50,-70 43,-130 28,-180Z','M-18,-166C-25,-116 -32,-62 -35,-12M-6,-166C-9,-116 -12,-60 -13,-9M7,-166C9,-116 12,-60 13,-9M19,-166C26,-116 33,-62 36,-12')
     +part(at(4),'M-42,-240C-36,-252 -20,-256 0,-256C20,-256 38,-252 44,-240C46,-218 36,-196 29,-174H-29C-36,-196 -46,-218 -42,-240Z','M22,-248C22,-228 16,-210 8,-196M34,-242C34,-222 28,-204 20,-188')
     +part(at(6),'M42,-228C62,-240 74,-256 79,-278C82,-300 80,-322 77,-344H59C61,-320 62,-300 59,-284C54,-268 44,-256 32,-250Z')
     +part(at(6),'M32,-252C46,-256 56,-266 63,-282C72,-282 80,-277 84,-268C80,-240 72,-216 60,-196C52,-206 45,-216 41,-228Z','M68,-270C67,-250 64,-232 60,-214')
     +part(gold(3),'M1,-314C-17,-314 -24,-300 -22,-282C-21,-270 -18,-262 -13,-257H15C20,-262 23,-270 24,-282C26,-300 19,-314 1,-314Z')
     +part(gold(3),'M-9,-266V-250C-5,-243 7,-243 11,-250V-266Z')
     +part(gold(3),'M1,-303C-9,-303 -15,-294 -15,-283C-15,-268 -7,-257 1,-257C9,-257 17,-268 17,-283C17,-294 11,-303 1,-303Z')
     +L('M-9,-286Q-6,-288 -3,-286M5,-286Q8,-288 11,-286M1,-285V-275M-4,-267Q1,-264 6,-267',PR?'#111':MAT[gold(3)][3],PR?2.4:1.9)
     +part(gold(6),WREATH)
     +part(a>=4?'p':gold(4),'M40,-354H96V-426H40Z')+part(gold(4),'M33,-360H103a6,6 0 0 1 0,12H33a6,6 0 0 1 0,-12ZM33,-432H103a6,6 0 0 1 0,12H33a6,6 0 0 1 0,-12Z')
     +(PR?L('M50,-406H86M50,-392H86M50,-378H74','#111',4):L('M48,-408H88M48,-398H84M48,-388H88M48,-378H80M48,-368H70',a>=5?'#8a6410':MAT[a>=4?'p':gold(4)][3],2,a>=5?1:.55))
     +part(at(7),'M57,-342C53,-350 54,-361 61,-364H76C82,-359 82,-349 78,-342Z',b>=7?'M60,-353H80':'')+(b>=7?part('b','M60,-364C52,-367 48,-360 51,-354L59,-349C62,-353 63,-359 60,-364Z'):'')
     +part(cl,'M-42,-243C-34,-251 -24,-254 -14,-254C2,-227 20,-200 36,-176L28,-158C4,-180 -22,-202 -45,-218Z','M-31,-247C-13,-220 10,-192 32,-168')
     +part(b>=5?'g':'v','M-31,-185H31V-170H-31Z')+part(b>=5?'g':'v','M0,-189a11.5,11.5 0 1 1 0,23a11.5,11.5 0 1 1 0,-23Z','M0,-177.5L5,-183')
     +part(at(6),'M-38,-244C-54,-240 -62,-222 -65,-202C-64,-186 -46,-172 -26,-164C-18,-162 -13,-168 -17,-174C-32,-180 -43,-189 -43,-198C-43,-212 -38,-222 -32,-230Z')
     +part(at(6),'M-36,-248C-54,-243 -63,-224 -66,-203C-57,-196 -46,-196 -38,-203L-29,-234Z');
  }
  const box=(x,y,w,h)=>`M${x},${y}h${w}v${h}h${-w}Z`;
  const plinthSteps=p=>{const m=p>=5?'s':'o';return part(m,box(-134,138,268,16),'M-60,138V154M40,138V154')+part(m,box(-116,124,232,14),'M-20,124V138M70,124V138')+part(m,box(-98,110,196,14),'M-50,110V124M30,110V124')+(p<4&&!PR?L('M16,110L24,122L12,138L20,153','#3a3428',3):'');};
  const plinthDie=p=>{const m=p>=4?'s':'o',t=(y,x,z)=>`<text x="0" y="${y}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${z}" letter-spacing="1.2">${x}</text>`;
   return part(m,box(-70,14,140,84))+part(m,box(-78,-1,156,15))+part(m,box(-78,96,156,14))+(PR?'':`<path d="M-54,26H54V86H-54Z" fill="none" stroke="${MAT[m][3]}" stroke-width="1.5" opacity=".5"/>`)
    +`<g fill="${PR?'#111':p>=7?'#8a6410':MAT[m][3]}">${p>=7?t(43,'BUILT',12)+t(60,'MENDED',12)+t(77,'TOGETHER',12):t(52,'BUILT',14)+t(72,'TOGETHER',14)}</g>`
    +(p<4?L('M30,14L24,32L33,46L20,62L28,80L18,97',PR?'#111':'#3a3428',3):'');};
  const moss=fil('M-134,138q14,-8 32,0ZM-98,110q16,-7 34,0ZM62,124q16,-7 38,0Z','#7d9a5f');

  /* ── the scene, 960 × 640: the statue's steps stand at (AX, AY); what is above them leans round the right-hand corner ── */
  const AX=330,K=.955,TOP=604-153*K,PX=78,PY=110,CAMP=[622,754,886],TC=['#3d79aa','#3a8f6c','#cf9430'];
  const f1=n=>Math.round(n*10)/10;
  const man=(x,y,c,k=1)=>`<g transform="translate(${f1(x)},${f1(y)}) scale(${k})" fill="${c}"><path d="M-4,0C-4,-9 -3,-12 0,-12C3,-12 4,-9 4,0Z"/><circle cy="-15" r="3"/></g>`;
  const SIGN=['M-6,5H6V2H4V-3H-4V2H-6Z','M-1.5,6V-1H-5V-5H5V-1H1.5V6Z','M0,-6L1.7,-1.8 6,-1.6 2.7,1.2 3.8,5.4 0,3 -3.8,5.4 -2.7,1.2 -6,-1.6 -1.7,-1.8Z'];
  const flag=(x,y,i)=>`<path d="M${x},${y+92}V${y}" stroke="#6b5a3a" stroke-width="3" stroke-linecap="round"/>${fil(`M${x+1},${y+1}h34l-7,10l7,10h-34Z`,TC[i])}<g transform="translate(${x+14},${y+11})">${fil(SIGN[i],'#fff')}</g>`;
  function camp(i,n,sm){const x=CAMP[i],y=608;let m='';
    for(let k=0;k<Math.min(n,9);k++)m+=man(x+(k%2?1:-1)*(50+(k>>1)*10),y+2+(k*5)%9,TC[i],1.05);
    return flag(x,512,i)+`<path d="M${x-44},${y}L${x},546L${x+44},${y}Z" fill="${TC[i]}"/><path d="M${x},546L${x+44},${y}H${x+13}Z" opacity=".16"/><path d="M${x-13},${y}L${x},568L${x+13},${y}Z" fill="#3b342a"/>${sm?`<path d="M${x-44},${y}L${x},546L${x+44},${y}Z" opacity=".25"/>`:''}`+m;}
  const CLOUD='M24,58a9,6 0 0 1 16,-5a11,8 0 0 1 20,2a7,5 0 0 1 3,10H26a5,4 0 0 1 -2,-7Z';
  function sky(o){const D=o.dusk,B=o.old,c=D?['#27304a','#5a4f6b','#e3a86d']:B?['#aeb9bd','#c9cdc9','#e0ddd0']:['#cfe0ea','#e2e9e6','#f1efe6'];
    return `<defs><linearGradient id="${ID}y" x1="0" y1="0" x2="0" y2="1">${c.map((x,i)=>`<stop offset="${[0,.5,.9][i]}" stop-color="${x}"/>`).join('')}</linearGradient>${D?`<radialGradient id="${ID}h"><stop stop-color="#ffd98a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>`:''}${mats()}</defs><rect width="960" height="640" fill="url(#${ID}y)"/>`
     +(D?Array.from({length:26},(_,i)=>`<circle cx="${(i*173+40)%960}" cy="${(i*97)%250+14}" r="${i%3?1.3:2}" fill="#fff" opacity=".75"/>`).join('')
      :[[20,-60,2.9,B?.6:.8],[560,-40,2.5,B?.6:.75]].concat(B?[[250,-90,3.3,.45]]:[]).map(([x,y,k,q])=>`<path transform="translate(${x},${y}) scale(${k})" d="${CLOUD}" fill="${B?'#f0f0ec':'#fff'}" opacity="${q}"/>`).join(''));}
  const FACE='M-8,14C-11,4 -10,-9 -2,-11C6,-13 9,-7 9,-3L12,2L9,3.5V8C8,11 5,11 3,10.5L4,15Z';
  function land(o){const D=o.dusk,B=o.old,h=D?['#5a5b72','#4b5468','#465a5a','#3e5148','#5f5c6b','#6f6d86','#8d8aa0']:B?['#c3cabf','#b9bfb4','#adb6a0','#a2ab90','#bdb6a2','#b9b9b4','#d3d1c9']:['#d3dfd2','#c9d5bf','#b7caa6','#a4bc8f','#d8cfb9','#c4c1ba','#e6e1d5'];
    /* the Mountain of Faces on the horizon, its five leaders looking on */
    const face=(x,y,k)=>`<path transform="translate(${x},${y}) scale(${k})" d="${FACE}" fill="${h[6]}"/>`;
    const tree=(x,y,k)=>`<g transform="translate(${x},${y}) scale(${k})"><path d="M-1.5,0V-10H1.5V0Z" fill="${D?'#3a3a40':'#8a7a5c'}"/><ellipse cy="-18" rx="9" ry="12" fill="${D?'#34473f':B?'#8b9a78':'#7f9f69'}"/></g>`;
    return fil('M0,440C120,408 240,424 360,408C520,388 700,424 960,398V520H0Z',h[0])+fil('M500,480L600,352L640,362L706,268L752,280L800,344L840,340L960,480Z',h[5])+face(718,342,1.9)+face(668,376,1.4)+face(774,376,1.4)+face(630,404,1.1)+face(818,404,1.1)
     /* the coast on the left, with the Great Lighthouse, and the roofs of a town */
     +fil('M0,452H300V480H0Z',D?'#5a6f8c':B?'#b3bfc0':'#b4cdd6')+fil('M48,456L54,388H70L76,456Z',D?'#c9c3cf':'#f7f3e8')+fil('M51.5,420H72.5L74,438H50Z',B?'#a98780':'#b4553a')+fil('M54,388V374H70V388ZM51,374L62,362L73,374Z','#5c5e58')+fil('M57,377H67V386H57Z','#ffd98a')
     +fil('M112,480V452L122,443L132,452V446H150V438L160,430L170,438V452H186V444L196,436L206,444V450H224V442H240V452L250,444L260,452V480Z',D?'#3c3f55':B?'#b4b8ac':'#bfc5b4')+(D?fil('M118,456h4v5h-4zM156,446h4v5h-4zM192,450h4v5h-4zM230,450h4v5h-4zM248,456h4v5h-4z','#ffd98a'):'')
     +fil('M0,474C160,456 300,474 470,462C640,450 800,468 960,456V640H0Z',h[1])+[[24,484,.9],[300,480,.9],[486,474,1],[514,478,.8],[930,470,1]].map(a=>tree(...a)).join('')
     +fil('M0,522C200,500 420,520 640,506C780,498 880,508 960,502V640H0Z',h[2])+[[96,524,1.4],[564,520,1.3],[702,515,1.3],[838,514,1.3]].map(a=>tree(...a)).join('')
     +fil('M0,574C240,558 520,570 960,560V640H0Z',h[3])+`<ellipse cx="${AX}" cy="608" rx="262" ry="25" fill="${h[4]}"/><ellipse cx="${AX}" cy="607" rx="214" ry="18" fill="none" stroke="#7d715a" stroke-opacity=".3" stroke-width="1.5"/>`;}
  const scaf=(x0,x1,y0,y1)=>{let v='',s='';for(let i=0;i<3;i++)v+=`M${x0+(x1-x0)*i/2},${y1}V${y0}`;for(let y=y1-44,i=0;y>y0;y-=44,i++){v+=`M${x0-7},${y}H${x1+7}`;s+=i%2?`M${x1},${y+44}L${x0},${y}`:`M${x0},${y+44}L${x1},${y}`;}return L(v,'#8a6a40',3.4)+L(s,'#8a6a40',2,.6);};
  /* the statue's own shadow, laid along the ground towards the camp that is furthest behind */
  const shade=lag=>{const x=CAMP[lag];return `<path d="M${AX-110},616L${AX+126},598L${x-34},612a34,8 0 1 1 -2,14Z" opacity=".12"/>`;};
  const nest=`<g transform="translate(68,-436)">${fil('M-26,-2Q0,22 26,-2Q0,6 -26,-2Z','#8a6a40')}${fil('M-24,0Q0,10 24,0Q18,14 0,15Q-18,14 -24,0Z','#6b5030')}<g transform="translate(0,-6) scale(1.15)">${fil('M-14,2C-10,-9 2,-11 8,-8C9,-14 17,-14 18,-9C18,-1 6,7 -14,2Z','#fbfaf5')}${fil('M-14,2C-6,-5 0,-5 5,0C0,4 -8,4 -14,2Z','#4a4f55')}${fil('M18,-11L28,-8L18,-6Z','#cf6a30')}<circle cx="14.5" cy="-10" r="1.2" fill="#2b2b2b"/></g></g>`;
  const jack=(x,y,h)=>`<g transform="translate(${x},${y})">${fil(`M-3.5,-6V${-h+3}H3.5V-6Z`,'#9aa2a8')}${fil(`M-11,0H11L7,-7H-7ZM-8,${-h+4}H8V${-h}H-8Z`,'#b4553a')}</g>`;
  const SHEET=()=>part('k','M22,-448C40,-456 100,-456 114,-446C122,-400 114,-340 108,-290C104,-240 100,-170 104,-100C108,-40 114,40 120,114C80,122 40,116 0,120C-44,122 -84,118 -122,112C-114,40 -104,-20 -96,-80C-90,-140 -80,-200 -58,-246C-44,-272 -26,-290 -22,-306C-14,-320 12,-322 24,-318C32,-330 26,-400 22,-448Z','M44,-436C50,-390 36,-330 28,-290C12,-200 14,-60 -4,106M88,-432C84,-380 94,-300 82,-220C72,-120 90,0 86,106M-18,-290C-40,-240 -32,-160 -58,-60C-70,10 -62,60 -82,104');
  function scene(o){
    const [p,b,a]=o.d,s=o.s||0,D=o.dusk,B=o.old,lean=s>=2?0:o.lean,fin=s>=4,work=!B&&s<3&&o.on,gap=140*Math.sin(lean*Math.PI/180),at=`<g transform="translate(${AX},${f1(TOP)}) scale(${K})">`;
    ID='rno'+hashOf(keyOf(o));
    const up=x=>`<g transform="rotate(${f1(lean*100)/100} ${PX} ${PY})">${x}</g>`;
    let h=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 640" width="960" height="640">${sky(o)}${land(o)}`;
    if(D)h+=`<ellipse cx="${AX+18}" cy="340" rx="230" ry="330" fill="url(#${ID}h)" opacity="${B?.3:1}"/>`;
    if(!B&&o.lag>=0&&!fin&&s<3&&!D)h+=shade(o.lag);
    /* behind the statue: the crane that serves the scroll */
    if(work&&a>=1&&a<8||s===1||s===2)h+=L('M508,604V60M490,604H526M374,92H560M508,60L374,92M508,60L560,92M394,92V122','#c8902a',4.5)+fil('M388,122h12v9h-12zM538,94h24v18h-24z','#a87820')+fil('M497,94h22v24h-22z','#b4553a');
    if(work&&b>=1&&b<8)h+=scaf(196,250,604-(b<3?230:b<5?300:356),604);
    /* the statue: the gap under it, the plinth, the figure */
    h+=at+plinthSteps(p)+(gap>2?fil(`M-78,110L78,110L${f1(PX-156*Math.cos(lean*Math.PI/180))},${f1(PY-156*Math.sin(lean*Math.PI/180))}Z`,'#4a4234'):'')
     +(p>=2&&!B&&s<2?jack(-62,111,Math.max(12,gap*.95+1))+(gap>9?jack(-14,111,Math.max(9,gap*.64)):''):B||p<2?fil(`M-76,111L-60,${f1(111-gap*.86)}L-44,111ZM-30,111L-20,${f1(111-gap*.62)}L-8,111Z`,'#8a6a40'):'')
     +up(plinthDie(p)+(s===3?'':figure({d:o.d,win:fin?o.win:null})+(a<1?nest:'')+(fin&&o.snail===2?goldSnail():'')))+(p<5?moss:'')+(s===3?SHEET()+L('M-92,-90C-40,-66 50,-66 100,-90M-106,20C-50,44 60,44 112,20','#b4553a',4):'')+'</g>';
    /* round the foot of it */
    if(work&&p>=1&&p<4)h+=fil('M112,606C126,590 176,590 190,606C176,615 126,615 112,606Z','#4a4234')+fil('M56,610C68,584 90,574 104,592C112,596 118,602 120,610Z','#a98d62');
    if(!B&&b<7&&s<3)h+=`<g transform="translate(470,607) rotate(8)">${part(b>=6?'b':'v','M-20,0C-24,-8 -20,-15 -10,-15L10,-14C20,-14 26,-9 25,-3C24,1 18,2 12,2L-12,2Z','M-2,-14V1')}</g>`;
    if(!B&&a>=1&&s<4)h+=L('M540,606V548','#8a6a40',4)+`<g transform="translate(472,983)">${nest}</g>`;
    if(work&&p>=7)h+=`<g transform="translate(${AX-44},${f1(TOP+103*K)}) rotate(${f1(lean)})">${fil(box(-34,-9,126,13),'#e2b13c')}${fil(box(18,-7,24,9),'#e6f3d2')}<circle cx="${f1(30-Math.min(8,lean*4))}" cy="-2.5" r="3" fill="#5f8a74"/></g>`;
    if(work&&b>=1&&b<8)h+=man(212,604-(b<3?176:220),TC[1],1.1)+man(236,604-(b<3?132:264),TC[1],1.1)+man(178,611,TC[1],1.15);
    if(work&&p>=1&&p<8)h+=man(142,612,TC[0],1.15)+man(166,616,TC[0],1.15);
    /* the big pull: three ropes, three teams */
    if(s===1)h+=[[-40,-236],[-34,-178],[-30,-120]].map(([x,y],i)=>{const [u,v]=spotAt(x,y,lean,1);return L(`M${f1(u)},${f1(v)}Q${f1(u/2+20)},${f1((v+600)/2+26)} 6,${566+i*20}`,'#8a6a40',3);}).join('')
      +[0,1,2].map(i=>Array.from({length:5},(_,k)=>`<g transform="rotate(-16 ${18+k*21} ${582+i*20})">${man(18+k*21+i*5,586+i*20,TC[i],1.35)}</g>`).join('')).join('');
    if(!B&&!fin)h+=[0,1,2].map(i=>camp(i,(o.sz||[0,0,0])[i],o.lag===i&&!D)).join('');
    if(fin){/* the feast */const fl=['#c0282d','#e2b13c','#2457a6','#23804a'];
      const bunt=(x0,y0,x1,y1,n,dip)=>{const cx=(x0+x1)/2,cy=(y0+y1)/2+dip*2;let t=L(`M${x0},${y0}Q${cx},${cy} ${x1},${y1}`,'#6b5a3a',1.6);for(let i=1;i<n;i++){const q=i/n,x=(1-q)*(1-q)*x0+2*q*(1-q)*cx+q*q*x1,y=(1-q)*(1-q)*y0+2*q*(1-q)*cy+q*q*y1;t+=fil(`M${f1(x-7)},${f1(y)}h14l-7,14z`,fl[i%4]);}return t;};
      h+=L('M66,606V452M604,606V452M880,606V470','#8a6a40',5)+bunt(66,456,250,520,9,14)+bunt(410,520,604,456,9,14)+bunt(604,456,880,474,13,24)+[0,1,2].map(i=>flag([660,744,828][i],514,i)).join('');
      for(let i=0;i<34;i++){const x=34+(i*61)%892,y=616+(i*7)%18;if(Math.abs(x-AX)<150&&y<622)continue;h+=man(x,y,i%4===3?TC[i%3]:D?'#2b2f40':'#4a4f55',1.15);}}
    if(D)h+=`<rect width="960" height="640" fill="#27304a" opacity="${B?.3:.16}"/>`+[196,464].map(x=>`<circle cx="${x}" cy="600" r="34" fill="url(#${ID}h)"/>${fil(box(x-1.5,600,3,16),'#5c5e58')}<circle cx="${x}" cy="598" r="6" fill="#ffd98a"/>`).join('')+(B||fin?'':CAMP.map(x=>`<circle cx="${x}" cy="596" r="30" fill="url(#${ID}h)"/>`).join(''));
    return h+'</svg>';
  }
  const goldSnail=()=>`<g transform="translate(66,-439) scale(.95)">${part('g','M-16,8C-8,3 6,4 15,7C20,9 25,5 25,-1C25,-5 30,-5 30,0C30,9 21,12 11,12H-16Z')}${part('g','M0,-16a12,12 0 1 1 0,24a12,12 0 1 1 0,-24Z','M0,-4A3,3 0 0 1 6,-4A6,6 0 0 1 -6,-4')}</g>`;
  /* rno-art end */

  /* ── where things are: a point of the statue's own drawing in the picture, leaning with it (up) or not ── */
  const spotAt=(x,y,lean,up)=>{if(up){const t=lean*Math.PI/180,dx=x-PX,dy=y-PY;x=PX+dx*Math.cos(t)-dy*Math.sin(t);y=PY+dx*Math.sin(t)+dy*Math.cos(t);}return [AX+K*x,TOP+K*y];};
  const PIN=[[-20,152,0],[36,60,1],[-108,132,0],[-26,-8,1],[-34,-86,1],[0,-178,1],[84,-268,1],[62,-346,1],[10,-274,1],[78,-398,1],[-34,-320,1],[24,-436,1]];
  /* Bartholomew's way up, outside the statue's right-hand edge: x, y, and whether that part leans */
  const WAY=[[196,152,0],[140,152,0],[136,137,0],[118,137,0],[118,123,0],[100,123,0],[100,109,0],[80,108,1],[80,0,1],[78,-24,1],[66,-94,1],[59,-152,1],[55,-192,1],[61,-197,1],[75,-232,1],[85,-268,1],[80,-286,1],[78,-344,1],[108,-350,1],[97,-366,1],[97,-420,1],[109,-430,1],[70,-440,1]];
  function snailAt(f,lean){
    const P=WAY.map(([x,y,u])=>spotAt(x,y,lean,u)),L=P.slice(1).map((p,i)=>Math.hypot(p[0]-P[i][0],p[1]-P[i][1])),all=L.reduce((a,b)=>a+b,0);let d=Math.max(0,Math.min(1,f))*all;
    for(let i=0;i<L.length;i++){if(d<=L[i]||i===L.length-1){const q=L[i]?Math.min(1,d/L[i]):0,[x0,y0]=P[i],[x1,y1]=P[i+1];return [x0+(x1-x0)*q,y0+(y1-y0)*q,Math.atan2(y1-y0,x1-x0)*180/Math.PI];}d-=L[i];}
    return [...P[0],0];
  }
  /* he faces left, so that his foot is on the statue whichever way he goes: up along the right-hand side, left over an edge */
  const SNAIL='<svg viewBox="-20 -24 42 28" aria-hidden="true"><path d="M17,0C8,-4 -4,-3 -11,-3C-14,-3 -15,-6 -15,-10C-15,-13 -19,-13 -19,-9C-19,-3 -15,1 -8,1H17Z" fill="#c9a877" stroke="#4b3620" stroke-width="1.2" stroke-linejoin="round"/><path d="M-15,-11L-13,-19M-18,-10L-19,-18" stroke="#4b3620" stroke-width="1.3" stroke-linecap="round"/><circle cx="-13" cy="-19.5" r="1.5" fill="#22180e"/><circle cx="-19" cy="-18.5" r="1.5" fill="#22180e"/><circle cx="3" cy="-11" r="9.5" fill="#b5562f" stroke="#4b1f0e" stroke-width="1.3"/><path d="M3,-11a2.5,2.5 0 0 1 5,0a5,5 0 0 1 -10,0a7,7 0 0 1 12,-4.5" fill="none" stroke="#f0b98d" stroke-width="1.7" stroke-linecap="round"/></svg>';
  const SNAIL_SAYS=['Bartholomew has set off. He has not said where to.','Bartholomew has reached the first step. He looks at it the way other people look at mountains.','Bartholomew has been offered a lift. He pretended not to hear.','Somebody has chalked a finish line at the top. Bartholomew has seen it and is not to be hurried.','Bartholomew stopped for lunch. It was a leaf. It took the afternoon.','The workmen lift their planks when Bartholomew comes past. He does not thank them, but they feel thanked.','Bartholomew has overtaken a surveyor who was writing something down.','Bartholomew is resting inside. Please knock gently, or not at all.','It rained last night. Bartholomew calls it a good night.','A bookmaker in the camp gives even odds. Bartholomew has put nothing on himself, for lack of pockets.','Bartholomew has found a draught at the hem of the robe and has moved a little to the left.','A pigeon sat down beside Bartholomew, thought about it, and left.','Bartholomew can see the sea from here. He has turned back towards the bronze.','A child waved at Bartholomew this morning. He waved back this evening.','Bartholomew has reached the sleeve. There is some doubt whether he knows that it is a sleeve.','Bartholomew met the shadow of the crane, waited politely until it had gone past, and lost an hour.','There is applause from the camp. Bartholomew does not look round, but he is a little taller today.','Bartholomew can smell fresh enamel. He has been told not to touch it. He has only one way of walking.','Bartholomew is on the scroll and has read the first law twice. He has found the spelling mistake.','Bartholomew is at the top. He says it is quieter than he expected.'];
  function snailBtn(T,now){
    if(!T.on||T.snail.won===2)return '';const [x,y,a]=snailAt(T.snail.f,T.lean),pct=Math.floor(T.snail.f*100),turn=Math.round(a+180);
    return `<button type="button" class="rno-sn" style="left:${(x/9.6).toFixed(2)}%;top:${(y/6.4).toFixed(2)}%;--r:${turn}deg" id="rno-bart" data-act="rno-snail" aria-label="Bartholomew the snail, ${pct}% of the way up" title="Bartholomew the snail">${SNAIL}</button>`;
  }
  /* what there is to say about him, in a bubble beside him: a pop-up would wait behind the others */
  const SAY=7000;let say=null;
  function bubble(T,now){if(!say||now-say.t>=SAY||!T.on)return '';const [x,y]=snailAt(T.snail.f,T.lean);return `<span class="rno-say" role="status" style="left:${(x/9.6+3).toFixed(1)}%;top:${Math.max(14,Math.min(82,y/6.4)).toFixed(1)}%">${esc(say.x)}</span>`;}
  const snailLine=T=>SNAIL_SAYS[T.snail.f>=1?SNAIL_SAYS.length-1:Math.min(SNAIL_SAYS.length-2,Math.floor(T.snail.f*(SNAIL_SAYS.length-1)))];

  /* ── the picture ── */
  const dusk=()=>{try{return shopDark();}catch(e){return false;}};
  const art=T=>({d:T.done.slice(0,3),s:T.done[3],lean:T.lean,on:T.on?1:0,lag:T.on?T.lag:-1,sz:T.team.map(x=>Math.min(9,x.length)),win:T.phase==='done'?T.ord[0]:null,snail:T.snail.won,dusk:dusk()});
  const before=()=>({d:[0,0,0],s:0,lean:C.lean,on:0,lag:-1,sz:[0,0,0],win:null,snail:0,dusk:dusk(),old:1});
  const keyOf=o=>JSON.stringify([o.old?1:0,o.dusk?1:0,o.d,o.s,o.lean,o.on,o.lag,o.sz,o.win,o.snail]),hashOf=k=>gwsHash(k).toString(36);
  /* a picture has its own names for its colours (ID): the old statue and the new one are on the page together */
  const pic=(o,cls)=>`<span class="rno-pic ${cls||''}" data-rno-pic="${hashOf(keyOf(o))}" aria-hidden="true">${scene(o)}</span>`;
  /* for the newspaper, whose dots swallow anything between light and dark: a white statue in black lines on a grey sky */
  function print(o){
    const p=Object.assign({},o,{dusk:false,old:0});PR=true;let st='',sh='';
    try{const up=x=>`<g transform="rotate(${f1(p.s>=2?0:p.lean)} ${PX} ${PY})">${x}</g>`;st=plinthSteps(p.d[0])+up(plinthDie(p.d[0])+(p.s===3?'':figure({d:p.d,win:null})));if(p.s===3)sh=SHEET();}finally{PR=false;}
    const work=p.on&&p.s<3,tent=(x,k)=>`<path d="M${x-44*k},604L${x},${604-62*k}L${x+44*k},604Z" fill="#fff" stroke="#111" stroke-width="3"/><path d="M${x-14*k},604L${x},${604-40*k}L${x+12*k},604Z" fill="#111"/><path d="M${x},${604-62*k}V${604-92*k}" stroke="#111" stroke-width="3"/><path d="M${x},${604-92*k}h${30*k}v${17*k}h${-30*k}z" fill="#111"/>`;
    /* few and large shapes: a dark sky, so that the statue stands out in white; a line thinner than a dot is only dust */
    return `<svg viewBox="90 6 860 573"><rect width="960" height="640" fill="#4a4a4a"/><circle cx="196" cy="120" r="38" fill="#fff"/><path d="M470,560L600,352L640,362L706,268L752,280L800,344L840,340L970,560Z" fill="#9a9a9a"/>${[[718,350,2.4],[662,388,1.7],[780,388,1.7]].map(([x,y,k])=>`<path transform="translate(${x},${y}) scale(${k})" d="${FACE}" fill="#fff"/>`).join('')}<rect y="548" width="960" height="92" fill="#fff"/>${work?`<g stroke="#fff" stroke-width="8" fill="none"><path d="M196,560V250M250,560V250M508,560V92M560,92H372L508,58Z"/><path d="M190,500H256M190,420H256M190,340H256M190,260H256"/></g>`:''}<g transform="translate(${AX},${f1(TOP)}) scale(${K})" stroke-linejoin="round">${st}${sh}</g>${p.s<4?tent(622,1.15)+tent(754,1.25)+tent(886,1.15):Array.from({length:40},(_,i)=>`<g transform="translate(${470+(i*53)%440},${572+(i*7)%18}) scale(2.2)"><path d="M-3.6,0C-4,-8 -3,-11.5 0,-11.5C3,-11.5 4,-8 3.6,0Z" fill="${i%3?'#111':'#fff'}" stroke="#111"/><circle cy="-14.2" r="2.9" fill="#fff" stroke="#111"/></g>`).join('')}</svg>`;
  }

  /* ── what moves, over the picture (960 × 640): sparks where a team is at work, birds, the torches, rain on the old side, and
     fireworks for three days after the unveiling. Nothing of it is needed to read the page, and none of it is there with
     reduced motion (renovation.css) ── */
  function live(T,now){
    const D=dusk(),[p,b,a]=T.done,w=T.on&&T.done[3]<2;let h='';
    const spark=(x,y,u,c,n,k)=>{const [cx,cy]=spotAt(x,y,T.lean,u);for(let i=0;i<n;i++)h+=`<path class="rno-spk" style="--d:${(i*.21+k*.7).toFixed(2)}s;--x:${((i*37)%50-25)}px;--y:${-18-(i*23)%26}px" d="M${f1(cx)},${f1(cy)}l3,-3" stroke="${c}"/>`;};
    if(w&&T.track[1].live&&b>=1)spark(b<3?-50:b<5?-46:b<7?58:64,b<3?-110:b<5?-190:b<7?-240:-340,1,'#ffd77a',7,0);
    if(w&&T.track[0].live&&p>=1)spark(p<3?-60:p<5?-20:40,p<3?112:p<5?60:20,1,'#fff1c4',5,1);
    if(a>=2)h+=[[-14,-306],[20,-292],[34,-430],[104,-352],[78,-420]].map(([x,y],i)=>{if(T.done[3]===3)return '';const [cx,cy]=spotAt(x,y,T.lean,1);return `<path class="rno-glt" style="--d:${(i*1.3).toFixed(1)}s" transform="translate(${f1(cx)},${f1(cy)})" d="M0,-9L1.8,-1.8 9,0 1.8,1.8 0,9 -1.8,1.8 -9,0 -1.8,-1.8Z" fill="#fffbe0"/>`;}).join('');
    if(!D)h+=[0,1].map(i=>`<g class="rno-brd" style="--d:${i*11}s;--y:${60+i*70}px"><path d="M0,0q7,-8 12,0q5,-8 12,0" fill="none" stroke="#39414d" stroke-width="2" stroke-linecap="round"/></g>`).join('');
    else h+=[196,464].map((x,i)=>`<circle class="rno-trc" style="--d:${i*.4}s" cx="${x}" cy="603" r="16" fill="#ffc65c"/>`).join('');
    if(T.phase==='done'&&T.end&&now-T.end<3*DAY)h+=[[120,130],[500,70],[640,170],[800,90],[900,210]].map(([x,y],i)=>`<g transform="translate(${x},${y})"><g class="rno-fwk" style="--d:${(i*.83%2.6).toFixed(2)}s">${Array.from({length:12},(_,j)=>{const q=j*Math.PI/6,c=['#ffd45e','#ff8d6b','#8fd0ff','#c9f29b','#ffb3e0'][i];return `<path d="M${f1(Math.cos(q)*10)},${f1(Math.sin(q)*10)}L${f1(Math.cos(q)*36)},${f1(Math.sin(q)*36)}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;}).join('')}</g></g>`).join('');
    return `<svg class="rno-live" viewBox="0 0 960 640" aria-hidden="true">${h}</svg>`;
  }
  const RAIN=`<svg class="rno-rain" viewBox="0 0 960 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g>${Array.from({length:70},(_,i)=>`<path d="M${(i*137)%980},${(i*89)%640-20}l-6,26"/>`).join('')}</g></svg>`;

  /* ── then and now: the slider under the picture draws the old statue over the new one, from the left ── */
  let cutAt=0,ask=-1,past=false;
  const oldSide=()=>cutAt>0?pic(before(),'')+RAIN:'';
  function cut(v){
    cutAt=Math.max(0,Math.min(100,+v||0));const st=document.querySelector('.rno-stage');if(!st)return;const old=st.querySelector('.rno-old');st.style.setProperty('--cut',cutAt+'%');st.classList.toggle('cut',cutAt>0);if(old&&cutAt>0&&!old.firstChild)old.innerHTML=oldSide();
    const r=document.getElementById('rno-x');if(r&&+r.value!==cutAt)r.value=cutAt;
  }
  document.addEventListener('input',e=>{if(e.target&&e.target.id==='rno-x')cut(e.target.value);});
  document.addEventListener('pointerdown',e=>{const k=e.target.closest&&e.target.closest('.rno-knob');if(!k)return;e.preventDefault();const st=k.closest('.rno-stage'),mv=q=>{const b=st.getBoundingClientRect();cut((q.clientX-b.left)/b.width*100);},up=()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);};window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);});

  /* ── the page ── */
  const low=t=>t.replace(/^[A-Z]/,c=>c.toLowerCase()),when=(t,now)=>fmtTime(t)+dayTail(t,now),days=t=>{const d=Math.floor(t/DAY),h=Math.floor((t%DAY)/36e5);return d>=1?`${d} ${d===1?'day':'days'}${h?` and ${h} ${h===1?'hour':'hours'}`:''}`:h>=1?`${h} ${h===1?'hour':'hours'}`:'less than an hour';};
  const deg=v=>(Math.round(v*100)/100)+'°',ICON=['<path d="M4 20h16v-3h-2V9H6v8H4Z"/><path d="M5 9V6h14v3"/>','<path d="M11 21V10H4.5V5h12c2 0 3 1.5 3 3.5H13V21Z"/>','<path d="m12 3 2.6 6 6.4.6-4.9 4.2 1.5 6.2L12 16.7 6.4 20l1.5-6.2L3 9.6 9.4 9Z"/>'];
  const mark=k=>`<i class="rno-mk rno-c${k}" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON[k]}</svg></i>`;
  const slots=k=>k<3?C.tn:C.sn;
  /* the race: a line for each team, its eight phases, and one for the last four that all three do together */
  function race(T,n){
    const mine=n&&n.rno&&n.rno.r===reg().id?n.rno.tm:-1;
    const line=k=>{const t=T.track[k],nm=k<3?TEAM[k][0]:'All together',d=T.done[k];return `<li class="rno-c${k}${mine===k?' me':''}"><span class="rno-rn">${k<3?mark(k):''}<b>${esc(nm)}</b></span><span class="rno-seg" aria-hidden="true">${Array.from({length:slots(k)},(_,i)=>`<i class="${i<d?'dn':i===d&&t.live?'nw':''}"${i===d&&t.live?` style="--p:${(t.frac*100).toFixed(0)}%"`:''} title="${esc(PH[rnoSlot(k,i)][0])}"></i>`).join('')}</span><span class="num">${d} of ${slots(k)}</span></li>`;};
    return `<ol class="rno-race" aria-label="How far each team is">${[0,1,2,3].map(line).join('')}</ol>`;
  }
  /* how it leans, as a mason's level with a plumb line */
  function facts(T,now){
    const L=T.lean,done=T.phase==='done',left=T.snail.top-now;
    const lean=`<li><svg class="rno-dial" viewBox="0 0 80 46" aria-hidden="true"><path d="M6,42A34,34 0 0 1 74,42" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2"/>${[-12,-8,-4,0,4,8,12].map(v=>{const a=(v*4.5-90)*Math.PI/180;return `<path d="M${f1(40+30*Math.cos(a))},${f1(42+30*Math.sin(a))}L${f1(40+(v?34:36)*Math.cos(a))},${f1(42+(v?34:36)*Math.sin(a))}" stroke="currentColor" stroke-width="${v?1.2:2.2}"/>`;}).join('')}<path d="M40,42V12" stroke="var(--rno-nd)" stroke-width="3" stroke-linecap="round" transform="rotate(${f1(L*4.5)} 40 42)"/><circle cx="40" cy="42" r="4" fill="currentColor"/></svg><span><b>${L?`Leaning ${deg(L)}`:'Upright'}</b><span class="hint">${done||T.done[3]>=2?'Measured twice.':T.done[3]===1?'The big pull will set it upright.':!T.on?'It has been going on for years.':`Every finished phase takes ${deg(C.up)} off. Every day without a gift puts ${deg(C.tip)} back${T.idle?`, which has happened ${T.idle===1?'once':T.idle===2?'twice':T.idle+' times'}`:''}.`}</span></span></li>`;
    const sn=!T.on?'':`<li><span class="rno-snp">${SNAIL}</span><span><b>${T.snail.won===1?'Faster than a snail':T.snail.won===2?'Slower than a snail':T.snail.f>=1?'Bartholomew is at the top':`Bartholomew is ${Math.floor(T.snail.f*100)}% of the way up`}</b><span class="hint">${T.snail.won===1?`The region was done ${days(T.snail.top-T.end)} before he would have reached the top.`:T.snail.won===2?'He got there first, and sits on the scroll in gold.':T.snail.f>=1?'He is waiting for the region.':`He reaches the top ${esc(fmtDate(T.snail.top))}, in ${days(left)}.`}</span></span></li>`;
    const all=`<li><span class="rno-pct num">${Math.floor((done?1:T.frac)*100)}%</span><span><b>${done?'Finished':T.on?`${T.all} of ${C.n} phases`:`Starts in ${days(T.start-now)}`}</b><span class="hint">${done?esc(fmtDate(T.end)):T.on?`${fmt0(rnoTotal(T.mask,T.idle))} resources in all.`:`${esc(fmtDate(T.start))} at ${esc(fmtTime(T.start))}.`}</span></span></li>`;
    return `<ul class="rno-facts">${all}${lean}${sn}</ul>`;
  }
  const rows=(T,n,k,now)=>{const t=T.track[k],st=stockNow(n,now),mine=n.rno&&n.rno.r===reg().id?n.rno:null,cap=rnoCapOf(t.s,T.mask,T.idle),room=t.open?Infinity:Math.max(0,cap-rnoGave(mine,t.s));
    return RES.filter(r=>(t.need[r]||0)>0).map(r=>{const left=t.need[r],have=Math.floor(st[r]),b=(q,l)=>{const v=Math.min(q,left,have,room);return `<button type="button" class="btn ${q===Infinity?'':'ghost '}sm" id="rno-g${k}${r}${q===Infinity?'max':q}" data-act="rno-give" data-k="${k}" data-r="${r}" data-v="${q===Infinity?'max':q}"${v<1?' disabled':''}>${l}</button>`;};
      return `<div class="wd-give"><span class="wd-gr"><b>${esc(cap1(resName(r)))}</b><span class="hint">${fmtAmt(left)} still needed · you have ${have}</span></span><span class="wd-gb">${b(50,'Give 50')}${b(200,'Give 200')}${b(Infinity,'Give what I can')}</span></div>`;}).join('');};
  function give(T,n,k,now){
    const t=T.track[k],mine=n.rno&&n.rno.r===reg().id?n.rno:null,g=rnoGave(mine,t.s),sh=rnoShareOf(t.s),cap=rnoCapOf(t.s,T.mask,T.idle),room=Math.max(0,cap-g);
    return `<p class="hint">${g>=sh?`You have given ${fmt0(g)} to this phase: its ${C.land} land credits are yours when it is finished.`:`Give ${fmt0(sh-g)} more to this phase (${fmt0(sh)} in all) to earn its ${C.land} land credits when it is finished.`} ${t.open?'It is open to everybody now, and there is no limit to what you may give.':room>=1?`You may give ${fmt0(room)} more to it; no nation may give more than ${fmt0(cap)}.`:'That is all one nation may give to it; the rest must come from others.'}</p>${rows(T,n,k,now)}`;
  }
  const bar=f=>`<span class="bar rno-bar" role="img" aria-label="${Math.floor(f*100)}% supplied"><i style="width:${(f*100).toFixed(1)}%"></i></span>`;
  const people=(T,k,n)=>{const M=T.team[k].filter(x=>x.sum>0),j=T.team[k].length;return `${M.length?`<ol class="rno-top">${M.slice(0,n).map((x,i)=>`<li class="${x.me?'me':''}"><span>${ordinal(i+1)}</span>${nationLink(x.id,x.name,x.me)}<span class="num">${fmt0(x.sum)}</span></li>`).join('')}</ol>`:''}<p class="hint">${j?`${j===1?'One nation':`${j} nations`}${M.length<j&&!T.on?`: ${T.team[k].map(x=>nationLink(x.id,x.name,x.me)).slice(0,12).join(', ')}${j>12?` and ${j-12} more`:''}`:M.length>n?`, ${M.length} of them givers`:''}.`:'Nobody yet.'}</p>`;};
  /* the button that joins a team, which asks once more: a team is for good */
  function joinBox(T,k){
    if(!T.room[k])return `<p class="hint rno-full">Full for now: it has ${C.room} nations more than the smallest team. It opens again when that one grows.</p>`;
    return ask===k?`<div class="rno-ask" role="group" aria-label="Are you sure?"><p><b>For good?</b> A nation cannot change teams afterwards.</p><div class="row"><button type="button" class="btn sm" data-act="rno-join" data-k="${k}">Yes, join ${esc(TEAM[k][0])}</button><button type="button" class="btn ghost sm" id="rno-j${k}" data-act="rno-no" data-k="${k}">Not yet</button></div></div>`
      :`<button type="button" class="btn sm" id="rno-j${k}" data-act="rno-ask" data-k="${k}">Join ${esc(TEAM[k][0])}</button>`;
  }
  function team(T,n,k,now){
    const t=T.track[k],w=n&&n.rno&&n.rno.r===reg().id?n.rno:null,mine=w&&w.tm===k,d=T.done[k],full=d>=C.tn,none=!OBS&&n&&!(w&&w.tm>=0)&&T.phase!=='done';
    let b='';
    if(t.live){const p=PH[t.s],why=n&&!OBS?rnoBar(T,n,k):' ',own=t.s!==undefined&&now-t.from>0;
      b=`<h3 class="h3">${d+1}. ${esc(p[0])}</h3><p class="hint">${esc(p[1])}</p>${bar(t.frac)}<p class="rno-need">Still needed: ${esc(costText(Object.fromEntries(Object.entries(t.need).filter(([,v])=>v>0).map(([r,v])=>[r,Math.ceil(v)])))||'nothing')}.</p>
        ${t.open?'<p class="rno-open">Open to everybody: nobody had given to it for a day.</p>':own&&!mine&&w&&w.tm>=0?`<p class="hint">Opens to everybody ${esc(when(t.opens,now))} if nobody gives before then.</p>`:''}
        ${!why?give(T,n,k,now):none||OBS||why===' '?'':`<p class="hint">${esc(why)}</p>`}`;}
    else if(full){const i=T.ord.indexOf(k);b=`<p class="rno-ok"><b>Its work is done${i>=0?`, ${['first','second','third'][i]} of the three`:''}.</b> <span class="hint">${esc(fmtDate(T.ft[rnoSlot(k,7)]))}</span></p>`;}
    else if(!T.on)b=`<p class="hint">Starts with ${esc(low(PH[rnoSlot(k,0)][0]))}, and works mostly with ${esc(TEAM[k][1])}.</p>`;
    return `<section class="wd-box rno-t rno-c${k}${mine?' me':''}" aria-labelledby="rno-t${k}"><h2 class="h2" id="rno-t${k}">${mark(k)}${esc(TEAM[k][0])}${mine?' <span class="chip you">Your team</span>':''}</h2>${b}${people(T,k,mine?5:3)}${none?joinBox(T,k):''}</section>`;
  }
  /* the last four phases, all three teams together; the big pull once it has what it needs */
  function last(T,n,now){
    const t=T.track[3];if(!t.live)return '';const p=PH[t.s];
    if(t.ready){const L=rnoLive(T,now),need=rnoHandsAt(T.pull.rx,now),me=L.find(x=>x.me),left=Math.max(0,need-L.length),day1=now<T.pull.rx+DAY,miss=day1?[0,1,2].filter(k=>T.team[k].length&&!L.some(x=>x.tm===k)):[],next=need>2?T.pull.rx+(Math.floor((now-T.pull.rx)/DAY)+1)*DAY:0,has=n&&n.rno&&n.rno.r===reg().id&&n.rno.tm>=0;
      return `<section class="wd-box rno-pull" id="rno-pull"><h2 class="h2">The big pull</h2><div class="rno-pin2">
        <button type="button" class="rno-rope${me?' down':''}" data-act="rno-heave"${me||OBS||!has?' disabled':''} aria-label="${me?'You are on the rope':'Take the rope'}"><svg viewBox="0 0 120 70" aria-hidden="true"><path d="M2,52C30,46 60,40 118,14" fill="none" stroke="#3d2a14" stroke-width="13" stroke-linecap="round"/><path d="M2,52C30,46 60,40 118,14" fill="none" stroke="#c49a5c" stroke-width="9" stroke-linecap="round"/><path d="M8,55l6,-10M20,53l6,-10M32,50l6,-10M44,47l6,-10M56,44l7,-10M68,40l7,-10M80,35l7,-10M92,30l7,-10M104,24l7,-10" stroke="#7a5527" stroke-width="2.2"/><g fill="#e0b184" stroke="#5b3a1e" stroke-width="1.6"><path d="M34,36q12,-9 20,1q2,13 -9,17q-13,1 -11,-18Z"/><path d="M62,27q12,-9 20,1q2,13 -9,17q-13,1 -11,-18Z"/></g></svg><span>${me?'Pulling':'Take the rope'}</span></button>
        <div><p><b>${L.length} of ${need}</b> nations are on the ropes${left?`; ${left===1?'one more is needed':`${left} more are needed`}`:''}${miss.length?`, with somebody from ${esc(list(miss.map(k=>TEAM[k][0])))}`:''}.</p>
        <p class="hint">${me?`You count until ${esc(when(me.t+DAY,now))}.`:has?'A pull counts for one day, so agree on a time in the region chat.':'Choose a team first, so that we know which rope is yours.'}${next?` If nothing happens, one nation fewer is enough from ${esc(when(next,now))}.`:''}</p>
        ${L.length?`<p class="rno-hands">${L.map(x=>`${mark(x.tm)}${nationLink(x.id,x.name,x.me)}`).join(' ')}</p>`:''}</div></div></section>`;}
    const why=n&&!OBS?rnoBar(T,n,3):' ';
    return `<section class="wd-box rno-last"><h2 class="h2">All three together: ${esc(low(p[0]))}</h2><p class="hint">${esc(p[1])}</p>${bar(t.frac)}${t.s===25&&T.idle?`<p class="hint">It takes ${fmt0(C.prop*T.idle)} iron more than planned, for the props of ${T.idle===1?'the day':`the ${T.idle} days`} on which nobody gave.</p>`:''}${why?why===' '?'':`<p class="hint">${esc(why)}</p>`:give(T,n,3,now)}</section>`;
  }
  /* the inspection: twelve spots, what the inspectors said, and what is still open */
  function inspect(T,n,now){
    const w=n&&n.rno&&n.rno.r===reg().id?n.rno:null,lk=w&&w.lk||{},today=Object.values(lk).some(t=>rnoLookDay(T,t)===rnoLookDay(T,now)),can=n&&!OBS&&!T.on&&!today,nx=T.at+(rnoLookDay(T,now)+1)*DAY;
    const X=k=>costText(XTRA[k]),one=i=>{const L=T.looks[i],c=Math.min(C.looks,L.length),done=rnoHasSpot(T.mask,i)||c>=C.looks,me=!!lk[i];
      return `<li id="rno-s${i}" class="${done?'ok':T.on?'bad':''}"><span class="rno-sh"><b>${esc(SPOT[i][0])}</b><span class="rno-dots" role="img" aria-label="${c} of ${C.looks} inspectors">${[0,1,2].map(j=>`<i class="${j<c?'on':''}"></i>`).join('')}</span></span>${SPOT[i][2].slice(0,c).map(s=>`<q>${esc(s)}</q>`).join('')}${done?'<span class="rno-sok">Settled: no surprise there.</span>':T.on?`<span class="rno-sbad">Nobody knew: ${esc(low(PH[SPOT[i][1]][0]))} costs ${esc(X(rnoSpotTeam(i)))} more.</span>`:me?'<span class="hint">Your inspector has been there.</span>':can?`<button type="button" class="btn ghost sm" id="rno-l${i}" data-act="rno-look" data-i="${i}">Look here</button>`:''}</li>`;};
    const left=SPOT.filter((_,i)=>!rnoHasSpot(T.mask,i)).length,cols=`<div class="rno-ins">${[0,1,2].map(k=>`<section class="rno-c${k}"><h3 class="h3">${mark(k)}Work for ${esc(TEAM[k][0])}</h3><ul>${SPOT.map((_,i)=>i).filter(i=>rnoSpotTeam(i)===k).map(one).join('')}</ul></section>`).join('')}</div>`;
    if(T.on)return `<section class="wd-box"><h2 class="h2">What the inspection found</h2><p>${left?`${12-left} of the twelve spots were settled. The other ${left===1?'one turned out':`${left} turned out`} to be a surprise, and cost${left===1?'s':''} ${fmt0(left*C.xtra)} more in all.`:'All twelve spots were settled. The work has not one surprise in it, which came as a surprise.'}</p><details class="wd-pd rno-dn"><summary>The twelve spots</summary>${cols}</details></section>`;
    return `<section class="wd-box" id="rno-inspect"><h2 class="h2">The inspection</h2><p>Before the work starts, every nation may look at one of these twelve spots a day. When three nations have looked at one, we know what is wrong with it. A spot that nobody has settled when the work starts costs its team ${fmt0(C.xtra)} more.</p><p class="hint">${!n||OBS?'':today?`Your inspector has looked at one spot today. The next look is ${esc(when(nx,now))}${nx>=T.start?', which is after the start':''}.`:'You have a look left today. You need no team for it.'} ${left?`${left} of the twelve ${left===1?'is':'are'} still open.`:'All twelve are settled.'}</p>${cols}</section>`;
  }
  const pins=T=>T.on?'':PIN.map(([x,y,u],i)=>{const [a,b]=spotAt(x,y,T.lean,u),c=Math.min(C.looks,T.looks[i].length);return `<button type="button" class="rno-pin${c>=C.looks?' ok':''}" style="left:${(a/9.6).toFixed(2)}%;top:${(b/6.4).toFixed(2)}%" id="rno-p${i}" data-act="rno-spot" data-i="${i}" aria-label="${esc(SPOT[i][0])}: ${c} of ${C.looks} inspectors" title="${esc(SPOT[i][0])}">${c>=C.looks?'✓':c||'?'}</button>`;}).join('');
  /* three plates at the foot: the first of each team, engraved at the end */
  function plates(T,open){
    return `<ol class="rno-plates" aria-label="${open?'The names on the statue':'The names on the statue as it stands'}">${[0,1,2].map(k=>{const x=T.team[k].find(v=>v.sum>0);return `<li class="rno-c${k}${open?' set':''}">${mark(k)}<span><small>${open?'Mended by':x?'In front now':'Still blank'}</small><b>${x?nationLink(x.id,x.name,x.me):open?'Nobody':'Your name?'}</b></span></li>`;}).join('')}</ol>`;
  }
  function prizes(T,n,open){
    const w=n&&n.rno&&n.rno.r===reg().id?n.rno:null,k=w&&w.k||0,p=w?rnoTeamPrize(w):0,flag=Object.assign({},n&&n.flag||{c:['#f4efe2','#2f6ea3','#c98a17']},{p:'scaffold',e:'none'});
    return `<section class="wd-box rno-pz"><h2 class="h2">${open?'What there was to win':'What there is to win'}</h2><ul class="lt-rl">
      <li><b>For every phase:</b> ${C.land} land credits to each nation that gave at least 5% of it, whichever team’s it was.</li>
      <li class="${p?'me':''}"><b>For the team:</b> ${C.teamp.join(', ')} land credits to its members, for the team that is done first, second and third. You need to have given at least 5% of three of your own team’s phases.${p?` You earned ${p}.`:''} The cloak of the statue takes the colour of the first.</li>
      <li class="${k===1?'me':''}"><b>For the first of each team:</b> ${C.fore} land credits, and its name on the statue for good.</li>
      <li><b>For everybody who gave:</b> an epithet. “Faster than a Snail” if the region is done before Bartholomew reaches the top, “Slower than a Snail” if not.</li>
      <li><b>For the whole region:</b> building upgrades take 5% less for as long as the statue stands.</li></ul>
      <div class="rno-ten${k?' me':''}"><span class="rno-fl" aria-hidden="true">${flagSVG(flag,'')}</span><span class="rno-bk" aria-hidden="true">${backSvg('climb')}</span><span><b>The first three of each team</b><span class="hint">The flag design Under Scaffolding, in your own colours, and the Par Pari card back Bartholomew’s Climb.${k?' Both are yours: the flag design is in Customise, the card back in Par Pari’s Card Studio.':' Neither is sold or given anywhere else.'}</span></span></div></section>`;
  }
  function who(T,open){
    if(!T.who.length)return '';return `<section class="wd-box"><h2 class="h2">${open?'Who mended it':'Who gives'}</h2><ol class="wd-who rno-who">${T.who.slice(0,15).map(x=>`<li class="${x.me?'me':''}"><span>${x.tm>=0?mark(x.tm):''}${nationLink(x.id,x.name,x.me)}</span><span class="hint num">${fmt0(x.sum)}</span></li>`).join('')}</ol>${T.who.length>15?`<p class="hint">And ${T.who.length-15} more.</p>`:''}</section>`;
  }
  function phases(T,w){
    const line=s=>{const k=s>=24?3:Math.floor(s/C.tn),i=k<3?s%C.tn:s-24,d=T.done[k],st=i<d?'done':i===d&&T.track[k].live?'now':'later',g=rnoGave(w,s),sh=rnoShareOf(s),hid=!T.on&&SPOT.some((q,j)=>q[1]===s&&!rnoHasSpot(T.mask,j));
      return `<li class="wd-ph ${st}"><span class="wd-ph-n num" aria-hidden="true">${i<d?'✓':i+1}</span><span class="wd-ph-b"><b>${esc(PH[s][0])}</b><span class="hint">${esc(PH[s][1])}</span><span class="wd-ph-c">${esc(costText(rnoCost(s,T.on?T.mask:null,T.idle)))}${hid?' <i class="rno-may">and perhaps a surprise</i>':''}</span>${g>0?`<span class="wd-ph-r">You gave ${fmt0(g)}${g>=sh?`: ${C.land} land credits ${i<d?'earned':'when it is finished'}`:`; ${fmt0(sh)} earns ${C.land} land credits`}</span>`:''}</span></li>`;};
    return `<section class="wd-box wd-phs"><h2 class="h2">Twenty-eight phases</h2>${[0,1,2,3].map(k=>`<details class="wd-pd rno-dn rno-c${k}"><summary>${k<3?mark(k)+esc(TEAM[k][0]):'All three together'}: ${T.done[k]} of ${slots(k)} finished</summary><ol class="wd-phl">${Array.from({length:slots(k)},(_,i)=>line(rnoSlot(k,i))).join('')}</ol></details>`).join('')}</section>`;
  }
  const rules=()=>`<section class="wd-box"><h2 class="h2">How it is mended</h2><ul class="lt-rl">
    <li>Three teams of nations each have eight phases of their own. The last four are for all three together.</li>
    <li>A team is for good. You can join one before the start and as long as the work lasts, unless it already has ${C.room} nations more than the smallest. Nations that have not played for ${C.away} days are not counted.</li>
    <li>No nation may give more than ${Math.round(C.cap*100)}% of a phase of its team, or ${Math.round(C.caps*100)}% of one of the last four.</li>
    <li>A phase to which nobody gives for a day opens to everybody, without a limit, until it is finished. A team whose own work is done may help the others.</li>
    <li>Whatever you give, and to whom, counts for your place in your own team.</li>
    <li>The statue leans ${deg(C.lean)} at the start. For every day on which nobody gives anything it leans ${deg(C.tip)} more, up to ${deg(C.lmax)}, and the big pull takes ${fmt0(C.prop)} iron more.</li>
    <li>The big pull takes five nations within one day, with somebody from every team. For each full day that nothing happens one nation fewer is enough, down to two, and then from any team.</li></ul></section>`;
  /* the mountain before it: its card, and its own page behind a button (the faces stay worth a visit) */
  /* while the teams form the mountain has only just been unveiled: a line at the top leads to it */
  function mountainNews(){const m=mountain();return m?`<div class="rno-news"><p><b>${esc(m.name)} is finished.</b> ${m.who?`${esc(cap1(m.who))} ${m.n===1?'looks':'look'} out over the region.`:'Its leaders look out over the region.'}</p><button type="button" class="btn sm" data-act="rno-see" data-v="1">See the mountain</button></div>`:'';}
  function mountainCard(){const m=mountain();return m?`<section class="wd-box rno-mtn"><h2 class="h2">The eighth wonder</h2><p>${esc(m.name)}, with ${m.who?esc(m.who):'its leaders'} carved into it, stands finished behind the camp.</p><button type="button" class="btn ghost sm" data-act="rno-see" data-v="1">See the mountain</button></section>`:'';}
  function view(now){
    const n=S.nation;if(!n)return '';
    if(past){const m=mountain(),h=m&&m.view(now);if(h)return `<p class="rno-back"><button type="button" class="btn ghost sm" data-act="rno-see" data-v="0">Back to the renovation</button></p>${h}`;}
    const T=rnoState().T,open=T.phase==='done',w=n.rno&&n.rno.r===reg().id?n.rno:null,tm=w&&w.tm>=0?w.tm:-1,me=T.who.findIndex(x=>x.me),order=tm>=0?[tm,...[0,1,2].filter(k=>k!==tm)]:[0,1,2];
    if(T.on)setTimeout(()=>once(T),900);
    const head=open?'The first wonder of the region stands upright again. It took three teams, three ropes and one snail.':T.on?'Three teams are mending the region’s first wonder, which has leaned a little further every year. The first to finish its own work decides the colour of the cloak.':'The region’s first wonder leans, has lost a thumb, and has a stork living on it. Three teams will mend it. Choose one before the work starts, and look what else is wrong while you wait.';
    const cap=open?'The unveiling':T.on?T.phase==='last'?PH[T.track[3].s][0]:T.lag>=0?`${TEAM[T.lag][0]} works in the shadow`:'Three teams at work':'Sign-up and inspection',txt=open?PH[27][1]:T.on?T.phase==='last'?PH[T.track[3].s][1]:T.lag>=0?'The statue’s shadow falls on the camp that is furthest behind.':'No camp is behind the others, so the shadow falls on nobody.':`The work starts ${fmtDate(T.start)} at ${fmtTime(T.start)}, ${days(T.start-now)} from now.`;
    const own=w?rnoLandOf(w):0,fin=open?`<section class="wd-box"><h2 class="h2">It is finished</h2><p>${w&&w.k?`${esc(n.name)} gave the ${['most','second most','third most'][w.k-1]} in ${esc(TEAM[w.tm][0])}.`:me>=0?`${esc(n.name)} gave ${fmt0(T.who[me].sum)} towards it.`:'Your nation gave nothing towards it. The statue looks straight ahead, over your head.'}${own?` It has earned your nation ${own} land credits.`:''}</p><p>For as long as it stands, building upgrades take 5% less in every nation of ${esc(reg().the)}.</p></section>`:'';
    const obs=!open&&OBS?`<p class="hint">The players of ${esc(reg().the)} join and give from here. ${obsWord()}, you see it as they do.</p>`:'';
    const cards=`<div class="rno-ts">${order.map(k=>team(T,n,k,now)).join('')}</div>`;
    return `<header class="vh"><p class="eyebrow">The ninth wonder of ${esc(reg().the)}</p><h1>${esc(rnoName())}</h1><p>${head}</p></header>${T.on?'':mountainNews()}
    <figure class="rno-fig paper"><div class="rno-stage${cutAt>0?' cut':''}" style="--cut:${cutAt}%">${pic(art(T))}${live(T,now)}${snailBtn(T,now)}${bubble(T,now)}${pins(T)}${T.on?`<span class="rno-old" aria-hidden="true">${oldSide()}</span><span class="rno-tag a" aria-hidden="true">Then</span><span class="rno-tag b" aria-hidden="true">Now</span><span class="rno-knob" aria-hidden="true"></span>`:''}</div>
    ${T.on?`<label class="rno-sl"><span>Slide to see how it was</span><input type="range" id="rno-x" min="0" max="100" value="${cutAt}" aria-label="Show the statue as it was before the renovation"></label>`:''}
    <figcaption><b>${esc(cap)}</b><span class="hint">${esc(txt)}</span></figcaption>${T.on?race(T,n):''}${facts(T,now)}${T.on?plates(T,open):''}</figure>${open||OBS?'':c3Strip(n,now)}${obs}
    ${fin}${last(T,n,now)}${open?'':`${tm<0&&!OBS?`<h2 class="h2 rno-pick">Choose your team</h2><p class="hint">${T.on?'You can still join. ':''}For good: a nation cannot change teams afterwards.</p>`:''}${cards}`}
    ${T.on?'':inspect(T,n,now)}
    <div class="rno-grid"><div class="wd-side">${prizes(T,n,open)}${T.on?inspect(T,n,now):''}</div><div class="wd-side">${who(T,open)}${rules()}</div></div>
    ${open?cards:''}${phases(T,w)}${T.on?mountainCard():''}${pastAll(n,'')}`;
  }
  /* ── the moment it stands up: the picture shudders, a word, dust. Everyone who opens the page within three days sees it once ── */
  const UKEY='edictum.rno.up';
  const still=()=>{try{return document.documentElement.getAttribute('data-motion')==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
  function upright(){
    try{localStorage.setItem(UKEY,reg().id);}catch(e){}
    const st=document.querySelector('.rno-stage');if(!st||st.querySelector('.rno-heave'))return;const b=document.createElement('span');b.className='rno-heave'+(still()?' still':'');b.setAttribute('aria-hidden','true');b.innerHTML='<b>Heave!</b>'+(still()?'':Array.from({length:14},(_,i)=>`<i style="--x:${(i*31)%240-120}px;--s:${30+(i*17)%40}px;--d:${(i%5)*.06}s"></i>`).join(''));
    st.appendChild(b);creak();if(!still())st.classList.add('rno-shake');setTimeout(()=>{st.classList.remove('rno-shake');b.remove();},2800);
  }
  /* bronze that has not moved for years, and the thud when it stands. Under the switch of the stamp's sound */
  function creak(){
    const [c,v]=sound();if(!c)return;try{const t=c.currentTime+.02,out=c.createGain();out.gain.value=.22*v;out.connect(c.destination);
      const o=c.createOscillator(),g1=c.createGain(),f=c.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(62,t);o.frequency.linearRampToValueAtTime(96,t+.7);o.frequency.linearRampToValueAtTime(71,t+1.2);f.type='bandpass';f.frequency.value=420;f.Q.value=5;g1.gain.setValueAtTime(.0001,t);g1.gain.exponentialRampToValueAtTime(.9,t+.2);g1.gain.exponentialRampToValueAtTime(.0001,t+1.3);o.connect(f);f.connect(g1);g1.connect(out);o.start(t);o.stop(t+1.35);
      const q=c.createOscillator(),h=c.createGain();q.type='sine';q.frequency.setValueAtTime(110,t+1.25);q.frequency.exponentialRampToValueAtTime(38,t+1.8);h.gain.setValueAtTime(.0001,t+1.25);h.gain.exponentialRampToValueAtTime(1,t+1.27);h.gain.exponentialRampToValueAtTime(.0001,t+2.1);q.connect(h);h.connect(out);q.start(t+1.25);q.stop(t+2.15);}catch(e){}
  }
  function once(T){if(S.view!=='wonder'||past||T.done[3]<2||!(T.ft[25]>Date.now()-3*DAY))return;try{if(localStorage.getItem(UKEY)===reg().id)return;}catch(e){}upright();}
  /* the presses that change nothing in the record */
  function act(a,el){
    if(a==='rno-ask'){ask=+el.dataset.k;render();}else if(a==='rno-no'){ask=-1;render();}
    else if(a==='rno-see'){past=el.dataset.v==='1';render();try{window.scrollTo(0,0);}catch(e){}}
    else if(a==='rno-snail'){const q=say={t:Date.now(),x:snailLine(rnoState().T)};render();setTimeout(()=>{if(say!==q)return;say=null;const b=document.querySelector('.rno-say');if(b)b.remove();},SAY);}
    else if(a==='rno-spot'){const li=document.getElementById('rno-s'+el.dataset.i);if(li){li.scrollIntoView({block:'center',behavior:still()?'auto':'smooth'});li.classList.remove('hit');void li.offsetWidth;li.classList.add('hit');const b=li.querySelector('button');if(b)b.focus({preventScroll:true});}}
  }
  return { view, act, upright, live, print, scene, art, pic, before, snailAt, SAYS: SNAIL_SAYS, joined: () => { ask=-1; } };
};
