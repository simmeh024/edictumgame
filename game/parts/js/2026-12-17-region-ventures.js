/* ───────── the region's ventures, part 1: linked abroad, crossroads, the region's network (17 December 2026) ─────────
   The owner picked eight ideas to make joint ventures regionwide, saw them drawn on one sheet and asked for part 1:
   Linked abroad (idea 4), Crossroads (5) and the region's network (8) without the World ranking's Regions table, which
   comes with part 4. With it came the limit the sheet proposed: a city gains at most +30% output from ventures.
   The rules live in the ventures' own part, beside jvFlow and jvCityFx, as the cities and the economy call them before
   this part runs (jvOpenAt, jvNet, jvCross, jvEndsAt; JV_NET beside JV_RULES). This part shows them: city mood, the Cities
   page, a deal's line, the region page's card, the map's compass rings, the newspaper, the Almanac and two honours.
   Nothing new on the server: like the transport networks it is worked out from the ventures every page reads.
   docs/region-ventures.md */

/* ── city mood: Linked abroad, for a city linked to its capital (or the capital itself), +1 for each foreign capital its
   nation reaches through open ventures, up to JV_NET.abroad; and a crossroads' mood. Both follow the line for the
   capital's own routes. City mood is worked out while cityState builds the cities, so this reads jvNet and jvEndsAt
   (jvOpenAt), never cityState. ── */
function rgvMoodLines(ct,now){
  const T=ct&&ct.tT;if(!T||ct.npc)return [];const hi=T.owner[ct.c],x=hi>=0?T.list[hi]:null;if(!x||x.npc)return [];
  const out=[],R=jvNet(T,now).reach(x.id);
  if(R&&(ct.c===x.cap||mpNets(T,hi,now).linked(ct.c)))out.push([Math.min(JV_NET.abroad,R),`Linked abroad: ${R===1?'1 foreign capital':R+' foreign capitals'}, through joint ventures`]);
  const k=jvEndsAt(T,ct.c,hi,now),X=jvCross(k);if(X)out.push([X[2],`${X[3]}: ${k} joint ventures end here`]);
  return out;
}
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);let L=[];try{L=rgvMoodLines(ct,now||Date.now());}catch(e){L=[];}
  if(!L.length)return m;
  const i=m.parts.findIndex(p=>typeof p[1]==='string'&&/^Linked to /.test(p[1]));m.parts.splice(i>=0?i+1:m.parts.length,0,...L);
  let v=55;for(const [q] of m.parts)v+=q;m.v=clamp(Math.round(v),0,100);return m;
})(cxMood);

/* ── the Cities page: a chip on a crossroads (overview and cards), and under a city's mood what its ventures add, the
   limit when it holds, and how far the next crossroads is. Read from the city as jvCityFx left it. ── */
function rgvChip(ct){
  const X=ct&&ct.jvx;if(!X)return '';
  return ` <span class="chip rgv-x" title="${esc(`${ct.jvn} joint ventures end here: +${Math.round(X[1]*100)}% goods, +${X[2]} mood`)}">${esc(X[3])}</span>`;
}
function rgvCityLine(ct){
  if(!ct||!ct.jvn)return '';const n=ct.jvn,X=ct.jvx,k=ct.jv||0,g=ct.jvg||k,pc=v=>Math.round(v*100);
  const nx=JV_NET.cross.filter(c=>c[0]>n).pop(),more=nx?nx[0]-n:0;
  let s=`${X?`${X[3]}: `:''}${n===1?'one joint venture ends':n+' joint ventures end'} here`;
  if(k||g>k)s+=`, adding ${k?pc(k)+'% to its output':''}${g>k?`${k?' and ':''}${pc(g)}% to its goods`:''}`;
  s=cap1(s)+'.';
  if(ct.jvcap)s+=` That is the most a city gains from joint ventures: +${pc(JV_NET.cityMax)}%.`;
  if(nx)s+=` ${more===1?'One more':cap1(numWord(more))+' more'} would make it ${nx[3]==='Crossroads'?'a crossroads':'a Grand Crossroads'}.`;
  return `<p class="hint rgv-cl">${esc(s)}</p>`;
}
const numWord=n=>['no','one','two','three','four','five','six','seven','eight','nine','ten'][n]||String(n);
cxOverview=(f=>function(T,all){
  let h=f.apply(this,arguments);
  try{for(const ct of all||[]){if(!ct.jvx)continue;const at=h.indexOf(`data-act="cx-sel" data-id="${esc(ct.id)}" aria-current=`),b=at<0?-1:h.indexOf('</b>',at);if(b>=0)h=h.slice(0,b+4)+rgvChip(ct)+h.slice(b+4);}}catch(e){}
  return h;
})(cxOverview);
cxCardHTML=(f=>function(r){
  let h=f.apply(this,arguments);
  try{const c=r&&rgvChip(r.ct);if(c){const at=h.indexOf('<span class="cx-card-t">'),b=at<0?-1:h.indexOf('</b>',at);if(b>=0)h=h.slice(0,b+4)+c+h.slice(b+4);}}catch(e){}
  return h;
})(cxCardHTML);
cxFxLine=(f=>function(ct){const h=f.apply(this,arguments);let j='';try{j=rgvCityLine(ct);}catch(e){j='';}return h+j;})(cxFxLine);

