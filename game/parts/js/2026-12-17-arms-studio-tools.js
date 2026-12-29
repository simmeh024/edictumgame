/* ───────── Arms Studio tools (17 December 2026) ─────────
   The owner chose three ideas for the Arms Studio from a list of twelve:
     the check   heraldry's rule of tincture tested on what really lies under each charge, the ordinary and the charge
                 in chief. asCheck compared the charges with the field's first tincture only, so a gold eagle on a gold
                 cross over green passed as metal on colour. Now each part is drawn once more into a hidden SVG and
                 points inside each charge's own outline are read against the ordinary, the division and the field, all
                 as the renderer draws them (lines and every division included). A warning offers the tincture that
                 would mend it, one click away (agCheck)
     finding     the charges searched and sorted into kinds, the shields named under their tiles, and Only mine, which
                 hides what is still locked (asFind)
     arranging   two or three charges in bend or in chief, two facing each other or back to back, five in cross, six or
                 eight in orle; drawn in to keep inside narrow shields (czChargeSpots, czArrFit), as the owner saw them
                 in a preview first */

/* ── the hidden drawing ── */
const AG={host:null,lay:new Map(),mask:new Map(),memo:new Map()};
const AG_NS='http://www.w3.org/2000/svg';
function agHost(){
  if(AG.host&&AG.host.isConnected)return AG.host;
  const h=document.createElementNS(AG_NS,'svg');h.setAttribute('viewBox','0 0 100 120');h.setAttribute('aria-hidden','true');h.setAttribute('focusable','false');
  h.style.cssText='position:absolute;left:-9999px;top:0;width:100px;height:120px;visibility:hidden;pointer-events:none';
  document.body.appendChild(h);AG.host=h;AG.lay.clear();return h;
}
/* a part drawn in the shield's units: its shapes, each with the turn from those units into its own, and whether its
   fill or its stroke counts (the bordure is a broad stroke; the thin outlines round a part do not count) */
function agLayer(key,markup){
  let L=AG.lay.get(key);if(L)return L;
  const h=agHost(),g=document.createElementNS(AG_NS,'g');g.innerHTML=markup||'';h.appendChild(g);
  const base=g.getCTM();
  const shapes=[...g.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,line')].map(el=>{const cs=getComputedStyle(el),sw=parseFloat(cs.strokeWidth)||0,m=el.getCTM();
    const t=m&&base?m.inverse().multiply(base):null;return {el,m:t?{a:t.a,b:t.b,c:t.c,d:t.d,e:t.e,f:t.f}:{a:1,b:0,c:0,d:1,e:0,f:0},fill:cs.fill!=='none',stroke:cs.stroke!=='none'&&sw>=1.5};}).filter(s=>s.fill||s.stroke);
  L={g,shapes};AG.lay.set(key,L);
  if(AG.lay.size>48){const [k0,v0]=AG.lay.entries().next().value;v0.g.remove();AG.lay.delete(k0);}
  return L;
}
const agIn=(L,x,y)=>{if(!L)return false;for(const s of L.shapes){const m=s.m,p={x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f};if(s.fill&&s.el.isPointInFill(p)||s.stroke&&s.el.isPointInStroke(p))return true;}return false;};
/* the parts of these arms, as czArmsSVG draws them */
function agParts(a){
  const sp=czShieldPath(a.s),ln=(l,x)=>l&&czHas(CZ_LN,l)&&czLnOk(x)?l:'';
  const body=(d,l)=>ln(l,d)?czDivLn(d,'#000',l):czDivBody(d,'#000',sp);
  return {sh:agLayer('sh|'+a.s,`<path d="${sp}"/>`),
    dv:a.d&&a.d!=='plain'?agLayer(`dv|${a.s}|${a.d}|${ln(a.ln,a.d)}`,body(a.d,a.ln)):null,
    or:a.or&&CZ_ORD[a.or]?agLayer(`or|${a.s}|${a.or}|${ln(a.lo,a.or)}`,body(a.or,a.lo)):null};
}
/* where a charge is, in its 100-unit box: a grid of points inside its own outline (turned as a.cp says) */
function agMask(k,cp){
  const key=k+'|'+(cp||'');let m=AG.mask.get(key);if(m)return m;
  const cpT=czHas(CZ_CP,cp)?CZ_CP[cp][2]:'',art=czCharge(k.slice(2),'#000','#000'),L=agLayer('ch|'+key,cpT?`<g transform="${cpT}">${art}</g>`:art);
  m=[];for(let i=0;i<20;i++)for(let j=0;j<20;j++){const u=2.5+i*5,v=2.5+j*5;if(agIn(L,u,v))m.push([u,v]);}
  L.g.remove();AG.lay.delete('ch|'+key);AG.mask.set(key,m);return m;
}
/* what lies at a point of the shield: the ordinary, the division's second tincture or the field (null outside) */
function agAt(a,P,x,y){
  if(!agIn(P.sh,x,y))return null;
  if(P.or&&agIn(P.or,x,y))return {t:a.ot||'or',p:'or'};
  if(P.dv&&agIn(P.dv,x,y))return {t:a.t[1],p:'dv'};
  return {t:a.t[0],p:'fd'};
}
/* the share of each tincture under a set of points, largest first, each with the part that holds most of it */
function agShares(pts,at){
  const by=new Map();let n=0;
  for(const [x,y] of pts){const g=at(x,y);if(!g)continue;n++;const e=by.get(g.t)||{t:g.t,n:0,p:{}};e.n++;e.p[g.p]=(e.p[g.p]||0)+1;by.set(g.t,e);}
  return [...by.values()].map(e=>({t:e.t,w:e.n/Math.max(1,n),p:Object.entries(e.p).sort((x,y)=>y[1]-x[1])[0][0]})).sort((x,y)=>y.w-x.w);
}
/* heraldry's rule on one piece over the tinctures under it. Furs sit on anything; a piece the same tincture as a good
   share of what lies under it is lost; over metal and colour both it stands out on one of them, which heraldry allows
   (a charge over all); over metals only or colours only it must be the other kind */
