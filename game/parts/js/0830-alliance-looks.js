/* ───────── alliance looks (22 November 2026) ─────────
   The owner asked to take alliances to the next level visually and chose fourteen ideas: the banner's frame by level
   (alTier), the alliance's own coat of arms (ar: alArms*), a second colour (ac: alAccOf), its seat drawn by type
   (alSeatSVG), its projects as a plaza (alPlazaHTML), its members as a court (alCourtHTML), its history as an
   illustrated chronicle (alChronicleHTML), the week's renown (alWeekHTML), the region's alliances as a web of pacts and
   rivalries (alWebSVG), moments for a new level or a project built (alMo*), invitations as sealed letters
   (alLetterHTML), a dressed channel (alChanHead, alEvents), the call to arms as a war horn (alHornHTML), and each type's
   room drawn: a war table, trade flows, a study's blueprint ring and festival bunting. Everything is drawn in the page
   from what the alliance records already hold; the server only keeps the charter's two new fields. */
const AL_TIER_N={b:'Bronze',s:'Silver',g:'Gold'},AL_TIER_AT={b:4,s:7,g:10};
function alTier(l){return l>=10?'g':l>=7?'s':l>=4?'b':'';}
/* the second colour: the leader's choice, else the banner's second colour (its third, or first, when that is the map
   colour) */
function alAccOf(D){
  if(!D)return '#F2C230';if(D.ac)return safeColor(D.ac,'#F2C230');
  const c=(D.em&&D.em.c)||AL_DEF_EM.c,col=String(D.col||'').toUpperCase();
  return [c[1],c[2],c[0]].map(x=>safeColor(x,'')).find(x=>x&&x!==col)||'#F2C230';
}
/* a chat line's alliance mark carries its name and colour: the same region's alliance of that name gives its second */
function alAccByName(nm,col){try{const cc=safeColor(col,'');for(const D of AL.docs.values())if(D&&D.name===nm&&D.col===cc)return alAccOf(D);}catch(e){}return '';}
const alVars=D=>`--alc:${esc(safeColor(D&&D.col,'#3A8FD1'))};--alc2:${esc(alAccOf(D))}`;
/* the laurel round a gold frame's foot: two sprays of leaves along an arc */
function alLaurelSVG(){
  let g='';for(let i=0;i<7;i++){const d=104+i*14,a=d*Math.PI/180,x=50+47*Math.cos(a),y=60+47*Math.sin(a);
    for(const sd of [-1,1]){const cx=(x+sd*3*Math.cos(a)).toFixed(1),cy=(y+sd*3*Math.sin(a)).toFixed(1);g+=`<ellipse cx="${cx}" cy="${cy}" rx="2.3" ry="5.4" transform="rotate(${d+sd*30} ${cx} ${cy})"/>`;}}
  return `<svg class="al-bf-laurel" viewBox="0 0 100 120" aria-hidden="true"><g>${g}</g><g transform="matrix(-1 0 0 1 100 0)">${g}</g></svg>`;
}

/* ── the coat of arms: the leader's (ar), else drawn from the banner; the full achievement takes the type's supporters
   and compartment, a crest that rises with the frame (a wreath, a helm, a coronet, a crown), mantling from silver, and
   the motto on its scroll ── */
const AL_AR_SH=()=>Object.keys(CZ_SHIELDS).filter(k=>!CZ_SH_SHOP[k]&&!CZ_SH_GIFT[k]&&!CZ_SH_CITY[k]);
const AL_AR_TN=()=>Object.keys(CZ_TINCT).filter(k=>!CZ_TN_U[k]&&!CZ_FUR[k]);
const AL_AR_CH=()=>Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].k==='charge'&&UNLOCKS[id].src==='free').map(id=>id.slice(2));
function alArmsNorm(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return null;
  const tn=AL_AR_TN(),T=k=>tn.includes(k)?k:null,s=AL_AR_SH().includes(v.s)?v.s:null,d=czHas(CZ_DIVS,v.d)?v.d:null;
  const t=Array.isArray(v.t)?[T(v.t[0]),T(v.t[1])]:[null,null],c=v.c===''?'':AL_AR_CH().includes(v.c)?v.c:null,ct=T(v.ct);
  return s&&d&&t[0]&&t[1]&&c!==null&&ct?{s,d,t,c,ct}:null;
}
/* the heraldic tincture nearest a colour (weighted for the eye), other than not */
function alNearTn(hex,not){
  const h=safeColor(hex,'#2457A6'),q=(s,i)=>parseInt(s.slice(i,i+2),16),r=q(h,1),g=q(h,3),b=q(h,5);let best='azure',bd=1e9;
  for(const k of AL_AR_TN()){if(k===not)continue;const c=CZ_TINCT[k][1],d=2*(r-q(c,1))**2+4*(g-q(c,3))**2+3*(b-q(c,5))**2;if(d<bd){bd=d;best=k;}}
  return best;
}
const AL_AR_PAT={'bi-h':'fess','bi-v':'pale','tri-h':'fessb','tri-v':'paleb',cross:'cross',saltire:'saltire',quarters:'quarterly',diag:'bend',chevron:'perchev',pale:'paleb',band:'bendb',canton:'chief',border:'bordure',stripes:'fess'};
const AL_AR_EMB={star:'star',sun:'sun',disc:'sun',tree:'tree',mountain:'mount',anchor:'helm',heart:'heart',crescent:'escallop',diamond:'star',crown:'fleur',cog:'compass'};
const AL_AR_TYC={def:'tower',trade:'scales',culture:'torch',research:'hourglass'};
function alArmsAuto(D){
  const em=alEmOf(D&&D.em),t0=alNearTn(em.c[0]),t1=alNearTn(em.c[1],t0),dv=AL_AR_PAT[em.p]||'plain',d=czHas(CZ_DIVS,dv)?dv:'plain',ch=AL_AR_CH();
  const c0=AL_AR_EMB[em.e]||AL_AR_TYC[D&&D.ty]||'star',c=ch.includes(c0)?c0:ch.includes(AL_AR_TYC[D&&D.ty])?AL_AR_TYC[D&&D.ty]:'star';
  return {s:'heater',d,t:[t0,t1],c,ct:alNearTn(em.ec,t0)};
}
const alArmsOf=D=>(D&&D.ar)||alArmsAuto(D);
const AL_AR_SUP={def:'lion',trade:'elephant',culture:'dove',research:'owl'},AL_AR_CM={def:'rock',trade:'waves',culture:'grass',research:'rock'},AL_AR_CR={'':'wreath',b:'helm',s:'coronet',g:'crown'};
function alArmsSVG(D,o){
  o=o||{};const a=alArmsOf(D),t=alTier(alLevel(D&&D.xp)),A={s:a.s,d:a.d,t:a.t.slice(),c:a.c?'c-'+a.c:'',ct:a.ct,m:0,on:0};
  if(!o.shield){A.su=AL_AR_SUP[D&&D.ty]||'lion';A.sut=t==='s'?'argent':'or';A.cr=AL_AR_CR[t];A.cm=AL_AR_CM[D&&D.ty]||'rock';if(t==='s'||t==='g')A.mn=1;}
  try{return czArmsSVG(A,{full:!o.shield,shield:!!o.shield,motto:o.shield?'':String(D&&D.mo||''),label:o.label||'',cls:'al-arms'+(o.cls?' '+o.cls:'')});}catch(e){return '';}
}
/* the charter's designer: shield, division, two tinctures, a charge and its tincture, with the full arms beside it */
function alArmsFields(f,D){
  const a=f.ar||alArmsAuto({...D,em:alEmOf(f),ty:f.ty}),tn=AL_AR_TN().map(k=>[k,CZ_TINCT[k][0]]);
  const sel=(k,opts,v,lbl)=>`<label class="field"><span class="cz-flab">${lbl}</span><select class="input" id="al-arm-${k}">${opts.map(([x,l])=>`<option value="${esc(x)}"${x===v?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
  const sup=AL_AR_SUP[f.ty]||'lion';
  return `<fieldset class="al-arf"><legend class="cz-flab">Coat of arms</legend><div class="al-arf-g"><figure class="al-arf-pv">${alArmsSVG({...D,ar:a,mo:f.mo,ty:f.ty},{label:'The arms as they will stand'})}</figure><div class="al-arf-s">
    ${sel('s',AL_AR_SH().map(k=>[k,CZ_SHIELDS[k]]),a.s,'Shield')}${sel('d',Object.entries(CZ_DIVS),a.d,'Division')}${sel('t0',tn,a.t[0],'Field')}${sel('t1',tn,a.t[1],'Second tincture')}
    ${sel('c',[['','No charge'],...AL_AR_CH().map(k=>[k,UNLOCKS['c-'+k].n])],a.c,'Charge')}${sel('ct',tn,a.ct,'Charge tincture')}</div></div>
    <p class="hint">${f.ar?'The arms as you designed them.':'Drawn from the banner until you change them.'} The supporters are the type’s (${esc(CZ_SUP_X[sup]||CZ_SUP[sup]||'')}), the crest rises with the frame, and the motto is written on the scroll.${f.ar?` <button type="button" class="linkish small" data-act="dp-arms-auto">Draw them from the banner again</button>`:''}</p></fieldset>`;
}
/* the charter's and the founding form's second colour: from the banner, or one of the map colours */
function alAccField(f,pre,D){
  const cur=f.ac||'',auto=alAccOf({...(D||{}),col:f.col,em:alEmOf(f),ac:''});
  return `<fieldset class="al-cols al-acs"><legend class="cz-flab">Second colour <span class="hint">${cur?'chosen':'from the banner'}</span></legend><button type="button" class="al-col al-col-auto${cur?'':' on'}" style="--c:${esc(auto)}" data-act="dp-ac" data-pre="${pre}" data-v="" aria-pressed="${!cur}" title="From the banner"><span class="sr">From the banner</span></button>${AL_COLS.map(([k,l])=>`<button type="button" class="al-col${cur===k?' on':''}" style="--c:${k}" data-act="dp-ac" data-pre="${pre}" data-v="${k}" aria-pressed="${cur===k}" title="${esc(l)}"><span class="sr">${esc(l)}</span></button>`).join('')}</fieldset>`;
}

/* ── the seat: the type's building (a fortress, a market hall, a theatre, an observatory), larger with each level of the
   Alliance Hall and finer with the frame, the banner flying over it, and a house for every member ── */
const AL_SEAT_W={def:'fortress',trade:'market hall',culture:'theatre',research:'observatory'};
function alFlagAt(em,x,y,w){const h=w*2/3,f=flagSVG(em,'').replace(/^<svg /,`<svg x="${x}" y="${y}" width="${w}" height="${h.toFixed(1)}" preserveAspectRatio="none" `);
  return `<g class="als-flag"><line x1="${x}" y1="${y-2}" x2="${x}" y2="${(y+h+26).toFixed(1)}" class="als-pole"/><g class="als-wave" style="transform-origin:${x}px ${y}px">${f}<rect x="${x}" y="${y}" width="${w}" height="${h.toFixed(1)}" fill="url(#als-sh)"/></g></g>`;}
function alSeatSVG(A){
  const D=A.doc,ty=D.ty,hall=clamp(num0(D.pj.hall),0,3),t=alTier(alLevel(D.xp)),r=rng(hash('seat:'+A.id)),W=1000,OX=180,G=128;
  const R=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c||'als-st'}"/>`,P=(d,c)=>`<path d="${d}" class="${c||'als-st'}"/>`;
  const cren=(x,y,w,c)=>{let s='';for(let i=0;i*8<w-2;i++)s+=R(x+i*8,y-5,5,5,c||'als-st');return s;};
  const win=(x,y,n,gap,w,h)=>{let s='';for(let i=0;i<n;i++)s+=R(x+i*gap,y,w||4,h||7,'als-win');return s;};
  const arch=(x,y,w,h)=>P(`M${x},${y+h}V${y+w/2}a${w/2},${w/2} 0 0 1 ${w},0V${y+h}Z`,'als-door');
  const gold=t==='g'?'als-gd':'als-rf';let b='',fx=320,fy=26;
  if(ty==='def'){
    const tw=(x,w,top,big)=>R(x,top,w,G-top)+cren(x,top,w)+win(x+w/2-2,top+12,1,0,4,9)+(big?win(x+w/2-2,top+30,1,0,4,9):'')+(t?P(`M${x+w/2},${top-5}V${top-19}l10,4-10,4`,t==='g'?'als-gd':'als-rf2'):'');
    if(hall>=2)b+=tw(160,26,86)+tw(454,26,86);
    b+=R(220,94,200,G-94)+cren(220,94,200);
    b+=tw(198,34,70,1)+tw(408,34,70,1);
    if(hall>=1){b+=R(294,52,52,G-52)+cren(294,52,52)+win(304,66,3,13,5,10);fy=12;}else{fx=215;fy=34;}
    b+=arch(306,100,28,28);
    if(hall>=3)b+=R(296,92,48,8,'als-st2')+P('M308,128V108h24V128','als-port')+R(258,100,10,20,'als-rf')+R(372,100,10,20,'als-rf2');
    if(t==='s'||t==='g')b+=R(190,118,260,10,'als-st2')+cren(190,118,260,'als-st2');
  }else if(ty==='trade'){
    const w=170+hall*36,x0=320-w/2;
    b+=R(x0,86,w,G-86)+P(`M${x0-8},86L320,${58-hall*3}L${x0+w+8},86Z`,gold);
    const bays=Math.floor(w/26);for(let i=0;i<bays;i++)b+=arch(x0+8+i*((w-16)/bays)+((w-16)/bays-14)/2,104,14,24);
    if(t==='s'||t==='g')b+=win(x0+12,92,bays,(w-16)/bays,6,6);
    b+=R(308,34-hall*3,24,30,'als-st2')+P(`M304,${34-hall*3}L320,${18-hall*3}L336,${34-hall*3}Z`,'als-rf2')+`<circle cx="320" cy="${46-hall*3}" r="6" class="als-clock"/>`;fy=0;fx=320;
    const stall=(x,c)=>R(x,108,26,20,'als-st2')+P(`M${x-3},108l4,-9h24l4,9Z`,c)+P(`M${x+5},99v9M${x+13},99v9M${x+21},99v9`,'als-stripe');
    for(let i=0;i<=hall;i++){b+=stall(x0-40-i*34,i%2?'als-rf':'als-rf2')+stall(x0+w+14+i*34,i%2?'als-rf2':'als-rf');}
    b+=R(x0-14,118,9,10,'als-crate')+R(x0+w+5,120,8,8,'als-crate');
  }else if(ty==='culture'){
    const w=150+hall*30,x0=320-w/2,cols=Math.floor(w/16);
    if(hall>=2)b+=R(x0-46,98,46,G-98)+R(x0+w,98,46,G-98)+P(`M${x0-50},98L${x0-23},84L${x0+4},98Z`,'als-rf2')+P(`M${x0+w-4},98L${x0+w+23},84L${x0+w+50},98Z`,'als-rf2');
    b+=P(`M${320-58-hall*6},86a${58+hall*6},${44+hall*4} 0 0 1 ${2*(58+hall*6)},0Z`,gold);
    b+=R(x0,86,w,G-86)+P(`M${x0-4},86h${w+8}v6h-${w+8}Z`,'als-st2');
    for(let i=0;i<cols;i++)b+=R(x0+6+i*((w-12)/cols),94,5,34,'als-col');
    b+=P(`M290,86L320,66L350,86Z`,'als-st2')+arch(310,104,20,24);
    if(t)b+=R(x0+10,96,8,18,'als-rf')+R(x0+w-18,96,8,18,'als-rf2');
    fx=320;fy=4-hall*4;
  }else{
    b+=R(300,64,40,G-64)+P('M296,64a24,24 0 0 1 48,0Z',gold)+P('M318,42h4v22h-4Z','als-win')+P('M326,48l26,-16l2,4l-26,16Z','als-scope');
    b+=R(222,96,78,G-96)+win(232,104,4,17,7,10)+arch(310,104,20,24);
    if(hall>=1)b+=P('M244,96a17,17 0 0 1 34,0Z','als-rf2');
    if(hall>=2)b+=R(340,100,70,G-100)+win(350,108,3,19,7,10)+P('M358,100a17,17 0 0 1 34,0Z','als-rf');
    if(hall>=3)b+=`<g class="als-arm"><circle cx="262" cy="66" r="11"/><ellipse cx="262" cy="66" rx="11" ry="4"/><path d="M262,77v19"/></g>`;
    if(t==='s'||t==='g')b+=R(200,118,240,10,'als-st2');
    fx=232;fy=50;
  }
  /* a house for every member, both sides in turn (a computer member's roof is slate), at most twenty-four */
  let hs='';const ids=A.members.slice(0,24),side={l:0,r:0};
  const gap=ty==='def'&&hall>=2||ty==='culture'&&hall>=2||ty==='trade'?36:0;
  ids.forEach((id,i)=>{const L=i%2===0,k=L?side.l++:side.r++,w=16+Math.floor(r()*8),h=12+Math.floor(r()*8),x=L?OX+150-gap-k*27-w:OX+490+gap+k*27;
    if(x<2||x+w>W-2)return;const npc=NPC_SET.has(id);
    hs+=`<g class="als-house${npc?' npc':''}"><title>${esc(nameOf(id))}</title>${R(x,G-h,w,h,'als-hw')}${P(`M${x-2},${G-h}L${x+w/2},${G-h-8-Math.floor(r()*4)}L${x+w+2},${G-h}Z`,npc?'als-slate':i%4<2?'als-rf':'als-rf2')}${R(x+w/2-2,G-h+4,4,5,'als-win')}</g>`;});
  const tree=x=>`<g class="als-tree"><path d="M${x},${G}v-8"/><circle cx="${x}" cy="${G-13}" r="7"/></g>`;
  let trees='';for(let i=0;i<9;i++)trees+=tree(Math.round(r()*W));
  const em=alFlagOf(D),label=`The seat of ${A.name}: a ${AL_SEAT_W[ty]}${hall?` grown with ${hall} ${hall===1?'level':'levels'} of the Alliance Hall`:''}, its banner flying, and ${A.members.length} ${A.members.length===1?'house':'houses'} for its members`;
  return `<svg class="al-seat al-th-${esc(ty)}" viewBox="0 0 ${W} 150" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${esc(label)}" style="${alVars(D)}">
    <defs><linearGradient id="als-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="als-sky1"/><stop offset="1" class="als-sky2"/></linearGradient>
    <linearGradient id="als-sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".3" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#000" stop-opacity=".12"/><stop offset=".8" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs>
    <rect width="${W}" height="150" fill="url(#als-sky)"/>${t==='g'?'<circle cx="840" cy="34" r="16" class="als-sun"/>':''}
    <path d="M0,104Q90,82 200,98T420,92T640,100T860,88T${W},98V${G}H0Z" class="als-far"/>
    <path d="M0,${G}Q250,${G-12} 500,${G-4}T${W},${G-8}V150H0Z" class="als-hill"/>${trees}${hs}<g transform="translate(${OX} 0)">${b}${alFlagAt(em,fx,fy,30)}</g>
    <rect y="${G}" width="${W}" height="${150-G}" class="als-gr"/><path d="M0,${G}H${W}" class="als-ol"/></svg>`;
}