/* ── a deal's line on the Trade page: the venture that carries it, or the nations it passes through on the network ── */
function rgvPath(N,a,b){
  const prev=new Map([[a,null]]),q=[a];
  while(q.length){const x=q.shift();if(x===b)break;for(const y of [...(N.part.get(x)||[])].sort())if(!prev.has(y)){prev.set(y,x);q.push(y);}}
  if(!prev.has(b))return null;const P=[];for(let x=b;x!=null;x=prev.get(x))P.unshift(x);return P;
}
function rgvDealLine(me,partner,now=Date.now()){
  if(!me||!partner||partner===me||!JV.docs.size)return '';const T=territory(),N=jvNet(T,now),fl=V=>((JV_RULES.fx[V.k]||{}).flow||0)*(JV_RULES.lv.fx[jvLevel(V,now)]||1);
  /* a line's members all trade more with one another, and a level more (part 2) */
  let best=null;for(const V of N.open){const m=jvNowLine(V,now).m;if(m.includes(me)&&m.includes(partner)&&fl(V)>(best?fl(best):0))best=V;}
  if(best)return `${cap1(jvName(best,now))}: flows ${Math.round(fl(best)*1000)/10}% more`;
  if(!N.same(me,partner))return '';
  const P=rgvPath(N,me,partner),via=P?P.slice(1,-1).map(id=>nameOf(id)):[],pc=Math.round(JV_NET.flow*100);
  return via.length?`Linked through ${via.length<=2?list(via):via[0]+' and '+(via.length-1)+' more'} by joint ventures: flows ${pc}% more`:`On one network of joint ventures: flows ${pc}% more`;
}
trDealSt=(f=>function(d,partner){
  const out=f.apply(this,arguments);if(!d||d.sus)return out;
  try{const L=rgvDealLine(myId(),partner);if(L)return out+`<span class="deal-jv">${esc(L)}</span>`;}catch(e){}
  return out;
})(trDealSt);

/* ── the region page: the region's network. Its share (player nations on the largest network, of all of them), a small
   map of the networks, the hubs (the most partners), and the venture being built that would grow it most. ── */
