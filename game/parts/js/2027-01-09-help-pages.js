/* ───────── How to play: a page per topic (1 January 2027; docs/help.md) ─────────
   The guide was one page of 116 folded topics, 46,000 words long. Now #help is a front page (search, chapters with
   pictures, what matters to this nation now), and every topic, technology, building and check has a page and an address
   of its own, with a menu of the guide beside it. The topics themselves are written where they always were (HELP_EXT,
   helpBody); this part cuts the longest ones in parts (HELP_PART), puts the shortest together (HELP_GROUP), and draws
   them. The whole guide on one page is still there, at #help/all.
   HLP.v is the page that is open; helpPage chooses what draws it. */
/*@lazy help*/
/* parts of a long topic with a page of their own: a <!--part:key--> in its text sends what follows there */
const HELP_PART=[['city-build','Building, and the construction queue'],['city-upgrades','Upgrades and tiers'],['city-page','Finding your way on the Cities page'],
  ['rails','Roads, railways, canals and links'],['war-sieges','Sieges and the fall of a nation'],['war-cost','What a war costs'],['war-peace','Peace, allies and handing over land']];
Object.assign(HELP_SUM,{research:'The laboratory, its Research Credits, and how a technology is studied.',landing:'Land across the sea, when there is none left beside you.','terrain-specialties':'One building a city can add for the terrain it stands on.',
  delegate:'Who chairs the Regional Assembly, and for how long.',council:'Where the Delegates of all regions meet.',embassies:'A mission in another nation, and what it brings you both.','city-build':'One thing at a time in each city, and a queue for the rest.','city-upgrades':'Five upgrades from grey to gold, and what a building can become after them.',
  'city-page':'All your cities at once, and the keys that take you round.',rails:'Joining cities and land, what a link gives, and land that is cut off.','war-sieges':'How a capital or a city is besieged, and what happens when it falls.',
  'war-cost':'Materials, garrisons, weariness, war industry and the reports afterwards.','war-peace':'Allies in a war, who gets the land, and how to end it.'});
/* short topics that read as one page: the page's key, its title, and the topics on it in order */
const HELP_GROUP={land:{t:'Land, and claiming it',k:['land','pick-many']},'city-build':{t:'Building, and the construction queue',k:['city-build','construction-queue']},ventures:{t:'Joint ventures and enterprises',k:['ventures','jv-net','jv-trunk','enterprises']},
  wonders:{t:'The region’s wonders',k:['wonder','lighthouse','dam','hall','wonders5','mountain','renovation']},currency:{t:'Money: currencies, banknotes and exchange',k:['currency','banknotes']},
  market:{t:'The market boards',k:['market','nation-market']},airroutes:{t:'Airports and air routes',k:['airroutes','airskies']},gateway:{t:'The World Gateway and the Great Map',k:['gateway','greatmap']},
  'war-cost':{t:'What a war costs',k:['war-cost','rations']},npc:{t:'Computer nations',k:['npc','famine']},outfitters:{t:'The outfitters, lost places and the Map Room',k:['outfitters','maproom']},
  studios:{t:'The Studios',k:['studios','codebreaker']},settings:{t:'Settings',k:['settings','numbers']}};
const HELP_GSUM={wonders:'The seven great works a region builds together, and what each one gives.'};
/* topic → the page it is on, when that is not its own */
const HELP_IN={};for(const [g,G] of Object.entries(HELP_GROUP))for(const k of G.k)if(k!==g)HELP_IN[k]=g;
/* pages that are no topic: [title, one line, chapter] and what draws each */
const HELP_PG={
  'research-tree':{t:'The research tree',s:'Every technology on one screen: what it costs, does, needs and opens.',w:1,f:n=>hrtTreePage(n)},
  'research-opens':{t:'What research opens',s:'Buildings, grander laboratories, Grand Challenges and proposals.',f:n=>hrtOpensPage(n)},
  buildings:{t:'Every building',s:'What each one does, costs, needs and becomes.',f:n=>hbdListPage(n)},
  why:{t:'Why can’t I…?',s:'Pick what will not work, and see what is in the way.',f:n=>helpWhyPage(n,'')},
  new:{t:'What’s new',s:'What changed in the game lately, and where to read about it.',f:()=>helpNewPage()}};
