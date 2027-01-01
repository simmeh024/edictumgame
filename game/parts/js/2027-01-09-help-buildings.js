/* ───────── How to play: every building (1 January 2027; docs/help.md) ─────────
   #help/buildings lists them by kind; each has a page of its own, #help/b-<key>: its picture, what it does, costs, asks
   for and becomes. All of it is read from BUILDINGS, BTIER and the rules that price and unlock them, so a building added
   or retuned anywhere in the game is right here by itself. Buildings a nation gets only from a hidden story are left out
   until the game itself lists them (hbdKeys keeps to what the Build tab can show). */
/*@lazy help*/
const HBD={c:'',q:'',tm:0};
const HBD_CAT={prod:'Food, materials and goods.',soc:'People, learning, culture and daily life.',wealth:'The nation’s money. Priced partly in gold, or earning it.',def:'The army, the walls and the secret service.',won:'One of each per nation, and a little of everything.',lead:'Only for the kind of government each is named for.'};
const hbdOk=k=>Object.hasOwn(BUILDINGS,k)&&!BUILDINGS[k].hid;
function hbdKeys(){return Object.keys(BUILDINGS).filter(hbdOk);}
const hbdKind=k=>BUILDINGS[k].w?'won':BUILDINGS[k].c||'prod';
const hbdName=k=>esc(BUILDINGS[k].n);
/* how many of them a nation has, in all its cities */
function hbdHave(n,k,now){let c=0;try{for(const ct of cityList(n))for(const b of ct.b||[])if(b.k===k&&!(b.d>now))c++;}catch(e){}return c;}
/* what it asks for before it can be built: [[text, met or null]] */
function hbdNeeds(n,k,now){
  const B=BUILDINGS[k],o=[],at=bldUnlockAt(k),t=RS_BLD[k]&&RS_BY[RS_BLD[k]];
  if(B.lead)o.push([`A ${esc(LDR_BY[B.lead].n)} government: see <a href="#help/leadbld">Leadership buildings</a>`,n?ldrOf(n).includes(B.lead):null]);
  if(at>5)o.push([`${esc(fmtPopShort(at))} people`,n?popNow(n)>=at-1e-9:null]);
  if(t)o.push([`${hrtLink(t.i)}, a ${hrtCat(t.k).n} technology of Tier ${roman(t.t)}`,n?rsKnows(n,t.id):null]);
  for(const b of B.needB||[])if(BUILDINGS[b])o.push([`A <a href="#help/b-${b}">${hbdName(b)}</a> in any of your cities`,n?nationBuilt(n,b,now):null]);
  if(B.need&&NEED_TXT[B.need])o.push([esc(NEED_TXT[B.need]),null]);
  if(typeof TS_TYPES!=='undefined'&&Object.hasOwn(TS_TYPES,k))o.push([`A ${esc(TS_TYPES[k])} city: see <a href="#help/terrain-specialties">City terrain specialties</a>`,null]);
  return o;
}
function hbdCard(k,n,note){
  const B=BUILDINGS[k],art=bldArt(k),h=n?hbdHave(n,k,Date.now()):0;
  return `<a class="hbd-card opt${art?' has-art':''}" href="#help/b-${k}">${bldIco(k)}<span class="hbd-cb"><b>${esc(B.n)}</b><span class="hbd-cd">${esc(helpFirst(B.d))}</span><span class="hbd-cn">${esc(note||hbdNote(k))}${h?` · you have ${h===1?'one':fmt0(h)}`:''}</span></span>${art}</a>`;
}
function hbdNote(k){const B=BUILDINGS[k],at=bldUnlockAt(k),t=RS_BLD[k]&&RS_BY[RS_BLD[k]];return [t?'From research':at>5?'From '+fmtPopShort(at)+' people':'From the start',B.w||B.one?'one per nation':''].filter(Boolean).join(' · ');}
const helpFirst=x=>{const m=/^(.{12,150}?[.!?])(\s|$)/.exec(String(x||''));return m?m[1]:String(x||'').slice(0,140);};
function hbdListPage(n){
  const cats=BLD_CATS.filter(([c])=>hbdKeys().some(k=>hbdKind(k)===c)),W=HBD.q.trim().length>=2?helpWords(HBD.q):[];
  const ok=k=>(!HBD.c||hbdKind(k)===HBD.c)&&(!W.length||W.every(w=>helpFold(BUILDINGS[k].n+' '+BUILDINGS[k].d).includes(w)));
  const secs=cats.map(([c,l])=>{const L=hbdKeys().filter(k=>hbdKind(k)===c&&ok(k)).sort((a,b)=>bldUnlockAt(a)-bldUnlockAt(b)||(BUILDINGS[a].n<BUILDINGS[b].n?-1:1));
    return L.length?`<section aria-labelledby="hbd-${c}"><h2 class="h2" id="hbd-${c}">${esc(l)} <span class="cat-n">${L.length}</span></h2><p class="hint">${HBD_CAT[c]||''}</p><div class="hbd-list">${L.map(k=>hbdCard(k,n)).join('')}</div></section>`:'';}).join('');
  return `<div class="hbd">${helpShot('build')}<p>${fmt0(hbdKeys().length)} buildings, in the order they open. Tap one for its price, what it needs, and what it can become.</p>
    <div class="hrt-tools"><label class="sr" for="hbd-q">Find a building</label><input type="search" class="input" id="hbd-q" value="${esc(HBD.q)}" placeholder="Find a building, or what it makes" autocomplete="off" maxlength="60">
      <div class="hrt-chips" role="group" aria-label="Kind of building">${cats.map(([c,l])=>`<button type="button" class="chip${HBD.c===c?' on':''}" data-act="hbd-c" data-v="${c}" aria-pressed="${HBD.c===c}">${esc(l)}</button>`).join('')}</div></div>
    ${secs||'<p>No building matches. Try another word.</p>'}
    <p class="help-more"><a href="#help/city-build">Building and the construction queue</a> · <a href="#help/city-upgrades">Upgrades and tiers</a></p></div>`;
}
function hbdPrice(c,g){return esc(costText(c))+(g?`, ${g} gold ${g===1?'bar':'bars'}`:'');}
function hbdPage(n,k){
  const B=BUILDINGS[k],now=Date.now(),art=bldArt(k),need=hbdNeeds(n,k,now),h=n?hbdHave(n,k,now):0,row=(l,v)=>`<div><dt>${l}</dt><dd>${v}</dd></div>`;
  const list_=bMaterialCost({...B.cost}),mine=n?bCost(n,k):list_,same=JSON.stringify(mine)===JSON.stringify(list_),hrs=n?bHours(n,k):B.h;
  const tiers=Object.entries(Object.hasOwn(BTIER,k)?BTIER[k]:{}).map(([t,T])=>`<section class="hbd-tier"><h3>Tier ${TIER_ROMAN[t]||t}: ${esc(T.n)}</h3>
      <p class="hint">${esc(costText(bTierList(k,+t)))}${T.gold?`, ${T.gold} gold ${T.gold===1?'bar':'bars'}`:''} · ${esc(fmtDur(T.h*3600e3))} · needs ${bTierFrom(k,+t)>=5?'all five upgrades':bTierFrom(k,+t)+' upgrades'} of the tier before</p>
      <ul>${Object.values(T.lines).map(L=>`<li><b>${esc(L.full||L.n)}</b>: ${esc(L.d||L.s||'')}</li>`).join('')}</ul></section>`).join('');
  const back=Object.values(RS).filter(r=>(r.q.b||[]).includes(k)||r.fx.bx&&r.fx.bx[k]),opens=hbdKeys().filter(x=>(BUILDINGS[x].needB||[]).includes(k)),mile=MILESTONES.find(m=>(m.b||[]).includes(k));
  const near=hbdKeys().filter(x=>x!==k&&hbdKind(x)===hbdKind(k)).sort((a,b)=>Math.abs(bldUnlockAt(a)-bldUnlockAt(k))-Math.abs(bldUnlockAt(b)-bldUnlockAt(k))).slice(0,4);
  return `<div class="hbd hbd-one">
    ${art?`<div class="hbd-pic">${art}<span class="hrt-pic-i">${bldIco(k)}</span></div>`:`<div class="hbd-pic no-pic"><span class="hrt-pic-i">${bldIco(k)}</span></div>`}
    <p class="hrt-tags">${bldTag(k)}${B.w||B.one?'<span class="chip">One per nation</span>':''}${B.lead?`<span class="chip">${esc(LDR_BY[B.lead].n)} only</span>`:''}${h?`<span class="chip hrt-st s-done">You have ${h===1?'one':fmt0(h)}</span>`:''}</p>
    ${B.q?`<p class="hrt-d">${esc(B.q)}</p>`:''}
    <div class="hrt-do"><h2 class="h2">What it does</h2><p>${esc(B.d)}</p></div>
    <dl class="hrt-dl">${row(n&&!same?'Price for you':'Price',hbdPrice(mine,bGold(k))+(n&&!same?` <span class="hint">(${hbdPrice(list_,0)} as a rule)</span>`:''))}${row('Takes',esc(fmtDur(hrs*3600e3)))}${row('Opens',t_(k))}</dl>
    ${need.length?`<h2 class="h2">What it needs</h2><ul class="hrt-need">${need.map(([x,ok])=>`<li class="${ok===null?'':ok?'met':'not'}">${x}</li>`).join('')}</ul>`:''}
    ${B.w?'':`<h2 class="h2">What it becomes</h2><p>${B.ugx||B.res||B.prosper||B.growth||B.army?'Takes five upgrades, grey to gold, each adding a little more.':'Has no upgrades of its own.'}${tiers?' With all five, it can be refitted:':''} <a href="#help/city-upgrades">How upgrades work</a></p>${tiers}`}
    ${opens.length||back.length?`<h2 class="h2">What it leads to</h2><ul>${opens.map(x=>`<li><a href="#help/b-${x}">${hbdName(x)}</a> needs it</li>`).join('')}${back.length?`<li>Research: ${back.slice(0,12).map(r=>`${hrtLink(r.i)}${r.fx.bx&&r.fx.bx[k]?` makes it work ${fmt1(r.fx.bx[k]*100)}% harder`:' needs it'}`).join('; ')}${back.length>12?` and ${back.length-12} more`:''}</li>`:''}</ul>`:''}
    ${n?'<div class="row hrt-acts"><button type="button" class="btn" data-act="go" data-v="cities">Open the Cities page</button></div>':''}
    <h2 class="h2">More like it</h2><div class="hbd-list">${near.map(x=>hbdCard(x,n)).join('')}</div></div>`;
  function t_(k){const at=bldUnlockAt(k),t=RS_BLD[k]&&RS_BY[RS_BLD[k]];return t?`With ${hrtLink(t.i)}`:B.lead?'Under the right government':at>5?`At ${esc(fmtPopShort(at))} people${mile&&mile.t?`, as a ${esc(mile.t)}`:''}`:'From the start';}
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="hbd-c"]');if(!el)return;HBD.c=HBD.c===el.dataset.v?'':el.dataset.v;render();});
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id!=='hbd-q')return;HBD.q=String(t.value||'').slice(0,60);clearTimeout(HBD.tm);HBD.tm=setTimeout(render,220);});
/*@lazy-end*/