const RGV_SVG={T:null,k:'',v:''};
function rgvMapSVG(T,N,now){
  const key=JV.rev+':'+Math.floor(now/60000);if(RGV_SVG.T===T&&RGV_SVG.k===key)return RGV_SVG.v;
  /* each hex: 1 the largest network, 2 another, 3 a nation on none, 0 land nobody holds, -1 the sea */
  const cls=T.list.map(x=>{const g=N.netOf(x.id);return g?(g===N.big?1:2):3;}),of=c=>{const o=T.owner[c];return o>=0?cls[o]:MAP.T[c]>=2?0:-1;};
  /* framed on the land the nations hold, with the land between them */
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,land=0;
  for(let c=0;c<MAP.N;c++){if(!(T.owner[c]>=0))continue;const x=MAP.cx[c],y=MAP.cy[c];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  const pad=HEX_R*3;x0-=pad;x1+=pad;y0-=pad;y1+=pad;
  const inside=c=>MAP.cx[c]>=x0&&MAP.cx[c]<=x1&&MAP.cy[c]>=y0&&MAP.cy[c]<=y1;
  for(let c=0;c<MAP.N;c++)if(of(c)>=0&&inside(c))land++;
  if(!land){RGV_SVG.T=T;RGV_SVG.k=key;RGV_SVG.v='';return '';}
  /* one hex in s by s, 4000 at most, and each row's run of one colour drawn as one strip */
  let s=1;while(land/(s*s)>4000)s++;
  const w=HEX_W*s,h=HEX_R*1.5*s,d=['','','',''],rows=Math.ceil(MAP.N/MAP_COLS);
  for(let r=0;r<rows;r+=s){let k=-1,a=0,b=0,y=0;
    const flush=()=>{if(k<0)return;const W=Math.round(b-a+w);d[k]+=`M${Math.round(a-w/2)} ${Math.round(y-h/2)}h${W}v${Math.round(h)}h-${W}z`;};
    for(let q=0;q<MAP_COLS;q+=s){const c=r*MAP_COLS+q;if(c>=MAP.N)break;const v=inside(c)?of(c):-1;if(v!==k){flush();k=v;a=MAP.cx[c];y=MAP.cy[c];}b=MAP.cx[c];}
    flush();}
  const line=(V,cl)=>`<path class="${cl}" d="${jvNowLine(V,now).path.map((c,i)=>(i?'L':'M')+Math.round(MAP.cx[c])+' '+Math.round(MAP.cy[c])).join('')}"/>`;
  const open=N.open.map(V=>line(V,'rgv-ml')).join(''),build=[...JV.docs.values()].filter(V=>!jvVoid(V)&&jvLive(V,now)&&now<V.d).map(V=>line(V,'rgv-mb')).join('');
  /* the capitals in their network's colour, so a small nation shows too: every player's, and a computer nation's on one */
  const U=Math.max(HEX_R*0.8,(x1-x0)/110),caps=T.list.map((x,i)=>!x.hid&&Number.isInteger(x.cap)&&x.cap>=0&&(!x.npc||N.netOf(x.id))?`<circle class="rgv-c${cls[i]}" cx="${Math.round(MAP.cx[x.cap])}" cy="${Math.round(MAP.cy[x.cap])}" r="${Math.round(U)}"/>`:'').join('');
  const v=`<svg class="rgv-svg" viewBox="${Math.round(x0)} ${Math.round(y0)} ${Math.round(x1-x0)} ${Math.round(y1-y0)}" role="img" aria-label="${esc(`The networks of joint ventures in ${REG.name}`)}">${d.map((p,i)=>p?`<path class="rgv-m${i}" d="${p}"/>`:'').join('')}${open}${build}<g class="rgv-mc">${caps}</g></svg>`;
  RGV_SVG.T=T;RGV_SVG.k=key;RGV_SVG.v=v;return v;
}
/* the largest network's player nations once a and b (or a line's members, a list) are joined, and whether two
   networks meet */
function rgvJoin(T,N,a,b){
  const ids=Array.isArray(a)?a:[a,b],gs=new Set(),pl=id=>{const x=T.list[T.byId[id]];return x&&!x.npc&&!x.hid?1:0;};let sum=0;
  for(const id of ids){const g=N.netOf(id);if(g)gs.add(g);else sum+=pl(id);}
  if(gs.size===1&&ids.every(id=>N.netOf(id)))return {on:N.on,join:false};
  for(const g of gs)sum+=g.pl;
  let on=sum>=2?sum:0;for(const g of N.nets)if(!gs.has(g)&&g.pl>=2)on=Math.max(on,g.pl);
  return {on,join:gs.size>=2};
}
/* the ventures being built that would grow the largest network, the most first (then the soonest) */
function rgvGrows(T,N,now){
  const out=[];
  for(const V of JV.docs.values()){const m=jvMembers(V);if(jvVoid(V)||!jvLive(V,now)||!(now<V.d)||m.some(id=>T.byId[id]===undefined))continue;
    const J=rgvJoin(T,N,m);if(J.on>N.on)out.push({V,...J});}
  return out.sort((p,q)=>q.on-p.on||p.V.d-q.V.d);
}
function rgvHubs(N){
  return [...N.part.entries()].filter(([,s])=>s.size>=2).sort((a,b)=>b[1].size-a[1].size||(nameOf(a[0])<nameOf(b[0])?-1:1)).slice(0,3)
    .map(([id,s],i)=>`${esc(nameOf(id))}, ${s.size}${i?'':' partners'}`).join(' · ');
}
function rgvCard(now=Date.now()){
  if(!JV.ready&&!JV.docs.size)return '';const T=territory(),N=jvNet(T,now);if(N.players<2)return '';
  const svg=N.open.length?rgvMapSVG(T,N,now):'',G=rgvGrows(T,N,now)[0],hubs=rgvHubs(N),the=REG.the||REG.name;
  const nx=G?`When ${esc(list(jvMembers(G.V).map(nameOf)))} finish ${esc(jvName(G.V))} on ${esc(fmtDate(G.V.d))}, ${G.join?'the two networks join':'the network grows'}: ${G.on} of ${N.players}.`:'';
  const key=`<p class="rgv-key">${N.big?'<span class="rgv-k1">The largest network</span>':''}${N.nets.some(g=>g!==N.big)?`<span class="rgv-k2">${N.big?'Another network':'A network'}</span>`:''}<span class="rgv-k3">On none</span></p>`;
  return `<section class="rgn-card rgv-card" aria-labelledby="rgv-h"><p class="eyebrow">Joint ventures</p><h2 class="h3" id="rgv-h">The region’s network</h2>
    <p class="rgv-big"><b>${N.pct}%</b> <span class="hint">${N.big?`${N.on} of ${N.players} player nations on one network`:`No two of the ${N.players} player nations share a network yet`}</span></p>
    ${svg?`<div class="rgv-map">${svg}</div>${key}`:`<p class="hint">An open road, railway, toll bridge or sea tunnel between two nations starts a network; each venture that joins another nation to it adds that nation.</p>`}
    ${nx?`<p class="hint">${nx}</p>`:''}${hubs?`<ul class="rgv-st"><li><span>Hubs</span><span>${hubs}</span></li></ul>`:''}
    ${N.whole&&N.players>=JV_NET.one?`<p class="rgv-one">Every player nation of ${esc(the)} lies on one network.</p>`:''}
    ${S.nation&&!OBS&&S.mode==='world'?`<p><button type="button" class="linkish small" data-act="jv-go" data-id="">Joint ventures ›</button> <button type="button" class="linkish small" data-act="wrg-go">Best connected regions ›</button></p>`:''}</section>`;
}
rgnOverview=(f=>function(){
  const h=f.apply(this,arguments);
  try{const c=rgvCard(Date.now());if(c&&typeof h==='string'){const at=h.lastIndexOf('</div>');return at>0?h.slice(0,at)+c+h.slice(at):h+c;}}catch(e){}
  return h;
})(rgnOverview);

/* ── the region's marks: when the share passed 25, 50, 75 and 100%, read from the ventures' own dates (each opening and
   each closing), against today's player nations. A war or lost land leaves no date in the record, so the replay counts
   a venture open from the day it was built until it closed. [[time, mark, on, players]] ── */
const RGV_MARKS={T:null,k:'',v:[]};
function rgvMarks(T,now){
  const key=JV.rev+':'+Math.floor(now/3600e3);if(RGV_MARKS.T===T&&RGV_MARKS.k===key)return RGV_MARKS.v;
  const pl=id=>{const x=T.list[T.byId[id]];return !!x&&!x.npc&&!x.hid;},P=T.list.filter(x=>!x.npc&&!x.hid).length,out=[];
  const L=[...JV.docs.values()].filter(V=>{const m=jvMembers(V);return !jvVoid(V)&&(V.st==='active'||V.st==='ending')&&V.d>0&&V.d<=now&&new Set(m).size>=2&&m.every(id=>T.byId[id]!==undefined);});
  const shut=V=>V.st==='ending'&&V.end>0?V.end:Infinity,ts=[...new Set(L.flatMap(V=>shut(V)<=now?[V.d,shut(V)]:[V.d]))].sort((a,b)=>a-b);
  let last=0;
  if(P>=2)for(const t of ts){
    const par=new Map(),find=c=>{while(par.get(c)!==c)c=par.get(c);return c;};
    for(const V of L){if(V.d>t||shut(V)<=t)continue;const m=jvMembers(V);for(const id of m){if(!par.has(id))par.set(id,id);const p=find(id),q=find(m[0]);if(p!==q)par.set(p,q);}}
    const cnt=new Map();for(const id of par.keys())if(pl(id)){const r=find(id);cnt.set(r,(cnt.get(r)||0)+1);}
    let on=0;for(const k of cnt.values())on=Math.max(on,k);if(on<2)on=0;const pct=Math.floor(on*100/P);
    for(const m of JV_NET.marks)if(last<m&&pct>=m)out.push([t,m,on,P]);last=pct;
  }
  RGV_MARKS.T=T;RGV_MARKS.k=key;RGV_MARKS.v=out;return out;
}
const RGV_MARK_W={25:'a quarter connected',50:'half connected',75:'three quarters connected',100:'wholly connected'};
function rgvMarkText(m,on,P){
  const the=cap1(REG.the||REG.name);
  return m===100?`${the} is wholly connected: all ${P} of its player nations lie on one network of joint ventures.`:`${the} is ${RGV_MARK_W[m]}: ${on} of its ${P} player nations now lie on one network of joint ventures.`;
}
/* the Almanac: the marks in the Past view, and a venture being built that grows the network on the day it opens */
ALY_PAST_MORE.push((n,from,now)=>{if(!JV.docs.size)return [];return rgvMarks(territory(),now).filter(x=>x[0]>=from).map(([t,m,on,P])=>[t,'region',rgvMarkText(m,on,P)]);});
ALM_SOURCES.push((n,now)=>{
  if(!n||n.npc||!JV.docs.size)return [];const T=territory(),N=jvNet(T,now);if(N.players<2)return [];
  return rgvGrows(T,N,now).map(G=>{const pct=Math.floor(G.on*100/N.players);
    return almE('rgvn:'+G.V.id,G.V.d,'region','region',`${cap1(jvName(G.V))} opens`,`The region’s network ${G.join?'joins up':'grows'}: ${G.on} of ${N.players} player nations, ${pct}%`,{ic:'region',ev:1});});
});

/* ── the newspaper: the day a city becomes a crossroads, and a grand one. Counted from the ventures' dates, as the
   newspaper tells of days gone by: the third (or fifth) venture to end at a player's city opened that day, and none
   counted had closed before it. ── */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||!JV.docs.size)return [];const out=[],ends=new Map();let all=null;
  for(const V of JV.docs.values()){if(jvVoid(V)||!(V.st==='active'||V.st==='ending')||!V.d)continue;
    const m=jvMembers(V),st=jvStops(V);for(let i=0;i<m.length;i++){const k=m[i]+'|'+st[i];if(!ends.has(k))ends.set(k,[]);ends.get(k).push(V);}}
  for(const [k,L] of ends){
    if(L.length<JV_NET.cross[JV_NET.cross.length-1][0])continue;const i=k.lastIndexOf('|'),id=k.slice(0,i),c=+k.slice(i+1),x=findNation(id);if(!x||x.npc)continue;
    L.sort((a,b)=>a.d-b.d);
    for(const X of JV_NET.cross){const V=L[X[0]-1];if(!V||V.d<ctx.from||V.d>=ctx.to||L.slice(0,X[0]-1).some(W=>W.st==='ending'&&W.end<=V.d))continue;
      if(!all)try{all=cityState(territory()).all;}catch(e){all=[];}
      const ct=all.find(o=>o.c===c&&o.fid===id)||all.find(o=>o.c===c);if(!ct)continue;
      const grand=X===JV_NET.cross[0],nm=ct.nm,N=x.n.name,via=jvName(V);
      out.push({t:V.d,sec:'business',h:grand?`${nm} becomes a grand crossroads`:`All roads lead to ${nm}`,
        b:grand?`With ${via} open, five joint ventures now end at ${nm} in ${N}. The mayor has ordered a larger station clock, and a second one to settle arguments about the first.`
          :`With ${via} open, ${nm} in ${N} became a crossroads: three joint ventures now end there. Innkeepers report a sudden shortage of beds, and a still more sudden rise in prices.`,
        who:[id],w:4,k:'jvx:'+id+':'+c+':'+X[0]});}
  }
  return out;
});