/* ── the plaza: every project of the alliance's type and of every type as a building, a storey and a pennant a level,
   scaffolding where none is built, grey where the type no longer uses it ── */
const AL_PZ={hall:[56,24,'ped','col'],chronicle:[24,34,'spire','clock'],arsenal:[54,22,'cren','sword'],beacon:[16,38,'fire',''],fleet:[52,12,'mast','wave'],
  market:[56,16,'awn',''],granary:[32,26,'silo','sheaf'],exchange:[50,26,'ped','coin'],embassy:[48,24,'flags','col'],theatre:[50,22,'dome','mask'],
  academy:[46,26,'gable','book'],observatory:[30,26,'odome',''],cipher:[22,34,'cren','key']};
function alPzSVG(k,lv,max,st){
  const [w,h0,rf,sg]=AL_PZ[k]||[40,24,'gable',''],h=h0+Math.max(0,lv-1)*6,x=40-w/2,G=84,y=G-h,c=st==='plan'?'als-plan':'als-st';
  const R=(x1,y1,w1,h1,cl)=>`<rect x="${x1}" y="${y1}" width="${w1}" height="${h1}" class="${cl||c}"/>`,P=(d,cl)=>`<path d="${d}" class="${cl||c}"/>`;
  let s=R(x,y,w,h);
  for(let i=1;i<lv;i++)s+=P(`M${x},${G-h0-(i-1)*6}h${w}`,'als-ol');
  if(rf==='ped')s+=P(`M${x-3},${y}L40,${y-12}L${x+w+3},${y}Z`,st==='plan'?c:'als-rf');
  else if(rf==='gable')s+=P(`M${x-3},${y}L40,${y-14}L${x+w+3},${y}Z`,st==='plan'?c:'als-rf2');
  else if(rf==='spire')s+=P(`M${x-2},${y}L40,${y-22}L${x+w+2},${y}Z`,st==='plan'?c:'als-rf');
  else if(rf==='dome'||rf==='odome')s+=P(`M${x+2},${y}a${w/2-2},${w/2-2} 0 0 1 ${w-4},0Z`,st==='plan'?c:rf==='dome'?'als-rf2':'als-rf');
  else if(rf==='cren')for(let i=0;i*7<w-2;i++)s+=R(x+i*7,y-4,4,4);
  else if(rf==='fire')s+=P(`M${x-3},${y}h${w+6}v-3h-${w+6}Z`)+(st==='plan'?'':P(`M40,${y-16}c-5,6-5,10 0,12c5,-2 5,-6 0,-12Z`,'als-fire'));
  else if(rf==='mast')s+=P(`M${x+4},${y}L${x+10},${y+h}H${x+w-10}L${x+w-4},${y}Z`,c)+P(`M40,${y}V${y-32}`,'als-ol')+(st==='plan'?'':P(`M41,${y-30}l14,12h-14Z`,'als-rf2'));
  else if(rf==='awn')for(let i=0;i<3;i++)s+=P(`M${x+i*19},${y}l3,-8h13l3,8Z`,st==='plan'?c:i%2?'als-rf':'als-rf2');
  else if(rf==='silo')s+=P(`M${x},${y}a${w/2},${w/3} 0 0 1 ${w},0Z`,st==='plan'?c:'als-rf2');
  else if(rf==='flags')for(let i=0;i<3;i++)s+=P(`M${x+8+i*16},${y}v-14`,'als-ol')+(st==='plan'?'':P(`M${x+8+i*16},${y-14}h8v5h-8Z`,i===1?'als-rf2':'als-rf'));
  if(rf==='odome'&&st!=='plan')s+=P(`M39,${y-w/2+4}h3v${w/2-4}h-3Z`,'als-win');
  /* the sign over the door */
  const sx=40,sy=y+Math.min(10,h/2);
  if(st!=='plan'){const g={col:`M${sx-6},${sy-3}v8M${sx-2},${sy-3}v8M${sx+2},${sy-3}v8M${sx+6},${sy-3}v8`,clock:'',sword:`M${sx-5},${sy+5}L${sx+5},${sy-5}M${sx-3},${sy-3}l6,6`,wave:`M${sx-8},${sy+2}q4,-4 8,0t8,0`,
      sheaf:`M${sx},${sy+5}v-9M${sx-4},${sy-3}l4,4l4,-4`,coin:'',mask:`M${sx-6},${sy-3}q6,10 12,0`,book:`M${sx-6},${sy-3}l6,2l6,-2v8l-6,2l-6,-2Z`,key:`M${sx-5},${sy}h7M${sx},${sy}v3`}[sg];
    if(sg==='clock'||sg==='coin')s+=`<circle cx="${sx}" cy="${sy}" r="4.5" class="${sg==='clock'?'als-clock':'als-gd'}"/>`;else if(g)s+=P(g,'als-sign');
    s+=P(`M${sx-4},${G}v-9a4,4 0 0 1 8,0v9Z`,'als-door');
    for(let i=0;i<lv;i++){const px=x+w-3-i*7;s+=P(`M${px},${y-(rf==='cren'?4:rf==='ped'||rf==='gable'?2:0)}v-9l6,2.5-6,2.5`,i%2?'als-rf2':'als-rf');}
  }else s+=P(`M${x},${G}L${x+w},${y}M${x},${y}L${x+w},${G}M${x+w/2},${y}V${G}`,'als-scaf');
  return `<svg class="al-pz-svg${st==='off'?' off':''}" viewBox="0 0 80 90" aria-hidden="true"><path d="M0,84H80" class="als-ol"/><g transform="translate(40 84) scale(1.2) translate(-40 -84)">${s}</g></svg>`;
}
function alPzKeys(D){const ty=D.ty;return Object.keys(AL_RULES.projects).filter(k=>{const t=AL_RULES.tyPj[k]||'';return !t||t===ty||num0(D.pj[k])>0;});}
function alPlazaHTML(A,pub){
  const D=A.doc,ty=D.ty,keys=pub?alPzKeys(D).filter(k=>num0(D.pj[k])>0):alPzKeys(D);
  if(!keys.length)return pub?'':'';
  const one=k=>{const P=AL_RULES.projects[k],lv=clamp(num0(D.pj[k]),0,P.max),pt=AL_RULES.tyPj[k]||'',off=!!pt&&pt!==ty,st=off?'off':lv?'built':'plan';
    const word=off?`built while a ${AL_TY_UI[pt].n.toLowerCase()}, idle now`:lv?`level ${lv} of ${P.max}`:'not built';
    return `<li class="al-pz-i ${st}">${pub?'':`<button type="button" class="al-pz-b" data-act="al-pj-go" data-v="${k}" aria-label="${esc(AL_PJ[k][0])}: ${esc(word)}">`}${alPzSVG(k,lv||1,P.max,st)}<span class="al-pz-n">${esc(AL_PJ[k][0])}</span><span class="al-pz-l" aria-hidden="true">${Array.from({length:P.max},(_,i)=>`<i class="${i<lv?'on':''}"></i>`).join('')}</span>${pub?'':'</button>'}</li>`;};
  return `<div class="al-plaza" style="${alVars(D)}"><ul class="al-pz">${keys.map(one).join('')}</ul></div>`;
}