function agRule(t,sh){
  const M=x=>!!CZ_METAL[x],Fu=x=>!!CZ_FUR[x],big=sh.filter(g=>g.w>=.15);
  if(!big.length)return {ok:1,k:'none'};if(Fu(t))return {ok:1,k:'fur'};
  const same=big.find(g=>g.t===t);if(same)return {ok:0,k:'same',g:same};
  const solid=big.filter(g=>!Fu(g.t));if(!solid.length)return {ok:1,k:'fur'};
  if(new Set(solid.map(g=>M(g.t))).size>1)return {ok:1,k:'mixed'};
  return M(t)!==M(solid[0].t)?{ok:1,k:M(t)?'mc':'cm'}:{ok:0,k:'clash',g:solid[0]};
}
/* how far apart two tinctures are to the eye, to choose between tinctures heraldry allows alike */
function agLum(t){const h=(CZ_TINCT[t]&&CZ_TINCT[t][1])||(CZ_FUR[t]&&CZ_FUR[t][0])||'#888888',m=/^#([0-9a-f]{6})$/i.exec(h);if(!m)return .5;
  const v=parseInt(m[1],16),c=x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);};return .2126*c(v>>16&255)+.7152*c(v>>8&255)+.0722*c(v&255);}
const agSep=(t,sh)=>sh.reduce((s,g)=>s+g.w*Math.abs(agLum(t)-agLum(g.t)),0);
/* the tincture that would mend a piece: one the nation holds, not a fur, that passes the rule on every set of shares
   given; of those the one that stands out most, a tincture the arms already use counted a little better */