const helpPgKeys=()=>Object.keys(HELP_PG);
/* where a topic's own page of the game is, for the button under its title */
const HELP_AT={cities:'cities','city-build':'cities','city-upgrades':'cities','city-page':'cities',war:'diplomacy','war-sieges':'map','war-cost':'diplomacy','war-peace':'diplomacy',rails:'map',land:'map',research:'research',airroutes:'airroutes',tax:'government',chat:''};
function helpAt(k){
  if(Object.hasOwn(HELP_AT,k))return HELP_AT[k];
  for(const [v,x] of Object.entries(HELP_FOR))if(x===k)return v;return '';
}
/* a long topic's parts, each with its own key; empty paragraphs the cuts leave go */
function helpSplit(body){
  for(const k of Object.keys(body)){const h=body[k];if(typeof h!=='string'||!h.includes('<!--part:'))continue;
    const P=h.split(/<!--part:([a-z0-9-]+)-->/),o={[k]:P[0]};for(let i=1;i<P.length;i+=2)o[P[i]]=(o[P[i]]||'')+P[i+1];
    for(const [x,v] of Object.entries(o))body[x]=v.replace(/<p>\s*<\/p>/g,'').trim();}
  if(body['tier-words']!==undefined){body['city-upgrades']=helpTiers()+`<details class="hrt-x"><summary>Every refit in words, with its price and lines</summary>${body['tier-words']}</details>`;delete body['tier-words'];}
}
/* which buildings can be refitted, as a table: each name leads to the building's own page, which has the lines */
function helpTiers(){
  const L=hbdKeys().filter(k=>Object.hasOwn(BTIER,k)&&bTier(k,2)).sort((a,b)=>BUILDINGS[a].n<BUILDINGS[b].n?-1:1),c=(k,t)=>{const T=bTier(k,t);return T?`${esc(T.n)}${T.gold?` <span class="hint">${T.gold} gold</span>`:''}`:'<span class="hint">–</span>';};
  const g=CX_UG.map((u,i)=>`<li class="hp-ug ug-${u.c}"><i></i><b>${cap1(u.c)}</b> +${Math.round(u.fx*100)}%</li>`).join('');
  return `<p>Buildings that make or boost something take five upgrades. Each adds a little more, and the last one brings a building to double strength.</p><ol class="hp-ugs">${g}</ol>
    <p>With all five, some buildings can be refitted to a higher tier. You choose a line, which stays as it is, and the five upgrades start again. The building keeps working meanwhile. Upkeep stays the same, and a building past tier I counts as gold wherever gold counts. Tiers III and IV ask for gold bars as well.</p>
    <div class="help-tw"><table class="help-table"><thead><tr><th scope="col">Building</th><th scope="col">Tier II</th><th scope="col">Tier III</th><th scope="col">Tier IV</th></tr></thead><tbody>${L.map(k=>`<tr><th scope="row"><a href="#help/b-${k}">${hbdName(k)}</a></th><td>${c(k,2)}</td><td>${c(k,3)}</td><td>${c(k,4)}</td></tr>`).join('')}</tbody></table></div>`;
}
/* the pages of the guide in their chapters, and a title for any of them */
const helpKeys=secs=>[...new Set(secs.map(x=>HELP_IN[x[0]]||x[0]))];
const helpPageT=(k,T)=>HELP_GROUP[k]?HELP_GROUP[k].t:HELP_PG[k]?HELP_PG[k].t:T[k]||'';
const helpPageS=(k,body)=>HELP_PG[k]?HELP_PG[k].s:HELP_GSUM[k]||helpSum(k,body[k]);
const helpA=(k,l,c)=>`<a href="#help/${k}"${c?` class="${c}"`:''}>${l}</a>`;
function helpPage(n,body,secs){
  helpSplit(body);
  if(HLP.cap){HLP.capRes={body,secs};return '';}
  if(HLP.v==='all')return `<div class="hp-one"><h1 class="hp-h">How to play, all of it</h1>${helpAllPage(n,body,secs)}</div>`;
  const T=Object.fromEntries(secs),chs=helpChapters(helpKeys(secs).concat(helpPgKeys())).filter(c=>c.k!=='more'||c.s.some(k=>!HELP_PG[k])),v=HLP.v,q=HLP.q.trim();
  const X=helpPageOf(n,v,body,T,chs),wide=!!(X&&X.w);
  if(!v&&q.length<2)return helpFront(n,body,T,chs);
  const main=q.length>=2?helpResults(n,q):X?X.h:`<h1 class="hp-h">That page is not in the guide</h1><p>It may have moved. Search for it, or start from <a href="#help">the front page</a>.</p>`;
  return `<div class="hp${wide&&q.length<2?' wide':''}">${helpSide(T,chs,X?X.ch:'',v)}<div class="hp-main" id="hp-main">${main}</div></div>`;
}
/* what draws an address: {h: its html, ch: its chapter, w: wide}; null when there is no such page */
function helpPageOf(n,v,body,T,chs){
  const home=HELP_IN[v]||v,ch=chs.find(c=>c.s.includes(home));
  if(HELP_PG[v])return {h:helpTop(v,HELP_PG[v].t,HELP_PG[v].s,ch)+HELP_PG[v].f(n)+helpEnd(n,v),ch:ch?ch.k:'',w:HELP_PG[v].w};
  if(Object.hasOwn(RS_BY,v))return {h:helpTop(v,esc(RS_BY[v].n),'',{k:'res',t:'Research'},['research-tree','The research tree'])+hrtTechPage(n,RS_BY[v].i)+helpEnd(n,v,1),ch:'res'};
  if(/^b-/.test(v)&&hbdOk(v.slice(2)))return {h:helpTop(v,hbdName(v.slice(2)),'',{k:'city',t:'Cities and buildings'},['buildings','Every building'])+hbdPage(n,v.slice(2))+helpEnd(n,v,1),ch:'city'};
  if(/^why-/.test(v)&&HWY_LIST.some(x=>x.k===v.slice(4)))return {h:helpTop(v,esc(whyT(HWY_LIST.find(x=>x.k===v.slice(4)))),'',null,['why','Why can’t I…?'])+helpWhyPage(n,v.slice(4)),ch:''};
  const c=/^ch-/.test(v)&&chs.find(c=>'ch-'+c.k===v);if(c)return {h:helpChapterPage(c,body,T),ch:c.k};
  if(ch&&(HELP_GROUP[home]||body[home]!==undefined))return {h:helpTopicPage(n,v,home,body,T,ch),ch:ch.k};
  return null;
}
/* ── the parts every page has ── */
function helpTop(k,t,s,ch,via){
  return `<nav class="hp-crumb" aria-label="Where you are"><a href="#help">How to play</a>${ch&&ch.k!=='more'?` <span aria-hidden="true">›</span> ${helpA('ch-'+ch.k,esc(ch.t))}`:''}${via?` <span aria-hidden="true">›</span> ${helpA(via[0],via[1])}`:''}</nav>
    <h1 class="hp-h" id="hh-${k}" tabindex="-1">${t}</h1>${s?`<p class="hp-lead">${esc(s)}</p>`:''}`;
}
/* the menu beside a page: a search box, the tools, the chapters with the open one unfolded. Behind a button on a phone */
function helpSide(T,chs,cur,v){
  const home=HELP_IN[v]||v;
  return `<nav class="hp-side" aria-label="The guide"><div class="hp-find"><label class="sr" for="help-q">Search the guide</label><input type="search" class="input" id="help-q" value="${esc(HLP.q)}" placeholder="Search the guide" autocomplete="off" spellcheck="false" maxlength="80"></div>
    <button type="button" class="btn ghost small-btn hp-menu-b" data-act="hlp-menu" aria-expanded="${HLP.menu}" aria-controls="hp-menu">Contents</button>
    <div class="hp-menu${HLP.menu?' open':''}" id="hp-menu"><ul class="hp-tools"><li><a href="#help">Front page</a></li>${['research-tree','buildings','why','new'].map(k=>`<li>${helpA(k,HELP_PG[k].t,v===k?'on':'')}</li>`).join('')}</ul>
    <ul class="hp-chs">${chs.map(c=>`<li${c.k===cur?' class="on"':''}>${helpA('ch-'+c.k,esc(c.t),'hp-ch-a')}${c.k===cur?`<ul>${c.s.map(k=>`<li><a href="#help/${k}"${k===home?' aria-current="page"':''}>${helpPageT(k,T)}</a></li>`).join('')}</ul>`:''}</li>`).join('')}</ul></div></nav>`;
}
/* under a page: was it useful, when it was last changed, a link to it, and where to ask */
function helpEnd(n,k,slim){
  const d=HELP_DATES[HELP_IN[k]||k]||HELP_DATES[k],v=slim?'':helpVote(k),stuck=HLP.stuck===k;
  return `<footer class="hp-end">${v}<p class="help-foot"><button type="button" class="linkish small" data-act="help-stuck" data-k="${k}" aria-expanded="${stuck}" aria-controls="hst-${k}">Still stuck?</button><button type="button" class="linkish small" data-act="help-link" data-k="${k}">Copy a link to this page</button>${Object.hasOwn(WIKI_PAGE,k)?`<a class="linkish small help-wiki" href="${wikiHref(WIKI_PAGE[k])}" target="_blank" rel="noopener noreferrer">Read on the wiki ↗</a>`:''}${d&&!slim?`<span class="hint">Updated ${esc(fmtDate(Date.parse(d)))}</span>`:''}</p>
    <div class="help-stuck" id="hst-${k}"${stuck?'':' hidden'}>${helpStuckHTML(n,k)}</div></footer>`;
}
function helpVote(k){
  if(!S.nation||!hvoOn())return '';const v=hvoOf(k);
  return `<div class="hp-vote" id="hp-vote" role="group" aria-label="Was this useful?"><span>${v?'Thank you. It goes to the people who write the guide.':'Was this useful?'}</span>${[[1,'Yes'],[-1,'No']].map(([x,l])=>`<button type="button" class="btn ghost small-btn${v===x?' on':''}" data-act="hlp-vote" data-k="${k}" data-v="${x}" aria-pressed="${v===x}">${l}</button>`).join('')}</div>`;
}
/* ── a topic ── */
function helpTopicPage(n,v,home,body,T,ch){
  const G=HELP_GROUP[home],keys=(G?G.k:[home]).filter(k=>body[k]!==undefined),at=helpAt(home),lab=at?navLabel(at):'',tips=HELP_TIPS[v]&&G&&v!==home?HELP_TIPS[home]||HELP_TIPS[keys[0]]:HELP_TIPS[home]||HELP_TIPS[keys[0]];let i=0;const heads=[],name=helpTxt(G?G.t:T[home]);
  /* headings: the page's title is the h1, topics of a group h2, their own subheadings under them; each gets an id */
  const lvl=(k,first)=>String(body[k]||'').replace(/^\s*<h3[^>]*>([\s\S]*?)<\/h3>/,(m,t)=>first&&helpTxt(t)===name?'':m).replace(/<h3 class="help-h3"([^>]*)>([\s\S]*?)<\/h3>/g,(m,a,t)=>{const id='hs-'+(++i),h=keys.length>1&&!first?3:2;if(h===2)heads.push([id,helpTxt(t)]);return `<h${h} class="help-h3" id="${id}" tabindex="-1"${a}>${t}</h${h}>`;}).replace(/<p>([\s\S]*?)<\/p>/g,(m,x)=>x.length>520?helpAir(x).map(y=>`<p>${y}</p>`).join(''):m);
  const secs=keys.map((k,j)=>{const own=j>0||k!==home,tab=helpTable(k,n);let h='';if(own&&keys.length>1){heads.push(['hh-'+k,helpTxt(T[k])]);}
    h=lvl(k,j===0&&!own);const fy=n?(()=>{try{return helpForYou(n,k);}catch(e){return '';}})():'';
    return `<section class="help-sec hp-sec hs-open" id="help-${k}" data-k="${k}"${own?` aria-labelledby="hh-${k}"`:''}>${own?`<h2 class="h2 hp-h2" id="hh-${k}" tabindex="-1">${T[k]}</h2><p class="hp-sum">${esc(helpSum(k,body[k]))}</p>`:''}${j?helpShot(k):''}<div class="help-b" id="hb-${k}">${fy}${tab&&HELP_TAB[k].a==='top'?tab:''}${h||'<p class="hint">Nothing to say about this here yet.</p>'}${tab&&HELP_TAB[k].a!=='top'?tab:''}</div></section>`;});
  const rel=[...new Set((tips&&tips.r||[]).map(k=>HELP_IN[k]||k))].filter(k=>k!==home&&(T[k]||HELP_GROUP[k]||HELP_PG[k])).slice(0,4),why=HWY_LIST.filter(x=>x.to===home||keys.includes(x.to)).slice(0,4);
  const prev=ch.s[ch.s.indexOf(home)-1],next=ch.s[ch.s.indexOf(home)+1];
  return `${helpTop(home,G?G.t:T[home],helpPageS(home,body),ch)}
    ${at&&n?`<p class="hp-go"><button type="button" class="btn small-btn" data-act="go" data-v="${at}">${lab?`Open the ${esc(lab)} page`:'Open the page in the game'}</button></p>`:''}
    ${tips&&tips.s?`<div class="hp-short"><p class="lbl">In short</p><ul>${tips.s.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
    ${helpShot(keys[0])}
    ${heads.length>2?`<nav class="hp-toc" aria-label="On this page"><p class="lbl">On this page</p><ul>${heads.map(([id,t])=>`<li><a href="#${id}" data-act="hlp-at" data-id="${id}">${esc(t)}</a></li>`).join('')}</ul></nav>`:''}
    ${secs.join('')}
    ${why.length?`<div class="hp-why"><p class="lbl">Something will not work?</p><ul>${why.map(x=>`<li>${helpA('why-'+x.k,esc(whyT(x)))}</li>`).join('')}</ul></div>`:''}
    ${rel.length?`<div class="hp-rel"><p class="lbl">Read next</p><ul>${rel.map(k=>`<li>${helpA(k,helpPageT(k,T))}<span>${esc(helpPageS(k,body))}</span></li>`).join('')}</ul></div>`:''}
    ${helpEnd(n,home)}
    <nav class="hp-pn" aria-label="More of this chapter">${prev?helpA(prev,`← ${helpPageT(prev,T)}`):'<span></span>'}${next?helpA(next,`${helpPageT(next,T)} →`):''}</nav>`;
}
/* a long paragraph in shorter ones, cut between sentences: never inside a tag, brackets or quotation marks */
function helpAir(x){
  const o=[],full=x.length;let at=0,len=0,deep=0,par=0;
  for(let i=0;i<full;i++){const c=x[i];
    if(c==='<'){const e=x.indexOf('>',i),t=x.slice(i,e+1);if(e<0)break;if(t[1]==='/')deep--;else if(!/^<(?:br|img|input)|\/>$/.test(t))deep++;i=e;continue;}
    len++;if(c==='('||c==='“')par++;else if(c===')'||c==='”')par--;
    if(len>=230&&!deep&&par<=0&&/[.?]/.test(c)&&/^ (?:<[^>]+>)?[A-Z“]/.test(x.slice(i+1,i+60))&&helpTxt(x.slice(i+1)).length>=150){o.push(x.slice(at,i+1));at=i+2;len=0;i++;}}
  o.push(x.slice(at));return o;
}
function helpCards(L,body,T){return `<ul class="hp-cards">${L.map(k=>`<li><a href="#help/${k}"><b>${helpPageT(k,T)}</b><span>${esc(helpPageS(k,body))}</span></a></li>`).join('')}</ul>`;}
function helpChapterPage(c,body,T){return `${helpTop('ch-'+c.k,esc(c.t),c.d,null)}${helpShot('ch-'+c.k)}${helpCards(c.s,body,T)}`;}
/* ── the front page ── */
function helpFront(n,body,T,chs){
  const now=n?helpNow(n):[],sup=supportBox(),first=helpSupTop();HLP.st=first;
  const ask=['why-claim','why-build','why-city','why-tech','why-war'].map(k=>HWY_LIST.find(x=>'why-'+x.k===k)).filter(Boolean).concat(HWY_LIST).filter((x,i,a)=>a.indexOf(x)===i).slice(0,5);
  return `<div class="hp-front">
    <header class="hp-hero"><p class="eyebrow">Office of Public Information</p><h1 class="hp-h">How to play</h1><p>Every part of ${REGION}, in plain words. The figures here are the ones the game uses.</p>
      <div class="hp-find big"><label class="sr" for="help-q">Search the guide</label><input type="search" class="input" id="help-q" value="${esc(HLP.q)}" placeholder="Ask a question, or name a building or a technology" autocomplete="off" spellcheck="false" maxlength="80"></div>
      <p class="hp-ex">Try ${[['how do i get more land'],['why is my population shrinking'],['steam power']].map(([q])=>`<button type="button" class="linkish" data-act="hlp-ask" data-v="${q}">${q}</button>`).join(', ')}</p></header>
    ${first?sup:''}
    <ul class="hp-big">${[['research-tree','tree'],['buildings','blds'],['why','why'],['new','new']].map(([k,p])=>`<li><a href="#help/${k}">${helpThumb(p)}<b>${HELP_PG[k].t}</b><span>${esc(HELP_PG[k].s)}</span></a></li>`).join('')}</ul>
    ${now.length?`<section aria-labelledby="hp-now"><h2 class="h2" id="hp-now">For ${esc(n.name)} now</h2><ul class="hp-now">${now.map(([t,x,k])=>`<li>${helpA(k,`<b>${esc(t)}</b><span>${esc(x)}</span>`)}</li>`).join('')}</ul></section>`:''}
    <section aria-labelledby="hp-ch"><h2 class="h2" id="hp-ch">Chapters</h2><ul class="hp-tiles">${chs.map(c=>`<li><a href="#help/ch-${c.k}">${helpThumb('ch-'+c.k)}<b>${esc(c.t)}</b><span>${esc(c.d)}</span><em>${c.s.length} ${c.s.length===1?'page':'pages'}</em></a></li>`).join('')}</ul></section>
    <div class="hp-two"><section aria-labelledby="hp-wy"><h2 class="h2" id="hp-wy">Why can’t I…?</h2><ul class="hp-l">${ask.map(x=>`<li>${helpA('why-'+x.k,esc(cap1(x.t)))}</li>`).join('')}</ul><p>${helpA('why','All the checks →')}</p></section>
      <section aria-labelledby="hp-nw"><h2 class="h2" id="hp-nw">What’s new</h2><ul class="hp-l">${HELP_NEW.slice(0,5).map(x=>`<li>${helpA(x.k,esc(x.t))} <span class="hint">${esc(fmtDate(Date.parse(x.d)))}</span></li>`).join('')}</ul><p>${helpA('new','Everything that changed →')}</p></section></div>
    <p class="hint hp-more">${helpA('glossary','The game’s words')} · ${helpA('all','The whole guide on one page')} · <a href="${wikiHref('Edictum_Wiki')}" target="_blank" rel="noopener noreferrer">The players’ own Edictum Wiki ↗</a></p>
    ${first?'':sup}</div>`;
}
/* up to four things worth knowing about, from where the nation stands */
function helpNow(n){
  const now=Date.now(),o=[],add=f=>{try{const x=f();if(x&&o.length<4)o.push(x);}catch(e){}};
  add(()=>{const l=Object.values(cabOf(n)).filter(m=>m&&m.lo<20);return l.length?['A minister is plotting',`${l[0].nm} no longer trusts your government. What to do about it.`,'cab']:null;});
  add(()=>{const c=landCredits(n);return c>0?[`${fmt0(c)} land ${c===1?'credit':'credits'} to spend`,'Each one buys a hex beside your border.','land']:null;});
  add(()=>n.tax>=45?[`Income tax at ${Math.round(n.tax)}%`,'It slows your growth and keeps migrants away. How to bring it down.','tax']:null);
  add(()=>{const g=rsGoalOf(n);return g>=0?[`Your goal: ${RS[g].n}`,'What it still takes from here.',RS[g].id]:null;});
  add(()=>{const p=rsOf(n);if(!p||!p.i)return ['Start a laboratory','Research opens buildings, laws and 720 technologies. How it begins.','research'];const x=rsNextUp(n,now,rsBal(n,now));return x?[`Next in research: ${RS[x.i].n}`,rsFxParts(RS[x.i].fx).slice(0,2).join(', ')||'Ready to study.',RS[x.i].id]:null;});
  add(()=>{const T=territory(),mi=T.byId[myId()],have=cityList(n).filter(c=>!c.cq).length,may=Math.min(maxCities(T,mi),MAX_CITIES);return mi!==undefined&&may>have?['You may found another city',`${have} of ${may}. Where to put it, and what it costs.`,'cities']:null;});
  add(()=>{const M=mileOf(n);return M.next?[`Next milestone: ${fmtPopShort(M.next.p)} people`,'What your people need to get there.','pop']:null;});
  return o;
}
/* ── the checks ── */
const whyT=x=>`Why can’t I ${x.t}?`;
function helpWhyPage(n,k){
  const row=x=>`<li>${helpA('why-'+x.k,esc(cap1(x.t)))}</li>`;
  if(!k)return `<p>${n?`The guide looks at ${esc(n.name)} as it stands this moment and says what is in the way.`:'Once you have a nation, the guide looks at how it stands and says what is in the way.'}</p><ul class="hp-l hp-why-l">${HWY_LIST.map(row).join('')}</ul>`;
  const x=HWY_LIST.find(x=>x.k===k),r=n?hwyCheck(k,n):null,rows=r&&r.rows||[],T=r&&x.to?helpTxt(helpTitle(x.to)):'';
  return `${!n?'<p>Found a nation first: this page then checks it for you.</p>':rows.length?`<p class="hp-why-v ${r.ok?'ok':r.ok===false?'no':''}">${r.ok?'Nothing is in the way: it should work now.':r.ok===false?'This is in the way:':'Nothing the guide can see is in the way. Worth knowing:'}</p><ul class="hp-chk">${rows.map(y=>`<li class="${y.ok===false?'no':y.ok?'ok':''}"><b>${y.t}</b>${y.d?`<span>${y.d}</span>`:''}${y.to?` ${helpA(y.to,'Read how →','small')}`:''}</li>`).join('')}</ul>`:'<p>This could not be worked out just now. Try again in a moment.</p>'}
    <div class="row hrt-acts">${n&&x.v?`<button type="button" class="btn" data-act="go" data-v="${x.v}">${esc(x.b||'Open the page')}</button>`:''}${x.to?helpA(x.to,'Read the whole topic','btn ghost'):''}</div>
    <h2 class="h2">Something else?</h2><ul class="hp-l hp-why-l">${HWY_LIST.filter(y=>y.k!==k).map(row).join('')}</ul>`;
}
/* ── what changed ── */
function helpNewPage(){
  let m='';return `<p>The newest first. Every line leads to the page that explains it.</p>${HELP_NEW.map(x=>{const t=new Date(x.d),h=t.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}),b=h!==m?`<h2 class="h2">${h}</h2>`:'';m=h;return `${b}<article class="hp-nw"><p class="hint">${esc(fmtDate(+t))}</p><h3>${helpA(x.k,esc(x.t))}</h3><p>${esc(x.x)}</p></article>`;}).join('')}`;
}
/* ── pictures: taken from the game itself (tools/help-shots.mjs), light and dark; the numbers on one are explained under
   it, in words the page translates and a screen reader reads ── */
const helpImg=(k,P,alt)=>`<img class="hps-l" src="/help/${k}-light.webp" width="${P.w}" height="${P.h}" alt="${esc(alt)}" loading="lazy" decoding="async"><img class="hps-d" src="/help/${k}-dark.webp" width="${P.w}" height="${P.h}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
function helpShot(k){
  const P=Object.hasOwn(HELP_PICS,k)?HELP_PICS[k]:null;if(!P||P.th)return '';
  return `<figure class="hps${P.w<520?' slim':''}"><div class="hps-s"><div class="hps-i">${helpImg(k,P,P.a)}${(P.p||[]).map((p,i)=>`<span class="hps-n" style="left:${p[0]}%;top:${p[1]}%" aria-hidden="true">${i+1}</span>`).join('')}</div></div>
    <figcaption>${P.c?`<p>${esc(P.c)}</p>`:''}${P.p&&P.p.length?`<ol>${P.p.map(p=>`<li>${esc(p[2])}</li>`).join('')}</ol>`:''}</figcaption></figure>`;
}
function helpThumb(k){const P=Object.hasOwn(HELP_PICS,k)?HELP_PICS[k]:null;return P?`<span class="hp-th">${helpImg(k,P,'')}</span>`:'<span class="hp-th none"></span>';}
/* ── searching ── */
const HELP_STOP=new Set('a an the i im my me we our you your is are am was do does did doing can cant could will would should how what whats why when where who which to of for in on at with and or it its be been if so then there get getting have has had not no dont wont this that these from by as about much many make any some into up out still really please more most best way'.split(' '));
const HELP_SYN={money:['currency','tax','trade'],cash:['currency','trade'],rich:['prosperity','trade'],army:['brigade','war'],soldiers:['army'],troops:['army'],citizens:['population'],people:['population'],population:['people'],tech:['technology','research'],technology:['research'],technologies:['research'],science:['research'],plane:['airport'],planes:['airport'],flight:['airport'],ship:['harbour','navy'],ships:['harbour','navy'],boat:['harbour'],spy:['agent'],tile:['hex'],tiles:['hex'],territory:['land'],hex:['land'],expand:['claim','land'],guild:['alliance'],clan:['alliance'],friends:['alliance','goodwill'],vote:['assembly'],election:['vote','delegate'],taxes:['tax'],delete:['dissolve'],quit:['dissolve','holiday'],vacation:['holiday'],premium:['club','shop'],pay:['shop'],buy:['shop','trade'],starving:['food','famine'],hungry:['food'],hunger:['food'],login:['sign'],password:['sign'],happy:['happiness'],angry:['happiness'],jobs:['unemployment'],moon:['space'],rocket:['space'],upgrade:['tier'],slow:['hours'],cheat:['report'],rules:['moderator'],sell:['trade','market'],attack:['war'],defend:['fortify','war'],invade:['war'],peace:['truce'],rename:['name'],capital:['city'],level:['upgrade','tier'],queue:['builder']};
const helpFlat=s=>' '+helpFold(String(s||'')).replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ')+' ';
const helpStem=w=>w.length>4?w.replace(/ies$/,'y').replace(/(?:ings?|ed|es|s)$/,''):w;
function helpAskWords(q){const a=helpFlat(q).trim().split(' ').filter(Boolean),b=a.filter(w=>!HELP_STOP.has(w)&&w.length>1);return [...new Set((b.length?b:a).map(helpStem))].filter(w=>w.length>1).slice(0,8);}
const helpMarkWords=q=>helpAskWords(q).filter(w=>w.length>2);
/* every page as a searcher sees it: its name, the questions it answers, its line, its words. Names and questions of the
   technologies and buildings never change while the game is open, so those are made once */