/* ── the court: the leader's flag on high, the officers below, the members sized by their people; lit when they played
   today, grey when they do not count ── */
function alCourtHTML(A){
  const D=A.doc,U=AL_TY_UI[D.ty]||AL_TY_UI.def,now=Date.now(),ids=Object.keys(D.mem).concat(Object.keys(D.npc)).filter(id=>findNation(id)),t=alTier(alLevel(D.xp));
  const one=(id,sz)=>{const x=findNation(id),npc=!!D.npc[id],act=A.members.includes(id),fresh=!!x.me||!npc&&now-num0(x.n.updatedAt)<DAY,r=npc?'':alRoleOf(A,id),p=popNow(x.n),cls=sz||(p>=40?'l':p>=12?'m':'s');
    const title=`${x.n.name}${r&&r!=='m'?', '+alTitle(D,r):''}${npc?', a computer nation':''}: ${fmtPop(p)} people${act?'':', not counted'}${fresh&&!npc?', played today':''}`;
    return `<li class="al-ct-p al-ct-${cls}${act?'':' idle'}${fresh&&!npc?' fresh':''}${npc?' npc':''}"><button type="button" class="al-ct-b" ${x.me?'data-act="go" data-v="nation"':`data-act="visit" data-id="${esc(id)}"`} title="${esc(title)}" aria-label="${esc(title)}"><span class="mflag">${flagSVG(x.n.flag,'')}</span>${r==='ld'?`<span class="al-ct-crown" aria-hidden="true">${alGlyph('leader')}</span>`:''}</button><span class="al-ct-n" aria-hidden="true">${esc(x.n.name)}</span>${r?`<span class="al-ct-r" aria-hidden="true">${esc(r&&r!=='m'?alTitle(D,r):'')}</span>`:''}</li>`;};
  const ld=ids.includes(D.ld)?D.ld:'',offs=ids.filter(id=>id!==ld&&alOfficeOf(D.mem[id])),rest=ids.filter(id=>id!==ld&&!offs.includes(id)).sort((a,b)=>popNow(findNation(b).n)-popNow(findNation(a).n));
  return `<figure class="al-court al-th-${esc(D.ty)}${t?' al-court-'+t:''}" style="${alVars(D)}"><ul class="al-ct-row al-ct-top">${ld?one(ld,'x'):''}</ul>${offs.length?`<ul class="al-ct-row al-ct-offs">${offs.map(id=>one(id,'o')).join('')}</ul>`:''}${rest.length?`<ul class="al-ct-row al-ct-mems">${rest.map(id=>one(id)).join('')}</ul>`:''}
    <figcaption class="hint">The ${esc(alTitle(D,'ld'))} on high, then the holders of its offices; each flag sized by its people. <span class="al-ct-k fresh"></span> played today · <span class="al-ct-k idle"></span> not counted.</figcaption></figure>`;
}

/* ── small marks for the chronicle, the channel's events and the week ── */
const AL_GLYPH={found:'M4 15V2M4 2.5h8.5l-2 3 2 3H4',join:'M4 15V2h8v13M2 15h12M9.6 8.4h.1',leave:'M9 3H3v10h6M7 8h8M12 5l3 3-3 3',remove:'M4 4l8 8M12 4l-8 8',
  npc:'M8 5.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 1 0 0-5.6M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4',
  leader:'M2 12.5l1-7 3 3 2-5.5 2 5.5 3-3 1 7z',role:'M3 9.5l5-5 5 5M3 13.5l5-5 5 5',edit:'M13.5 2C8 3 4.5 7.5 3 14c2-4 5-6.5 9-7.5M3 14l2.5-2.5',
  donate:'M8 2a6 6 0 1 0 0 12A6 6 0 1 0 8 2M8 4.5v7M10 6.2H7.2a1.4 1.4 0 0 0 0 2.8h1.6a1.4 1.4 0 0 1 0 2.8H6',build:'M9 2.5l4.5 4.5-2 2L7 4.5zM8.2 5.8l-6 6 2 2 6-6',
  tally:'M8 1.5l1.9 4.2 4.6.5-3.4 3.1 1 4.5L8 11.5l-4.1 2.3 1-4.5L1.5 6.2l4.6-.5z',pact:'M6.5 9.5a3 3 0 0 1 0-4.2l2-2a3 3 0 0 1 4.2 4.2l-1 1M9.5 6.5a3 3 0 0 1 0 4.2l-2 2a3 3 0 0 1-4.2-4.2l1-1',
  scroll:'M4.5 2.5h8v11h-8zM6.5 5.5h4M6.5 8h4M6.5 10.5h2.5',pactend:'M4 2h8M4 14h8M5 2c0 4 6 4 6 6s-6 2-6 6M11 2c0 4-6 4-6 6s6 2 6 6',
  pactbrk:'M5.5 9.5l-1.5 1.5a2.8 2.8 0 0 0 4 4l1.5-1.5M10.5 6.5l1.5-1.5a2.8 2.8 0 0 0-4-4L6.5 2.5M2 2l3 3M14 14l-3-3',rival:'M2 2l8.5 8.5M14 2L5.5 10.5M8.5 11.5l2.5 2.5M7.5 11.5L5 14M2.5 13.5l2-2M13.5 13.5l-2-2',
  rivalx:'M3 8.5l3 3 7-7.5',vote:'M3 7.5h10v6.5H3zM5.5 7.5V3h5v4.5M6.5 5l1.3 1.3L10 4',study:'M6.5 2h3M7.3 2v4.5L3.5 13a1.2 1.2 0 0 0 1 1.8h7a1.2 1.2 0 0 0 1-1.8L8.7 6.5V2',
  gift:'M2.5 6.5h11v3h-11zM3.5 9.5h9v5h-9zM8 6.5v8M8 6.5c-2-3-5-3-4.5-1S8 6.5 8 6.5c2-3 5-3 4.5-1S8 6.5 8 6.5',horn:'M2 9.5V6.5l9-4v11zM11 5.5h2a2.5 2.5 0 0 1 0 5h-2M4.5 10l1.5 4h2l-1.2-3.5',
  person:'M8 2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M3 14c0-3 2.2-5 5-5s5 2 5 5',deal:'M8 2v12M4 14h8M2.5 5.5h11M5 5.5l-2.5 5h5zM11 5.5l-2.5 5h5z'};
