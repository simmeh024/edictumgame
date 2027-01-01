/* ───────── How to play: the research tree (1 January 2027; docs/help.md) ─────────
   The whole tree of the six categories for anyone to read, with or without a laboratory: #help/research-tree is every
   tier on one screen, and every technology has a page of its own, #help/<its id>, with its picture, what it costs, does,
   needs and opens, and what it takes from where the reader's nation stands (hrtTakes). Nothing here is a second copy of
   anything: names, prices, effects and gates are the game's own (RS, rsGates, rsFxParts, rsRate), so a change to the tree
   is a change here. It shows the six public categories and says nothing of any other. */
/*@lazy help*/
const HRT={k:1,t:1,links:false,fx:'',q:'',tm:0};
/* what technologies do, in a dozen groups a reader would look for: [key, name, what a technology must have] */
const HRT_FX=[
  ['food','Food and materials',f=>f.food||f.timber||f.iron||f.oil||f.use||hrtOnce(f,[])||hrtBx(f,['farm','sawmill','mine','oilwell','granary','fishery'])],
  ['goods','Goods and trade',f=>f.goods||f.flow||f.slots||hrtBx(f,['factory','market','harbour'])],
  ['money','Prosperity and currency',f=>f.prosper||f.fx||f.cf||hrtOnce(f,['wealth','econ'])],
  ['people','More people',f=>f.growth||f.ap||hrtOnce(f,['health'])],
  ['build','Cheaper, quicker building',f=>f.build||f.cost],
  ['mood','Happier cities',f=>f.cm||f.pd||f.pm||hrtOnce(f,['happy'])],
  ['army','Army and defence',f=>f.army||f.def||f.ready||f.rmax||f.loss||f.wup||f.ew||hrtOnce(f,['mil','def'])],
  ['spies','Spies',f=>f.spy||f.cspy],
  ['explore','Expeditions and the sea',f=>f.xt||f.xc||f.xo||f.xd||f.xr||f.ds||f.dr||f.dig],
  ['colony','Colonies and far land',f=>f.lv||f.lc||f.lu||f.ld||f.co||f.ch||f.ro],
  ['culture','Museum and tourism',f=>f.mv||f.mf||f.mr||f.tk||f.tg||hrtOnce(f,['culture','tour'])],
  ['rule','Mandate and government',f=>f.mdt||f.mc||f.gl||f.pc||f.sl||hrtOnce(f,['corrupt','civil'])],
  ['dip','Embassies and goodwill',f=>f.eh||f.ec||f.es||f.gw],
  ['space','Space',f=>f.space],
  ['rc','Faster research',f=>f.rc||hrtOnce(f,['sci','edu'])],
  ['opens','Opens something new',(f,r)=>!!hrtGives(r.i).length]];
const hrtOnce=(f,l)=>!!(f.once&&l.some(k=>f.once[k]>0||k==='corrupt'&&f.once[k]<0)),hrtBx=(f,l)=>!!(f.bx&&l.some(k=>f.bx[k]));
const hrtLink=(i,cls)=>`<a href="#help/${RS[i].id}"${cls?` class="${cls}"`:''}>${esc(RS[i].n)}</a>`;
const hrtCat=k=>RS_TRACKS[k],hrtTierName=(k,t)=>`${hrtCat(k).n}, Tier ${roman(t)}`;
const hrtAt=(k,t,l)=>`<button type="button" class="linkish" data-act="hrt-cell" data-k="${k}" data-t="${t}">${l||esc(hrtTierName(k,t))}</button>`;
/* a technology as the reader's nation stands: done, study, open, poor or locked; '' without a laboratory */
function hrtState(n,i,now){const p=rsOf(n);if(!p||!p.i)return '';try{return rsState(n,i,now,rsBal(n,now));}catch(e){return '';}}
const HRT_WORD={done:'Researched',study:'Study under way',open:'Yours to research now',poor:'Open, once you can afford it',locked:'Not open yet'};
/* what a technology opens beside its effects: [[what, name, link]] */
function hrtGives(i){
  const r=RS[i],o=[];
  for(const [b,id] of Object.entries(RS_BLD))if(id===r.id&&BUILDINGS[b])o.push(['Building',esc(BUILDINGS[b].n),'b-'+b]);
  for(const [a,id] of Object.entries(RS_ASM_REQ))if(id===r.id){const c=ASM_CATS[a];if(c)o.push(['Assembly proposal',esc(c.n||c.t||a),'assembly']);}
  for(const c of Object.values(RS_CH))if(c.need&&c.need.tier&&r.s===0&&c.need.tier[0]===r.k&&c.need.tier[1]===r.t)o.push(['Grand Challenge',esc(c.n),'research-opens']);
  if(typeof LND_RULES!=='undefined'&&LND_RULES.tech&&LND_RULES.tech[r.id])o.push(['Landing parties','They sail further','landing']);
  return o;
}
/* ── what it takes: every technology still missing on the way to i, the cheapest way round the gates. T: the tier each
   category must have whole; solo: single technologies beyond that. A gate asks for a tier in one or two other categories,
   whichever: the cheapest to finish from here are taken, and the count starts again until nothing changes ── */