function agMend(a,cur,sets){
  const used=[a.t[0],a.d!=='plain'?a.t[1]:'',a.or?a.ot:'',a.c?a.ct:'',a.c2?a.ct2:''].filter(Boolean);
  const order=[...new Set([...used,'or','argent','gules','azure','sable','vert','purpure',...Object.keys(CZ_TINCT)])].filter(t=>t!==cur&&czHas(CZ_TINCT,t)&&!CZ_FUR[t]&&czTnOk(t));
  let best=null;
  for(const t of order){if(!sets.every(sh=>agRule(t,sh).ok))continue;const sc=sets.reduce((s,sh)=>s+agSep(t,sh),0)/sets.length+(used.includes(t)?.05:0);if(!best||sc>best.sc+1e-9)best={t,sc};}
  return best&&best.t;
}
const agNm=t=>CZ_TINCT[t]?CZ_TINCT[t][0]:t,agOrd=k=>CZ_ORD[k]?CZ_ORD[k].replace(/^an? /,''):'';
/* the part a share lies on, for the words: the ordinary, a division that is an ordinary (a cross, a pale), or nothing */
const agWhere=(a,g)=>g.p==='or'?agOrd(a.or):g.p==='dv'&&CZ_ORD[a.d]?agOrd(a.d):'';
const AG_OK={mc:'Metal on colour',cm:'Colour on metal',fur:'A fur sits on metal or colour',mixed:'Over metal and colour both'};
const agFix=(f,v)=>v?{f,v,lab:agNm(v)}:null;
/* the check's lines for the charges, the ordinary and the charge in chief */
function agCheck(a){
  const key=JSON.stringify([a.s,a.d,a.t,a.ln,a.or,a.ot,a.lo,a.c,a.ct,a.cx,a.cp,a.cn,a.ca,a.px,a.py,a.ps,a.c2,a.ct2,[...czMine()].filter(k=>/^tn-/.test(k)).length]);
  const hit=AG.memo.get(key);if(hit)return hit;
  const P=agParts(a),at=(x,y)=>agAt(a,P,x,y),out=[];
  if(a.c&&czU(a.c)){
    const mask=agMask(a.c,a.cp),cxt=i=>i&&Array.isArray(a.cx)&&a.cx[i-1]?a.cx[i-1]:a.ct;
    const spots=czChargeSpots(a).map(([x,y,s,f],i)=>({i,t:cxt(i),sh:agShares(mask.map(([u,v])=>[x-50*s+s*(f?100-u:u),y-50*s+s*v]),at)}));
    const res=spots.map(o=>({...o,r:agRule(o.t,o.sh)})),bad=res.find(o=>o.r.k==='same')||res.find(o=>!o.r.ok);
    if(bad){const g=bad.r.g,w=agWhere(a,g),f=bad.i&&Array.isArray(a.cx)&&a.cx[bad.i-1]?'cx'+(bad.i-1):'ct',mine=res.filter(o=>f==='ct'?o.t===a.ct&&!(o.i&&Array.isArray(a.cx)&&a.cx[o.i-1]):o.i===bad.i);
      out.push({t:`${agNm(bad.t)} on ${agNm(g.t).toLowerCase()}${w?' (the '+w+')':''}: ${bad.r.k==='same'?'the charges are lost against it':'put metal on colour or colour on metal'}`,fix:agFix(f,agMend(a,bad.t,mine.map(o=>o.sh)))});}
    else{const ks=[...new Set(res.map(o=>o.r.k).filter(k=>k!=='none'))];out.push({ok:1,t:`${ks.length===1?AG_OK[ks[0]]:'Metal and colour kept apart'}: the charges stand out`});}
  }
  if(P.or){
    const pts=[];for(let x=1.25;x<100;x+=2.5)for(let y=1.25;y<120;y+=2.5)if(agIn(P.or,x,y)&&agIn(P.sh,x,y))pts.push([x,y]);
    const sh=agShares(pts,(x,y)=>P.dv&&agIn(P.dv,x,y)?{t:a.t[1],p:'dv'}:{t:a.t[0],p:'fd'}),ot=a.ot||'or',r=agRule(ot,sh),nm=agOrd(a.or);
    if(!r.ok)out.push({t:r.k==='same'?`The ${nm} is ${agNm(ot).toLowerCase()} on ${agNm(ot).toLowerCase()}: it is lost against the field`:`The ${nm} and the field are both ${CZ_METAL[ot]?'metals':'colours'}`,fix:agFix('ot',agMend(a,ot,[sh]))});
  }
  if(a.c2&&czU(a.c2)){
    const m=agMask(a.c2,''),s=.24,sh=agShares(m.map(([u,v])=>[50-50*s+s*u,17-50*s+s*v]),at),t=a.ct2||'or',r=agRule(t,sh);
    if(!r.ok){const w=agWhere(a,r.g)||(a.d==='chief'&&r.g.p==='dv'?'chief':'field');out.push({t:`The charge in chief does not stand out on the ${w}`,fix:agFix('ct2',agMend(a,t,[sh]))});}
  }
  AG.memo.set(key,out);if(AG.memo.size>60)AG.memo.delete(AG.memo.keys().next().value);
  return out;
}