/* ── the map: a compass ring round every crossroads, two round a grand one (shown with the transport networks) ── */
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  if(!JV.docs.size||!mapOpt('mp-networks',true))return;const {g,T,s}=M;let all=[];try{all=cityState(T).all;}catch(e){return;}
  for(const ct of all){if(!ct.jvx||!ct.active)continue;const x=MAP.cx[ct.c],y=MAP.cy[ct.c],r=HEX_R*1.15,t=HEX_R*0.45,grand=ct.jvx===JV_NET.cross[0];
    g.save();g.strokeStyle=M.col.stamp;g.lineWidth=Math.max(0.8,1.6/s);
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(grand){g.moveTo(x+r+t*0.6,y);g.arc(x,y,r+t*0.6,0,Math.PI*2);}
    for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){const R=grand?r+t*0.6:r;g.moveTo(x+dx*R,y+dy*R);g.lineTo(x+dx*(R+t),y+dy*(R+t));}
    g.stroke();g.restore();}
}});

/* ── honours: a crossroads of one's own, and being on the network the day it joins every player nation of a region of
   six or more. The tallies are kept as the ventures' are (jvj): at a commit, once, read at the next. ── */
achDef('dip','dip-jvx','s','All Roads Lead Here','Make one of your cities a crossroads, where three or more open joint ventures end.',1,x=>aT(x,'jvx'),{mp:1});
achDef('dip','dip-jv1r','g','One Region','Be on your region’s network of joint ventures when it joins every player nation of the region, six at the least.',1,x=>aT(x,'jv1r'),{mp:1});
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||OBS||S.mode!=='world'||!JV.docs.size)return [];now=now||Date.now();
  try{const T=territory(),me=myId(),hi=T.byId[me];if(hi===undefined)return [];const N=jvNet(T,now);
    if(!tallyOf(n,'jvx')&&cityList(n).some(c=>c&&jvCross(jvEndsAt(T,c.c,hi,now))))gbBump(n,'jvx',1,now);
    if(!tallyOf(n,'jv1r')&&N.whole&&N.players>=JV_NET.one&&N.onBig(me))gbBump(n,'jv1r',1,now);}catch(e){}
  return [];
});