const AL_GLK={admit:'join',npcleft:'leave',clashleft:'leave',pactoffer:'scroll',pactask:'scroll',rivaled:'rival',votex:'vote',votefail:'vote'};
function alGlyph(k){const d=AL_GLYPH[k]||AL_GLYPH[AL_GLK[k]]||'M8 6a2 2 0 1 0 0 4 2 2 0 1 0 0-4';return `<svg class="al-gl" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;}
/* the events with no words of their own until now */
Object.assign(AL_LOG,{
  vote:e=>`${esc(nameOf(e.a))} put a new type to the vote: a ${esc((AL_TYPES[e.x]||{n:'new kind of alliance'}).n.toLowerCase())}.`,
  votex:e=>`${esc(nameOf(e.a))} called off the vote on becoming a ${esc((AL_TYPES[e.x]||{n:'new kind of alliance'}).n.toLowerCase())}.`,
  votefail:e=>`The vote on becoming a ${esc((AL_TYPES[e.x]||{n:'new kind of alliance'}).n.toLowerCase())} was lost.`,
  study:e=>`${esc(nameOf(e.a))} began a study: ${esc((AL_STUDY_UI[e.x]||['a new study'])[0].toLowerCase())}.`,
  clashleft:e=>`${esc(e.b||nameOf(e.a))} left: it stayed in its other alliance of this type.`});

/* ── the chronicle: the history as a timeline by month, a mark for each event and the great ones larger; the Hall of
   Chronicles illuminates it (gold initials, then gold rules, then the parchment and its title) ── */
const AL_CHR_BIG=new Set(['found','build','type','pact','pactbrk','leader','rival','rivaled']);
function alChronicleHTML(A){
  const D=A.doc,L=D.log.slice().sort((a,b)=>b.t-a.t),ch=clamp(num0(D.pj.chronicle),0,3);
  if(!L.length)return '<p class="muted">Nothing yet.</p>';
  let mo='',h='';
  for(const e of L){
    const m=new Date(e.t).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});if(m!==mo){mo=m;h+=`<li class="al-chr-m" aria-hidden="true"><span>${esc(m)}</span></li>`;}
    const ty=(e.k==='type'||e.k==='vote'||e.k==='votex'||e.k==='votefail')&&AL_TY_UI[e.x]?e.x:'';
    h+=`<li class="al-chr-e k-${esc(e.k)}${AL_CHR_BIG.has(e.k)?' big':''}"><span class="al-chr-i" aria-hidden="true">${ty?alTyMark(ty,'',true):alGlyph(e.k)}</span><div class="al-chr-b"><p class="al-chr-x">${(AL_LOG[e.k]||(()=>'Something happened.'))(e)}</p><p class="al-chr-d">${esc(fmtDate(e.t))}</p></div></li>`;
  }
  return `<div class="al-chr-w${ch?' al-chr-ill'+ch:''}">${ch>=3?`<p class="al-chr-title">The Chronicle of ${esc(A.name)}</p>`:''}<ol class="al-log al-chr">${h}</ol>
    <p class="hint">${ch?`Illuminated by the Hall of Chronicles (level ${ch}).`:'Build the Hall of Chronicles, and its scribes illuminate this chronicle.'} The last 40 events are kept.</p></div>`;
}

/* ── the week: renown each day for two weeks from the daily tallies (this week's darker), and what earned it ── */
function alWeekData(D,now){
  const day=t=>Math.floor(t/DAY),today=day(now),days=Array.from({length:14},(_,i)=>({d:today-13+i,v:0})),parts={active:0,deals:0,gifts:0,battles:0,calls:0};let wk=0,prev=0;
  for(const e of D.log||[]){if(e.k!=='tally')continue;const k=day(e.t)-(today-13);if(k<0||k>13)continue;const v=Math.max(0,parseFloat(e.x)||0);days[k].v+=v;
    if(k>=7){wk+=v;let p={};try{p=JSON.parse(e.b||'{}')||{};}catch(err){}for(const q of Object.keys(parts))parts[q]+=num0(p[q]);}else prev+=v;}
  return {days,wk,prev,parts};
}
function alWeekHTML(A,now){
  const W=alWeekData(A.doc,now||Date.now());if(!W.wk&&!W.prev)return '';
  const mx=Math.max(1,...W.days.map(d=>d.v)),bars=W.days.map((d,i)=>{const h=d.v?Math.max(2,Math.round(d.v/mx*24)):0;return `<rect x="${i*9+1}" y="${26-h}" width="7" height="${h}" rx="1.5" class="${i>=7?'on':''}"><title>${esc(fmtDate(d.d*DAY))}: ${fmt0(d.v)} renown</title></rect>`;}).join('');
  const P=W.parts,tok=[['person',P.active,'played','played'],['deal',P.deals,'deal','deals'],['gift',P.gifts,'gift','gifts'],['rival',P.battles,'battle','battles'],['horn',P.calls,'call answered','calls answered']].filter(x=>x[1]>0);
  const cmp=W.prev?(W.wk>=W.prev?`up from ${fmt0(W.prev)}`:`down from ${fmt0(W.prev)}`):'';
  return `<div class="al-wk"><svg class="al-wk-c" viewBox="0 0 126 27" role="img" aria-label="Renown each day for two weeks">${bars}<path d="M63.5,0V27" class="al-wk-sep"/></svg><p class="al-wk-t"><b>${fmt0(W.wk)} renown this week</b>${cmp?` <span class="hint">${esc(cmp)}</span>`:''}${tok.length?`<span class="al-wk-tok">${tok.map(([g,v,a,b])=>`<span>${alGlyph(g)}${fmt0(v)} ${esc(v===1?a:b)}</span>`).join('')}</span>`:''}</p></div>`;
}

/* a type's mark drawn inside another drawing (a nested svg would take the page's .al-tym size) */
function alTyMarkAt(ty,x,y,s,col){const U=AL_TY_UI[ty]||AL_TY_UI.def;return `<g transform="translate(${x} ${y}) scale(${s})" style="color:${col||U.c}">${U.i}</g>`;}
const alShort=(s,n)=>{s=String(s||'');return s.length>n?s.slice(0,n-1)+'…':s;};

/* ── the web: the region's alliances round this one, sized by members, joined by their pacts (solid), pacts offered
   (dashed) and rivalries (a jagged red line); lines between two others are fainter ── */
function alZig(x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),n=Math.max(2,Math.round(L/9)),ux=dx/L,uy=dy/L;let d=`M${x1.toFixed(1)},${y1.toFixed(1)}`;
  for(let i=1;i<n;i++){const t=i/n,o=(i%2?4:-4);d+=`L${(x1+dx*t-uy*o).toFixed(1)},${(y1+dy*t+ux*o).toFixed(1)}`;}return d+`L${x2.toFixed(1)},${y2.toFixed(1)}`;}
function alWebSVG(A){
  const P=politics(),now=Date.now(),all=[...P.al.values()].filter(B=>B.srv&&B.members.length);if(!all.includes(A))all.push(A);if(all.length<2)return '';
  const oth=all.filter(B=>B!==A).sort((a,b)=>AL_TY_KEYS.indexOf(a.ty)-AL_TY_KEYS.indexOf(b.ty)||a.name.localeCompare(b.name));
  const W=600,H=oth.length>6?400:340,cx=W/2,cy=H/2-6,R=Math.min(W,H)/2-58,rad=B=>12+Math.min(16,Math.sqrt(B.members.length)*3.6),pos=new Map([[A.id,[cx,cy]]]);
  oth.forEach((B,i)=>{const a=oth.length<3?(i?Math.PI:0):-Math.PI/2+i*2*Math.PI/oth.length;pos.set(B.id,[cx+R*1.35*Math.cos(a),cy+R*Math.sin(a)]);});
  let lines='',n={pact:0,pend:0,rival:0};
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const X=all[i],Y=all[j],r1=alRel(X.doc,Y.id,now),r2=alRel(Y.doc,X.id,now);
    const pact=alRelLiveG(r1,now)||alRelLiveG(r2,now),pend=!pact&&(r1&&r1.k==='pact'||r2&&r2.k==='pact'),riv=(r1&&r1.k==='rival')||(r2&&r2.k==='rival');if(!pact&&!pend&&!riv)continue;
    const [x1,y1]=pos.get(X.id),[x2,y2]=pos.get(Y.id),L=Math.hypot(x2-x1,y2-y1)||1,ux=(x2-x1)/L,uy=(y2-y1)/L,a=[x1+ux*(rad(X)+3),y1+uy*(rad(X)+3)],b=[x2-ux*(rad(Y)+3),y2-uy*(rad(Y)+3)];
    const mine=X===A||Y===A?' mine':' notmine',both=riv&&(r1&&r1.k==='rival'&&r1.me&&r1.them||r2&&r2.k==='rival'&&r2.me&&r2.them);
    const tl=`${X.name} and ${Y.name}: ${pact?'a pact':pend?'a pact offered':both?'rivals':'a rivalry'}`;
    if(pact){n.pact++;lines+=`<path d="M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}" class="al-web-e pact${mine}"><title>${esc(tl)}</title></path>`;}
    else if(pend){n.pend++;lines+=`<path d="M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}" class="al-web-e pend${mine}"><title>${esc(tl)}</title></path>`;}
    if(riv){n.rival++;lines+=`<path d="${alZig(a[0],a[1],b[0],b[1])}" class="al-web-e rival${both?' both':''}${mine}"><title>${esc(tl)}</title></path>`;}}
  const node=B=>{const [x,y]=pos.get(B.id),r=rad(B),D=B.doc,U=AL_TY_UI[B.ty],me=B===A;
    const lbl=`${B.name}, a ${U.n.toLowerCase()} of ${B.members.length} ${B.members.length===1?'member':'members'}, level ${alLevel(D.xp)}`;
    return `<g class="al-web-n${me?' me':''}" ${me?'':`data-act="al-page" data-id="${esc(B.id)}" tabindex="0" role="link"`} aria-label="${esc(lbl)}"><title>${esc(lbl)}</title>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r+4).toFixed(1)}" style="fill:${esc(alAccOf(D))}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" style="fill:${esc(safeColor(D.col,'#3A8FD1'))}"/>${(()=>{const cid='alwb'+(++czSeq),f=flagSVG(alEmOf(D.em),'').replace(/^<svg /,`<svg x="${(x-r*1.5).toFixed(1)}" y="${(y-r).toFixed(1)}" width="${(r*3).toFixed(1)}" height="${(r*2).toFixed(1)}" preserveAspectRatio="xMidYMid slice" `);return `<clipPath id="${cid}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r-1.5).toFixed(1)}"/></clipPath><g clip-path="url(#${cid})">${f}</g>`;})()}
      <circle cx="${(x+r*.72).toFixed(1)}" cy="${(y-r*.72).toFixed(1)}" r="8.5" class="al-web-b"/>${alTyMarkAt(B.ty,x+r*.72-6.5,y-r*.72-6.5,13/24)}
      <text x="${x.toFixed(1)}" y="${(y+r+16).toFixed(1)}" class="al-web-t">${esc(alShort(B.name,20))}</text></g>`;};
  const sum=`${A.name} and the region’s ${oth.length} other ${oth.length===1?'alliance':'alliances'}: ${n.pact} ${n.pact===1?'pact':'pacts'}, ${n.pend} offered, ${n.rival} ${n.rival===1?'rivalry':'rivalries'}`;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const B of all){const [x,y]=pos.get(B.id),r=rad(B)+8;x0=Math.min(x0,x-r-60);x1=Math.max(x1,x+r+60);y0=Math.min(y0,y-r-4);y1=Math.max(y1,y+r+22);}
  return `<figure class="al-web"><svg viewBox="${x0.toFixed(0)} ${y0.toFixed(0)} ${(x1-x0).toFixed(0)} ${(y1-y0).toFixed(0)}" role="group" aria-label="${esc(sum)}">${lines}${oth.map(node).join('')}${node(A)}</svg>
    <figcaption class="al-web-k hint"><span><i class="pact"></i>Pact</span><span><i class="pend"></i>Pact offered</span><span><i class="rival"></i>Rivals</span><span>Fainter: between two other alliances. Each circle in the alliance’s colours, sized by its members.</span></figcaption></figure>`;
}

/* ── sealed letters: an invitation waits in its envelope under the alliance's wax seal until it is opened, once ── */
function alLtrKey(B){return B.id+':'+num0(B.doc.iv[myId()]);}
function alLtrList(){try{const l=JSON.parse(localStorage.getItem('edictum.al.ltr')||'[]');return Array.isArray(l)?l:[];}catch(e){return [];}}
function alLtrOpen(B){return alLtrList().includes(alLtrKey(B));}
function alLtrMark(B){try{const k=alLtrKey(B),l=alLtrList().filter(x=>x!==k);l.push(k);localStorage.setItem('edictum.al.ltr',JSON.stringify(l.slice(-40)));}catch(e){}}
function alSealSVG(B,cls){
  let d='';for(let i=0;i<16;i++){const a=i/16*2*Math.PI,r=i%2?26:28.5;d+=(i?'L':'M')+(30+r*Math.cos(a)).toFixed(1)+','+(30+r*Math.sin(a)).toFixed(1);}
  return `<svg class="al-seal${cls?' '+cls:''}" viewBox="0 0 60 60" aria-hidden="true" style="${alVars(B.doc)}"><path d="${d}Z" class="al-seal-w"/><circle cx="30" cy="30" r="19" class="al-seal-r"/>${alTyMarkAt(B.ty,18,18,1,'rgba(255,255,255,.88)')}</svg>`;
}
function alLetterHTML(B,now){
  const D=B.doc,me=myId(),U=AL_TY_UI[B.ty]||AL_TY_UI.def,open=alLtrOpen(B),L=findNation(D.ld),full=alFull(B),room=alSeatsHeld(me)<alSeatsFor(popNow(S.nation,now));
  const flags=B.members.slice(0,10).map(id=>{const x=findNation(id);return x?`<span class="mflag sm" title="${esc(x.n.name)}">${flagSVG(x.n.flag,'')}</span>`:'';}).join('');
  const env=`<div class="al-ltr-env"${open?' aria-hidden="true"':''}><span class="al-ltr-flap" aria-hidden="true"></span><p class="al-ltr-to">To ${esc(S.nation.name)}</p><p class="al-ltr-from">From ${esc(B.name)}, a ${esc(U.n.toLowerCase())}</p>${alSealSVG(B,'al-ltr-wax')}
    ${open?'':`<button type="button" class="btn sm al-ltr-btn" data-act="al-ltr-open" data-id="${esc(B.id)}">Break the seal</button>`}</div>`;
  const sheet=open?`<div class="al-ltr-sheet">${alBanner(D)}<div class="al-ltr-b"><p class="eyebrow">${alTyMark(B.ty,'',true)}An invitation</p><h3 class="al-ltr-h">${esc(B.name)}</h3>${D.mo?`<p class="al-motto">“${esc(D.mo)}”</p>`:''}
    <p>${esc(U.lead)} ${L?esc(L.n.name):'of the alliance'} invites ${esc(S.nation.name)} to join ${esc(B.name)}: ${B.members.length} ${B.members.length===1?'member':'members'}, ${alPlaces(D)} places, level ${alLevel(D.xp)}.</p>
    <p class="hint">${esc(AL_TYPES[B.ty].d)}</p>${room?'':`<p class="info" role="status">${esc(alSeatsMsg())}</p>`}<p class="al-card2-f">${flags}</p>
    <div class="row"><button type="button" class="btn sm" data-act="dp-join" data-id="${esc(B.id)}"${alBusy('alRequest')}${full?' disabled':''}>Join</button><button type="button" class="btn ghost sm" data-act="dp-decline" data-id="${esc(B.id)}">Decline</button><button type="button" class="linkish small" data-act="al-page" data-id="${esc(B.id)}">See the alliance</button></div>
    <p class="al-ltr-sig">${alSealSVG(B,'sm')}<span>${esc(alCode(B.name,D.tg))}</span></p></div></div>`:'';
  return `<li class="al-ltr al-th-${esc(B.ty)}${open?' open':''}${AL.ltrJust===B.id?' just':''}" style="${alVars(D)}">${env}${sheet}</li>`;
}

/* ── the channel dressed: the alliance's band over it, titles in colour, and its events between the messages ── */
function alChanHead(A){
  const D=A.doc,U=AL_TY_UI[D.ty]||AL_TY_UI.def,now=Date.now(),played=A.members.filter(id=>{const x=findNation(id);return x&&!x.npc&&(x.me||now-num0(x.n.updatedAt)<DAY);}).length;
  return `<div class="al-chh al-th-${esc(D.ty)}" style="${alVars(D)}">${alBanner(D,'sm')}<div class="al-chh-t"><b>${esc(A.name)}</b><span>${alTyMark(D.ty,'al-tym-s',true)}${esc(U.n)} · ${A.members.length} ${A.members.length===1?'member':'members'} · ${played} played today</span></div></div>`;
}
const AL_EV_SKIP=new Set(['edit']);
function alEvents(A,since){return (A.doc.log||[]).filter(e=>e.t>=since&&!AL_EV_SKIP.has(e.k));}
function alEvText(e){try{return (AL_LOG[e.k]||(()=>'Something happened.'))(e);}catch(err){return 'Something happened.';}}
function alEvLI(e){const ty=(e.k==='type'||e.k==='vote'||e.k==='votefail'||e.k==='votex')&&AL_TY_UI[e.x]?e.x:'';return `<li class="al-ev k-${esc(e.k)}"><span class="al-ev-i" aria-hidden="true">${ty?alTyMark(ty,'',true):alGlyph(e.k)}</span><span class="al-ev-x">${alEvText(e)}</span><time class="al-ev-t" datetime="${new Date(e.t).toISOString()}">${esc(rel(e.t))}</time></li>`;}
/* the window of events beside the messages: back to the oldest message loaded, or two weeks when there are few */
function alEvSince(list,now){return list.length>=60?list[0].t:Math.min(list.length?list[0].t:now,now-14*DAY);}

/* ── the call to arms as a war horn: who attacked whom, for how long, the land they fight over, and the allies'
   flags filling in as they answer ── */
function alSince(t,now){const m=Math.max(0,Math.floor((now-t)/60000)),d=Math.floor(m/1440),h=Math.floor(m%1440/60),mi=m%60;return d?`${d} ${d===1?'day':'days'}${h?' '+h+' h':''}`:h?`${h} h ${mi} min`:`${mi} min`;}
function alHornArt(){return `<svg class="al-hn-svg" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 40c10-2 22-10 30-22l6-8 4 3-3 9c-3 12-12 24-26 30z" class="al-hn-horn"/><path d="M8 40l5 9 4-2-4-9z" class="al-hn-mouth"/><path d="M48 13c4 1 7 4 8 8" class="al-hn-w w1"/><path d="M50 6c6 2 11 7 12 13" class="al-hn-w w2"/><path d="M20 47l-2 11h6l1-9" class="al-hn-cord"/></svg>`;}
function alWarMiniSVG(w,e,A){
  const T=territory(),iw=T.byId[w],ie=T.byId[e];if(iw===undefined||ie===undefined)return '';
  const mem=new Set(A.members.map(id=>T.byId[id]).filter(i=>i!==undefined)),cs=[];for(let c=0;c<MAP.N;c++){const o=T.owner[c];if(o===iw||o===ie)cs.push(c);}if(!cs.length)return '';
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const c of cs){x0=Math.min(x0,MAP.cx[c]);x1=Math.max(x1,MAP.cx[c]);y0=Math.min(y0,MAP.cy[c]);y1=Math.max(y1,MAP.cy[c]);}
  const pad=HEX_R*2.5;x0-=pad;x1+=pad;y0-=pad;y1+=pad;const col=safeColor(A.doc.col,'#3A8FD1'),U=Math.max(HEX_R,Math.max(x1-x0,y1-y0)/70);let dots='',fx=0,fy=0,fn=0;
  for(let c=0;c<MAP.N;c++){const x=MAP.cx[c],y=MAP.cy[c];if(x<x0||x>x1||y<y0||y>y1)continue;const o=T.owner[c];if(o==null||o<0)continue;
    const k=o===iw?'w':o===ie?'e':mem.has(o)?'m':'o';dots+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(k==='o'?HEX_R*.92:U*.92).toFixed(1)}" class="al-mm-${k}"${k==='w'||k==='m'?` style="fill:${col}"`:''}/>`;
    if(o===iw)for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j>=0&&T.owner[j]===ie){fx+=x;fy+=y;fn++;break;}}}
  const cap=(i,cl)=>{const c=T.list[i]&&T.list[i].cap;return c!=null&&c>=0?`<path d="${czStarPts(MAP.cx[c],MAP.cy[c],5,U*1.3,U*.55)}" class="${cl}"/>`:'';};
  const sw=fn?`<g class="al-mm-x" transform="translate(${(fx/fn).toFixed(1)} ${(fy/fn).toFixed(1)}) scale(${(U/6).toFixed(2)})"><circle r="9"/><path d="M-5,-5L5,5M5,-5L-5,5"/></g>`:'';
  return `<svg class="al-mm" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1-x0).toFixed(1)} ${(y1-y0).toFixed(1)}" role="img" aria-label="${esc(nameOf(w))}’s land and ${esc(nameOf(e))}’s, where they meet marked">${dots}${cap(iw,'al-mm-cw')}${cap(ie,'al-mm-ce')}${sw}</svg>`;
}
function alHornHTML(now,where){
  const A=alMine(null,'def');if(!A||!A.srv)return '';const calls=alCalls(now).filter(c=>!c.ans);if(!calls.length)return '';
  const c=calls[0],a=findNation(c.w),e=findNation(c.e);if(!a||!e)return '';
  const help=alWarHelp(c.w,c.e,c.since),ans=new Set(help.filter(h=>h.ans).map(h=>h.id)),mates=A.members.filter(id=>id!==c.w&&!NPC_SET.has(id)&&findNation(id));
  const flags=mates.map(id=>{const x=findNation(id),on=ans.has(id);return `<span class="al-hn-f${on?' on':''}" title="${esc(x.n.name)}${on?' answered':' has not answered yet'}">${on?`<span class="mflag sm">${flagSVG(x.n.flag,'')}</span>`:'<span class="al-hn-q" aria-hidden="true">?</span>'}</span>`;}).join('');
  return `<section class="al-horn" aria-labelledby="al-hn-h-${where}" style="${alVars(A.doc)}"><div class="al-hn-art">${alHornArt()}</div><div class="al-hn-t"><p class="al-hn-k" id="al-hn-h-${where}">Call to arms</p>
    <p class="al-hn-big"><b>${esc(e.n.name)}</b> attacked <b>${esc(a.n.name)}</b>, your ally in ${esc(A.name)}.</p>
    <p class="al-hn-clock">Under attack for <time class="al-hn-time" data-since="${c.since}">${esc(alSince(c.since,now))}</time></p>
    <div class="al-hn-fl" role="img" aria-label="${ans.size} of ${mates.length} allies answered">${flags}</div><p class="hint">${ans.size} of ${mates.length} ${mates.length===1?'ally has':'allies have'} answered${calls.length>1?`, and ${calls.length-1} more ${calls.length===2?'call waits':'calls wait'} in the war room`:''}.</p>
    <div class="row"><button type="button" class="btn danger sm" data-act="dp-cta" data-w="${esc(c.w)}" data-e="${esc(c.e)}">Answer the call</button><button type="button" class="btn ghost sm" data-act="map-open" data-id="${esc(c.e)}">War map</button></div></div>
    <div class="al-hn-map">${alWarMiniSVG(c.w,c.e,A)}</div></section>`;
}
setInterval(()=>{try{const now=Date.now();for(const t of document.querySelectorAll('.al-hn-time'))t.textContent=alSince(Number(t.dataset.since)||now,now);}catch(e){}},30000);