/* ── finding: the charges searched and sorted into kinds, the shields named, Only mine ── */
/* each charge's kind (a charge not listed here is among the Things; the shared emblems bring their own, semKind); a search reads the name, the blazon's word and the
   kind, so mullet finds the star and garb the wheat sheaf */
const AS_KD={bi:'Birds and wings',cr:'Animals',my:'Legends',pl:'Plants',sk:'Sky',se:'Sea',tr:'Travel',bu:'Places',to:'Tools and arms',ho:'Honours',sh:'Shapes',th:'Things'};
const AS_KIND={};
for(const [kd,ks] of Object.entries({
  bi:'eagle owl dove swan cockerel nest nowl aquila raven peacock lovebirds',cr:'lion stag bee elephant horse wolf bear bull tortoise hare snail hive reindeer oakcat',
  my:'phoenix kraken dragon griffin unicorn pegasus seahorse cockatrice hydra salamander goldgriffin tanuki',
  pl:'sheaf tree rose fleur acorn grapes pine lotus palm thistle olive cactus cornucopia tulip baobab',
  sk:'star sun moon moonchart willowstar comet rainbow planet cloud dipper gerald',
  se:'ship anchor helm lighthouse escallop pearl compass spyglass trident fish',tr:'motorbike signpost cartwheel skate',
  bu:'tower mount portcullis windmill skyline milestone portico amphi keyarch volcano',
  to:'hammer key sword axe mace maul spade pickaxe anvil plough cartwheel bow scales hourglass goldpan horseshoe rudis sica goldnib',
  ho:'crown gem torch vpalm murmillo corinth eaglestd discus wrestlers mintmark',sh:'heart lambda finger'}))for(const k of ks.split(' '))AS_KIND['c-'+k]=kd;