HELP_EXT.push({k:'jv-net',t:'The region’s network of ventures',body:()=>`<p>Open joint ventures join nations into networks: two nations with an open road, railway, toll bridge or sea tunnel between them are on one network, and so is every nation joined to either of them by another.</p>
  <ul><li><b>Linked abroad:</b> your capital, and each city your own routes link to it, gains +1 mood for each foreign capital your nation reaches through open ventures, up to +${JV_NET.abroad}.</li>
  <li><b>Deals:</b> a deal with a nation on your network flows ${Math.round(JV_NET.flow*100)}% more, unless a road, railway or sea tunnel of your own between you already makes it flow more.</li>
  <li><b>Crossroads:</b> a city where ${JV_NET.cross[1][0]} or more open ventures end is a crossroads: +${Math.round(JV_NET.cross[1][1]*100)}% goods and +${JV_NET.cross[1][2]} mood. With ${JV_NET.cross[0][0]} it is a Grand Crossroads: +${Math.round(JV_NET.cross[0][1]*100)}% goods and +${JV_NET.cross[0][2]} mood. The map rings it, and the Cities page marks it.</li>
  <li><b>The limit:</b> a city gains at most +${Math.round(JV_NET.cityMax*100)}% output from joint ventures altogether, its crossroads included.</li>
  <li><b>The region’s network:</b> the region page shows how many of the region’s player nations lie on its largest network. The Almanac notes the day it passes 25, 50, 75 and 100%, and the honour One Region goes to every nation on it when it joins all of them, in a region of ${JV_NET.one} player nations at the least.</li>
  <li><b>Best connected regions:</b> every Monday the World Ranking, on the Census, also ranks the regions by the share of their player nations on one network. A region needs ${JV_NET.one} player nations to be ranked.</li></ul>`});

jvProbe=(f=>function(){return Object.assign(f.apply(this,arguments),{JV_NET,jvNet,jvOpenAt,jvCross,jvEndsAt,rgvMoodLines,rgvMarks,rgvCard,rgvDealLine,rgvGrows,cxMood});})(jvProbe);