/* ── the rooms of each type, drawn ── */
/* a defence pact's war table: its members' land, each one's army as a token on its capital, a shield where allies stand
   guard, and the enemies who attacked them with their arrows */
function alWarTableSVG(A,now){
  const T=territory(),D=A.doc,col=safeColor(D.col,'#3A8FD1'),ac=alAccOf(D),M=new Map();A.members.forEach((id,k)=>{const i=T.byId[id];if(i!==undefined)M.set(i,{id,k});});if(!M.size)return '';
  const foes=[];for(const {id} of M.values())for(const x of allNations()){if(M.has(T.byId[x.id]))continue;let w;try{w=pairWar(id,x.id);}catch(e){continue;}if(w.war)foes.push({m:id,e:x.id,agg:w.agg===x.id});}
  const F=new Set(foes.map(f=>T.byId[f.e]).filter(i=>i!==undefined));
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let c=0;c<MAP.N;c++){if(!M.has(T.owner[c]))continue;x0=Math.min(x0,MAP.cx[c]);x1=Math.max(x1,MAP.cx[c]);y0=Math.min(y0,MAP.cy[c]);y1=Math.max(y1,MAP.cy[c]);}
  if(x0>x1)return '';const S0=Math.max(HEX_R,Math.max(x1-x0,y1-y0)/60),pad=S0*5;x0-=pad;x1+=pad;y0-=pad;y1+=pad;
  let land='';for(let c=0;c<MAP.N;c++){const x=MAP.cx[c],y=MAP.cy[c];if(x<x0||x>x1||y<y0||y>y1)continue;const o=T.owner[c];if(o==null||o<0)continue;const m=M.get(o);
    land+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(m||F.has(o)?Math.max(HEX_R*.95,S0*.7):HEX_R*.95).toFixed(1)}" class="${m?'al-wt-m':F.has(o)?'al-wt-f':'al-wt-o'}"${m?` style="fill:${m.k%2?ac:col}"`:''}/>`;}
  const at=i=>{const c=T.list[i]&&T.list[i].cap;return c!=null&&c>=0?[MAP.cx[c],MAP.cy[c]]:null;};
  let arrows='',tokens='';
  for(const f of foes){if(!f.agg)continue;const p=at(T.byId[f.e]),q=at(T.byId[f.m]);if(!p||!q)continue;arrows+=`<path d="M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}" class="al-wt-ar" marker-end="url(#al-wt-ah)"><title>${esc(nameOf(f.e))} attacked ${esc(nameOf(f.m))}</title></path>`;}
  for(const i of F){const p=at(i);if(p&&p[0]>=x0&&p[0]<=x1&&p[1]>=y0&&p[1]<=y1)tokens+=`<g class="al-wt-ft"><title>${esc(T.list[i].n.name)}, at war with the pact</title><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(S0*1.1).toFixed(1)}"/></g>`;}
  for(const [i,m] of M){const p=at(i);if(!p)continue;const x=findNation(m.id);if(!x)continue;const hid=armyHid(x,now),br=hid?0:brigades(x.n),r=S0*(1+Math.min(1.2,Math.sqrt(br)*0.15)),g=alGuardsOf(m.id).length;
    tokens+=`<g class="al-wt-tk"><title>${esc(x.n.name)}: ${hid?'army classified':fmt0(br)+(br===1?' brigade':' brigades')}${g?`, ${g} ${g===1?'ally stands':'allies stand'} guard`:''}</title><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(1)}" style="stroke:${m.k%2?col:ac}"/><text x="${p[0].toFixed(1)}" y="${(p[1]+r*.32).toFixed(1)}" style="font-size:${(r*.9).toFixed(1)}px">${hid?'?':fmt0(br)}</text>
      ${g?`<path d="M${(p[0]+r).toFixed(1)},${(p[1]-r).toFixed(1)}l${(S0*1.2).toFixed(1)},${(S0*.5).toFixed(1)}v${(S0*1.2).toFixed(1)}c0,${(S0*1.1).toFixed(1)} -${(S0*1.2).toFixed(1)},${(S0*1.7).toFixed(1)} -${(S0*1.2).toFixed(1)},${(S0*1.7).toFixed(1)}s-${(S0*1.2).toFixed(1)},-${(S0*.6).toFixed(1)} -${(S0*1.2).toFixed(1)},-${(S0*1.7).toFixed(1)}v-${(S0*1.2).toFixed(1)}z" class="al-wt-gd"/>`:''}</g>`;}
  return `<figure class="al-wtable"><svg viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1-x0).toFixed(1)} ${(y1-y0).toFixed(1)}" role="img" aria-label="The war table: the pact’s land, each member’s army on its capital${foes.length?', and the nations at war with it':''}"><defs><marker id="al-wt-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" class="al-wt-ahp"/></marker></defs>${land}${arrows}${tokens}</svg>
    <figcaption class="hint">Each token is a member’s army on its capital, numbered in brigades (a question mark where it is classified); a shield where allies stand guard; red, the nations at war with the pact.</figcaption></figure>`;
}
/* a trade bloc's flows: the members in a ring, a ribbon for the deals between each two, thicker for more */
function alFlowSVG(A){
  const ids=A.members.filter(id=>findNation(id)).slice(0,16);if(ids.length<2)return '';let deals=[];try{deals=collectDeals().active.filter(d=>ids.includes(d.a)&&ids.includes(d.b));}catch(e){}
  const W=440,H=320,cx=W/2,cy=H/2,R=118,P=new Map(ids.map((id,i)=>{const a=-Math.PI/2+i*2*Math.PI/ids.length;return [id,[cx+R*1.3*Math.cos(a),cy+R*Math.sin(a)]];})),cnt=new Map();
  for(const d of deals){const k=[d.a,d.b].sort().join('|');cnt.set(k,(cnt.get(k)||0)+1);}
  let rib='';for(const [k,v] of cnt){const [a,b]=k.split('|'),p=P.get(a),q=P.get(b);rib+=`<path d="M${p[0].toFixed(1)},${p[1].toFixed(1)}Q${cx},${cy} ${q[0].toFixed(1)},${q[1].toFixed(1)}" class="al-fl-r" style="stroke-width:${Math.min(14,3+v*3)}"><title>${esc(nameOf(a))} and ${esc(nameOf(b))}: ${v} ${v===1?'deal':'deals'}</title></path>`;}
  const nodes=ids.map((id,i)=>{const [x,y]=P.get(id),f=findNation(id),cid='alfl'+(++czSeq),fl=flagSVG(f.n.flag,'').replace(/^<svg /,`<svg x="${(x-21).toFixed(1)}" y="${(y-14).toFixed(1)}" width="42" height="28" preserveAspectRatio="xMidYMid slice" `);
    return `<g class="al-fl-n"><clipPath id="${cid}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14"/></clipPath><g clip-path="url(#${cid})">${fl}</g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" class="al-fl-o"/><text x="${x.toFixed(1)}" y="${(y+28).toFixed(1)}" class="al-fl-t">${esc(alShort(f.n.name,16))}</text></g>`;}).join('');
  return `<figure class="al-flow" style="${alVars(A.doc)}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${deals.length} ${deals.length===1?'deal runs':'deals run'} between the bloc’s members"><defs><linearGradient id="al-fl-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="al-fl-s1"/><stop offset="1" class="al-fl-s2"/></linearGradient></defs>${rib}${nodes}</svg>
    <figcaption class="hint">${deals.length?'Each ribbon is the deals between two members, thicker for more.':'No deals run between members yet: a ribbon joins two members once they trade.'}</figcaption></figure>`;
}
/* a research accord's study on a blueprint: a ring that fills as the days pass */
function alStudyRingSVG(cur,now){
  const f=cur?clamp((now-cur.t)/Math.max(1,cur.end-cur.t),0,1):0,R=46,C=2*Math.PI*R,days=cur?Math.max(1,Math.round((cur.end-cur.t)/DAY)):7,left=cur?Math.max(0,Math.ceil((cur.end-now)/DAY)):0;
  let ticks='';for(let i=0;i<days;i++){const a=-Math.PI/2+i*2*Math.PI/days;ticks+=`<path d="M${(70+54*Math.cos(a)).toFixed(1)},${(70+54*Math.sin(a)).toFixed(1)}L${(70+59*Math.cos(a)).toFixed(1)},${(70+59*Math.sin(a)).toFixed(1)}" class="al-sr-k${i<days*f?' on':''}"/>`;}
  const nm=cur?AL_STUDY_UI[cur.k][0]:'';
  return `<svg class="al-sring" viewBox="0 0 140 140" role="img" aria-label="${esc(cur?`${nm}: ${Math.round(f*100)}% done, ${left} ${left===1?'day':'days'} left`:'No study under way')}"><defs><pattern id="al-bp" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10,0H0V10" class="al-bp-g"/></pattern></defs>
    <rect width="140" height="140" rx="10" class="al-bp-bg"/><rect width="140" height="140" rx="10" fill="url(#al-bp)"/><circle cx="70" cy="70" r="${R}" class="al-sr-t"/>${cur?`<circle cx="70" cy="70" r="${R}" class="al-sr-f" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 70 70)"/>`:''}${ticks}
    <text x="70" y="68" class="al-sr-n">${cur?Math.round(f*100)+'%':'–'}</text><text x="70" y="86" class="al-sr-d">${cur?`${left} ${left===1?'day':'days'} left`:'no study'}</text></svg>`;
}
/* a cultural union's festival: bunting in the union's colours across its card */
function alBuntingSVG(){
  const n=20,w=400/n,y=x=>{const t=x/400;return (1-t)*(1-t)*4+2*(1-t)*t*26+t*t*4;};let s='';
  for(let i=0;i<n;i++){const xa=i*w+1,xb=xa+w-2,xm=(xa+xb)/2;s+=`<path d="M${xa.toFixed(1)},${y(xa).toFixed(1)}L${xb.toFixed(1)},${y(xb).toFixed(1)}L${xm.toFixed(1)},${(y(xm)+15).toFixed(1)}Z" class="al-bt-${i%3}"/>`;}
  return `<svg class="al-bunt" viewBox="0 0 400 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0,4Q200,48 400,4" class="al-bt-s"/>${s}</svg>`;
}

/* ── moments: a new level, or a project built, shown once in this browser to every member, the next time it plays.
   The browser keeps the level and projects it last saw for each of its alliances (edictum.almo.<aid>); the first time it
   sees one it only notes them. Browsers driven by tests see them only with window.EDICTUM_ALMO. ── */
const ALMO={q:[],open:false,back:null};
function alMoSeen(aid){try{const v=JSON.parse(localStorage.getItem('edictum.almo.'+aid)||'null');return v&&typeof v==='object'?v:null;}catch(e){return null;}}
function alMoSave(aid,v){try{localStorage.setItem('edictum.almo.'+aid,JSON.stringify(v));}catch(e){}}
function alMoState(D){return {l:alLevel(D.xp),pj:Object.fromEntries(Object.entries(D.pj||{}).filter(([k,v])=>AL_PJ[k]&&v>0))};}
function alMoDiff(was,cur){const out=[];if(!was)return out;if(cur.l>num0(was.l))out.push({k:'lv',from:num0(was.l),to:cur.l});
  for(const [k,v] of Object.entries(cur.pj))if(v>num0((was.pj||{})[k]))out.push({k:'pj',p:k,lv:v});return out;}
/* what a level opens: places, a frame, banner designs, projects of the type */
function alLvOpens(ty,from,to){
  const out=[`${2*(to-from)} more member places`],within=l=>l>from&&l<=to;
  for(const [t,at] of Object.entries(AL_TIER_AT))if(within(at))out.push(`a ${AL_TIER_N[t].toLowerCase()} frame round the banner`);
  const pats=Object.entries(AL_PAT_LV).filter(([,l])=>within(l)).map(([k])=>(PATTERNS[k]?PATTERNS[k][0]:k).toLowerCase());if(pats.length)out.push(`banner patterns: ${list(pats)}`);
  const embs=Object.entries(AL_EMB_LV).filter(([,l])=>within(l)).map(([k])=>String(EMBLEMS[k]||k).toLowerCase());if(embs.length)out.push(`emblems: ${list(embs)}`);
  const pj=Object.entries(AL_RULES.projects).filter(([k,P])=>{const t=AL_RULES.tyPj[k]||'';return (!t||t===ty)&&P.lv.some(within);}).map(([k,P])=>{const i=P.lv.findIndex(within);return AL_PJ[k][0]+(P.max>1?' (level '+(i+1)+')':'');});
  if(pj.length)out.push(`to build: ${list(pj)}`);
  return out;
}
function alMoCheck(){
  if(!S.nation||OBS||S.mode!=='world'||!AL.ready)return;
  for(const A of alMineAll().filter(A=>A.srv)){const cur=alMoState(A.doc),was=alMoSeen(A.id);if(JSON.stringify(cur)===JSON.stringify(was))continue;alMoSave(A.id,cur);for(const m of alMoDiff(was,cur))ALMO.q.push({aid:A.id,...m});}
  alMoNext();
}
/* the player's own build: noted at once, so its moment is for the others */
function alMoNote(A,p,lv){const was=alMoSeen(A.id);if(was){was.pj={...(was.pj||{}),[p]:lv};alMoSave(A.id,was);}}
function alMoNext(){
  if(ALMO.open||!ALMO.q.length||document.getElementById('al-mo'))return;
  if(navigator.webdriver&&!window.EDICTUM_ALMO||document.hidden||S.view==='found'||m100Busy())return;
  const m=ALMO.q.shift(),A=alById(m.aid);if(!A||!A.srv)return alMoNext();
  /* two steps up at once are one moment; a project built twice over, its highest level */
  if(m.k==='lv')for(let i=ALMO.q.length-1;i>=0;i--){const o=ALMO.q[i];if(o.aid===m.aid&&o.k==='lv'){m.to=Math.max(m.to,o.to);m.from=Math.min(m.from,o.from);ALMO.q.splice(i,1);}}
  const D=A.doc,U=AL_TY_UI[D.ty]||AL_TY_UI.def;let art,h,p,l='';
  if(m.k==='lv'){art=`<div class="al-mo-art"><span class="al-mo-rays" aria-hidden="true"></span>${alBanner(D,'lg')}</div>`;h=`Level ${m.to}`;p=`${esc(A.name)} has ${fmt0(Math.floor(D.xp))} renown and rises to level ${m.to}. It opens:`;l=`<ul class="al-mo-l">${alLvOpens(D.ty,m.from,m.to).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;}
  else{const P=AL_RULES.projects[m.p]||{max:1};art=`<div class="al-mo-art al-mo-pj" style="${alVars(D)}">${alPzSVG(m.p,m.lv,P.max,'built')}<span class="al-mo-rib l" aria-hidden="true"></span><span class="al-mo-rib r" aria-hidden="true"></span></div>`;
    h=`${esc(AL_PJ[m.p][0])}${P.max>1?` · level ${m.lv}`:''}`;p=`Built for ${esc(A.name)}. ${esc(AL_PJ[m.p][1])}`;}
  ALMO.open=true;ALMO.back=document.activeElement;
  const o=document.createElement('div');o.id='al-mo';o.className='m50-bg al-mo-bg';
  o.innerHTML=`<div class="m50 al-mo al-th-${esc(D.ty)}" role="dialog" aria-modal="true" aria-labelledby="al-mo-h" style="${alVars(D)}" data-aid="${esc(A.id)}" data-k="${m.k}"><p class="eyebrow">${alTyMark(D.ty,'',true)}${esc(A.name)} · ${esc(U.n)}</p>${art}<h2 class="h2" id="al-mo-h">${h}</h2><p>${p}</p>${l}
    <div class="row al-mo-row"><button type="button" class="btn" data-act="al-mo-go">See the alliance</button><button type="button" class="btn ghost" data-act="al-mo-x">Close</button></div></div>`;
  document.body.appendChild(o);try{o.querySelector('[data-act="al-mo-x"]').focus({preventScroll:true});}catch(e){}
}
function alMoClose(){const o=document.getElementById('al-mo');if(o)o.remove();ALMO.open=false;const b=ALMO.back;ALMO.back=null;if(b&&document.contains(b))try{b.focus({preventScroll:true});}catch(e){}setTimeout(()=>{try{alMoNext();}catch(e){}},500);}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="al-mo-x"],[data-act="al-mo-go"],.al-mo-bg');if(!el)return;
  if(el.classList.contains('al-mo-bg')&&e.target!==el)return;
  const d=document.querySelector('#al-mo .al-mo'),aid=d&&d.dataset.aid,k=d&&d.dataset.k;alMoClose();
  if(el.dataset.act==='al-mo-go'){const A=alById(aid);if(A){AL.ty=AL.cty=A.ty;AL.tab='alliance';AL.sub=k==='pj'?'treasury':'members';if(S.view!=='diplomacy')go('diplomacy');else render();}}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('al-mo')){e.preventDefault();alMoClose();}},true);