const asKd=k=>semKind(k);
const asNorm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’']/g,'').toLowerCase();
function asTileAttr(f,k){
  if((f!=='c'&&f!=='c2')||!k||!czU(k))return '';
  const w=typeof CZ_CHB==='object'&&CZ_CHB[k.slice(2)]||'';
  return ` data-q="${esc(asNorm([UNLOCKS[k].n,w,AS_KD[asKd(k)]].join(' ')))}" data-kd="${asKd(k)}"`;
}
function asMineBtn(){return `<button type="button" class="as-mine${AS.mine?' on':''}" data-ars-mine aria-pressed="${!!AS.mine}" title="Hide what you do not hold yet">Only mine</button>`;}
function asFindBar(){
  const kd=AS.kd||'';
  return `<div class="as-find"><input type="search" class="input as-q" id="as-q" data-ars-find value="${esc(AS.q||'')}" placeholder="Find a charge: lion, mullet, ship" aria-label="Find a charge" autocomplete="off">
  <div class="as-kds" role="group" aria-label="Kinds of charge">${[['','All'],...Object.entries(AS_KD)].map(([k,l])=>`<button type="button" class="as-kd${kd===k?' on':''}" data-ars-kd="${k}" aria-pressed="${kd===k}">${l}</button>`).join('')}</div></div>`;
}
/* the name of a kind over its first charge, with how many of it are shown (asFind) */
function asTileHead(f,k,i,keys){
  if((f!=='c'&&f!=='c2')||!k)return '';const kd=asKd(k);if(i&&keys[i-1]&&asKd(keys[i-1])===kd)return '';
  return `<h4 class="as-gh" data-kd="${kd}">${AS_KD[kd]} <i></i></h4>`;
}
/* the charges of a list to choose from, under the name of their kind */
function asOptGroups(keys,opt){
  const by=new Map();for(const k of keys){const kd=asKd(k);if(!by.has(kd))by.set(kd,[]);by.get(kd).push(k);}
  return Object.keys(AS_KD).filter(kd=>by.has(kd)).map(kd=>`<optgroup label="${AS_KD[kd]}">${by.get(kd).map(opt).join('')}</optgroup>`).join('');
}
/* the tiles shown: hidden as the search, the kind and Only mine say (None always stays), with a word where none is left */
function asFind(){
  const el=document.getElementById('ar-st');if(!el||!AS.on)return;
  const q=asNorm(AS.q).split(/\s+/).filter(Boolean),kd=AS.kd||'',mine=!!AS.mine;
  for(const box of el.querySelectorAll('.as-tiles[data-tl]')){
    const f=box.dataset.tl,find=f==='c'||f==='c2';if(!find&&f!=='s')continue;let shown=0,all=0;const per={};
    for(const b of box.querySelectorAll('.as-tile')){if(!b.dataset.v){b.hidden=false;continue;}all++;
      const hide=mine&&b.classList.contains('lk')||find&&(kd&&b.dataset.kd!==kd||q.length&&!q.every(w=>(b.dataset.q||'').includes(w)));
      b.hidden=!!hide;if(!hide){shown++;if(find)per[b.dataset.kd]=(per[b.dataset.kd]||0)+1;}}
    for(const h of box.querySelectorAll('.as-gh')){const c=per[h.dataset.kd]||0;h.hidden=!c;h.lastElementChild.textContent=c||'';}
    let note=box.nextElementSibling&&box.nextElementSibling.classList.contains('as-nofind')?box.nextElementSibling:null;
    if(all&&!shown){if(!note){note=document.createElement('p');note.className='hint as-nofind';box.after(note);}note.textContent=find?(mine&&!q.length&&!kd?'You hold none of these yet.':'No charge matches. Try another word or kind.'):'You hold none of these yet.';}
    else if(note)note.remove();
  }
}
asPaint=(f=>function(){const r=f.apply(this,arguments);try{asFind();}catch(e){}return r;})(asPaint);
document.addEventListener('input',e=>{const t=e.target;if(!AS.on||!t||!t.matches||!t.matches('[data-ars-find]'))return;AS.q=t.value.slice(0,40);asFind();});
document.addEventListener('click',e=>{
  if(!AS.on)return;const kb=e.target.closest&&e.target.closest('[data-ars-kd]'),mb=e.target.closest&&e.target.closest('[data-ars-mine]');
  if(kb){AS.kd=czHas(AS_KD,kb.dataset.arsKd)?kb.dataset.arsKd:'';for(const b of document.querySelectorAll('#ar-st [data-ars-kd]')){const on=b.dataset.arsKd===AS.kd;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));}asFind();}
  else if(mb){AS.mine=!AS.mine;for(const b of document.querySelectorAll('#ar-st [data-ars-mine]')){b.classList.toggle('on',AS.mine);b.setAttribute('aria-pressed',String(AS.mine));}asFind();}
});
/* Escape in the search clears it first; the Studio's own Escape (close) waits for an empty box */
document.addEventListener('keydown',e=>{const t=e.target;if(!AS.on||e.key!=='Escape'||!t||!t.matches||!t.matches('[data-ars-find]')||!t.value)return;e.preventDefault();e.stopImmediatePropagation();t.value='';AS.q='';asFind();},true);
/* ── the arrangements ── */
/* which arrangements a count takes (as czCleanArms keeps them): in chief only where no chief, and no charge in chief,
   holds that place already */
const AR_OK={2:['fess','pale','bend','chief','resp','addo'],3:['fess','pale','bend','chief']};
const czArrOk=(a,n,ca)=>(AR_OK[n]||[]).includes(ca)&&!(ca==='chief'&&(a.c2||a.d==='chief'||a.or==='chief'));
/* after any change in the Studio: an arrangement the count or the chief no longer allows goes, and so do the second and
   third charges' own tinctures past three */
function czArrFix(a){if(!a)return;const n=a.cn>1?a.cn:1;if(a.ca&&!czArrOk(a,n,a.ca))delete a.ca;if(n>3)delete a.cx;}
/* the new arrangements kept inside the shield: drawn in toward their middle, as a whole, until every charge clears the
   edge (and the bordure, read as drawn, where there is one), and moved up or down where that lets them stand larger. Worked out
   once for each shield, division and arrangement at the charges' own place and size; charges the Studio has moved or
   scaled keep that same fit, so a drag moves them as they are */