function hrtTakes(n,i){
  const b=n&&rsOf(n)?rsBitsOf(rsOf(n)):rsBits(),d=rsDone(b),K=RS_TRACKS.length,T=new Array(K).fill(0),solo=new Set(),out=new Set();
  if(rsHas(b,i))return {list:[],rc:0,mat:{},h:0,done:true};
  const top=RS_TRACKS.map((_,k)=>rsTopTier(d,k)),cost=(k,from,to)=>{let c=0;for(let t=from+1;t<=to;t++)for(let s=0;s<RS_PER;s++){const j=rsIdx(k,t,s);if(!rsHas(b,j))c+=RS[j].cost;}return c;};
  const want=j=>{const r=RS[j];let ch=false;if(T[r.k]<r.t-1){T[r.k]=r.t-1;ch=true;}if(T[r.k]<r.t&&!solo.has(j)){solo.add(j);ch=true;}
    if(r.s===0&&T[r.k]<r.t)for(let s=1;s<RS_PER;s++){const q=rsIdx(r.k,r.t,s);if(!solo.has(q)){solo.add(q);ch=true;}}return ch;};
  want(i);
  for(let round=0;round<200;round++){
    let ch=false;const at=k=>Math.max(top[k],T[k]),raise=(k,o,lv)=>{
      const have=RS_TRACKS.filter((_,j)=>j!==k&&at(j)>=lv).length;if(have>=o)return;
      const best=RS_TRACKS.map((_,j)=>j).filter(j=>j!==k&&at(j)<lv).sort((x,y)=>cost(x,at(x),lv)-cost(y,at(y),lv)||x-y)[0];if(best!==undefined){T[best]=lv;ch=true;}};
    const need=new Set(solo);for(let k=0;k<K;k++)for(let t=1;t<=T[k];t++)for(let s=0;s<RS_PER;s++)need.add(rsIdx(k,t,s));
    const tiers=new Set();for(const j of need)if(!rsHas(b,j)){tiers.add(RS[j].k+':'+RS[j].t);for(const x of RS[j].x)if(!rsHas(b,x)&&!need.has(x)&&want(x))ch=true;}
    for(const key of tiers){const [k,t]=key.split(':').map(Number);for(const g of rsGates(k,t)){if(g.lab){if(((rsOf(n)||{}).l|0)<g.lab){const lv=(RS_INST_NEED[g.lab-1]||[])[2]||0;raise(k,RS_BEST-1,lv);if(at(k)<lv){T[k]=lv;ch=true;}}}else raise(k,g.o,g.at);if(ch)break;}if(ch)break;}
    if(!ch){for(const j of need)if(!rsHas(b,j))out.add(j);break;}
  }
  const list_=[...out].sort((x,y)=>RS[x].t-RS[y].t||RS[x].k-RS[y].k||(RS[x].s||9)-(RS[y].s||9)),mat={},hk=new Array(K).fill(0);let rc=0;
  for(const j of list_){rc+=RS[j].cost;hk[RS[j].k]+=RS[j].h;for(const [r,v] of Object.entries(rsMat(j)))mat[r]=(mat[r]||0)+v;}
  return {list:list_,rc,mat,h:Math.max(0,...hk),done:false};
}
/* the same in days at the nation's pace: credits come at so many a day, and a category studies one thing at a time */
function hrtDays(n,X,now){const v=rsOn(n)?rsRate(n,now):0;if(!(v>0))return null;const rc=Math.max(0,X.rc-rsBal(n,now))/v,st=X.h/24;return {v,d:Math.max(rc,st),by:rc>=st?'credits':'studies'};}
/* ── a technology's card ── */
function hrtCard(n,i,now,note){
  const r=RS[i],st=hrtState(n,i,now),fx=rsFxParts(r.fx),art=rsArt(r.id),g=hrtGives(i);
  return `<a class="rs-card hrt-card rsk-${hrtCat(r.k).k} rs-${st||'open'}${r.s===0?' rs-ms':''}${art?' has-rsart':''}" href="#help/${r.id}">
    <span class="rs-ci">${rsIco(r.ico,26)}</span><span class="rs-cb"><b>${esc(r.n)}</b><span class="hrt-fx">${fx.length?esc(fx.slice(0,2).join(', '))+(fx.length>2?' and more':''):g.length?'Opens '+esc(helpTxt(g[0][1])):''}</span>
      <span class="rs-cc num">${note?esc(note):`${r.cost} RC${r.h?' · '+esc(fmtDur(r.h*3600e3)):''}${r.s===0?' · <em>Milestone</em>':''}${st==='done'?' · Researched':''}`}</span></span>${st?rsTileState(st):''}${art}</a>`;
}
/* ── the whole tree: a row a category, a column a tier (on a phone the other way round) ── */
function hrtGrid(n,now){
  const p=n&&rsOf(n),b=p?rsBitsOf(p):rsBits(),d=rsDone(b),q=(p&&p.q||[]).map(e=>e[0]),F=HRT_FX.find(x=>x[0]===HRT.fx),W=HRT.q.trim().length>=2?helpWords(HRT.q):[];
  const hit=i=>F&&F[2](RS[i].fx,RS[i])||W.length&&hrtMatch(i,W),on=!!F||!!W.length,goal=rsGoalOf(n);
  const eras=RS_ERAS.map(([nm,a,z],e)=>`<p class="hrt-era" style="--e:${e}"><b>${esc(nm)}</b><span>${roman(a)}–${roman(z)}</span></p>`).join('');
  const heads=Array.from({length:RS_TIERS},(_,j)=>{const t=j+1,g=rsGates(0,t);return `<span class="hrt-t num${g.length?' gate':''}" style="--t:${t};--e:${rsEraOf(t)}"${g.length?` title="From Tier ${roman(t)}: ${esc(g.map(x=>rsGateWords(x,0)).join('; '))}"`:''}>${roman(t)}</span>`;}).join('');
  const rows=RS_TRACKS.map((T,k)=>`<p class="hrt-k rsk-${T.k}" style="--k:${k}">${rsIco(T.ico,18)}<span>${T.n}</span></p>${Array.from({length:RS_TIERS},(_,j)=>{
    const t=j+1,c=d[k][t],ids=[0,1,2,3,4].map(s=>rsIdx(k,t,s)),hits=on?ids.filter(hit).length:0;
    return `<button type="button" class="hrt-c rsk-${T.k}${c>=RS_PER?' full':c?' some':''}${HRT.k===k&&HRT.t===t?' sel':''}${on?hits?' hit':' dim':''}${ids.includes(goal)?' goal':''}" style="--k:${k};--t:${t};--e:${rsEraOf(t)}" data-act="hrt-cell" data-k="${k}" data-t="${t}" aria-pressed="${HRT.k===k&&HRT.t===t}" title="${esc(hrtTierName(k,t))}: ${esc(RS[ids[0]].n)}" aria-label="${esc(`${hrtTierName(k,t)}: ${RS[ids[0]].n} and four more${p?`, ${c} of ${RS_PER} researched`:''}${on?`, ${hits} found`:''}`)}">${rsIco(RS[ids[0]].ico,18)}<span class="hrt-p" aria-hidden="true">${[1,2,3,4,0].map(s=>`<i class="${rsHas(b,ids[s])?'d':q.includes(ids[s])?'s':''}${on&&hit(ids[s])?' h':''}"></i>`).join('')}</span></button>`;}).join('')}`).join('');
  const arcs=HRT.links?`<svg class="hrt-arcs" viewBox="0 0 24 6" preserveAspectRatio="none" aria-hidden="true">${hrtCross().map(([from,to])=>{const a=RS[from],z=RS[to],x1=a.t-.5,y1=a.k+.5,x2=z.t-.5,y2=z.k+.5,m=(x1+x2)/2;return `<path class="rsk-${hrtCat(a.k).k}" d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}"/>`;}).join('')}</svg>`:'';
  return `<div class="hrt-grid${on?' seek':''}" id="hrt-grid" role="group" aria-label="The research tree: six categories of ${RS_TIERS} tiers">${eras}${heads}${rows}${arcs}</div>`;
}
/* the technologies that ask for one of another category: [from, to] */
const hrtCross=()=>RS.filter(r=>r.x.length).flatMap(r=>r.x.map(x=>[x,r.i]));
function hrtMatch(i,W){const r=RS[i],x=helpFold([r.n,r.d,hrtCat(r.k).n,rsFxParts(r.fx).join(' '),hrtGives(i).map(g=>helpTxt(g[1])).join(' ')].join(' '));return W.every(w=>x.includes(w));}
/* one tier, as it hangs together: what comes before, its four technologies, the milestone they open, what follows */
function hrtTier(n,k,t,now){
  const T=hrtCat(k),gates=rsGates(k,t),ids=[1,2,3,4].map(s=>rsIdx(k,t,s)),ms=rsIdx(k,t,0),p=n&&rsOf(n),d=p?rsDone(rsBitsOf(p)):null,after=hrtCross().filter(([f])=>RS[f].k===k&&RS[f].t===t);
  const before=[t>1?`<li>${hrtAt(k,t-1,`All of Tier ${roman(t-1)}`)}</li>`:'<li>Nothing: this is where it starts</li>'].concat(gates.map(g=>`<li class="hrt-gate${d?rsGateMet(g,d,k,p.l)?' met':' not':''}">${esc(rsGateWords(g,k))}</li>`));
  return `<section class="hrt-tier rsk-${T.k}" id="hrt-tier" aria-labelledby="hrt-tier-h" tabindex="-1">
    <div class="hrt-tier-t"><h2 class="h2" id="hrt-tier-h">${rsIco(T.ico,22)} ${T.n}, Tier ${roman(t)}</h2><p class="hint">${esc(RS_ERAS[rsEraOf(t)][0])}${d?` · ${d[k][t]} of ${RS_PER} researched`:''}</p>
      <div class="hrt-step"><button type="button" class="btn ghost small-btn" data-act="hrt-cell" data-k="${k}" data-t="${t-1}"${t>1?'':' disabled'} aria-label="The tier before">← ${t>1?'Tier '+roman(t-1):'Start'}</button><button type="button" class="btn ghost small-btn" data-act="hrt-cell" data-k="${k}" data-t="${t+1}"${t<RS_TIERS?'':' disabled'} aria-label="The next tier">${t<RS_TIERS?'Tier '+roman(t+1):'End'} →</button></div></div>
    <div class="hrt-flow"><div class="hrt-col hrt-pre"><p class="lbl">First</p><ul>${before.join('')}</ul></div>
      <div class="hrt-col hrt-four"><p class="lbl">Then these four, in any order</p>${ids.map(i=>hrtCard(n,i,now)).join('')}</div>
      <div class="hrt-col hrt-one"><p class="lbl">Together they open the milestone</p>${hrtCard(n,ms,now)}<p class="hint">${t<RS_TIERS?`With all five, ${hrtAt(k,t+1,`Tier ${roman(t+1)}`)} opens.`:'The last technology of the category.'}</p>
        ${after.length?`<ul class="hrt-aft">${after.map(([f,to])=>`<li>${hrtLink(f)} is also needed for ${hrtLink(to)} in ${hrtCat(RS[to].k).n}</li>`).join('')}</ul>`:''}</div></div></section>`;
}
function hrtFound(n,now){
  const F=HRT_FX.find(x=>x[0]===HRT.fx),W=HRT.q.trim().length>=2?helpWords(HRT.q):[];if(!F&&!W.length)return '';
  const L=RS.filter(r=>(!F||F[2](r.fx,r))&&(!W.length||hrtMatch(r.i,W))).sort((a,b)=>a.t-b.t||a.k-b.k);
  return `<section class="hrt-found" aria-labelledby="hrt-found-h"><h2 class="h2" id="hrt-found-h">${F?esc(F[1]):'Found'}: ${L.length} ${L.length===1?'technology':'technologies'}</h2>${L.length?`<p class="hint">The cheapest to reach come first. They are marked on the tree above.</p><div class="hrt-list">${L.slice(0,HRT.all?720:24).map(r=>hrtCard(n,r.i,now,`${hrtCat(r.k).n} ${roman(r.t)} · ${r.cost} RC`)).join('')}</div>${L.length>24&&!HRT.all?`<button type="button" class="btn ghost" data-act="hrt-all">Show all ${L.length}</button>`:''}`:'<p>No technology does that. Try another word, or pick a group.</p>'}</section>`;
}
function hrtTreePage(n){
  const now=Date.now(),p=n&&rsOf(n),c=p?rsCount(rsBitsOf(p)):0;
  return `<div class="hrt">
    <p>Six categories, ${RS_TIERS} tiers each, five technologies a tier: ${fmt0(RS_N)} in all. Each tier needs the one before it, and every technology does something. ${n?p&&p.i?`<b>${esc(n.name)} has researched ${fmt0(c)}.</b>`:`${esc(n.name)} has no laboratory yet, and can read ahead here. <a href="#help/research">How research starts</a>.`:'Anyone may read ahead here.'}</p>
    <div class="hrt-tools"><label class="sr" for="hrt-q">Find a technology</label><input type="search" class="input" id="hrt-q" value="${esc(HRT.q)}" placeholder="Find a technology or an effect" autocomplete="off" maxlength="60">
      <div class="hrt-chips" role="group" aria-label="Show what does this">${HRT_FX.map(([k,l])=>`<button type="button" class="chip${HRT.fx===k?' on':''}" data-act="hrt-fx" data-v="${k}" aria-pressed="${HRT.fx===k}">${l}</button>`).join('')}</div></div>
    ${hrtGrid(n,now)}
    <div class="hrt-key"><span><i class="k-d"></i> Researched</span><span><i class="k-s"></i> Being studied</span><span><i></i> Still to do</span><span class="hrt-key-g">A dotted line over a tier: it also asks for progress in other categories</span>
      <button type="button" class="linkish small hrt-lk" data-act="hrt-links" aria-pressed="${HRT.links}">${HRT.links?'Hide':'Show'} the links between categories</button></div>
    ${hrtFound(n,now)}
    ${hrtTier(n,HRT.k,HRT.t,now)}
    <details class="hrt-x"><summary>The ${hrtCross().length} technologies that need one from another category</summary><ul>${hrtCross().map(([f,to])=>`<li>${hrtLink(to)} (${esc(hrtTierName(RS[to].k,RS[to].t))}) needs ${hrtLink(f)} (${esc(hrtTierName(RS[f].k,RS[f].t))})</li>`).join('')}</ul></details>
    <p class="help-more"><a href="#help/research">How research works</a> · <a href="#help/research-opens">What research opens</a></p></div>`;
}
/* ── a technology's page ── */
function hrtTechPage(n,i){
  const r=RS[i],now=Date.now(),T=hrtCat(r.k),st=hrtState(n,i,now),p=n&&rsOf(n),on=!!(p&&p.i),mat=rsMat(i),fx=rsFxParts(r.fx),G=hrtGives(i),X=hrtTakes(n,i),D=on&&!X.done?hrtDays(n,X,now):null;
  const d=p?rsDone(rsBitsOf(p)):null,price=on?rsPrice(n,i,now):r.cost,q=r.q||{},has=j=>p&&rsHas(rsBitsOf(p),j);
  const li=(ok,h)=>`<li class="${ok===null||!on?'':ok?'met':'not'}">${h}</li>`,need=[];
  if(r.t>1)need.push(li(d&&d[r.k][r.t-1]>=RS_PER,`All of ${hrtAt(r.k,r.t-1)}`));
  for(const g of rsGates(r.k,r.t))need.push(li(d&&rsGateMet(g,d,r.k,p&&p.l),esc(rsGateWords(g,r.k))));
  if(r.s===0)for(const s of [1,2,3,4]){const j=rsIdx(r.k,r.t,s);need.push(li(has(j),hrtLink(j)));}
  for(const x of r.x)need.push(li(has(x),`${hrtLink(x)} (${esc(hrtTierName(RS[x].k,RS[x].t))})`));
  for(const b of q.b||[])need.push(li(n?nationBuilt(n,b,now):null,`A ${BUILDINGS[b]?`<a href="#help/b-${b}">${esc(BUILDINGS[b].n)}</a>`:esc(b)}`));
  if(q.ct)need.push(li(n?cityList(n).length>=q.ct:null,`${q.ct} cities`));
  if(q.col)need.push(li(null,'A colony of your own'));
  if(q.c&&RS_CH[q.c])need.push(li(n?rsChSet(n).has(q.c):null,`<a href="#help/research-opens">${esc(RS_CH[q.c].n)}</a>, a Grand Challenge, completed`));
  const next=[];if(r.s>0)next.push(`With the other three of its tier, ${hrtLink(rsIdx(r.k,r.t,0))}`);else if(r.t<RS_TIERS)next.push(`Tier ${roman(r.t+1)}: ${[1,2,3,4].map(s=>hrtLink(rsIdx(r.k,r.t+1,s))).join(', ')}`);
  for(const [f,to] of hrtCross())if(f===i)next.push(`${hrtLink(to)} in ${hrtCat(RS[to].k).n}, which asks for it by name`);
  const cap=Object.keys(r.fx).filter(k=>RS_FX_CAP[k]&&RS_FX_WORDS[k]).slice(0,3).map(k=>{const v=RS_FX_CAP[k],u=RS_FX_UNIT[k];return `${RS_FX_WORDS[k]} ${RS_FX_NEG[k]?'−':'+'}${u===undefined?fmt1(v*100)+'%':u?v+' '+u[1]:v}`;});
  const art=rsArt(r.id),row=(l,v)=>`<div><dt>${l}</dt><dd>${v}</dd></div>`,sib=[1,2,3,4,0].map(s=>rsIdx(r.k,r.t,s)).filter(j=>j!==i),goal=rsGoalOf(n)===i;
  const byCat=RS_TRACKS.map((t,k)=>[t,X.list.filter(j=>RS[j].k===k)]).filter(x=>x[1].length);
  return `<div class="hrt hrt-one-p rsk-${T.k}">
    ${art?`<div class="hrt-pic">${art}<span class="hrt-pic-i">${rsIco(r.ico,40)}</span></div>`:''}
    <p class="hrt-tags"><span class="chip hrt-chip">${rsIco(T.ico,14)} ${hrtAt(r.k,r.t)}</span><span class="chip">${esc(RS_ERAS[rsEraOf(r.t)][0])}</span>${r.s===0?'<span class="chip hrt-gold">Milestone</span>':''}${st?`<span class="chip hrt-st s-${st}">${HRT_WORD[st]}</span>`:''}</p>
    <p class="hrt-d">${esc(r.d)}</p>
    <div class="hrt-do"><h2 class="h2">What it does</h2>${fx.length?`<ul>${fx.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p>No figure of its own.</p>'}${G.length?`<ul class="hrt-give">${G.map(([w,nm,to])=>`<li>${w}: <a href="#help/${to}">${nm}</a></li>`).join('')}</ul>`:''}
      ${cap.length?`<p class="hint">From the whole tree together, at most: ${esc(list(cap))}.</p>`:''}</div>
    <dl class="hrt-dl">${row('Price',`${price} Research Credits${price!==r.cost?` <span class="hint">(${r.cost} without your discounts)</span>`:''}`)}${row('Materials',Object.keys(mat).length?esc(costText(mat)):'None')}${row('Study',r.h?esc(fmtDur(on?rsStudyMs(n,i,now):r.h*3600e3))+(on&&Math.abs(rsStudyMs(n,i,now)-r.h*3600e3)>6e4?` <span class="hint">(${esc(fmtDur(r.h*3600e3))} as a rule)</span>`:''):'At once')}</dl>
    <div class="hrt-two"><section><h2 class="h2">What it needs</h2><ul class="hrt-need">${need.join('')||'<li>Nothing but its price</li>'}</ul></section>
      <section><h2 class="h2">What comes after</h2><ul>${next.map(x=>`<li>${x}</li>`).join('')||'<li>Nothing: it is the last of its category</li>'}</ul></section></div>
    ${X.done?`<p class="hrt-have">${esc(n.name)} has this technology.</p>`:`<section class="hrt-takes"><h2 class="h2">What it takes ${on?'from where you stand':'from the very start'}</h2>
      <dl class="hrt-dl">${row('Technologies',fmt0(X.list.length)+(X.list.length>1?' with this one':': only this one'))}${row('Research Credits',fmt0(X.rc))}${Object.keys(X.mat).length?row('Materials',esc(costText(X.mat))):''}${D?row('At your pace',`${D.d<1?'less than a day':'about '+fmt0(Math.ceil(D.d))+' days'} <span class="hint">at ${fmtAmt(D.v)} credits a day${D.by==='studies'?'; the studies take longest':''}</span>`):''}</dl>
      ${X.list.length>1?`<details class="hrt-x"><summary>The way there, category by category</summary>${byCat.map(([t,l])=>`<p class="hrt-way"><b class="rsk-${t.k}">${t.n}</b> ${l.map(j=>hrtLink(j)).join(', ')}</p>`).join('')}<p class="hint">Where a tier asks for progress in other categories, this is the cheapest way. You may choose others.</p></details>`:''}</section>`}
    <div class="row hrt-acts">${st==='open'||st==='poor'||st==='study'?`<button type="button" class="btn" data-act="hrt-go" data-v="${i}">Open it in the Research Lab</button>`:''}${n&&!X.done?`<button type="button" class="btn${st==='open'||st==='poor'||st==='study'?' ghost':''}" data-act="rs-goal" data-v="${goal?-1:i}" aria-pressed="${goal}">${goal?'Your goal · take it off':'Make this my goal'}</button>`:''}<button type="button" class="btn ghost" data-act="hrt-cell" data-k="${r.k}" data-t="${r.t}">See it on the tree</button>${n&&rgcOn()?`<button type="button" class="btn ghost" data-act="hrt-share" data-v="${i}">Share it in the chat</button>`:''}</div>
    <h2 class="h2">The rest of its tier</h2><div class="hrt-list">${sib.map(j=>hrtCard(n,j,now)).join('')}</div></div>`;
}
/* ── what research opens, in one place ── */
function hrtOpensPage(n){
  const blds=Object.entries(RS_BLD).filter(([b])=>BUILDINGS[b]).sort((a,b)=>RS_BY[a[1]].t-RS_BY[b[1]].t),now=Date.now();
  const inst=RS_INST.slice(1).map((x,j)=>{const [a,b,c]=RS_INST_NEED[j];return [n?rsInstName(n,j+1):x[0],c&&a===b&&b===c?`Tier ${roman(a)} in three categories`:`Tier ${roman(a)} in one category${b?`, Tier ${roman(b)} in ${b===c?'two others':'another'}`:''}`,x[1]];});
  return `<div class="hrt"><p>Most technologies change a figure. These open something you could not do before.</p>
    <h2 class="h2">Buildings</h2><div class="hbd-list">${blds.map(([b,id])=>hbdCard(b,n,`${RS_BY[id].n} · ${hrtTierName(RS_BY[id].k,RS_BY[id].t)}`)).join('')}</div>
    <h2 class="h2">Grander laboratories</h2><p>Your laboratory grows with your best three categories, and each step brings more Research Credits a day.</p>
    <table class="help-table"><thead><tr><th scope="col">Institution</th><th scope="col">Needs</th><th scope="col" class="num">Credits a day</th></tr></thead><tbody>${inst.map(([a,b,c])=>`<tr><th scope="row">${esc(cap1(a))}</th><td>${b}</td><td class="num">+${c}</td></tr>`).join('')}</tbody></table>
    <h2 class="h2">Grand Challenges</h2><p>National projects in stages, one at a time, paid for in materials.</p>
    <ul class="hrt-ch">${Object.values(RS_CH).map(c=>`<li><b>${esc(c.n)}</b> <span class="hint">${c.need.tier?esc(hrtTierName(c.need.tier[0],c.need.tier[1])):'Three whole categories'} · ${c.st} stages</span><p>${esc(c.d)}</p><p class="hrt-chx">${esc(rsFxParts(c.fx).join(', '))}</p></li>`).join('')}</ul>
    <h2 class="h2">Proposals for the Assembly</h2><ul>${Object.entries(RS_ASM_REQ).filter(([a,id])=>ASM_CATS[a]&&RS_BY[id]).map(([a,id])=>`<li>${esc(ASM_CATS[a].n||ASM_CATS[a].t||a)}: ${hrtLink(RS_BY[id].i)}</li>`).join('')}</ul>
    <p class="help-more"><a href="#help/research-tree">The research tree</a> · <a href="#help/research">How research works</a></p></div>`;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="hrt-"]');if(!el)return;const a=el.dataset.act;
  if(a==='hrt-cell'){HRT.k=+el.dataset.k;HRT.t=clamp(+el.dataset.t,1,RS_TIERS);const far=HLP.v!=='research-tree';
    if(far){location.hash='#help/research-tree';HRT.jump=true;return;}
    const step=!!el.closest('.hrt-step');render();const t=document.getElementById('hrt-tier');if(t&&!step){const r=t.getBoundingClientRect();if(r.top>innerHeight*.72||r.top<0)t.scrollIntoView({block:'start',behavior:mfxRM()?'auto':'smooth'});}return;}
  if(a==='hrt-fx'){HRT.fx=HRT.fx===el.dataset.v?'':el.dataset.v;HRT.all=false;render();return;}
  if(a==='hrt-links'){HRT.links=!HRT.links;render();return;}
  if(a==='hrt-share'){const r=RS[+el.dataset.v];if(!r)return;try{rgcHome();}catch(e2){}rgcOpen(true);requestAnimationFrame(()=>{const t=document.getElementById('rgc-x');if(t){t.value='/tech '+r.n;t.dispatchEvent(new Event('input',{bubbles:true}));t.focus({preventScroll:true});}});return;}
  if(a==='hrt-all'){HRT.all=true;render();return;}
  if(a==='hrt-go'){const i=+el.dataset.v;if(!S.nation||!RS[i])return;RSU.tab='tree';RSU.tr=RS[i].k;RSU.era=rsEraOf(RS[i].t);RSU.sel=i;go('research');}
});
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id!=='hrt-q')return;HRT.q=String(t.value||'').slice(0,60);HRT.all=false;clearTimeout(HRT.tm);HRT.tm=setTimeout(render,220);});
/*@lazy-end*/