function helpDocs(){
  if(!HLP.ri){
    const d=(k,g,t,s,q,x)=>({k,g,t,s,T:helpFlat(t),Q:q?q.map(helpFlat):[],S:helpFlat(s),x:x?helpFlat(x):''});
    HLP.ri=RS.map(r=>d(r.id,'tech',r.n,rsFxParts(r.fx).join(', '),null,r.d+' '+hrtCat(r.k).n+' '+hrtGives(r.i).map(g=>helpTxt(g[1])).join(' ')))
      .concat(hbdKeys().map(k=>d('b-'+k,'bld',BUILDINGS[k].n,BUILDINGS[k].d,null,Object.values(Object.hasOwn(BTIER,k)?BTIER[k]:{}).map(T=>T.n+' '+Object.values(T.lines).map(L=>L.n).join(' ')).join(' '))))
      .concat(HWY_LIST.map(x=>d('why-'+x.k,'why',whyT(x),'',[x.t].concat(x.q||[]),'')))
      .concat(Object.entries(HELP_PG).map(([k,P])=>d(k,'top',helpTxt(P.t),P.s,null,'')));
    HLP.mk=d;}
  const I=helpIndex();if(HLP.rt&&HLP.rt.I===I)return HLP.rt.L;
  const L=I.map(s=>HLP.mk(s.k,'top',s.t,helpSum(s.k,s.x),(HELP_TIPS[s.k]||{}).q,s.x)).concat(HLP.ri);HLP.rt={I,L};return L;
}
/* ranked: what the words hit (a name most, then a question, its line, its text), rarer words counting for more */
function helpSeek(q){
  const W=helpAskWords(q);if(!W.length)return [];const D=helpDocs(),F=helpFlat(q),f=F.trim(),N=D.length;
  /* a word as it starts one; city finds cities too */
  const has=(s,w)=>s.includes(' '+w)||w.length>3&&w.endsWith('y')&&s.includes(' '+w.slice(0,-1)+'ies'),W2=W.map(w=>[w,(HELP_SYN[w]||HELP_SYN[w+'s']||[]).map(helpStem)]),df=W.map(w=>D.reduce((n,d)=>n+(has(d.T,w)||has(d.S,w)||has(d.x,w)?1:0),0)),idf=df.map(n=>clamp(Math.log((N+1)/(n+1))/3,.5,1.6));
  const out=[];
  for(const d of D){let s=0,hit=0,name=0;
    const one=(w)=>{let v=0;if(has(d.T,w)){v+=12;if(d.T.includes(' '+w+' '))v+=3;}if(d.Q.some(x=>has(x,w)))v+=6;if(has(d.S,w))v+=3;if(d.x){let n=0,i=-1;while((i=d.x.indexOf(' '+w,i+1))>=0&&n<6)n++;v+=n*.8;}return v;};
    W2.forEach(([w,syn],i)=>{let v=one(w);if(v>=12)name++;if(!v)for(const y of syn)v=Math.max(v,one(y)*.45);if(v){hit++;s+=v*idf[i];}});
    if(!hit||hit<W.length&&(d.g!=='top'&&d.g!=='why'||hit*2<W.length))continue;
    if(d.g==='tech'&&!name&&hit<W.length)continue;
    if(d.T.trim()===f)s+=60;else if(d.T.startsWith(F.trimEnd()))s+=24;else if(f.length>4&&d.T.includes(f))s+=12;
    let qb=0;for(const x of d.Q){const n=W.filter(w=>has(x,w)).length,l=helpAskWords(x).length;if(n)qb=Math.max(qb,20*n*n/(W.length*Math.max(l,W.length)));}s+=qb;
    if(hit===W.length)s*=1.5;if(d.g==='tech')s*=.9;
    out.push({k:d.k,g:d.g,t:d.t,s:d.s,v:s,hit});}
  return out.sort((a,b)=>b.v-a.v);
}
function helpSnip(k,q){
  const s=helpIndex().find(x=>x.k===k);if(!s)return '';const W=helpMarkWords(q),f=helpFold(s.x);let at=-1;for(const w of W){const m=new RegExp('(?:^|[^\\p{L}])('+w.replace(/[^\p{L}\p{N}]/gu,'')+')','u').exec(f);if(m){at=m.index;break;}}
  if(at<0)return '';let a=Math.max(0,at-50);if(a)a=Math.min(at,s.x.indexOf(' ',a)+1||at);const e=s.x.indexOf(' ',at+125),x=s.x.slice(a,e<0?s.x.length:e);return (a?'…':'')+x.trim()+'…';
}
function helpResults(n,q){
  const R=helpSeek(q),by=g=>R.filter(x=>x.g===g),best=R[0],li=(x,sub)=>`<li><a href="#help/${x.k}" data-act="hlp-hit"><b>${esc(x.t)}</b>${sub?`<span>${sub}</span>`:''}</a></li>`,W=helpMarkWords(q);
  const top=by('top'),near=top.filter(x=>x.v>=(top[0]?top[0].v:0)*.12),tech=by('tech'),bld=by('bld'),why=by('why').filter(x=>x.v>=(best?best.v:0)*.3),all=HLP.more===q;
  hvoMiss(R.length?'':q);
  const order=[['why',why.length?`<section><h2 class="h2">Check it</h2><ul class="hp-rl">${why.slice(0,3).map(x=>li(x,'The guide looks at your nation and says what is in the way.')).join('')}</ul></section>`:'',why[0]],
    ['top',near.length?`<section><h2 class="h2">In the guide</h2><ul class="hp-rl">${near.slice(0,all?60:8).map(x=>li(x,helpMarkHTML(helpSnip(x.k,q)||x.s,W.length?W:['\u0000']))).join('')}</ul>${near.length>8&&!all?`<button type="button" class="btn ghost small-btn" data-act="hlp-more">${near.length-8} more</button>`:''}</section>`:'',top[0]],
    ['tech',tech.length?`<section><h2 class="h2">Technologies</h2><ul class="hp-rl two">${tech.slice(0,8).map(x=>li(x,esc(x.s||hrtTierName(RS_BY[x.k].k,RS_BY[x.k].t)))).join('')}</ul>${tech.length>8?`<p><button type="button" class="linkish" data-act="hlp-tree" data-v="${esc(q)}">See all ${tech.length} on the tree</button></p>`:''}</section>`:'',tech[0]],
    ['bld',bld.length?`<section><h2 class="h2">Buildings</h2><ul class="hp-rl two">${bld.slice(0,8).map(x=>li(x,esc(helpFirst(x.s)))).join('')}</ul></section>`:'',bld[0]]].filter(x=>x[1]).sort((a,b)=>(b[2]?b[2].v:0)-(a[2]?a[2].v:0));
  return `<div class="hp-res" id="help-res"><h1 class="hp-h">“${esc(q)}”</h1><p class="hint" role="status">${R.length?`${near.length+tech.length+bld.length+why.length} results`:'Nothing in the guide answers that.'}</p>
    ${R.length?order.map(x=>x[1]).join(''):`<p>Try fewer or other words, or ask a person: a mentor often answers within minutes.</p>${helpStuckHTML(n,'start')}`}
    <p class="hint"><a href="${wikiSearch(q)}" target="_blank" rel="noopener noreferrer">Search the players’ wiki for “${esc(q)}” ↗</a></p></div>`;
}
/* the same, for the game's own search (Ctrl/Cmd + K): at most six lines, none it has already */
/*@lazy-view*/
function helpQuick(q,have,i0){
  const out=[],G={top:'How to play',tech:'Technologies',bld:'Buildings',why:'How to play'};let i=i0;
  for(const x of helpSeek(q)){if(have.has('help:'+x.k)||x.g==='top'&&x.hit<helpAskWords(q).length)continue;
    out.push({v:'helpq:'+x.k,l:x.g==='top'?`${x.t} · ${x.s}`:x.g==='tech'?`${x.t} · ${x.s||hrtCat(RS_BY[x.k].k).n}`:x.g==='bld'?`${x.t} · in How to play`:x.t,g:G[x.g],s:5,i:i++});if(out.length>=6)break;}
  return out;
}
/* ── the panel beside a page ── */
/*@lazy-view*/
function helpPanelDraw(){
  const P=HLP.pn;if(!P)return;let el=document.getElementById('hlp-pn');const n=S.nation,k=HELP_IN[P.k]||P.k;
  if(!el){el=document.createElement('aside');el.id='hlp-pn';el.className='hlp-pn help';el.setAttribute('role','dialog');el.setAttribute('aria-labelledby','hlp-pn-h');document.body.appendChild(el);}
  const v0=HLP.v,q0=HLP.q,s0=HLP.stuck;let h='',t='';
  try{let r=null;HLP.cap=true;try{helpBody(n);r=HLP.capRes;}finally{HLP.cap=false;HLP.capRes=null;}
    const T=Object.fromEntries(r.secs),chs=helpChapters(helpKeys(r.secs).concat(helpPgKeys())),X=helpPageOf(n,P.k,r.body,T,chs);h=X?X.h:'';}catch(e){h='';}finally{HLP.v=v0;HLP.q=q0;HLP.stuck=s0;}
  if(!h){helpPanelClose();helpRoute(P.k);return;}
  /* its own copies of the page's ids, so nothing on the page behind it is mistaken for them */
  h=h.replace(/ id="hh-[^"]*"/,' id="hlp-pn-h"').replace(/<nav class="hp-(?:crumb|pn|toc)"[\s\S]*?<\/nav>/g,'').replace(/<p class="hp-go">[\s\S]*?<\/p>/,'').replace(/<footer class="hp-end">[\s\S]*<\/footer>/,'');
  el.innerHTML=`<div class="hlp-pn-b"><span class="lbl">How to play</span>${P.back&&P.back.length?'<button type="button" class="linkish small" data-act="hlp-pn-back">← Back</button>':''}<a class="linkish small" href="#help/${P.k}" data-act="hlp-pn-full">Open the full page</a><button type="button" class="hlp-pn-x" data-act="hlp-pn-x" aria-label="Close the guide">×</button></div><div class="hlp-pn-in">${h}</div>`;
  const hd=document.getElementById('hlp-pn-h');if(hd)try{hd.setAttribute('tabindex','-1');hd.focus({preventScroll:true});}catch(e){}
  const at=k!==P.k&&el.querySelector('#hh-'+CSS.escape(P.k));el.querySelector('.hlp-pn-in').scrollTop=at?at.offsetTop-12:0;
}
function helpPanelClose(){const el=document.getElementById('hlp-pn'),f=HLP.pn&&HLP.pn.from;if(el)el.remove();HLP.pn=null;if(f&&f.isConnected)try{f.focus({preventScroll:true});}catch(e){}else{const b=document.querySelector('.hlp-q');if(b)try{b.focus({preventScroll:true});}catch(e){}}}
document.addEventListener('click',e=>{
  const pn=e.target.closest&&e.target.closest('#hlp-pn');
  if(pn){const a=e.target.closest('a[href^="#help/"]'),b=e.target.closest('[data-act]'),act=b&&b.dataset.act;
    if(act==='hlp-pn-x'){helpPanelClose();return;}
    if(act==='hlp-pn-full'){e.preventDefault();const k=HLP.pn.k;HLP.pn.from=null;helpPanelClose();helpRoute(k);return;}
    if(act==='hlp-pn-back'){HLP.pn.k=HLP.pn.back.pop();helpPanelDraw();return;}
    const to=a?a.getAttribute('href').slice(6):act==='help-to'?(/^help-([a-z0-9-]+)$/.exec(b.dataset.id||'')||[])[1]:'';
    if(to){e.preventDefault();e.stopPropagation();(HLP.pn.back=HLP.pn.back||[]).push(HLP.pn.k);HLP.pn.k=to;helpPanelDraw();return;}
    if(act&&/^hrt-cell$/.test(act)){HLP.pn.from=null;helpPanelClose();}
    if(act==='go')helpPanelClose();return;}
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='hlp-menu'){HLP.menu=!HLP.menu;const m=document.getElementById('hp-menu');if(m)m.classList.toggle('open',HLP.menu);el.setAttribute('aria-expanded',String(HLP.menu));return;}
  if(a==='hlp-at'){e.preventDefault();helpGo(el.dataset.id);return;}
  if(a==='hlp-ask'){HLP.q=el.dataset.v;render();const i=document.getElementById('help-q');if(i)i.focus({preventScroll:true});return;}
  if(a==='hlp-hit'){HLP.mark=HLP.q.trim();return;}
  if(a==='hlp-more'){HLP.more=HLP.q.trim();render();return;}
  if(a==='hlp-tree'){HRT.q=el.dataset.v;HRT.fx='';location.hash='#help/research-tree';return;}
  if(a==='hlp-vote'){const k=el.dataset.k;const now=hvoSet(k,+el.dataset.v);const b=document.getElementById('hp-vote');if(b)b.outerHTML=helpVote(k);if(now===-1){HLP.stuck=k;const s=document.getElementById('hst-'+k);if(s)s.hidden=false;}const f=document.querySelector(`#hp-vote [data-v="${el.dataset.v}"]`);if(f)f.focus({preventScroll:true});return;}
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&HLP.pn&&document.getElementById('hlp-pn')){e.preventDefault();e.stopPropagation();helpPanelClose();}},true);
window.addEventListener('hashchange',()=>{if(HLP.pn)helpPanelClose();});
/*@lazy-end*/