/* each charge read as eight points round the square-ish edge of its art, the eight between them, and eight more halfway
   in, so a notch (the Twin's, the Sweetheart's) cannot slip between them */
const AR_OCT=[[0,-1],[.78,-.78],[1,0],[.78,.78],[0,1],[-.78,.78],[-1,0],[-.78,-.78]];
const AR_FIT=new Map(),AR_RING=AR_OCT.concat(AR_OCT.map(([u,v],i)=>{const [p,q]=AR_OCT[(i+1)%8];return [(u+p)/2,(v+q)/2];}),AR_OCT.map(([u,v])=>[.6*u,.6*v]));
function czArrFit(a,sp,x,y,ps){
  if(typeof document==='undefined'||!document.body)return sp;
  /* the division counts only as czChargePos reads it: a chief, a bordure, another ordinary, or none */
  const bd=a.d==='bordure'||a.or==='bordure',dk=a.d==='chief'||a.d==='bordure'?a.d:CZ_ORD[a.d]?'ord':'',key=[a.s,dk,a.cn,a.ca||'',bd?1:0].join('|');
  let F=AR_FIT.get(key);
  if(!F){F={f:1,dy:0};try{
    const sp0=czShieldPath(a.s),p=czChargePos(a),L=agLayer('sh|'+a.s,`<path d="${sp0}"/>`),B=bd?agLayer('bd|'+a.s,czDivBody('bordure','#000',sp0)):null;
    const clear=(X,Y)=>agIn(L,X,Y)&&!(B&&agIn(B,X,Y));
    const raw=sp.map(([X,Y,k])=>[p.x+(X-x)/ps,p.y+(Y-y)/ps,k/ps]);
    const ok=(f,dy)=>raw.every(([X,Y,k])=>{const cx=p.x+f*(X-p.x),cy=p.y+dy+f*(Y-p.y),r=46*k*(.55+.45*f);return AR_RING.every(([u,v])=>clear(cx+u*r,cy+v*r));});
    const most=dy=>{if(ok(1,dy))return 1;let lo=.35,hi=1;for(let i=0;i<10;i++){const m=(lo+hi)/2;if(ok(m,dy))lo=m;else hi=m;}return ok(lo,dy)?lo:0;};
    F={f:most(0),dy:0};
    if(F.f<1)for(const dy of [4,-4,8,-8,12,16,20]){const f=most(dy);if(f>F.f+.03)F={f,dy};}
    if(!F.f)F.f=.35;
  }catch(e){F={f:1,dy:0};}
  AR_FIT.set(key,F);}
  if(F.f===1&&!F.dy)return sp;
  return sp.map(([X,Y,k,t])=>{const o=[x+F.f*(X-x),y+F.dy+F.f*(Y-y),k*(.55+.45*F.f)];if(t)o.push(t);return o;});
}
/* the Studio's How many and Arranged, on the Charges tab and in the charge's own panel */
function asArrSegs(a){
  const n=a.cn>1?a.cn:1,cur=n===2&&a.ca==='fess'?'':a.ca||'';
  const opts=n===2?[['','Side by side'],['pale','In pale (a column)'],['bend','In bend'],['chief','In chief'],['resp','Facing each other'],['addo','Back to back']]
    :n===3?[['','Two and one'],['fess','In fess (a row)'],['pale','In pale (a column)'],['bend','In bend'],['chief','In chief']]
    :n===5?[['','In cross']]:n>5?[['','In orle (round the edge)']]:[];
  const ok=opts.filter(([v])=>!v||czArrOk(a,n,v));
  return asSeg('How many','cn',[[1,'One'],[2,'Two'],[3,'Three'],[5,'Five'],[6,'Six'],[8,'Eight']],n)+(ok.length?asSeg('Arranged','ca',ok,cur):'');
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.AST=()=>({AG,AS,AS_KD,AS_KIND,UNLOCKS,CZ_SHIELDS,AR_FIT,czArrOk,czArrFit,czChargePos,czShieldPath,czDivBody,agCheck,agRule,agShares,agMend,asKd,asNorm,asFind,czChargeSpots,czBlazon,czCleanArms,czArmsSVG,czShHow});}catch(e){}