/* the web's circles are links: Enter or Space opens the alliance */
document.addEventListener('keydown',e=>{const n=e.target&&e.target.closest&&e.target.closest('.al-web-n[data-act="al-page"]');if(!n||e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();alOpenPage(n.dataset.id);});

/* the chat drawer's alliance tab: the alliance's events stand between the lines, and its leader's and officers' names
   take their colours */
rgcAllyLines=(f=>function(){const L=f.apply(this,arguments);try{const A=rgcAllyOn();if(!A||!A.srv)return L;const now=Date.now(),C=AL.chat;
  return L.concat(alEvents(A,alEvSince(C.list||[],now)).map((e,i)=>({id:'alev-'+e.t+'-'+i,a:'',nm:'',x:'',t:e.t,st:'',ally:true,alev:e}))).sort((a,b)=>a.t-b.t);}catch(e){return L;}})(rgcAllyLines);
rgcLine=(f=>function(m){
  if(m&&m.alev)return `<li class="rgc-l rgc-alev" data-id="${esc(m.id)}">${alEvLI(m.alev).replace(/^<li class="al-ev/,'<div class="al-ev').replace(/<\/li>$/,'</div>')}</li>`;
  const h=f.apply(this,arguments);if(!m||!m.ally)return h;
  try{const A=rgcAllyOn(),r=A?alRoleOf(A,m.a):'';if(r&&r!=='m')return h.replace(/^<li class="rgc-l/,`<li class="rgc-l al-r-${r==='ld'?'ld':'o'}`);}catch(e){}return h;})(rgcLine);

/* ── two map lenses: Diplomacy (allies, enemies, truces, goodwill) and Alliances (each in its own colour) ── */
LENSES.push(['dip','Diplomacy'],['ally','Alliances']);
LENS_INFO.dip={n:'Diplomacy',lo:'hostile',hi:'friendly',f:v=>String(v)};
LENS_INFO.ally={n:'Alliances',lo:'',hi:'',f:v=>String(v)};
const AL_LENS={ally:'#2E9E5B',war:'#D2453B',truce:'#E0A43A',warm:'#8CC9A0',cool:'#E8A07A',neutral:'#B9C3C0',bloc:'#7A8691'};
function alDipCat(x){
  if(!x||x.me)return 'me';const me=myId();if(sameAlliance(me,x.id))return 'ally';const w=warWith(x.id);if(w.war)return 'war';if((w.truceUntil||0)>Date.now())return 'truce';
  const g=gwOf(S.nation,x.id)+(x.npc?0:gwOf(x.n,me));return g>=6?'warm':g<=-3?'cool':'neutral';
}
lensFill=(f=>function(T,o,kind){const lk=lensKey();if((lk==='dip'||lk==='ally')&&lensOn(kind)&&lensPal){const x=T.list[o];if(!x)return lensPal.na;
  if(lk==='dip'){const c=alDipCat(x);return c==='me'?lensPal.na:AL_LENS[c];}
  const A=alWornOf(x.id)||allianceOf(x.id);return !A?lensPal.na:A.npc?AL_LENS.bloc:A.srv?A.doc.col:AL_LENS.neutral;}
  return f.apply(this,arguments);})(lensFill);
lensLine=(f=>function(T,id){const lk=lensKey();if(lk!=='dip'&&lk!=='ally')return f.apply(this,arguments);const x=findNation(id);if(!x)return '';
  if(lk==='ally'){const l=alliancesOf(id);return 'Alliances: '+(l.length?l.map(A=>A.name+' ('+(AL_TY_UI[A.ty]||AL_TY_UI.def).n.toLowerCase()+')').join(', '):'none');}
  const c=alDipCat(x);return 'Diplomacy: '+({me:'you',ally:'your ally',war:'at war with you',truce:'a truce holds',warm:'warm relations',cool:'cool relations',neutral:'neutral'}[c]);})(lensLine);
function alLensKey(lk){
  const sw=(c,l)=>`<span class="lg"><i style="background:${c}"></i>${esc(l)}</span>`;
  if(lk==='dip')return `<div class="lens-key"><p class="lens-key-h">Diplomacy<span>how each nation stands with you</span></p><p class="lens-extra">${sw(AL_LENS.ally,'Your allies')}${sw(AL_LENS.war,'At war')}${sw(AL_LENS.truce,'Truce')}${sw(AL_LENS.warm,'Warm (goodwill both ways 6+)')}${sw(AL_LENS.neutral,'Neutral')}${sw(AL_LENS.cool,'Cool')}<span class="lg"><i class="lens-you"></i>You</span></p></div>`;
  const al=[...politics().al.values()].filter(A=>A.srv&&A.members.length);
  return `<div class="lens-key"><p class="lens-key-h">Alliances<span>each nation in the colour of the alliance whose code it wears; Map layers draw each type its own way</span></p><p class="lens-extra">${al.map(A=>sw(A.doc.col,A.name)).join('')}${sw(AL_LENS.bloc,'Computer alliances')}<span class="lg"><i style="background:var(--lens-na)"></i>Unaligned</span></p></div>`;
}

/* ── achievements ── */
/* across every alliance a nation belongs to: the longest stay, the highest level, the most projects */
const alSrvOf=x=>alliancesOf(x.id).filter(A=>A.srv);
const alDays=x=>{try{return Math.max(0,...alSrvOf(x).map(A=>Math.floor((Date.now()-(A.joined[x.id]||Date.now()))/DAY)));}catch(e){return 0;}};
const alLvOf=x=>{try{return Math.max(0,...alSrvOf(x).map(A=>alLevel(A.doc.xp)));}catch(e){return 0;}};
const alPjOf=x=>{try{return Math.max(0,...alSrvOf(x).map(A=>Object.values(A.doc.pj).reduce((s,v)=>s+v,0)));}catch(e){return 0;}};
achDef('dip','dip-al10','g','Ten Strong','Belong to an alliance of 10 or more nations.',10,aAlly);
achDef('dip','dip-cta','b','Stood Together','Answer a call to arms when an ally is attacked.',1,x=>aT(x,'log:cta'),{mp:1});
achDef('dip','dip-shield','s','Shield Wall','Fight 5 battles in your allies’ wars.',5,x=>x.npc?0:(x.n.conq||[]).filter(e=>e&&e.w).length,{mp:1});
/* two silver achievements that had no reward open the earned shields (27 November 2026): Shield Wall the Pelta, Town
   Hall Heraldry (crests for five cities) the Engrailed shield */
Object.assign(UNLOCKS,{'sh-pelta':{k:'shield',n:'Pelta shield',src:'ach'},'sh-engrailed':{k:'shield',n:'Engrailed shield',src:'ach'}});
for(const [a,u] of [['dip-shield','sh-pelta'],['odd-crest5','sh-engrailed']]){const A=ACH_BY_ID[a];if(A&&!A.u){A.u=u;ACH_BY_U[u]=A;}}
achDef('dip','dip-old','g','Old Friends','Stay 100 days in the same alliance.',100,alDays,{mp:1});
achDef('dip','dip-renown','s','Renowned','Belong to an alliance of level 5.',5,alLvOf,{mp:1});
achDef('dip','dip-legend','p','Legendary Alliance','Belong to an alliance of level 10.',10,alLvOf,{mp:1});
achDef('dip','dip-patron','s','Patron of the Alliance','Give 300 resources to your alliance’s treasury.',300,x=>Math.floor(aT(x,'algive')),{mp:1});
achDef('dip','dip-builder','b','Master Builders','Belong to an alliance that has built 3 levels of projects.',3,alPjOf,{mp:1});

/* ── the menu's numbers and the bell's pins, in the new terms ── */
function alWaitCount(){
  const me=myId(),P=politics(),mine=alMineAll().filter(A=>A.srv),now=Date.now();let inv=0,req=0,pact=0,vote=0;
  for(const B of P.al.values())if(B.srv&&B.invited.includes(me)&&!B.members.includes(me))inv++;
  for(const A of mine){if(alMay(A,me,'gate'))req+=A.pending.length;pact+=alPactAsks(A);const V=A.doc.tv;if(V&&now<V.end&&!V.y[me]&&!V.n[me])vote++;}
  return {inv,req,chat:mine.reduce((k,A)=>k+alChatUnreadOf(A),0),calls:alCalls(now).filter(c=>!c.ans).length,tr:tyIncoming().length,jv:jvIncoming().length,pact,vote,clash:alClashes().length};
}
allianceNotice=function(){
  if(!S.nation)return '';const w=alWaitCount(),bits=[];
  if(w.inv)bits.push(w.inv===1?'An alliance has invited you to join':`${w.inv} alliances have invited you to join`);
  if(w.req)bits.push(w.req===1?'A nation asks to join your alliance':`${w.req} nations ask to join your alliance`);
  if(w.calls)bits.push(w.calls===1?'An ally is under attack: a call to arms':`${w.calls} calls to arms from your allies`);
  if(w.tr)bits.push(w.tr===1?'A nation offers you a treaty':`${w.tr} nations offer you treaties`);
  if(w.jv)bits.push(w.jv===1?'A neighbour proposes a joint venture':`${w.jv} joint ventures are proposed to you`);
  if(w.pact)bits.push(w.pact===1?'An alliance offers yours a pact':`${w.pact} alliances offer yours a pact`);
  if(w.vote)bits.push(w.vote===1?'Your alliance votes on a new type':`${w.vote} of your alliances vote on a new type`);
  if(w.clash)bits.push(w.clash===1?'You are in two alliances of one type: choose one to leave':`You are in two alliances of one type ${w.clash} times over: choose which to leave`);
  if(!bits.length)return '';
  return `<button class="notice" data-act="go" data-v="diplomacy"><span class="notice-k">Foreign office</span><span>${esc(bits.join('. '))}.</span><span class="notice-go">Open diplomacy →</span></button>`;
};

/* ── clicks, fields and forms ── */
function dpShow(t){
  if(!DP_TABS.some(x=>x[0]===t))return;if(AL.tab!==t&&AL.msg){AL.msg='';const m=document.querySelector('#dp-p-alliance > .war-msg');if(m)m.remove();}AL.tab=t;
  const w=document.getElementById('dp');
  (AL.gp||(AL.gp={}))[dpGroupOf(t)[0]]=t;
  /* the group of the page lit, its row of pages shown; the open group's ball from the nav goes (its page carries it) */
  if(w){w.dataset.tab=t;const g=dpGroupOf(t)[0];
    for(const b of w.querySelectorAll('.dp-grp')){const on=b.dataset.v===g;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    for(const r of w.querySelectorAll('.dp-subt'))r.hidden=r.dataset.g!==g;
    for(const b of w.querySelectorAll('.dp-tab')){const on=b.dataset.v===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    w.querySelectorAll('.dp-grp.on > .nvx-tb,.dp-grp.on > .nvx-sr').forEach(e=>e.remove());try{nvxMark();}catch(e){}
    const r=w.querySelector('.dp-tabs'),b=document.getElementById('dp-grp-'+dpGroupOf(t)[0]);if(r&&b&&r.scrollWidth>r.clientWidth+1)r.scrollLeft=Math.max(0,b.offsetLeft-(r.clientWidth-b.offsetWidth)/2);}
  dpHash();
  if(t==='alliance'&&AL.sub==='channel')alChatSeen();
}
function dpHash(){if(S.view!=='diplomacy')return;const h='#diplomacy'+(AL.tab==='overview'?'':'/'+AL.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
function dpSetTab(t,focus){
  dpShow(t);const w=document.getElementById('dp');
  if(w){const y=w.getBoundingClientRect().top+window.scrollY-(navNarrow()?70:24);if(window.scrollY>y)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'});}
  if(focus){const b=document.getElementById('dp-tab-'+t)||document.getElementById('dp-grp-'+dpGroupOf(t)[0]);if(b)b.focus({preventScroll:true});}
}
function dpForm(pre){return pre==='f'||pre==='al-f'?S.alForm:pre==='ed'||pre==='al-ed'?AL.edit:null;}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='al-page'){e.preventDefault();alOpenPage(el.dataset.id);return;}
  /* alliance looks: the members as a court or a list; a building of the plaza opens its card; a letter's seal broken */
  if(a==='al-mv'){try{localStorage.setItem('edictum.al.mv',el.dataset.v==='list'?'list':'court');}catch(err){}render();return;}
  if(a==='al-pj-go'){const c=document.getElementById('al-pj-'+el.dataset.v);if(c){c.scrollIntoView({block:'center',behavior:mfxRM()?'auto':'smooth'});c.classList.remove('al-flash');void c.offsetWidth;c.classList.add('al-flash');try{c.focus({preventScroll:true});}catch(err){}}return;}
  if(a==='al-ltr-open'){const B=politics().al.get(el.dataset.id);if(B&&B.srv){alLtrMark(B);AL.ltrJust=B.id;render();setTimeout(()=>{if(AL.ltrJust===B.id)AL.ltrJust='';},1600);const b=document.querySelector('.al-ltr.just [data-act="dp-join"]');if(b)try{b.focus({preventScroll:true});}catch(err){}}return;}
  if(!a.startsWith('dp-')||!S.nation)return;const id=el.dataset.id||'';
  if(a==='dp-tab'){if(S.view!=='diplomacy'){AL.tab=el.dataset.v;go('diplomacy');}else dpSetTab(el.dataset.v,!el.closest('.dp-pane'));if(el.dataset.v==='alliance'&&el.closest('.dp-wait'))render();}
  else if(a==='dp-grp'){const g=dpGroups().find(x=>x[0]===el.dataset.v);if(g){const k=dpGroupPage(g);if(S.view!=='diplomacy'){AL.tab=k;go('diplomacy');}else{dpSetTab(k,false);const b=document.getElementById('dp-grp-'+g[0]);if(b)b.focus({preventScroll:true});}}}
  else if(a==='dp-sub'){if(el.dataset.ty&&AL_TY_KEYS.includes(el.dataset.ty)){AL.ty=AL.cty=el.dataset.ty;alChatConnect();}AL.sub=el.dataset.v;AL.tab='alliance';if(AL.sub==='channel')alChatSeen();if(S.view!=='diplomacy')go('diplomacy');else render();}
  /* alliance types: the type tab, a vote, the code worn in chat, a study, the common tariff, standing guard, a clash */
  else if(a==='dp-alty'){const t=el.dataset.v;if(!AL_TY_KEYS.includes(t))return;AL.ty=AL.cty=t;AL.tyAid='';AL.msg='';S.confirmLeave=false;if(!alSubsFor(t).some(x=>x[0]===AL.sub))AL.sub='members';alChatConnect();AL.tab='alliance';if(S.view!=='diplomacy')go('diplomacy');else{render();const b=document.getElementById('al-tyt-'+t);if(b&&el.closest('.al-tyt'))b.focus({preventScroll:true});}}
  else if(a==='dp-vote'){const A=alById(el.dataset.aid);if(A)alAct('alVote',{aid:A.id,yes:el.dataset.v==='yes'},r=>toast(r.passed?`${A.name} is now a ${AL_TY_UI[r.ty].n.toLowerCase()}.${r.clash?` ${r.clash===1?'One member has':r.clash+' members have'} a week to leave one of two.`:''}`:r.failed?'The vote is lost: the type stays.':r.waits?'The vote is won. A member is at war, so the type changes when every member is at peace.':'Your vote is counted.'));}
  else if(a==='dp-vote-x'){const A=alById(el.dataset.aid);if(A)alAct('alVote',{aid:A.id,cancel:true},()=>toast('The vote is called off.'));}
  else if(a==='dp-wear'){const A=alById(el.dataset.aid);if(A)alAct('alWear',{aid:A.id},()=>{const m=clone(S.nation);m.alw=A.id;commit(m);toast(`You wear ${alCode(A.name,A.doc.tg)} beside your name in chat.`);});}
  else if(a==='dp-study'){const A=alMine(null,'research'),k=el.dataset.v;if(A&&A.srv&&AL_STUDY_UI[k])alAct('alStudy',{aid:A.id,k},()=>toast(`${AL_STUDY_UI[k][0]} has begun.`));}
  else if(a==='dp-ct'){const A=alMine(null,'trade');if(A&&A.srv)alAct('alEdit',{aid:A.id,ct:el.dataset.v==='1'},()=>toast(el.dataset.v==='1'?'The customs union is formed: a common tariff of '+(A.doc.ctl||20)+'%.':'The common tariff is lifted.'));}
  else if(a==='dp-ctl'){const A=alMine(null,'trade'),v=+el.dataset.v;if(A&&A.srv&&AL_RULES.ctLevels.includes(v))alAct('alEdit',{aid:A.id,ctl:v},()=>toast(`The common tariff is now ${v}%.`));}
  else if(a==='dp-guard'){const m=clone(S.nation);if(id){m.alg={to:id,t:Date.now()};toast(`You stand guard for ${nameOf(id)}.`);}else{delete m.alg;toast('You no longer stand guard.');}commit(m);render();}
  else if(a==='dp-clash-leave'){const A=alById(el.dataset.aid);if(A)alAct('alLeave',{aid:A.id},()=>{alLog('alleave',A.id,A.name);toast(`You have left ${A.name}.`);});}
  else if(a==='dp-layer'){const t=el.dataset.v;if(AL_TY_KEYS.includes(t)){setMapOpt('mp-al-'+t,true);go('map');}}
  else if(a==='dp-join'){const note=(AL.note||{})[id]||'';AL.ask='';joinAlliance(id,note);}
  else if(a==='dp-decline')alDecline(id);
  else if(a==='dp-cancel')alCancelRequest(id);
  else if(a==='dp-ask'){AL.ask=id;render();if(id){const t=document.getElementById('al-note-'+id);if(t)t.focus();}}
  else if(a==='dp-ask-go'){AL.tab='alliance';AL.ask=id;go('diplomacy');}
  else if(a==='dp-approve')alAnswerRequest(id,true,el.dataset.aid);
  else if(a==='dp-reject')alAnswerRequest(id,false,el.dataset.aid);
  else if(a==='dp-cta')alAnswerCall(el.dataset.w,el.dataset.e);
  else if(a==='dp-relf'){AL.relF=el.dataset.v;render();}
  else if(a==='dp-invf'){AL.invF=el.dataset.v;render();}
  else if(a==='dp-why'){AL.relOpen=AL.relOpen===id?'':id;render();}
  else if(a==='dp-gift'){S.gfTo=id;AL.tab='gifts';if(S.view!=='diplomacy')go('diplomacy');else render();setTimeout(()=>{const s=document.querySelector('.gf-send');if(s)s.scrollIntoView({block:'start'});},0);}
  else if(a==='dp-lens'){setMapOpt('lens',el.dataset.v);go('map');}
  else if(a==='dp-how'){AL.how=!AL.how;try{localStorage.setItem('edictum.dp.how',AL.how?'1':'0');}catch(err){}render();}
  else if(a==='dp-role'){AL.lead='';const r=el.dataset.r,A=alMine();if(A&&A.srv)alAct('alRole',{aid:A.id,id,r},()=>{if(r==='ld')toast(`${nameOf(id)} now leads ${A.name}.`);});}
  else if(a==='dp-lead'){AL.lead=id;render();}
  else if(a==='dp-kick'){AL.kick=id;render();}
  else if(a==='dp-disband-ask'){S.alDisband=true;S.confirmLeave=true;render();}
  else if(a==='dp-build'){const A=alMine();if(A&&A.srv)alAct('alBuild',{aid:A.id,p:el.dataset.v},r=>{alMoNote(A,el.dataset.v,r.level||1);toast(`${AL_PJ[el.dataset.v][0]} built${r.level>1?' to level '+r.level:''}.`);});}
  else if(a==='dp-react'){const A=alMine();if(A&&A.srv)alAct('alReact',{aid:A.id,id,k:el.dataset.k});}
  else if(a==='dp-chat-del'){const A=alMine();if(A&&A.srv)alAct('alPostDel',{aid:A.id,pid:id});}
  else if(a==='dp-ty'||a==='dp-acc'||a==='dp-col'||a==='dp-ac'){const f=dpForm(el.dataset.pre);if(!f)return;f[a==='dp-ty'?'ty':a==='dp-acc'?'acc':a==='dp-ac'?'ac':'col']=el.dataset.v;render();}
  else if(a==='dp-arms-auto'){if(AL.edit){AL.edit.ar=null;render();}}
  else if(a==='dp-ed-reset'){AL.edit=null;render();}
});
/* text fields keep their words in the page's state, so a redraw puts them back */
document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.id)return;const v=t.value;
  if(t.id==='al-f-name'&&S.alForm){S.alForm.name=v;alTagInput(t,'al-f',S.alForm);}else if(t.id==='al-f-mo'&&S.alForm)S.alForm.mo=v;
  else if(t.id==='al-ed-name'&&AL.edit){AL.edit.name=v;alTagInput(t,'al-ed',AL.edit);}else if(t.id==='al-ed-mo'&&AL.edit)AL.edit.mo=v;
  else if(t.id==='al-f-tg'&&S.alForm)alTagInput(t,'al-f',S.alForm);else if(t.id==='al-ed-tg'&&AL.edit)alTagInput(t,'al-ed',AL.edit);
  else if(t.id==='al-chat-x')AL.draft=v;
  else if(t.id==='al-give-q')AL.give={...(AL.give||{k:'goods'}),q:v};
  else if(t.dataset&&t.dataset.alNote)AL.note={...(AL.note||{}),[t.dataset.alNote]:v};
  else if(t.id==='dp-rel-q'){AL.relQ=v;clearTimeout(AL.qT);AL.qT=setTimeout(render,250);}
  else if(t.id==='dp-inv-q'){AL.invQ=v;clearTimeout(AL.qT);AL.qT=setTimeout(render,250);}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.id)return;
  if(t.id==='dp-rel-sort'){AL.relSort=t.value;render();return;}
  if(t.id==='dp-gf-to'){S.gfTo=t.value||null;render();return;}
  if(t.id==='al-give-k'){AL.give={...(AL.give||{}),k:t.value};return;}
  const am=/^al-arm-(s|d|t0|t1|c|ct)$/.exec(t.id);if(am&&AL.edit){const A=alById(AL.edit.aid),f=AL.edit;f.ar=f.ar||alArmsAuto({...(A?A.doc:{}),em:alEmOf(f),ty:f.ty});const k=am[1];if(k==='t0'||k==='t1')f.ar.t[+k[1]]=t.value;else f.ar[k]=t.value;render();return;}
  const m=/^(al-f|al-ed)-(p|c0|c1|c2|e|ec)$/.exec(t.id);if(m){const f=dpForm(m[1]);if(!f)return;const k=m[2];if(k[0]==='c'&&k.length===2)f.c[+k[1]]=t.value;else f[k]=t.value;render();}
});
document.addEventListener('submit',e=>{
  const id=e.target&&e.target.id;
  if(id==='al-chat-form'){e.preventDefault();const A=alMine(),x=String(AL.draft||'').trim();if(!A||!A.srv||!x)return;alPageSend(A,x);}
  else if(id==='al-give'){e.preventDefault();const g=AL.give||{},k=(document.getElementById('al-give-k')||{}).value||g.k||'goods',q=Math.floor(+((document.getElementById('al-give-q')||{}).value||g.q||0));alPledge(k,q);}
  else if(id==='al-charter'){e.preventDefault();const A=alMine(),f=AL.edit;if(!A||!A.srv||!f)return;const D=A.doc,d={aid:A.id};
    if(f.tg&&!AL_TG_RE.test(f.tg)){AL.msg=AL_TG_BAD;toast(AL.msg);render();return;}
    if(f.name!==D.name)d.name=f.name;if((f.tg||'')!==(D.tg||''))d.tg=f.tg||'';if(f.mo!==D.mo)d.mo=f.mo;if(f.ty!==D.ty)d.ty=f.ty;if(f.acc!==D.acc)d.acc=f.acc;if(f.col!==D.col)d.col=f.col;
    if((f.ac||'')!==(D.ac||''))d.ac=f.ac||'';if(JSON.stringify(f.ar||null)!==JSON.stringify(D.ar||null))d.ar=f.ar?alArmsNorm(f.ar):null;
    const em=alEmOf(f);if(JSON.stringify(em)!==JSON.stringify(D.em))d.em=em;
    if(f.ot){const ot=alOtOf(f.ot);if(JSON.stringify(ot)!==JSON.stringify(alOtOf(D.ot))){const bad=Object.values(ot).find(v=>v&&!alOtOk(v));if(bad){AL.msg=`An office’s name is 3 to ${AL_RULES.officeName} letters, with spaces, apostrophes or hyphens: “${bad}” is not.`;toast(AL.msg);render();return;}d.ot=ot;}}
    if(Object.keys(d).length===1){toast('Nothing has changed.');return;}
    alAct('alEdit',d,r=>{AL.edit=null;if(r.ty){AL.ty=r.ty;toast(`${A.name} is now a ${AL_TY_UI[r.ty].n.toLowerCase()}.`);}else toast(r.vote?'The charter is saved, and the new type is put to the members’ vote.':'The charter is saved.');});}
},true);
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList)return;
  if(t.id==='al-chat-x'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();const f=document.getElementById('al-chat-form');if(f)f.requestSubmit();return;}
  const grp=t.classList.contains('dp-grp');if(!grp&&!t.classList.contains('dp-tab'))return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();
  const L=grp?dpGroups():dpGroupOf(AL.tab)[2],i=grp?L.findIndex(g=>g[0]===t.dataset.v):L.indexOf(AL.tab),j=e.key==='Home'?0:e.key==='End'?L.length-1:(i+d+L.length)%L.length;
  if(!grp){dpSetTab(L[j],true);return;}
  dpSetTab(dpGroupPage(L[j]),false);const b=document.getElementById('dp-grp-'+L[j][0]);if(b)b.focus({preventScroll:true});
});
try{AL.how=localStorage.getItem('edictum.dp.how')==='1';}catch(e){}

/* ── addresses and jumps: #diplomacy/<tab> and #alliance/<aid>; a jump into a hidden tab opens it ── */
const DP_ID_TAB={'dip-al-h':'alliance','gf-h':'gifts','spy-form':'overview'};
function dpTabOfSel(sel){const s=String(sel||'').trim().split(/[\s>]/)[0].replace(/^[#.]/,'');const m=/^dp-(?:p|tab)-(\w+)$/.exec(s);return m&&DP_TABS.some(t=>t[0]===m[1])?m[1]:DP_ID_TAB[s]||null;}
uxHashView=(f=>function(h){
  if(h==='diplomacy')AL.tab='overview';
  let m=/^diplomacy\/(\w+)$/.exec(h||'');if(m&&DP_TABS.some(t=>t[0]===m[1])){AL.tab=m[1];return 'diplomacy';}
  return f.apply(this,arguments);})(uxHashView);
uxJump=(f=>function(target){if(S.view==='diplomacy'){const el=typeof target==='string'?document.querySelector(target):target,p=el&&el.closest&&el.closest('.dp-pane');if(p)dpShow(p.dataset.dp);}return f.apply(this,arguments);})(uxJump);
uxOpen=(f=>function(view,setup,target){if(view==='diplomacy'&&typeof target==='string'){const t=dpTabOfSel(target);if(t)AL.tab=t;}return f.apply(this,arguments);})(uxOpen);
tutGo=(f=>function(v,b,to){if(v==='diplomacy'){AL.tab=to?dpTabOfSel(to)||'alliance':'alliance';}return f.apply(this,arguments);})(tutGo);
go=(f=>function(v){const r=f.apply(this,arguments);if(S.view==='diplomacy'){dpHash();if(AL.tab==='alliance'&&AL.sub==='channel')alChatSeen();}if(S.view==='alliance'&&AL.view){try{const h='#alliance/'+AL.view;if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}return r;})(go);
/* links from elsewhere that name a tab: the bell's alliance news opens Alliance, gifts open Gifts */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-v="diplomacy"],[data-dp-tab]');if(!el)return;const t=el.dataset.dpTab||'';if(DP_TABS.some(x=>x[0]===t))AL.tab=t;},true);

