/* ───────── How to play, rebuilt (2026-11-20) ─────────
   The guide had grown to some sixty sections and 20,000 words on one page, in the order the code had added them. Now:
   - chapters (HELP_CH): every section belongs to one; a section no chapter names goes to "More" at the end;
   - every section folds to its title and one line (HELP_SUM, or its first sentence). Which are open is kept on this
     device (HLP_KEY); a jump to a section (the contents, a search hit, a link, uxJump) opens it;
   - a search box that reads the text of every section and marks what it finds (helpHits, helpMarks), and the game's
     search (Ctrl/Cmd + K) finds the words of the guide too;
   - a link to every section (#help/<key>, which works before founding as well) and the chat command /help <topic>;
   - "For you now": the reader's own figures in the sections that explain them (helpForYou);
   - "Still stuck?": a support ticket that names the section (support.hs, counted on the admin's Help queries page),
     or a Help topic on the Community Board;
   - a "?" beside a page's title that opens the section about it (HELP_FOR), and game words explained where they
     appear (GLOSS, glossApply; Settings › Display turns that off);
   - small links out to the players' wiki (WIKI_PAGE): in the contents, under a section that has a page there, in
     "Still stuck?", and on a search that found nothing. The guide stays the game's own answer; nothing is read back
     in from the wiki, so a page that moves leaves a dead link and nothing more.
   What helpAfter adds to a drawn page (marks, glossary words, the "?") is taken off again by rpStrip before a redraw
   compares the page with the new markup. */
/*@lazy help*/
/* [key, title, topics, what it is about]. Every topic belongs to one chapter (test/help-page.mjs fails on a topic none
   names); a part that adds its topic to a chapter at the start may do so, and the chapter that names it here wins */
const HELP_CH=[
  ['first','Starting out',['start','early-game','tut','time','track','navigation-polish','glossary'],'What the game is, and your first days in it.'],
  ['rule','Edicts and government',['issues','cab','tax','works','leadbld','portraits','assembly','delegate','council'],'The decisions on your desk, your ministers, and the Assembly.'],
  ['land','Land and people',['land','pop','people','mig','giants','borders','landdeals','provinces','map-development','rails','landing'],'Claiming land, growing your people, and joining it all up.'],
  ['city','Cities and buildings',['cities','city-build','city-upgrades','buildings','city-page','capital','captured','terrain-specialties','cb3','statues','goldtown'],'Founding cities, and every building in them.'],
  ['res','Research',['research','research-tree','research-opens'],'The laboratory, and every technology in the tree.'],
  ['econ','Trade and money',['trade','market','supply','svc','warehouses','currency','gold','airroutes','gateway'],'Materials, markets, money, and airlines.'],
  ['map','The map',['inspect','rivers','seasons','skylines','newsmap','trade-routes'],'What the map shows, and how to read it.'],
  ['dip','Neighbours and alliances',['nb','npc','neighbours','gifts','embassies','reputation','ventures','alli'],'Friends, partners and the nations the computer runs.'],
  ['war','War and spies',['war','war-sieges','war-cost','war-peace','navy','spies','covert','bureau'],'Fighting, ending the fighting, and finding things out.'],
  ['far','Exploration and space',['exp','outfitters','deepsea','fleeting','digs','space-page','mission-control','space','belt'],'Expeditions, the sea floor, the Moon and beyond.'],
  ['reg','Your region',['world','chat','mentors','board','dispatch','flock','wonders'],'The people you share the map with, and what you build together.'],
  ['play','Games and events',['games','parpari','riddle','certamen','events'],'Competitions, duels and the calendar.'],
  ['look','Your nation’s image',['studios','flag-layers','nationpage','passport','achievements','museum'],'Flags, arms, notes, scripts, and how others see you.'],
  ['acct','Your account',['account-types','settings','access','stats','shop','invites','dormant','fading'],'Signing in, settings, and keeping your nation safe.']
];
/* one line for every section, shown when it is folded and above it when open */
const HELP_SUM={
  start:'What the game is, and the five things to do first.',
  'early-game':'The short main path of a new nation, and what opens as you go.',
  tut:'Every tutorial task, what it pays, and the ledger of ambitions.',
  time:()=>`Everything runs in real time, even while you are away. A game year passes every ${YEAR_MS/DAY===1?'day':fmt0(YEAR_MS/DAY)+' days'}.`,
  track:'The bell, a poster of your nation, the Region page and Statistics.',
  'navigation-polish':'Searching the game, keyboard keys, and pages that remember where you were.',
  glossary:'The game’s own words, a sentence each.',
  issues:'How edicts change your nation, why figures slow near their ends, crises and gambles.',
  cab:'Seven ministers, their skill and loyalty, retirement, and acting by decree.',
  portraits:'The engraved portraits of your leader and ministers, and changing them.',
  leadbld:'Twelve buildings that belong to kinds of government, and what happens when you lose one.',
  works:'Works that edicts build, the jobs they make, and unemployment.',
  assembly:'Your region’s Assembly: seats, proposals, votes, the rulebook and the Delegate.',
  pop:'How your population grows towards what your land can support, and the milestones on the way.',
  giants:'Room for billions: Vertical Farms, Arcologies, Orbital Habitats and the Moon.',
  mig:'Why people move between nations, and what changes the flow.',
  land:'Land credits, claiming hexes, how far you can reach, and land from the sea.',
  borders:'Agreeing a border with your neighbours, and swapping hexes under it.',
  landdeals:'Selling, swapping, giving and auctioning land, buying it back after a war, and land prices.',
  provinces:'Dividing your nation into provinces or states.',
  'map-development':'City production areas, transport links and annexing islands.',
  cities:'Founding cities, building in them, queues, upgrades and Factory tiers.',
  capital:'Making another of your cities the capital: what changes, and when it can be done.',
  trade:'The five resources, your stockpile, the Bureau’s market and trade deals.',
  market:'Who in your region can spare what, and offers that wait for an answer.',
  airroutes:'Airports, how far they reach, and the four kinds of route they fly.',
  warehouses:'Storage room for each resource, and Warehouses to add more.',
  svc:'The caches your surveyors find on your land every day.',
  supply:'Sending materials to another player, with a message.',
  currency:'Your currency, its banknotes and coins, and the Foreign Exchange Bureau.',
  inspect:'Click any hex to see its terrain, yields, holder and history.',
  rivers:'Rivers, lakes, seas and mountain ranges, and naming the ones on your land.',
  seasons:'The map follows the real calendar: seasons, snow and weather.',
  skylines:'Capitals drawn as skylines that grow with their people.',
  newsmap:'The day’s news pinned to the map, and lenses that colour it.',
  'trade-routes':'Trade routes on the map, blockades and naval escorts.',
  nb:'Your nearest neighbours, and goodwill from Hostile to Firm friends.',
  npc:'The computer-run nations: what they do, how they grow and when they fight.',
  gifts:'Postcards, banknotes and hampers that raise goodwill.',
  ventures:'Building something with a neighbour on your shared border.',
  alli:'Founding and joining alliances, renown, projects, treaties and pacts.',
  war:'Declaring war, attacking, handing over land, alliance wars and making peace.',
  navy:'The Blue-Water Navy and Coastal Batteries.',
  spies:'Agents, the twenty-sided die and what a mission can bring.',
  covert:'Covert operations against other nations, and their risks.',
  bureau:'Your agents’ specialities and experience, heat, and the Bureau’s departments.',
  exp:'Sending explorers to rumoured sites, and what they can find.',
  outfitters:'Upgrades for your explorers, and the lost places they can reach.',
  fleeting:'Finds that turn up and vanish across the region.',
  digs:'Field digs in the Museum: sites, collections and their rewards.',
  'space-page':'The Space page step by step, from the first edict to the Moon.',
  'mission-control':'Your space agency, its tests and its people.',
  space:'One Moon and one Mars that every region shares, and colonies on them.',
  belt:'Twenty thousand asteroids every nation shares.',
  world:'The regions of the known world, and moving your nation to another.',
  chat:'The region and World chats, quick commands, mentions and reporting.',
  board:'The Region board and the Community Board, and how to post.',
  dispatch:'The region’s daily newspaper, and what makes the news.',
  flock:'The platform your citizens and ministers post on.',
  games:'The weekly Games: events, scoring, training and hosting.',
  riddle:'A weekly riddle that points at one hex of your region.',
  certamen:'The weekly competition of every region: categories, entering, voting, prizes and the calendar.',
  wonder:'The region’s Great Statue, built together in ten phases.',
  lighthouse:'The second wonder, after the Statue: the Great Lighthouse.',
  dam:'The third wonder, after the Lighthouse: the Great Dam.',
  events:'Seasonal events, such as the Twenty-Five Lights at Christmas.',
  studios:'The Flag, Arms, Note and Script Studios: each part of your nation’s look on one screen.',
  'flag-layers':'Layers in the Flag Studio: emblems, stripes and borders over your flag.',
  nationpage:'How others see your nation’s page, and the order of its sections.',
  passport:'Entry stamps from every nation you visit, with land and designs for full pages.',
  achievements:'Achievements, prestige and ranks, and what they unlock.',
  museum:'Your Museum: halls, artefacts, collections and floors.',
  'account-types':'Guest and Registered Nations, and what linking a sign-in adds.',
  settings:'What you can change in Settings, holiday mode, and where each setting is kept.',
  stats:'Statistics and the Census: your figures, trends and ranks.',
  shop:'The Shop and the Chancery Club. Nothing sold there adds power.',
  invites:'Inviting friends, and what you both get when they play.',
  dormant:'When a nation falls dormant, and how it wakes.'
};
/*@lazy-end*/
/* the section about each page, for the "?" beside its title */
const HELP_FOR={nation:'start',issues:'issues',map:'land',cities:'cities',diplomacy:'nb',alliance:'alli',intel:'spies',trade:'trade',government:'cab',
  games:'games',museum:'museum',achievements:'achievements',passport:'passport',explore:'exp',world:'world',region:'track',stats:'stats',census:'stats',
  settings:'settings',customise:'studios',exchange:'currency',assembly:'assembly',dispatch:'dispatch',flock:'flock',space:'space-page',community:'board',
  shop:'shop',certamen:'certamen',christmas:'events'};
/* ── the Edictum Wiki, written by players ──
   The guide in here is the game's own answer and stays first. The wiki is a second place to look, so the links to it
   are small and never replace a section. WIKI_PAGE names only pages that exist: a section with no page shows no link,
   which is why this list is short. Add a key here when the wiki has a page for that section. */
const WIKI='https://edictum.fandom.com/wiki/';
const WIKI_PAGE={issues:'Edicts',cab:'Government',stats:'Bureau_of_Statistics',studios:'Nation_Customization'};
const wikiHref=p=>WIKI+encodeURIComponent(String(p||'')).replace(/%2F/g,'/');
const wikiSearch=q=>WIKI+'Special:Search?query='+encodeURIComponent(String(q||'').slice(0,80));
/* game words: [pattern, word, what it means, section] (patterns without capturing groups; matched whole-word, any case) */
const GLOSS=[
  ['land credits?','Land credit',()=>`Pays for one hex of land beyond your core of ${CORE_HEXES} hexes. Credits come with founding, cities, growth, milestones, achievements and more.`,'land'],
  ['Prosperity','Prosperity','Your nation’s wealth. Economic output follows its square, and at 100 it keeps climbing beyond the bar.','issues'],
  ['Productivity','Productivity','Multiplies your output per person, with no top. It grows a little every day while Education, Science and Economic Freedom average high.','issues'],
  ['Economic Freedom','Economic Freedom','How free your markets are. With Education and Science it makes Productivity grow.','issues'],
  ['goodwill','Goodwill',()=>`How another nation regards you, from −${GW_MAX} (Hostile) to +${GW_MAX} (Firm friends). Edicts, gifts, war and spying move it.`,'nb'],
  ['affinity','Affinity','How close a computer nation’s values are to yours, out of 100. It decides whether it joins your alliance, and stays.','alli'],
  ['readiness','Readiness','The points your army spends, one for each attack. They come back on the clock.','war'],
  ['brigades?','Brigade','The measure of an army’s strength, from your people, military score, defence spending, science, policies and supplies.','war'],
  ['mandate','Mandate',()=>`Points for acting by decree on the Government page, up to ${mdCap(S.nation)}. Approval refills them.`,'cab'],
  ['loyalty','Loyalty','How a minister feels about your government. Below 20 they plot: their skill counts half and they may resign.','cab'],
  ['stockpile','Stockpile','Your store of food, timber, iron, oil and goods. It pays for cities, buildings, expeditions and more.','trade'],
  ['milestones?','Milestone','A population size that unlocks buildings, cities, bonus land credits and new actions, such as declaring war.','pop'],
  ['veto(?:es|ed)?','Veto','Dismisses an edict and leaves your nation as it was.','issues'],
  ['crisis|crises','Crisis','An edict with a twelve-hour clock. When the clock runs out, the minister it names decides in your name.','issues'],
  ['renown','Renown','An alliance’s standing, earned by its members playing, trading and fighting together. It raises the alliance’s level.','alli'],
  ['captured cit(?:y|ies)','Captured city',()=>`A city taken in war, or a free city or tribe that joined you. Each nation may hold ${CQ_MAX}, more with a Hall of Keys.`,'captured'],
  ['truce','Truce','After peace, a time in which neither side may declare war again.','war'],
  ['Registered Nations?','Registered Nation','A nation linked to a Google, Discord, Microsoft or email sign-in. It can do everything, on every device.','account-types'],
  ['Guest Nations?','Guest Nation','A nation not yet linked to a sign-in. It plays on this device, and a few things wait until you link one.','account-types'],
  ['Chancery Club','Chancery Club',()=>`A paid membership: a desk for ${CAP_VIP} edicts instead of ${CAP_BASE}, seals, design presets and more. Nothing in it adds power.`,'shop'],
  ['dormant','Dormant',()=>`A nation whose founder has saved nothing for ${DORMANT_DAYS} days. It leaves the map until its founder comes back.`,'dormant'],
  ['migration','Migration',()=>`People moving towards richer, happier, freer and safer nations within ${MIG_RANGE} hexes. It bends growth but never rules it.`,'mig'],
  ['expeditions?','Expedition','Explorers sent to a rumoured site. A twenty-sided die decides what they find.','exp']
];
/* the titles of the sections HELP_FOR and GLOSS name that HELP_SECS has not */
const HELP_T={
  'account-types':'Account types',achievements:'Achievements and rank',assembly:'The Regional Assembly',
  board:'Message boards',captured:'Captured cities',certamen:'Certamen',
  currency:'Currencies and the Foreign Exchange Bureau',dispatch:'The Daily Dispatch',dormant:'Dormant nations',
  events:'Seasonal events',flock:'Flock',museum:'The Museum',passport:'The passport',settings:'Settings',
  shop:'The Shop and the Chancery Club','space-page':'The Space page, step by step',stats:'Statistics and the Census',
  studios:'The Studios'
};
const GLOSS_VIEWS=new Set(['help','nation','issues','government','diplomacy','alliance','trade','cities','stats','census','intel','explore','games','assembly','settings','world','region']);
/* words that tell a story, where a game word has its everyday meaning: an edict's matter, its motions and its ruling, the
   letters, and the rulings listed on a page. "A mental health crisis" there is no edict with a clock, and a fire brigade
   no measure of an army, so nothing in them is marked; the game's own lines on the same page (a crisis's clock, the
   veto's hint) still are. A piece of story inside a line of the game's own takes the class no-gl. */
const GLOSS_STORY='.issue-q,.opt-b>p:not([class]),.sk-fate-b>p:not([class]),.opt-odds,.gm-odds,.gm-verdict,.result-fx,.issue-recap,.ws-letter,.ws-file,.ws-out,.crs-recent li,.no-gl';
const HLP_KEY='edictum.help.open',GLOSS_KEY='edictum.gloss';
/* v: the page of the guide that is open: '' the front page, a topic, a technology, b-<building> and so on
   (docs/help.md); keep: a link chose it, so go('help') leaves it; focus: its title takes the focus once drawn */
const HLP={open:null,q:'',t:0,stuck:'',jump:'',cap:false,capRes:null,idx:null,plain:new Map(),v:'',keep:false,focus:false,mark:'',vote:{},menu:false};
VIEW_HASH_FN.help=()=>HLP.v?'help/'+HLP.v:'help';
function helpSet(v,at){HLP.v=v||'';HLP.keep=true;HLP.q='';HLP.menu=false;HLP.stuck='';if(!at)HLP.mark='';setTimeout(()=>{HLP.keep=false;},0);}
/* opens a page of the guide from anywhere; before a nation is founded the address leads the way */
function helpRoute(v){glossHide(true);if(!S.nation){location.hash='#help/'+v;return;}if(S.view==='help'&&HLP.v===v){window.scrollTo(0,0);return;}helpSet(v,1);HLP.focus=true;UXP.pending={view:'help',setup:null,target:''};uxCapture();go('help');}
function helpOpenSet(){if(!HLP.open){HLP.open=new Set();try{const a=JSON.parse(localStorage.getItem(HLP_KEY)||'[]');if(Array.isArray(a))for(const k of a.slice(0,120))if(typeof k==='string'&&/^[a-z0-9-]{1,40}$/.test(k))HLP.open.add(k);}catch(e){}}return HLP.open;}
function helpOpenSave(){try{localStorage.setItem(HLP_KEY,JSON.stringify([...helpOpenSet()].slice(0,120)));}catch(e){}}
/* The guide is a file of its own (lazy section help: helpBody and all it draws with), fetched when the Help page opens,
   when the game's search opens, or when a chat shows or asks for a section. What works before that stays here: the "?"
   beside a page's title, the game words and links to a section. helpReady() says whether the file is in; if not it
   fetches it, and calls then once it is (the page is drawn again anyway: lzLoad). After a failed download it waits for
   the reader to try again on the Help page. */
const HLR=new Set();
function helpReady(then){
  if(LZ.mods.help)return true;if(LZ.bad.help)return false;
  if(then)HLR.add(then);
  if(!LZ.ld.help)lzLoad('help').then(()=>{const l=[...HLR];HLR.clear();for(const f of l)try{f();}catch(e){}},()=>HLR.clear());
  return false;
}
/*@lazy help*/
/*@lazy-view*/
function helpSecList(){return HELP_EXT.filter(h=>h.top).map(h=>[h.k,h.t]).concat(HELP_SECS,HELP_EXT.filter(h=>!h.top).map(h=>[h.k,h.t]),HELP_PART);}
/*@lazy-end*/
/* a section's title; before the file is in, those the "?" buttons and the game words name (HELP_T: a test holds them to
   the guide's own) */
function helpTitle(k){const x=(LZ.mods.help?helpSecList():HELP_SECS).find(s=>s[0]===k);return x?x[1]:HELP_T[k]||(Object.hasOwn(RS_BY,k)?esc(RS_BY[k].n):/^b-/.test(k)&&Object.hasOwn(BUILDINGS,k.slice(2))?esc(BUILDINGS[k.slice(2)].n):'');}
const helpTxt=h=>String(h||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;/g,'’').replace(/&nbsp;/g,' ');
/*@lazy help*/
/* chapters with the sections there are; sections no chapter names, at the end */
function helpChapters(keys){
  const have=new Set(keys),used=new Set(),out=[];
  for(const [k,t,s,d] of HELP_CH){const l=[...new Set(s)].filter(x=>have.has(x)&&!used.has(x));l.forEach(x=>used.add(x));if(l.length)out.push({k,t,s:l,d:d||''});}
  const rest=keys.filter(x=>!used.has(x));if(rest.length)out.push({k:'more',t:'More',s:rest});
  return out;
}
/* the plain words of a section (no tags, no pictures), for searching */
function helpPlain(html){
  const h=String(html||'');let v=HLP.plain.get(h);if(v!==undefined)return v;
  v=helpTxt(h.replace(/<(svg|style|script|template)\b[\s\S]*?<\/\1>/gi,' ').replace(/<(?:br|\/p|\/li|\/dd|\/dt|\/h\d|\/div|\/td|\/th|\/button|\/figcaption)\b[^>]*>/gi,' ')).replace(/\s+/g,' ').trim();
  if(HLP.plain.size>400)HLP.plain.clear();HLP.plain.set(h,v);return v;
}
/*@lazy-end*/
const helpFold=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function helpWords(q){return helpFold(q).replace(/[^\p{L}\p{N}\s'’-]/gu,' ').split(/\s+/).filter(w=>w.length>=2).slice(0,6);}
/*@lazy help*/
/* the sections whose title or words hold every word asked for, the best first, with a snippet each */
function helpHits(q,body,T){
  const W=helpWords(q);if(!W.length)return null;const phrase=helpFold(q.trim()),secs=[];let total=0;
  for(const k of Object.keys(T)){
    const x=helpPlain(body[k]),f=helpFold(x),tf=helpFold(helpTxt(T[k]));
    if(!W.every(w=>f.includes(w)||tf.includes(w)))continue;
    let n=0;for(const w of W){let i=-1;while((i=f.indexOf(w,i+1))>=0)n++;}
    const at=Math.max(0,f.indexOf(phrase)>=0?f.indexOf(phrase):f.indexOf(W[0])),a=Math.max(0,at-60),b=Math.min(x.length,at+110);
    const snip=(a?'…':'')+x.slice(a,b).trim()+(b<x.length?'…':'');
    secs.push({k,n,snip,title:tf.includes(phrase)?2:W.every(w=>tf.includes(w))?1:0,ph:f.includes(phrase)?1:0});total+=n;
  }
  secs.sort((a,b)=>b.title-a.title||b.ph-a.ph||b.n-a.n);
  return {W,secs,total};
}
function helpMarkHTML(text,W){
  const re=new RegExp('('+W.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
  return esc(text).replace(re,'<mark>$1</mark>');
}
function helpTools(hits,T,chs){
  const q=HLP.q,chOf=k=>{const c=chs.find(c=>c.s.includes(k));return c?c.t:'';};
  return `<div class="help-tools" role="search" aria-label="Search the guide">
    <label class="help-q-l" for="help-q">Search the guide</label>
    <div class="help-q-row"><input type="search" class="input" id="help-q" value="${esc(q)}" placeholder="Try food, readiness or mandate" autocomplete="off" spellcheck="false" maxlength="80">
      <button type="button" class="btn ghost small-btn" data-act="help-all" data-v="1">Open all</button><button type="button" class="btn ghost small-btn" data-act="help-all" data-v="0">Close all</button></div>
    ${hits?`<div class="help-res" id="help-res"><p class="hint help-res-n" role="status">${hits.secs.length?`${fmt0(hits.total)} ${hits.total===1?'match':'matches'} in ${hits.secs.length} ${hits.secs.length===1?'section':'sections'}`:`Nothing in the guide matches “${esc(q.trim())}”. Try another word, ask under Still stuck? at the end of any section, or <a href="${wikiSearch(q.trim())}" target="_blank" rel="noopener noreferrer">search the Edictum Wiki for “${esc(q.trim())}” ↗</a>.`}</p>
      ${hits.secs.length?`<ol class="help-res-l">${hits.secs.slice(0,30).map(s=>`<li><button type="button" class="help-hit" data-act="help-hit" data-k="${s.k}"><span class="help-hit-t">${T[s.k]}</span><span class="help-hit-c">${esc(chOf(s.k))} · ${s.n} ${s.n===1?'match':'matches'}</span><span class="help-hit-x">${helpMarkHTML(s.snip,hits.W)}</span></button></li>`).join('')}</ol>${hits.secs.length>30?`<p class="hint">And ${hits.secs.length-30} more sections. Add a word to narrow it down.</p>`:''}`:''}</div>`:''}
  </div>`;
}
function helpSum(k,b){
  const s=HELP_SUM[k];if(s)try{return typeof s==='function'?s():s;}catch(e){}
  const x=helpPlain(b),m=/^(.{20,160}?[.!?])(\s|$)/.exec(x);return m?m[1]:x.slice(0,140)+(x.length>140?'…':'');
}
/* the section's own h3 subheadings become h4, under the section's h3 */
const helpH4=b=>String(b||'').replace(/<h3 class="help-h3"([^>]*)>([\s\S]*?)<\/h3>/g,'<h4 class="help-h3"$1>$2</h4>');
function helpSecHTML(n,k,t,b,hit){
  const open=helpOpenSet().has(k),stuck=HLP.stuck===k;
  let fy='';if(open&&n)try{fy=helpForYou(n,k);}catch(e){fy='';}
  return `<section class="help-sec${open?' hs-open':''}" id="help-${k}" data-k="${k}" aria-labelledby="hh-${k}">
    <h3 class="help-sh" id="hh-${k}" tabindex="-1"><button type="button" class="help-tg" data-act="help-tg" data-k="${k}" aria-expanded="${open}" aria-controls="hb-${k}"><span class="help-tg-t">${t}</span>${hit?`<span class="help-hitn">${hit.n} ${hit.n===1?'match':'matches'}</span>`:''}<span class="help-tg-i" aria-hidden="true"></span></button></h3>
    <p class="help-sum">${esc(helpSum(k,b))}</p>
    <div class="help-b" id="hb-${k}"${open?'':' hidden'}>${fy}${helpH4(b)||'<p class="hint">Nothing to say about this here yet.</p>'}
      <div class="help-foot"><button type="button" class="linkish small" data-act="help-stuck" data-k="${k}" aria-expanded="${stuck}" aria-controls="hst-${k}">Still stuck?</button><button type="button" class="linkish small" data-act="help-link" data-k="${k}">Copy link to this section</button>${Object.hasOwn(WIKI_PAGE,k)?`<a class="linkish small help-wiki" href="${wikiHref(WIKI_PAGE[k])}" target="_blank" rel="noopener noreferrer">Read on the wiki ↗</a>`:''}<a class="linkish small" href="#help-top" data-act="help-to" data-id="help-top">↑ Contents</a></div>
      <div class="help-stuck" id="hst-${k}"${stuck?'':' hidden'}>${helpStuckHTML(n,k)}</div>
    </div></section>`;
}
function helpStuckHTML(n,k){
  const off=S.mode==='local',board=!!n&&S.mode==='world'&&typeof CB!=='undefined';
  return `<p>If this section did not answer your question, ask the people who can.</p>
    <div class="row">${off?'':`<button type="button" class="btn small-btn" data-act="go" data-v="gethelp">Ask a mentor</button><button type="button" class="btn ghost small-btn" data-act="help-ticket" data-k="${k}">Ask the game’s team</button>`}${board?`<button type="button" class="btn ghost small-btn" data-act="help-board" data-k="${k}">Ask on the Community Board</button>`:''}${dcBtn('Ask on Discord',1)}<a class="btn ghost small-btn" href="${Object.hasOwn(WIKI_PAGE,k)?wikiHref(WIKI_PAGE[k]):wikiSearch(helpTxt(helpTitle(k)))}" target="_blank" rel="noopener noreferrer">Look it up on the wiki ↗</a></div>
    <p class="hint">${off?`Support tickets need a connection to the game. You can write to <a href="mailto:${CONTACT}">${CONTACT}</a>.`:`A mentor is a player who knows the game and answers questions, often within minutes. A ticket goes to the team and says which section you read; their reply comes back on this page.${board?' The Community Board asks every player, under the Help tag.':''}`} The Edictum Wiki is written by players and opens in a new tab.</p>`;
}
/* the whole guide on one page, folded (#help/all): for the browser's own Find, for printing and for the browser tests */
function helpAllPage(n,body,secs){
  const T=Object.fromEntries(secs),chs=helpChapters(helpKeys(secs)).map(c=>({...c,s:c.s.flatMap(k=>HELP_GROUP[k]?HELP_GROUP[k].k.filter(x=>T[x]):[k])})),q=HLP.q.trim(),hits=q.length>=2?helpHits(q,body,T):null;
  const hitK=hits?new Map(hits.secs.map(s=>[s.k,s])):null;
  return `<p class="hp-crumb"><a href="#help">← How to play</a></p>${helpTools(hits,T,chs)}
  <nav class="help-toc" id="help-top" aria-label="Contents" tabindex="-1"><p class="lbl-h">Contents</p><div class="help-toc-g">${chs.map(c=>`<div class="help-toc-ch"><p class="help-toc-h"><a href="#help-ch-${c.k}" data-act="help-to" data-id="help-ch-${c.k}">${esc(c.t)}</a></p><ol>${c.s.map(k=>`<li><a href="#help-${k}" data-act="help-to" data-id="help-${k}">${T[k]}</a></li>`).join('')}</ol></div>`).join('')}</div></nav>
  <p class="hint help-wiki-note">Players keep the <a href="${wikiHref('Edictum_Wiki')}" target="_blank" rel="noopener noreferrer">Edictum Wiki ↗</a> as well. This guide is the game’s own answer; the wiki holds what players have written around it.</p>
  ${chs.map(c=>`<div class="help-ch" id="help-ch-${c.k}"><h2 class="h2 help-ch-h">${esc(c.t)}</h2>${c.s.map(k=>helpSecHTML(n,k,T[k],body[k]||'',hitK&&hitK.get(k))).join('')}</div>`).join('')}`;
}
/* every section's plain words, for the game's search; worked out again at most once a minute */
/*@lazy-view*/
function helpIndex(){
  const n=S.nation,now=Date.now();if(HLP.idx&&HLP.idx.n===n&&now-HLP.idx.at<60e3)return HLP.idx.list;
  let r=null;HLP.cap=true;try{helpBody(n);r=HLP.capRes;}catch(e){r=null;}finally{HLP.cap=false;HLP.capRes=null;}
  const list=r?r.secs.map(([k,t])=>({k,t:helpTxt(t),x:helpPlain(r.body[k])})):[];
  HLP.idx={n,at:now,list};return list;
}
/* the reader's own figures, in the sections that explain them */
function helpForYou(n,k){
  if(!n||n.npc||!n.name)return '';
  const now=Date.now(),R=[],add=(l,f)=>{try{const v=f();if(v!=null&&v!=='')R.push([l,v]);}catch(e){}};
  const onMap=cellOf(n.loc)>=0,TM=()=>{const T=territory();return {T,mi:T.byId[myId()]};};
  if(k==='pop'){
    add('People',()=>esc(fmtPop(popNow(n,now))));add('Your land can support',()=>n.pk?'about '+esc(fmtPop(n.pk)):null);add('Growth',()=>esc(growthText(n)));
    add('Next milestone',()=>{const M=mileOf(n);if(!M.next)return null;const u=mileUnlocks(M.next,n);return esc(fmtPopShort(M.next.p))+' people'+(u.length?': '+esc(list(u)):'');});
  }else if(k==='land'){
    add('Land credits to spend',()=>fmt0(landCredits(n)));
    if(onMap){add('Hexes you hold',()=>{const {T,mi}=TM();return mi===undefined?null:fmt0(T.count[mi]);});
      add('You can claim',()=>{const rs=(n.cities||[]).filter(c=>c&&c.c>=0).map(cityReach);return `within ${CAP_REACH} hexes of your capital${rs.length?`, or ${Math.max(...rs)} of your best-placed city`:''}`;});}
  }else if(k==='cities'){
    add('Cities',()=>{const {T,mi}=TM();return `${cityList(n).filter(c=>!c.cq).length} of ${Math.min(maxCities(T,mi),MAX_CITIES)} you may found now`;});
    if(onMap)add('The next city opens',()=>{const {T,mi}=TM();const w=nextCityWhen(n,myArea(T,mi));return w?esc(helpTxt(w)):null;});
    add('A new city costs',()=>esc(costText(CITY_COST)));
  }else if(k==='captured'){
    add('Captured cities',()=>`${cqHeld(n)} of ${cqCap(n)} you may hold`);
    add('Your Hall of Keys',()=>typeof ckHelpHall==='function'?esc(ckHelpHall(n)):'');
  }else if(k==='trade'){
    const st=stockNow(n),rt=stockFlow(n),cap=stockCap(n);
    for(const r of RES)add(cap1(resName(r)),()=>`${fmtStock(st[r]||0)} of ${fmt0(cap)}, ${(rt[r]||0)>=0?'+':'−'}${fmtAmt(Math.abs(rt[r]||0))} a day`);
    if(onMap)add('Your land eats',()=>{const E=economy(),ei=E.byDoc.get(n);return ei===undefined?null:fmtAmt(E.eat[ei])+' food a day';});
  }else if(k==='issues'){
    add('On your desk',()=>{const v=syncInbox(n,now);return `${deskN(v.inbox)} of ${edictCapAt(now)} edicts`;});
    add('A new edict',()=>esc(freqLabel(n.freq)).toLowerCase());add('Prosperity',()=>fmt0(n.s.wealth));add('Productivity',()=>esc(fmtProd(n)));
  }else if(k==='war'){
    add('Army',()=>esc(brig(n)));
    add('Readiness',()=>{const r=readiness(n,now);return `${r.r} of ${r.max}${r.next?`, the next in ${esc(fmtDur(r.next))}`:''}`;});
    add('Captured cities',()=>`${cqHeld(n)} of ${cqCap(n)} you may hold`);
    add('Declaring war',()=>canFeature(n,'war')?(pol(n).pacifistConstitution?'Forbidden by your Pacifist Constitution':'Open to you'):`From ${esc(fmtPopShort(featureAt('war')))} people`);
  }else if(k==='spies'){
    add('Agents free',()=>{const a=agents(n,now);return `${a.r} of ${a.max}${a.r<a.max&&a.next?`, the next in ${esc(fmtDur(a.next))}`:''}`;});
  }else if(k==='exp'){
    add('Range',()=>`${expRange(n)} hexes from your land`);
    add('Under way',()=>n.exp&&n.exp.t1>now?`Back in ${esc(fmtDur(n.exp.t1-now))}`:'Nobody at the moment');
  }else if(k==='cab'){
    add('Mandate',()=>`${mdFmt(mdNow(n,now))} of ${mdCap(n)}`);
    add('Plotting',()=>{const cab=cabOf(n),low=PF_KEYS.filter(pf=>cab[pf]&&cab[pf].lo<20);return low.length?low.map(pf=>`${esc(cab[pf].nm)} (${esc(PF[pf][2])})`).join(', '):'Nobody';});
  }else if(k==='nb'){
    add('Your neighbours',()=>{const g=onMap?geoProfile(myId()):null;if(!g||!g.nb||!g.nb.length)return null;
      return g.nb.map(x=>{const f=findNation(x.id),v=gwOf(n,x.id);return `${esc(f&&f.n?f.n.name:'A nation')}: ${esc(gwWord(v))} (${v>0?'+':v<0?'−':''}${Math.abs(v)})`;}).join('<br>');});
  }else if(k==='alli'){
    add('Your alliances',()=>{const l=alMineAll();if(!l.length)return 'None yet';return l.map(A=>{const r=alRoleOf(A,myId());return esc(A.name||'')+' ('+esc(((AL_TY_UI[A.ty]||AL_TY_UI.def).n).toLowerCase())+(r&&r!=='m'?', '+esc(alRoleWord(r,A.ty,A.doc).toLowerCase()):'')+')';}).join(', ');});
  }
  if(!R.length)return '';
  return `<div class="help-you"><p class="help-you-h">For ${esc(n.name)} now</p><dl class="help-you-g">${R.map(([l,v])=>`<div><dt>${esc(l)}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
}
/* opening a section where it is drawn, without drawing the page again */
/*@lazy-view*/
function helpOpenSec(k,save=true,open=true){
  const s=helpOpenSet();if(open)s.add(k);else s.delete(k);if(save)helpOpenSave();
  const sec=document.getElementById('help-'+k);if(!sec)return;
  sec.classList.toggle('hs-open',open);const b=sec.querySelector(':scope>.help-b'),tg=sec.querySelector('.help-tg');
  if(tg)tg.setAttribute('aria-expanded',String(open));
  if(b&&b.hidden===open){b.hidden=!open;if(open){if(S.nation&&!b.querySelector('.help-you')){const fy=helpForYou(S.nation,k);if(fy)b.insertAdjacentHTML('afterbegin',fy);}helpDecorate(sec);}}
}
/*@lazy-end*/
function helpGo(id){
  const t=document.getElementById(id);if(!t){const m=/^(?:help|h[hb])-([a-z0-9-]{1,40})$/.exec(id||'');if(m)helpRoute(m[1]);return;}
  if(t.classList.contains('help-sec'))helpOpenSec(t.dataset.k);
  const h=t.classList.contains('help-sec')?t.querySelector('.help-sh,.hp-h'):t;
  if(S.nation)uxJump(h);else{h.scrollIntoView({block:'start',behavior:'auto'});try{h.focus({preventScroll:true});}catch(e){}}
}
/*@lazy help*/
function helpHitGo(k){
  helpOpenSec(k);const m=document.querySelector(`#hb-${CSS.escape(k)} mark.hq`);
  document.querySelectorAll('mark.hq-cur').forEach(x=>x.classList.remove('hq-cur'));
  if(m){m.classList.add('hq-cur');if(S.nation)uxJump(m);else{m.scrollIntoView({block:'center'});m.setAttribute('tabindex','-1');try{m.focus({preventScroll:true});}catch(e){}}}else helpGo('help-'+k);
}
/* search marks, in the open sections and the one-line summaries */
/*@lazy-view*/
function helpMarks(root){
  const q=HLP.v==='all'?HLP.q.trim():HLP.mark,W=q.length>=2?helpMarkWords(q):[];if(!W.length)return;
  const re=new RegExp(W.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gi');
  for(const box of root.querySelectorAll('.help-b:not([hidden]),.help-sum'))helpWrap(box,re,()=>{const m=document.createElement('mark');m.className='hq';return m;},null);
}
/*@lazy-end*/
/* wraps what re finds in text nodes under box (not in buttons, links, form fields, pictures, stories or marks already made);
   pick(match) may say no to a match (null) or choose the element to wrap it in */
function helpWrap(box,re,make,pick){
  const skip=el=>el.closest('a,button,label,summary,select,option,textarea,input,svg,code,mark,.gl,[contenteditable],[data-act],[role="button"],[role="tab"],[role="option"],h1,h2,h3,h4,.help-res,.help-you,'+GLOSS_STORY);
  const tw=document.createTreeWalker(box,NodeFilter.SHOW_TEXT,{acceptNode:t=>t.nodeValue.trim().length>2&&t.parentElement&&!skip(t.parentElement)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  const nodes=[];while(tw.nextNode())nodes.push(tw.currentNode);
  for(const t of nodes){
    const s=t.nodeValue;re.lastIndex=0;let m,last=0,frag=null;
    while((m=re.exec(s))){
      const el=pick?pick(m):make(m);if(!el){if(!m[0].length)re.lastIndex++;continue;}
      frag=frag||document.createDocumentFragment();frag.append(s.slice(last,m.index));el.textContent=m[0];frag.append(el);last=m.index+m[0].length;
      if(!m[0].length)re.lastIndex++;
    }
    if(frag){frag.append(s.slice(last));t.replaceWith(frag);}
  }
}
/* ── game words ── */
function glossPref(){try{return localStorage.getItem(GLOSS_KEY)!=='0';}catch(e){return true;}}
function glossOn(){return uiLang()==='en'&&glossPref();}
let GLOSS_RE=null;
function glossRe(){return GLOSS_RE||(GLOSS_RE=new RegExp(GLOSS.map(g=>`\\b(${g[0]})\\b`).join('|'),'gi'));}
const glossDef=i=>{const d=GLOSS[i][2];try{return typeof d==='function'?d():d;}catch(e){return '';}};
function glossDefs(){
  let box=document.getElementById('gl-defs');if(box)return;
  box=document.createElement('div');box.id='gl-defs';box.hidden=true;box.innerHTML=GLOSS.map((g,i)=>`<span id="gl-d-${i}">${esc(g[1])}: ${esc(glossDef(i))}</span>`).join('');document.body.appendChild(box);
}
/* the first time each word appears on a page (on the Help page, in each open section) */
function glossApply(){
  if(!glossOn()||!S.nation&&S.view!=='help'&&!S.foundHelp)return;
  const main=document.getElementById('main')||document.getElementById('app');if(!main)return;
  const help=!!main.querySelector('.help');if(!help&&!GLOSS_VIEWS.has(S.view))return;
  glossDefs();
  const scopes=help?[...main.querySelectorAll('.help-b:not([hidden])')]:[main];
  for(const sc of scopes)glossIn(sc);
}
/* only what holds a word not marked yet is gone through, text by text: a page can have hundreds of rows (Cities > Upgrades)
   and each word is marked once. want finds every such word and more (no word ends), so nothing to mark is passed over */
function glossIn(sc){
  const used=new Set(),re=glossRe(),boxes=[...sc.querySelectorAll('p,li,dd,td,.hint')].filter(b=>!b.closest('dialog,nav,.rgc,.toast,.help-sum,.help-res,.help-you,.tut-up,.stp,.ux-sections,.no-gl'));
  let want=null,n=-1;
  for(const b of boxes){
    if(n!==used.size){n=used.size;want=new RegExp(GLOSS.filter((g,i)=>!used.has(i)).map(g=>g[0]).join('|'),'i');}
    if(!want.test(b.textContent))continue;
    helpWrap(b,re,null,m=>{let i=-1;for(let j=1;j<m.length;j++)if(m[j]!==undefined){i=j-1;break;}if(i<0||used.has(i))return null;used.add(i);
      const el=document.createElement('span');el.className='gl';el.tabIndex=0;el.dataset.g=String(i);el.setAttribute('aria-describedby','gl-d-'+i);return el;});
    if(used.size>=GLOSS.length)break;
  }
}
/*@lazy help*/
function helpDecorate(sec){
  const b=sec.querySelector(':scope>.help-b');if(!b||b.hidden)return;
  const q=HLP.q.trim(),W=q.length>=2?helpWords(q):[];
  if(W.length&&!b.querySelector('mark.hq')){const re=new RegExp(W.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gi');helpWrap(b,re,()=>{const m=document.createElement('mark');m.className='hq';return m;},null);}
  if(glossOn()&&!b.querySelector('.gl')){glossDefs();glossIn(b);}
}
/*@lazy-end*/
const GLP={el:null,i:-1,t:0,anchor:null};
function glossPop(){if(!GLP.el){GLP.el=document.createElement('div');GLP.el.className='gl-pop';GLP.el.id='gl-pop';GLP.el.setAttribute('role','tooltip');GLP.el.hidden=true;document.body.appendChild(GLP.el);}return GLP.el;}
function glossShow(span){
  const i=+span.dataset.g,g=GLOSS[i];if(!g)return;clearTimeout(GLP.t);
  const p=glossPop(),onHelp=!!document.querySelector('.help');
  p.innerHTML=`<p class="gl-pop-t">${esc(g[1])}</p><p>${esc(glossDef(i))}</p><button type="button" class="linkish small" data-act="gl-more" data-k="${g[3]}">${onHelp?'Read':'More in How to play'}: ${esc(helpTxt(helpTitle(g[3])))} →</button>`;
  p.hidden=false;GLP.i=i;GLP.anchor=span;
  const r=span.getBoundingClientRect(),w=Math.min(300,window.innerWidth-24);p.style.width=w+'px';
  const left=Math.max(12,Math.min(window.innerWidth-w-12,r.left+r.width/2-w/2)),below=r.bottom+8+p.offsetHeight<window.innerHeight;
  p.style.left=(left+window.scrollX)+'px';p.style.top=((below?r.bottom+8:r.top-8-p.offsetHeight)+window.scrollY)+'px';
}
function glossHide(now){clearTimeout(GLP.t);const go=()=>{if(GLP.el){GLP.el.hidden=true;}GLP.i=-1;GLP.anchor=null;};if(now)go();else GLP.t=setTimeout(go,250);}
document.addEventListener('mouseover',e=>{
  const s=e.target.closest&&e.target.closest('.gl');
  if(s){clearTimeout(GLP.t);if(GLP.anchor!==s)GLP.t=setTimeout(()=>glossShow(s),300);return;}
  if(e.target.closest&&e.target.closest('.gl-pop')){clearTimeout(GLP.t);return;}
  if(GLP.anchor)glossHide();
});
document.addEventListener('focusin',e=>{const s=e.target.closest&&e.target.closest('.gl');if(s)glossShow(s);else if(GLP.anchor&&!(e.target.closest&&e.target.closest('.gl-pop')))glossHide(true);});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&GLP.anchor){const a=GLP.anchor;glossHide(true);if(document.activeElement&&GLP.el&&GLP.el.contains(document.activeElement))try{a.focus();}catch(err){}}
  else if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('gl')){e.preventDefault();GLP.anchor===e.target?glossHide(true):glossShow(e.target);}
});
/* ── the "?" in the corner of a page's header ──
   It sits beside the title, never inside it, so the title's own text (and its name for a screen reader) stays as it
   is. Only the usual page header (header.vh) gets one; a page with a masthead of its own (the Dispatch) does not. */
function helpQBtn(){
  const k=S.nation&&S.view!=='help'?HELP_FOR[S.view]:null;if(!k)return;
  const hd=document.querySelector('#main header.vh');if(!hd||!hd.querySelector(':scope>h1')||hd.querySelector(':scope>.hlp-q'))return;
  const t=helpTxt(helpTitle(k));if(!t)return;
  const b=document.createElement('button');b.type='button';b.className='hlp-q';b.dataset.act='help-for';b.dataset.k=k;b.title='How to play: '+t;b.setAttribute('aria-label','How to play: '+t);b.textContent='?';
  hd.appendChild(b);
}
/* after every drawing of the page (render) */
function helpAfter(){
  try{helpQBtn();}catch(e){}
  const main=document.getElementById('app');const help=main&&main.querySelector('.help');
  if(help){try{helpMarks(help);}catch(e){}
    if(HLP.focus&&LZ.mods.help){HLP.focus=false;const h1=help.querySelector('h1'),h=HLP.v&&document.getElementById('hh-'+HLP.v)||h1;if(h)requestAnimationFrame(()=>{if(!S.nation)window.scrollTo(0,0);if(h!==h1)h.scrollIntoView({block:'start'});try{h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}catch(e){}});}
    if(HLP.jump){const k=HLP.jump;if(document.getElementById('hh-'+k)){HLP.jump='';if(!S.nation||HLP.late){HLP.late=false;requestAnimationFrame(()=>helpGo('help-'+k));}}else if(S.nation&&LZ.mods.help)HLP.jump='';}}
  else if(S.nation){HLP.jump='';HLP.late=false;}
  try{glossApply();}catch(e){}
}
/* a jump to a section (uxAfter) while the guide is still on its way: it is made once the page is drawn with it */
function helpLater(target){
  const m=/^#(?:h[hb]|help)-([a-z0-9-]{1,40})/.exec(typeof target==='string'?target:'');if(!m||S.view!=='help'||LZ.mods.help)return;
  HLP.jump=m[1];HLP.late=true;
}
/*@lazy help*/
/*@lazy-view*/
function helpFind(arg){
  const W=helpWords(arg);if(!W.length)return '';const q=helpFold(arg.trim()),L=helpSecList().map(([k,t])=>[k,helpFold(helpTxt(t))]);
  let x=L.find(([k,t])=>k===q||t===q)||L.find(([,t])=>t.startsWith(q))||L.find(([,t])=>W.every(w=>t.includes(w)));if(x)return x[0];
  const g=GLOSS.findIndex(g=>new RegExp(`^(?:${g[0]})$`,'i').test(arg.trim()));if(g>=0)return GLOSS[g][3];
  const b=helpSeek(arg)[0];if(b&&b.g!=='why'&&!HELP_PG[b.k])return b.k;
  let best=null;for(const s of helpIndex()){const f=helpFold(s.x);if(!W.every(w=>f.includes(w)))continue;let n=0;for(const w of W){let i=-1;while((i=f.indexOf(w,i+1))>=0)n++;}if(!best||n>best.n)best={k:s.k,n};}
  return best?best.k:'';
}
function helpLinkOf(k){return location.origin+location.pathname+'#help/'+k;}
async function helpCopy(k){
  const u=helpLinkOf(k),t=helpTxt(helpTitle(k));let ok=false;
  try{await navigator.clipboard.writeText(u);ok=true;}catch(e){}
  if(!ok)try{const ta=document.createElement('textarea');ta.value=u;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;opacity:0;top:0;left:0';document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');ta.remove();}catch(e){}
  toast(ok?`Link copied. It opens How to play at “${t}”.`:`Copy this link: ${u}`);
}
function helpTicket(k){
  supApi().then(api=>{if(!api){toast('Support tickets need a connection to the game.');return;}
    api.open({name:S.nation?S.nation.name:'',reg:S.nation?REG.id:'',hs:k,hsT:helpTxt(helpTitle(k)),onSent:()=>{SUP.msg={};HLP.stuck='';supRefresh().then(()=>supRedraw());}});});
}
function helpBoardAsk(k){
  const t=helpTxt(helpTitle(k)),reg=REG?REG.id:'';
  CB.form=true;CB.f={reg:cbBoardOk(reg)?reg:'',ti:`A question about ${t}`.slice(0,120),x:`I read “${t}” in How to play and still wonder: `,tg:'help'};
  cbCloseTopic();go('community');window.scrollTo(0,0);
  requestAnimationFrame(()=>{const i=document.getElementById('cb-f-x')||document.getElementById('cb-f-ti');if(i)try{i.focus();if(i.setSelectionRange)i.setSelectionRange(i.value.length,i.value.length);}catch(e){}});
}
/*@lazy-end*/
function helpOpenAt(k){helpRoute(k);}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');
  if(!el){const g=e.target.closest&&e.target.closest('.gl');if(g){GLP.anchor===g?glossHide(true):glossShow(g);return;}if(GLP.anchor&&!(e.target.closest&&e.target.closest('.gl-pop')))glossHide(true);return;}
  const a=el.dataset.act,k=el.dataset.k||'';
  if(a==='help-for'||a==='gl-more'&&S.view!=='help'&&S.nation){glossHide(true);helpPanel(k,el);return;}
  if(a==='help-open'||a==='gl-more'){glossHide(true);helpGo('help-'+k);return;}
});
/*@lazy help*/
/* the guide's own buttons and its search box */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,k=el.dataset.k||'';
  if(a==='help-tg'){const open=!helpOpenSet().has(k);helpOpenSec(k,true,open);if(!open&&HLP.stuck===k)HLP.stuck='';return;}
  if(a==='help-all'){const on=el.dataset.v==='1',s=helpOpenSet();if(on)for(const sec of document.querySelectorAll('.help-sec'))s.add(sec.dataset.k);else s.clear();helpOpenSave();render();return;}
  if(a==='help-hit'){helpHitGo(k);return;}
  if(a==='help-link'){helpCopy(k);return;}
  if(a==='help-stuck'){HLP.stuck=HLP.stuck===k?'':k;const box=document.getElementById('hst-'+k);if(box)box.hidden=HLP.stuck!==k;el.setAttribute('aria-expanded',String(HLP.stuck===k));
    document.querySelectorAll('.help-stuck').forEach(b=>{if(b.id!=='hst-'+k)b.hidden=true;});document.querySelectorAll('[data-act="help-stuck"]').forEach(b=>{if(b!==el)b.setAttribute('aria-expanded','false');});return;}
  if(a==='help-ticket'){helpTicket(k);return;}
  if(a==='help-board'){helpBoardAsk(k);return;}
});
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id!=='help-q')return;HLP.q=String(t.value||'').slice(0,80);clearTimeout(HLP.t);HLP.t=setTimeout(render,180);});
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||t.id!=='help-q')return;
  if(e.key==='Escape'&&t.value){e.preventDefault();e.stopPropagation();t.value='';HLP.q='';clearTimeout(HLP.t);render();}
  else if(e.key==='Enter'){e.preventDefault();clearTimeout(HLP.t);HLP.q=String(t.value||'').slice(0,80);render();const r=document.querySelector('.hp-res a');if(r){r.click();return;}const b=document.querySelector('.help-hit');if(b)helpHitGo(b.dataset.k);}
},true);
/*@lazy-end*/
/* a link to a page of the guide: #help/<key>, before founding too. A return to it (Back) puts it back where it was left,
   which the history entry knows (uxEntry); a link starts at its top */
uxHashView=(f=>function(h){
  const m=/^help(?:\/([a-z0-9-]{1,40}))?$/.exec(h||'');
  if(!m){if(!h&&!S.nation&&S.foundHelp){S.foundHelp=false;setTimeout(render,0);}return f.apply(this,arguments);}
  helpSet(m[1]||'',HLP.mark);if(!S.nation)S.foundHelp=true;
  if(!(history.state&&history.state.uxEntry)){HLP.focus=!!m[1];UXP.pending={view:'help',setup:null,target:''};}
  return 'help';})(uxHashView);
/* the menu opens the guide's front page; a jump to a part of it (uxOpen, tutGo: #hh-<key>, #help-<key>) its own page */
go=(f=>function(v){if(v==='help'&&!HLP.keep)helpSet('');return f.apply(this,arguments);})(go);
const helpAim=t=>{const m=/^#?(?:help|h[hb])-([a-z0-9-]{1,40})$/.exec(typeof t==='string'?t:'');if(m){helpSet(m[1]);HLP.focus=true;}return !!m;};
uxOpen=(f=>function(view,setup,target){if(view==='help'&&helpAim(target))return f.call(this,view,setup,'');return f.apply(this,arguments);})(uxOpen);
/* (a link with data-dl, 0980: the page is opened by its own handler, after this) */
dlPend=(f=>function(P){return f.call(this,P.view==='help'&&helpAim(P.target)?{...P,target:''}:P);})(dlPend);
tutGo=(f=>function(v,b,to){if(v==='help'&&helpAim(to))return f.call(this,v,b,'');return f.apply(this,arguments);})(tutGo);
uxKey=(f=>function(){return S.view==='help'?'help:'+HLP.v:f.apply(this,arguments);})(uxKey);
/* the "?" beside a page's title and a game word open their topic in a panel beside the page (the guide's file draws it) */
function helpPanel(k,from){if(innerWidth<700){helpRoute(k);return;}HLP.pn={k,from:from||null};if(helpReady(helpPanelDraw))helpPanelDraw();}
/* the game's search (Ctrl/Cmd + K) finds the guide's words too, after its titles */
navQjItems=(f=>function(query){
  const out=f.apply(this,arguments),q=String(query||'').trim();if(q.length<3||!S.nation||!helpReady(navQjList))return out;
  return out.concat(helpQuick(q,new Set(out.map(x=>x.v)),out.reduce((m,x)=>Math.max(m,x.i||0),0)+2000));})(navQjItems);
navQjGo=(f=>function(v){
  const m=/^helpq:([a-z0-9-]{1,40})$/.exec(v||'');if(!m)return f.apply(this,arguments);
  const inp=document.getElementById('qj-in'),q=inp?String(inp.value||'').trim().slice(0,80):'';navQjClose(false);HLP.mark=q;helpRoute(m[1]);})(navQjGo);
/* sections the guide lacked (2026-11-20), and a glossary of the game's words */
/*@lazy help*/
{
const E=HELP_EXT,H=(k,t,body)=>E.push({k,t,body}),num=(v,d)=>typeof v==='number'&&isFinite(v)?v:d,day=ms=>Math.round(ms/DAY);
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'],dm=t=>{const d=new Date(t);return d.getUTCDate()+' '+MON[d.getUTCMonth()];};
const to=(k,l)=>`<button type="button" class="linkish" data-act="help-to" data-id="help-${k}">${l}</button>`;
const and=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1],word=k=>k>=0&&k<=12?['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][k]:String(k);
H('glossary','Glossary',()=>`<p>The game’s own words, a sentence each. Where a page uses one, it is underlined with dots: point at it, or tap it, for the same sentence (Settings › Display turns that off).</p>
  <dl class="help-tbl help-gls">${GLOSS.map((g,i)=>[g,i]).sort((a,b)=>a[0][1].localeCompare(b[0][1])).map(([g,i])=>`<div><dt>${esc(g[1])}</dt><dd>${esc(glossDef(i))} ${to(g[3],esc(helpTxt(helpTitle(g[3])))+' →')}</dd></div>`).join('')}</dl>`);
H('studios','The Studios',()=>`<p>Each part of your nation’s look has a studio of its own, where you design it on one screen. Open them from the <b>Studios</b> row at the top of the Customise page, from each part of Customise, or with the pencils on your own nation page; the menu at the top of a studio switches to another. Every studio has Undo and Redo (Ctrl+Z and Ctrl+Y), a history you can click back through, Discard and Save. Work you have not saved waits on this device, and its card says “Draft waiting”.</p>
  <ul class="help-ul">
  <li><b>Flag Studio.</b> Tradition presets, pattern and proportions (from square to swallowtail and pennant), canton, border, stripes, colours, an emblem or your coat of arms, words, and variants: civil and naval ensigns, a war flag and the leader’s standard. Up to ${num(typeof FGL_MAX!=='undefined'?FGL_MAX:0,24)} ${to('flag-layers','layers')}, Surprise me, a remix of a neighbour’s flag, ${num(typeof FSV_MAX!=='undefined'?FSV_MAX:0,6)} saved versions and a check against the rules of good flag design. Export it as SVG or PNG.</li>
  <li><b>Arms Studio.</b> The shield and its tinctures, one to three charges and where they stand, and the full achievement: crest, supporters, mantling, compartment and a motto of your own. It checks your heraldry and writes the blazon out in words. Your arms appear on your nation page, banknotes, coins, passport and city crests, and on your flag if you like.</li>
  <li><b>Note Studio.</b> Banknotes, front and back, horizontal or vertical, and coins: style and era, colour for the whole series or one value, type, guilloché, ornament, security features and effects. ${typeof CU_DENOMS!=='undefined'?CU_DENOMS.length:10} notes and ${typeof CU_COINS!=='undefined'?CU_COINS.length:6} coins make a series, and a new series can be issued once a day. Some eras open as you grow: Deco with three cities, Polymer with six (or after two weeks), Future on the Moon. See ${to('currency','Currencies')}.</li>
  <li><b>Script Studio.</b> Your nation’s own alphabet: 36 signs, A to Z and 0 to 9, from one of nineteen families of signs, blended with a second if you like. Choose the pen, the ink and the numerals, have a single letter drawn again, lock the letters you like, or draw a letter yourself. Keep up to five alphabets to compare. It shows on your nation page and, if you wish, on your arms, banknotes, coins, flag and identity card, on the map, your towns and your airline, over your edicts, and in your letters and chat lines, where words between [[ and ]] are written in it, with a Translate button beside them. The museum keeps the scripts you wrote in before, and any member of the Assembly can propose a nation’s script as the region’s own.</li>
  <li><b>Card Studio.</b> The backs of the cards you play in ${to('parpari','Par Pari')}. It opens on Par Pari’s own page; you can try every piece there from the first day, and keep a design once you have reached Vellum.</li></ul>
  <p>Some shields, tinctures, charges, patterns and colours are locked. Achievements, collections, buildings and packs from the Shop open them, and a locked one says what it needs.</p>`);
H('borders','Border agreements',()=>{const B=BD_RULES,d=B.durs.filter(x=>x>0);return `<p>Neighbouring player nations can agree where the borders between them run. On the Diplomacy page’s Treaties tab, under <b>Border agreements</b>, tick up to ${word(B.maxP-1)} neighbours and choose <b>Draw the border on the map</b>. Paint each nation’s side, and a buffer zone that nobody claims, with brushes of one, seven or nineteen hexes, or let <b>Suggest a fair split</b> give each free hex to the nearer nation. Land, lakes and sea can all be painted, up to ${fmt0(B.maxCells)} hexes in one agreement, and every nation needs at least one.</p>
  <p>Every side must accept, and any side can draw it again (a counter-proposal) or decline. An agreement runs for ${d.join(' or ')} days${B.durs.includes(0)?', or until a side ends it':''}; a reminder comes ${day(B.warn)} days before a timed one runs out, and it carries on when everyone renews it. A nation may have ${B.max} agreements in force or waiting. Ending one takes ${day(B.notice)} days’ notice.</p>
  <p>Claiming a hex on the other side of the line asks first. Claiming it anyway breaks the agreement: you lose ${B.breakGw} goodwill with every other side, the break stays on your record for ${day(B.record)} days, and the region’s happenings report it.</p>
  <p>Under an agreement in force you can swap hexes: select one of yours (not your capital), choose <b>For one of…</b> and pick one of theirs; up to ${B.swaps} swaps can wait at once. Agreements show on the map as dashed lines, each side tinted and the buffer hatched, and the Assembly keeps a Register of borders. Computer nations do not sign them, and Settings › Privacy can refuse proposals.</p>`;});
H('market','The market board and waiting offers',()=>`<p>The <b>Market board</b> on the Trade page shows what every nation in ${REGION} can spare and lacks, resource by resource: exact figures for your allies and trade partners, and Plenty, Some, Even or Short for everyone else. Click a resource to rank who can supply it, and a figure to fill in a deal. <b>Match</b> marks nations that have what you lack and lack what you have spare; the star pins a nation to the top, and arrows show how a figure has moved since you last looked on this device.</p>
  <p>An offer waits up to ${typeof TR_OFFER_DAYS==='number'?TR_OFFER_DAYS:7} days for an answer; then it lapses and frees its slot. Each waiting offer says how long it has waited, when the other side last played and how quickly they usually answer, and after a day you can send a player one reminder. ${to('trade','Resources and trade')} explains the deals themselves.</p>`);
H('chat','Chat',()=>`<p>The <b>Chat</b> button (beside the bell, unless Settings › Chat puts it elsewhere) opens the chats from any page: ${REGION}’s own, <b>World</b>, which every region shares, <b>Français</b>, where the nations that play in French talk (it shows by itself when the game is in French), and your alliance’s channel if you belong to one. Every nation may write in its region’s chat, Guest Nations up to ${RGC_GUEST} lines an hour, the World chat included. A line holds up to 300 characters, and lines are kept for 30 days.</p>
  <p>Write @ and a nation’s name to mention it: its bell rings. A line’s menu lets you react, reply, report it to the moderators or block its nation, which hides its lines and its letters. Quick commands post a card instead of words: ${RGC_CMDS.map(([c,d])=>`<b>${esc(c)}</b> (${esc(d)})`).join(', ')}. <b>/help</b> alone lists them.</p>
  <p><b>Duel</b>, in the + menu beside the writing box (or <b>/duel</b>), challenges the chat to Edict, Army, Gold, best of three: an Edict commands an Army, an Army seizes Gold and Gold buys an Edict. Mention one nation in the same line to challenge it alone. A region’s Delegate, and the Edictum team, can pin one line above a chat’s lines from that line’s menu.</p>
  <p>Moderators (MOD) keep the chats friendly and can silence a player for a while, and so can ambassadors, with a blue pill; DEV and TEAM mark the game’s own team. An alliance’s channel is for its members. Settings › Chat turns the region chat, the World and Français tabs and mention notices on or off, and moves the button.</p>`);
H('board','Message boards',()=>`<p>Every region has one board, and <b>General discussion</b> is one more for every nation, for whatever belongs to no one region. The <b>Community Board</b>, under News and people, holds their topics, each with a title, up to 4,000 characters and a kind: ${and(CB_TAGS.map(t=>t[1]))}; the Region page’s <b>Board</b> tab shows the same topics. <b>Latest on every board</b> lists the newest topics of all the regions; the buttons above it show one kind, the unanswered topics, your own or those you follow. Follow a topic to hear of new replies, and press Reply under any post to answer its author. What you are writing is kept on this device until you post it. Ask a question under the Help kind, or with <b>Still stuck?</b> at the end of any section of this guide.</p>
  <p>Under the topics on the Region page, <b>Quick messages</b> are short notes to the whole region, up to 400 characters, with replies under them; everyone, guests too, can write and react. A reply to your message rings your bell. You can remove your own messages and report anyone else’s.</p>`);
H('events','Seasonal events',()=>{const X=typeof XM_EV!=='undefined'?XM_EV:null;return `<p>Some things come round with the calendar: ${to('games','the Games')} and ${to('certamen','Certamen')} every week, and ${to('riddle','the riddle')} every Monday. Others come once a year and have a page of their own while they last.</p>
  ${X?`<h3 class="help-h3">The Twenty-Five Lights (Christmas)</h3>
  <p>On ${dm(X.pre)} a note arrives from Mara Bell: answer it, any way you like, for ${typeof XM_LAND==='number'?XM_LAND:5} land credits. From ${dm(X.start)} to ${dm(X.start+(X.days-1)*DAY)} a new letter comes each day at midnight UTC, on the Christmas page in the menu and as a card on the Edicts page. Answer them in order, each with one of three replies; letters that have arrived can be answered at once, and they never take a place on your desk. Each answer lights a window, adds a keepsake to the Museum’s Christmas case and brings some materials, even above your storage. ${typeof XM_CZD!=='undefined'?`Days ${and(XM_CZD.map(String))} bring designs for Customise. `:''}The calendar closes on ${dm(X.close)}; the letters stay to read.</p>`:''}`;});
H('achievements','Achievements and rank',()=>{let n=0,nc=ACH_CATS.length;try{const L=ACH.filter(a=>achOn(a)&&!a.old);n=L.length;nc=new Set(L.map(a=>a.c)).size;}catch(e){}const T=Object.values(ACH_TIER),R=ACH_RANKS;
  return `<p>The Achievements page lists ${n?fmt0(n):'hundreds of'} achievements in ${word(nc)} categories, from founding and lawmaking to war, the Games and the press. They are checked whenever your nation saves, and many show how far you have got. A secret one shows only a hint until you earn it; on another nation’s page it stays hidden unless you have earned it too.</p>
  <p>Each achievement has a tier worth prestige: ${and(T.map(x=>`${x.n} ${x.p}`))}. ${and(Object.keys(ACH_TIER_LC).map(k=>ACH_TIER[k].n))} achievements also pay ${and(Object.values(ACH_TIER_LC).map(String))} land credits. Prestige makes your rank, ${R.length} of them from ${esc(R[0][1])} up; every new rank brings ${ACH_RANK_CREDITS} land credits, ${RANK_GIFT.iron} iron and ${RANK_GIFT.goods} goods, and a border for your nation card. Many achievements unlock a design for the Customise page: a title, frame, pattern, charge, emblem, stamp or colour, with a link to use it.</p>`;});
H('museum','The Museum',()=>{const F=MW_FLOORS.filter(Boolean);return `<p>Your nation’s Museum of Progress (rename it if you like) keeps what your history leaves behind, and other players can visit it. Its halls follow your story, from the founding and your laws to your land, explorers, champions and leaders, and the <b>Collection</b> holds artefacts in sets. Artefacts come from what your nation does, holds or reaches, from expeditions, fleeting finds and ${to('digs','field digs')}. They are Common, Uncommon, Rare or Legendary, and each says how to earn it, or gives a clue.</p>
  <p>A complete set opens its designs for Customise and lifts a census figure a little for good${typeof COL_TITLES!=='undefined'?`, and titles come with ${and(COL_TITLES.map(([id,k])=>String(k)))} complete sets`:''}. ${F.length?`The building can grow: ${F.map(f=>`${f.nm.toLowerCase()} at ${fmtPopShort(f.need)} people`).join(', then ')}, adding halls for display cases, natural history, the treasury, flags, exhibitions and loans.`:''} Ticket takings can be collected once a day, a curator changes how the museum is run, and a travelling exhibition comes each month.</p>`;});
H('settings','Settings',()=>`<p>Settings has ${word(SG_GROUPS.length)} groups of tabs: ${and(SG_GROUPS.map(g=>g[1]))}. Its search box finds any setting, and each card says where it is kept: ${and(Object.values(SG_SCOPE_L).map(x=>x.toLowerCase()))}.</p>
  <ul class="help-ul"><li><b>Edicts.</b> How often a new edict arrives, from ${FREQS[0][1].toLowerCase()} to ${FREQS[FREQS.length-1][1].toLowerCase()}, and more or fewer edicts on each topic.</li>
  <li><b>Holiday mode</b>, at the top of the Edicts tab. Say when you will be back, up to a month ahead. No new edicts arrive until then, a crisis’s clock stops, and the time away does not count towards ${to('dormant','going dormant')}. Everything else carries on.</li>
  <li><b>Notifications.</b> What pops up, rings the bell, reaches your phone, comes by email or makes a sound.</li>
  <li><b>Display.</b> Theme, accent colour, text size, language (English, Français or Español), how stockpile gains are shown, and the game words explained on pages.</li>
  <li><b>Account.</b> Signing in and linking an account, your online status, and the danger zone: start over, dissolve your nation, or delete your nation and account.</li></ul>`);
H('stats','Statistics and the Census',()=>`<p><b>Statistics</b> keeps your nation’s figures in ${ST_GROUPS.reduce((a,g)=>a+g[2].length,0)} tabs in ${word(ST_GROUPS.length)} groups: ${and(ST_GROUPS.map(g=>g[1].replace(/\s*★/,'')))} (for members of the Chancery Club). It opens on the tab you used last, on this device. Region trends shows the 90-day average of every nation in ${REGION}. The Factbook holds six sections you write yourself (or start from the statistics); visitors who find it empty read the Bureau’s summary.</p>
  <p>The <b>Census</b> ranks every nation in ${REGION} on ${CENSUS_GROUPS.reduce((a,g)=>a+g[1].length,0)} scales in ${word(CENSUS_GROUPS.length)} groups. Each scale shows its change over a week, a little chart of recent days and how your rank has moved; <b>Compare with</b> puts another nation’s marker on every bar.</p>`);
H('shop','The Shop and the Chancery Club',()=>`<p>The Shop (the Bureau of National Finery, under Other pages) sells looks, never power: nothing there adds prestige, rank, resources or strength. Packs bring flags, banknote styles, frames, portraits, stamps and other designs; some are on sale for a limited time. Up to ${typeof SHOP_BAG_MAX==='number'?SHOP_BAG_MAX:10} packs fit in the basket. You can also give a pack, or a month of the Club, to a player nation at least a week old.</p>
  <p>The <b>Chancery Club</b> is a membership, monthly or yearly. It gives a desk for ${CAP_VIP} waiting edicts instead of ${CAP_BASE} (at the same pace), one design from the Club collection for every paid month, kept for good, Chancery seals that grow from wax to brass, silver, gold and Grand, design presets, the Bureau tab in Statistics, a longer National Chronicle, Club stationery and a private board. When a membership ends, what you picked stays yours.</p>
  <p>Payments go through Paddle, which shows prices in your own currency. What you buy follows your account. A Guest Nation buys with an email address, and its purchases stay with it until you link a sign-in; the Chancery Club needs a linked sign-in.</p>`);
H('invites','Inviting friends',()=>{const S2=typeof RC_STEPS!=='undefined'?RC_STEPS:[],R=typeof RC_RES!=='undefined'?RC_RES:['goods','oil','timber','iron'];return `<p>The Region page’s <b>Invite</b> tab has a link of your own, with buttons to copy or share it and a card with a QR code. When someone founds a nation through it and links a sign-in, you both get ${RC_GIFT} each of ${and(R.map(resName))}, and ${RC_LAND} land credits.${S2.length?` More follows as they play: ${S2.map(x=>`${x[3]} of each and ${x[4]} land credits when they have ${x[2]}`).join(', then ')}.`:''} Rewards stop after ${RC_MAX} friends.</p>
  <p>For ${day(RC_SPONSOR_MS)} days you may send a new friend one extra Supply Cache a day. Designs and achievements mark how many friends you have brought, and more designs how many friends they bring in turn.</p>`;});
}
/*@lazy-end*/
/* /help <topic> in a chat posts a card that opens that section. The guide's file is fetched as the command is typed;
   a line sent before it is in goes by itself once it is */
RGC_CMDS.push(['/help <topic>','a link to that part of How to play']);
rgcCmd=(f=>function(x){
  const m=/^\/help\s+(.+)$/i.exec(String(x||'').trim());if(!m)return f.apply(this,arguments);
  if(!helpReady(()=>{const t=document.getElementById('rgc-x');if(RGC.open&&t&&t.value.replace(/\s+/g,' ').trim()===x)rgcSend();}))return {err:LZ.bad.help?'How to play could not be loaded. Check your connection and try again.':'Looking in How to play…'};
  const k=helpFind(m[1]);if(!k)return {err:`No part of How to play matches “${m[1].trim().slice(0,40)}”. Try another word.`};
  return {cd:{k:'help',s:k}};})(rgcCmd);
document.addEventListener('input',e=>{const t=e.target;if(t&&typeof t.value==='string'&&/^\s*\/help\b/i.test(t.value))helpReady();});
/*@lazy help*/
/* a section's one line, for its card in a chat */
/*@lazy-view*/
function helpCardSum(k){try{if(Object.hasOwn(RS_BY,k)){const r=RS_BY[k];return `${hrtTierName(r.k,r.t)} · ${r.cost} credits. ${cap1(rsFxParts(r.fx).slice(0,3).join(', ')||'Opens '+hrtGives(r.i).map(g=>helpTxt(g[1])).join(', '))}`;}if(/^b-/.test(k)&&hbdOk(k.slice(2)))return helpFirst(BUILDINGS[k.slice(2)].d);const x=HELP_SUM[k];return typeof x==='function'?x():x||'';}catch(e){return '';}}
/* the guide's lists, for the browser tests (after lzLoad('help')) */
/*@lazy-view*/
function helpProbe(){return {HELP_EXT,HELP_CH,HELP_SUM,HELP_GROUP,HELP_PART,HELP_IN,HELP_PG,HELP_TIPS,HELP_PICS,HELP_DATES,HELP_NEW,HWY_LIST,RS,HRT_FX,hrtTakes,hrtCross,hrtGives,hbdKeys,helpSeek,helpSecList,helpForYou,helpChapters,helpIndex,helpFind};}
/*@lazy-end*/
rgcCardOf=(f=>function(c){if(c&&c.k==='help')return typeof c.s==='string'&&/^[a-z0-9-]{1,40}$/.test(c.s)?{k:'help',s:c.s}:null;return f.apply(this,arguments);})(rgcCardOf);
rgcCardHTML=(f=>function(c,m,nm){
  if(!c||c.k!=='help')return f.apply(this,arguments);
  const on=helpReady(rgcPaint),t=helpTitle(c.s),sum=on?helpCardSum(c.s):'';
  const tec=Object.hasOwn(RS_BY,c.s),art=tec?rsArt(c.s):'';
  return `<div class="rgc-cd${art?' has-rsart rgc-tec':''}">${art}<p class="rgc-cd-t">${tec?'Technology':'How to play'}</p><p class="rgc-cd-big">${t?`<button type="button" class="linkish" data-act="help-open" data-k="${esc(c.s)}">${esc(helpTxt(t))}</button>`:'A section of the guide'}</p>${sum?`<p class="hint">${esc(sum)}</p>`:''}</div>`;})(rgcCardHTML);

/* ───────── war, round two (21 November 2026) ─────────
   The owner's redesign: a war is declared for an aim (WAR_GOALS: a border war takes at most BORDER_CAP hexes, a
   conquest may end in a siege, a raid takes no land); a nation's capital can now fall, after a siege the referee keeps
   (sieges/, functions/index.js) and a day's warning by post; the fallen nation leaves the map, its enemies keep what they
   took (territory: the spoils), and its player rises again in the same region with a small start (+3 land credits, a
   quarter of its materials, SHIELD_MS left alone, OLD_LAND on its former land) or starts anew in another, keeping what it
   earned either way (WR_KEEP beside SG_CARRY). A besieged nation may surrender (pairWar: surr) and pay tribute for
   TRIB_MS; a defender fortifies hexes with readiness and rallies to win back land lost within the day; a player whose land
   was taken while away gets a grace (n.grc). Wars wear a nation down (n.wwy, war weariness, forcing peace at 100), cost
   materials (wrUpkeep: each war more than the last, and garrisons for occupied cities), unsettle its cities (cxMood: war
   shortages and weariness; a city under STRIKE_AT stops work) and shrink its population (wrPopFx: n.pwl). Five war
   edicts (WAR2_ISSUES) come while cities complain or strike, until there is peace. */

/* ── the region's sieges and falls ── */
/* a siege stood still in a ceasefire (#845, functions/ca-halt-due.js): pz for how long in all, cp the latest one {a, x} */
function wrStill(x,d){if(+d.pz>0){x.pz=+d.pz;x.cp={a:+(d.cp&&d.cp.a)||0,x:+(d.cp&&d.cp.x)||0};}return x;}
function wrNorm(id,d){
  if(!d||typeof d.a!=='string'||typeof d.d!=='string'||!Number.isInteger(d.c))return null;
  const x={id,a:d.a,d:d.d,c:d.c,t:+d.t||0,st:d.st==='fell'?'fell':'on',ft:+d.ft||0,an:String(d.an||'').slice(0,40),dn:String(d.dn||'').slice(0,40),df:+d.df||0,
    cn:String(d.cn||'').slice(0,40),reg:String(d.reg||''),foes:Array.isArray(d.foes)?d.foes.filter(x=>typeof x==='string').slice(0,40):[],m:monNorm(d.m)};
  /* a computer nation that fell (functions/npc-falls.js): the others that condemned it */
  if(Array.isArray(d.cd)&&d.cd.length)x.cd=d.cd.filter(id=>typeof id==='string'&&id.startsWith('npc-')).slice(0,20);
  /* laid by a computer nation: a Reach scenario's alone (fr-scenario.js; #776), which makes no final assault */
  if(d.npc===true)x.npc=true;
  if(Number.isInteger(d.ed)&&d.ed>0)x.ed=Math.min(3,d.ed);wrStill(x,d);
  /* the capital moves (24 November 2026): a capital that fell while its nation had another city; the government moved to
     the city ni (its id in the nation's record), named nn; ci the city the capital was, cb its finished buildings */
  if(x.st==='fell'&&typeof d.ni==='string'&&d.ni){x.ni=d.ni.slice(0,16);x.nn=String(d.nn||'').slice(0,40);x.ci=String(d.ci||'').slice(0,16);x.cb=Array.isArray(d.cb)?d.cb.filter(k=>typeof k==='string').slice(0,25):[];}
  return x;
}
/* The region's falls kept in this browser (19 Dec 2026). A fall is never undone, so the list last read from the server
   stands for its region from the start, before the sieges are in: territory() no longer draws a fallen nation standing,
   with claims that cancel other nations' own (land credits briefly read 105 where Eternia had 18). The listener's first
   answer replaces it whole. Without a monument (m), which the fallen nation's record gives while it stands (monInfo). */
const WR_FALLS_LS='edictum.falls.';
function wrKept(reg){
  const m=new Map();try{const L=JSON.parse(localStorage.getItem(WR_FALLS_LS+reg+LS_SUF)||'[]');
    for(const d of Array.isArray(L)?L:[]){const x=d&&d.st==='fell'&&typeof d.id==='string'?wrNorm(d.id,d):null;if(x&&x.ft>0)m.set(x.id,x);}}catch(e){}
  return m;
}
function wrKeep(reg,m){
  try{const L=[...m.values()].filter(x=>x.st==='fell'&&x.ft>0).sort((a,b)=>a.ft-b.ft).slice(-300).map(x=>{const o={...x};delete o.m;return o;}),k=WR_FALLS_LS+reg+LS_SUF,s=JSON.stringify(L);
    if(localStorage.getItem(k)!==s)localStorage.setItem(k,s);}catch(e){}
}
function wrConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!LOOK&&!(OBS&&S.obsOn))return;
  const reg=REG.id;if(WR.reg===reg&&WR.unsub)return;
  if(WR.unsub)try{WR.unsub();}catch(e){}
  if(WR.reg!==reg){WR.docs=wrKept(reg);WR.rev++;}
  WR.reg=reg;WR.ready=false;WR.live=false;WR.at=0;
  try{WR.unsub=S.db.collection('sieges').where('reg','==',reg).as('war.sieges').onSnapshot(qs=>{
    /* nothing in the list changed: it counts once, when the server confirms the copy this browser had kept */
    if(qs.same&&WR.ready){if(WR.live||qs.fromCache)return;WR.live=true;wrKeep(reg,WR.docs);}
    else{
      const m=new Map();for(const d of qs.docs){try{const x=wrNorm(d.id,d.data()||{});if(x)m.set(d.id,x);}catch(e){}}
      WR.docs=m;WR.rev++;WR.ready=true;WR.err='';if(!WR.at)WR.at=Date.now();if(!qs.fromCache){WR.live=true;wrKeep(reg,m);}
    }
    /* a capital moved: the records as every page reads them, and this nation's own (the capital moves, below) */
    try{wrWorldSync();wrMoveSync();}catch(e){console.warn('capital moves',e);}
    try{if(S.view==='map')mapNews();else if(!alTyping())quietRender();}catch(e){}
  },e=>{WR.err=(e&&e.message)||'unavailable';WR.ready=true;},{sure:true});}catch(e){WR.ready=true;}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{wrConnect();}catch(e){}return r;})(connect);
function wrPut(id,d){const x=wrNorm(id,d);if(!x)return;WR.docs=new Map(WR.docs);WR.docs.set(id,x);WR.rev++;try{wrWorldSync();}catch(e){}}
let wrFallMemo={rev:-1,at:undefined,v:[]},wrEndMemo={v:null,e:[]};
/* the capitals the map knows fell by time at (null: now), oldest first: a nation's last, which ended it, and those it
   lost while it had another city to move to (F.ni) */
function wrFallsAt(at){
  if(S.mode==='local'||!WR.docs.size)return [];
  if(wrFallMemo.rev===WR.rev&&wrFallMemo.at===at)return wrFallMemo.v;
  const v=[...WR.docs.values()].filter(x=>x.st==='fell'&&x.ft>0&&(at==null||x.ft<=at)).sort((a,b)=>a.ft-b.ft);
  wrFallMemo={rev:WR.rev,at,v};return v;
}
/* the falls that ended a nation (its last capital), oldest first */
function wrEndsAt(at){const v=wrFallsAt(at);if(wrEndMemo.v!==v)wrEndMemo={v,e:v.filter(F=>!F.ni)};return wrEndMemo.e;}
/* the fall of this nation as its record n stands (the one founded then), if its last capital fell */
/* the map knows the falls: the region's nations and its sieges are both in. Until then territory() leaves a fallen nation
   on the map with its capital where it stood, and a city taken in its fall reads as that nation's again (The Wandering
   Isles, 4 Dec 2026: a save made while the page loaded took Aquila, Vesad's capital until 2 Dec, for Vesad's, took its
   queued upgrade out and dropped the anchor that kept its people there). Saves that judge which cities are held wait for
   it. A first answer from this browser's own copy can lack a fall made elsewhere since: it is trusted once the server has
   answered, or WR_SETTLE after it came. (Until 31 December 2026 wrConnect took that copy for the server's answer) */
const WR_SETTLE=20000;
function wrHeard(){return S.mode!=='world'||!!worldHeardAt&&WR.ready&&!WR.err&&(!!WR.live||WR.at>0&&Date.now()-WR.at>=WR_SETTLE);}
function wrFellOf(id,n,FL){FL=FL||wrEndsAt(null);const f=(n&&n.founded)||0;for(const F of FL)if(!F.ni&&F.d===id&&(F.df?F.df===f:f<=F.ft))return F;return null;}
function myFall(){return S.nation&&S.mode==='world'?wrFellOf(myId(),S.nation):null;}
/* the fall a conquest belongs to: a hex taken from the fallen nation before its capital fell, by the besieger, one of
   the fallen nation's enemies, or for one of them (an ally's war, e.w). The referee's list of enemies (F.foes) holds the
   besieger and only the wars the fallen nation declared itself, since a war is kept in the record of the side that
   declared it; so a nation at war with it by its own declaration counts as well (wrSpoilWar). Until 24 Nov 2026 it did
   not: when Tela tyhate took Index Finger, the 45 hexes its ally Bearland had taken from Thalarara (30 of them handed
   on to Tela) went blank with the rest of Thalarara, and Tela's land was left full of holes (bug report). */
function wrSpoilOf(e,FL){
  if(typeof e.d!=='string')return null;
  for(const F of FL){if(F.d!==e.d||!(e.t<=F.ft+1000)||(F.df&&e.t<F.df))continue;
    if(e.src===F.a||F.foes.includes(e.src)||(e.w&&(e.w===F.a||F.foes.includes(e.w))))return F;
    if(wrSpoilWar(e.src,F.d,e.t)||(e.w&&wrSpoilWar(e.w,F.d,e.t)))return F;}
  return null;
}
/* a war between a and b covered time t, as warCovers reads it from both records; once b's record is gone (dissolved
   after its fall), a's own record alone: the war it declared on b, or one kept in its history (n.wh) */
function wrSpoilWar(a,b,t){
  if(!a||!b||a===b)return false;
  if(warCovers(a,b,t))return true;
  if(docOf(b)||hidDoc(b))return false;
  const A=docOf(a)||hidDoc(a);if(!A)return false;
  const d=(A.wars&&A.wars[b]&&A.wars[b].t)||0;if(d&&d<=t+1000)return true;
  for(const w of A.wh||[])if(w.w===b&&w.a<=t+1000&&t<=w.b+1000)return true;
  return false;
}
/* a nation nobody may attack at time t: in its grace after coming back (n.grc), or in the days after it rose again */
function wrShielded(n,t){if(!n)return false;const g=n.grc;if(g&&t>=g.t&&t<=g.u)return true;return !!(n.shd&&t<n.shd&&t>=(n.founded||0));}
function wrSafe(n,now){return wrShielded(n,now||Date.now());}
function wrSafeUntil(n,now){now=now||Date.now();let u=0;if(n&&n.grc&&n.grc.t<=now&&n.grc.u>now)u=n.grc.u;if(n&&n.shd>now)u=Math.max(u,n.shd);return u;}
protectedNow=(f=>function(id){if(f.apply(this,arguments))return true;const x=findNation(id);return !!x&&!x.npc&&!!x.n.shd&&x.n.shd>Date.now();})(protectedNow);

/* ── sieges ── */
/* the siege nation a lays to nation d's capital while it stands: begun against d as founded now, not fallen, within
   SIEGE_MAX, and the war between them still on (a peace or a surrender lifts it) */
function wrSiegeReady(s){return Math.max((s.t||0)+regMs(SIEGE_MS+Math.max(0,Math.min(3,Number.isInteger(s.ed)?s.ed:0))*3*3600000)+(s.pz||0),s.cp?s.cp.x:0);}
/* until when it stands */
function wrSiegeEnd(s){return (s.t||0)+regMs(SIEGE_MAX)+(s.pz||0);}
function wrSiege(a,d,now){
  now=now||Date.now();if(S.mode!=='world'||!WR.docs.size)return null;const D=docOf(d);if(!D)return null;
  /* of the capital d has now: a siege of a capital it lost since, its government gone elsewhere, has nothing to take */
  const cap=D.npc?num0(MAP.npcLoc[d]===undefined?-1:MAP.npcLoc[d]):cellOf(D.loc);
  if(D.npc&&npcFell(d,null))return null;
  let best=null;for(const x of WR.docs.values()){if(x.a!==a||x.d!==d||x.st!=='on')continue;if(x.df&&x.df!==(D.founded||0))continue;if(cap>=0&&x.c!==cap)continue;if(now>wrSiegeEnd(x)||x.t>now+60000)continue;if(!best||x.t>best.t)best=x;}
  if(!best)return null;
  /* the war still on: a siege never outlasts its war, since it ends SIEGE_MAX after it began and a truce lasts as long */
  const w=pairWar(a,d);if(!w.war)return null;
  return best;
}
/* a computer nation's siege (laid only by a Reach scenario, fr-scenario.js; #776): it makes no final assault, and lifts
   when SIEGE_MAX has passed, as wrSiege stops counting it */
function wrNpcLift(s,now){return `A computer nation makes no final assault: the siege lifts at ${peaceWhen(wrSiegeEnd(s),now)}.`;}
function wrSiegesOn(d,now){const out=[];if(S.mode!=='world')return out;const as=new Set();for(const x of WR.docs.values())if(x.d===d&&x.st==='on')as.add(x.a);for(const a of as){const s=wrSiege(a,d,now);if(s)out.push(s);}return out;}
/* the enemy capitals open to this nation's final assault: its siege has stood its day */
function wrOpenCaps(T,now){
  const out=new Set();if(S.mode!=='world'||!WR.docs.size)return out;const me=myId(),ds=new Set();
  for(const x of WR.docs.values())if(x.a===me&&x.st==='on')ds.add(x.d);
  for(const d of ds){const s=wrSiege(me,d,now);if(!s||now<wrSiegeReady(s))continue;const i=T.byId[d];if(i!==undefined&&T.list[i].cap===s.c)out.add(s.c);}
  return out;
}
function wrMine(T){const me=myId();return new Set([T.byId[me],...alliesOf(me).map(id=>T.byId[id])].filter(i=>i!==undefined));}
/* a capital that can be besieged: all the land its nation has left, or every land hex around it held by this nation or
   its allies. Round a capital its government moved to (capMoves), land that is nobody's protects nothing: nobody may claim
   it there, and its nation could give up a hex to be safe for good */
function wrCapExposed(T,ei){
  const cap=T.list[ei].cap;let land=0;for(let c=0;c<MAP.N;c++)if(T.owner[c]===ei&&MAP.T[c]>=2&&++land>1)break;
  if(land<=1)return true;
  const mine=wrMine(T);let any=false;
  for(let d=0;d<6;d++){const nb=MAP.nbr[cap*6+d];if(nb<0||MAP.T[nb]<2||T.list[ei].mvs&&T.owner[nb]<0)continue;if(!mine.has(T.owner[nb]))return false;any=true;}
  return any;
}
/* within reach as other hexes are (frontier): next to this nation's or its allies' land, or up to 3 hexes beyond across
   open land or shallow sea */
function wrCapReach(T,ei){
  const cap=T.list[ei].cap,mine=wrMine(T),seen=new Set([cap]);let layer=[cap];
  for(let d=0;d<=3;d++){const next=[];for(const c of layer)for(let k=0;k<6;k++){const nb=MAP.nbr[c*6+k];if(nb<0||seen.has(nb)||!MAP.T[nb])continue;seen.add(nb);const o=T.owner[nb];if(MAP.T[nb]>=2&&o>=0){if(mine.has(o))return true;continue;}next.push(nb);}layer=next;}
  return false;
}
/* why this nation may not lay siege to id's capital now, or '' */
function wrSiegeWhy(T,id,now){
  now=now||Date.now();const x=findNation(id);if(!x)return 'That nation is gone.';
  if(S.mode!=='world')return 'Sieges need the online game.';
  if(iAmHidden())return HID_WAR;
  const w=warWith(id);if(!w.war||!w.direct)return 'Only a war of your own, not an ally’s, can end in a siege.';
  if(w.iOffered)return 'Your army holds its fire while your peace offer stands.';
  if(w.g!=='c')return `This is a ${WAR_GOALS[w.g].n.toLowerCase()}. Only a war of conquest can lay siege to a capital.`;
  const su=wrSafeUntil(x.n,now);if(su)return `${x.n.name} cannot be attacked until ${fmtTime(su)}${dayTail(su,now)}.`;
  if(wrSiege(myId(),id,now))return '';
  const ei=T.byId[id];if(ei===undefined)return `${x.n.name} has no land on the map.`;
  /* a computer nation's government goes nowhere, so its capital is the last of its cities to fall (functions/npc-falls.js) */
  if(x.npc){const L=npcCities(id).filter(c=>!c.cap&&T.owner[c.c]===ei&&!npcGone(id,c));if(L.length)return `${x.n.capital||'Their capital'} can be besieged once ${x.n.name} has lost its other ${L.length===1?'city':'cities'}: it still holds ${list(L.map(c=>c.nm))}.`;}
  if(!wrCapExposed(T,ei))return `${x.n.capital||'Their capital'} can be besieged once it is all the land ${x.n.name} has left, or every hex around it is held by you or your allies.`;
  if(!wrCapReach(T,ei))return `Your army cannot reach ${x.n.capital||'their capital'} yet.`;
  return '';
}
function wrRefresh(){try{if(S.view==='map'){updateMapPanel();redrawMaps();}else render();}catch(e){}}
const WR_WHY={coming_soon:()=>COMING_SOON,maintenance:()=>MAINTENANCE,banned:()=>'This account is banned, so its army cannot fight.',hidden:()=>'A moderator has hidden one of the two nations.',
  nation:()=>'Your nation has not reached the region yet. Try again in a moment.',gone:nm=>`${nm} is no longer in your region.`,war:nm=>`The referee finds no war of conquest with ${nm}.`,
  grace:nm=>`${nm} cannot be attacked just now.`,capital:nm=>`The referee knows another capital of ${nm}. Reload the page and try again.`,siege:nm=>`There is no siege of ${nm}’s capital that has stood a day.`,surr:nm=>`${nm} has surrendered.`,
  pact:()=>'A pact binds the two sides.',ready:()=>'Your army is not ready: the referee counts no readiness left.'};
function wrWhyText(why,nm){const f=WR_WHY[why];return f?f(nm):'The referee could not be reached. Try again in a moment.';}
async function wrSiegeStart(id){
  if(WR.busy||!S.nation||OBS)return;const T=territory(),now=Date.now(),why=wrSiegeWhy(T,id,now),x=findNation(id);
  if(why){S.warMsg=why;toast(why);wrRefresh();return;}
  if(!S.db){toast('Sieges need the online game.');return;}
  if(wrSiege(myId(),id,now))return;
  const ei=T.byId[id],cap=T.list[ei].cap;
  WR.busy='siege';wrRefresh();
  let res;try{const api=await window.claude.use('referee');res=api&&api.siege?await api.siege({d:id,c:cap,...(x.npc?{cn:x.n.capital||''}:{})}):{ok:false,why:'none'};}catch(e){res={ok:false,why:(e&&e.code)||'unavailable'};}
  WR.busy='';
  if(!S.nation)return;
  if(!res||!res.ok){S.warMsg=wrWhyText(res&&res.why,x.n.name);toast(S.warMsg);wrRefresh();return;}
  if(res.id&&res.doc)wrPut(res.id,res.doc);
  const t=+res.t||now,n=clone(S.nation);n.log.unshift({t,k:'siege',a:id,b:x.n.name,fx:x.n.capital||''});n.log=n.log.slice(0,60);commit(n);
  S.warMsg=`Your army has laid siege to ${x.n.capital}, the capital of ${x.n.name}. The final assault can go in from ${peaceWhen(wrSiegeReady(res.doc||{t}),now)} until ${peaceWhen(t+SIEGE_MAX,now)}. ${x.npc?`If it succeeds, ${x.n.name} falls for good, and other computer nations may condemn you.`:`${x.n.name} has been sent word: it may surrender, or hold out and fight.`}`;
  toast(`The siege of ${x.n.capital} has begun.`);wrRefresh();
}

/* ── surrender and tribute ── */
function wrSurrender(a){
  const me=myId(),sg=wrSiege(a,me),x=findNation(a);if(!S.nation||OBS)return;
  if(!sg||!x){toast('There is no siege to surrender to.');S.wrSurr=null;wrRefresh();return;}
  const now=Date.now(),n=clone(S.nation);
  n.surr={...(n.surr||{}),[a]:now};
  n.trib=(Array.isArray(n.trib)?n.trib.filter(t=>t&&t.u>now):[]).concat({to:a,t:now,u:now+TRIB_MS}).slice(-6);
  applyEffects(n,{happy:-3,pol:-1});
  n.log.unshift({t:now,k:'surr',a,b:x.n.name});n.log=n.log.slice(0,60);
  commit(n);S.wrSurr=null;
  S.warMsg=`${n.name} has surrendered to ${x.n.name}. The war is over on current lines. For 14 days ${n.name} pays ${Math.round(TRIB_SHARE*100)}% of its spare materials to ${x.n.name}, and neither may declare war on the other.`;
  S.relMsg={id:a,txt:S.warMsg};toast(`Surrendered to ${x.n.name}.`);wrRefresh();
}
/* a tribute counts while its surrender stands in the payer's record (the same moment) */
function wrTribLive(n,t,now){return !!t&&t.t<=now&&t.u>now&&typeof t.to==='string'&&!!n.surr&&n.surr[t.to]===t.t;}
/* what a nation pays (negative) or receives in tribute a day, by material */
function wrTribute(n){
  const out={},now=Date.now();if(!n||n.npc)return out;
  let E;try{E=economy();}catch(e){return out;}const i=E.byDoc.get(n);if(i===undefined)return out;const id=E.T.list[i].id;
  const add=(r,v)=>{if(v)out[r]=(out[r]||0)+v;};
  for(const t of Array.isArray(n.trib)?n.trib:[])if(wrTribLive(n,t,now))for(const r of RES)add(r,-TRIB_SHARE*spareOf(E,id,r));
  for(const x of E.T.list){if(x.npc||x.id===id)continue;for(const t of Array.isArray(x.n.trib)?x.n.trib:[])if(t&&t.to===id&&wrTribLive(x.n,t,now))for(const r of RES)add(r,TRIB_SHARE*spareOf(E,x.id,r));}
  /* and what a casus belli that was settled asks of it, or brings it (2026-12-23-ca-casus.js) */
  if(typeof casTribs==='function')for(const [from,k] of casTribs(id,now))if(E.T.byId[from]!==undefined)for(const r of RES)add(r,k*TRIB_SHARE*spareOf(E,from,r));
  return out;
}
stockRates=(f=>function(n){const o=f.apply(this,arguments);try{const d=wrTribute(n);for(const r in d)if(r in o)o[r]=Math.max(0,o[r]+d[r]);}catch(e){}return o;})(stockRates);

/* ── active defence: fortified hexes ── */
function wrForts(n,now){const o={};if(n&&n.fort&&typeof n.fort==='object')for(const [c,u] of Object.entries(n.fort))if(+u>now&&+u<=now+FORT_MS+60000)o[c]=+u;return o;}
function wrFortify(cell){
  if(!S.nation||OBS)return;const T=territory(),mi=T.byId[myId()],now=Date.now();
  if(mi===undefined||T.owner[cell]!==mi)return;
  if(!enemies().length){toast('Hexes are fortified in wartime.');return;}
  if(readiness(S.nation,now).r<1){toast('Your army has no readiness left. A point returns every few minutes.');return;}
  const live=wrForts(S.nation,now);if(live[cell]){toast('That hex is already fortified.');return;}
  if(Object.keys(live).length>=FORT_MAX){toast(`At most ${FORT_MAX} hexes can be fortified at a time.`);return;}
  const n=clone(S.nation);spendReady(n,now);n.fort={...live,[cell]:now+FORT_MS};commit(n);
  S.warMsg=`Your engineers dug in ${placePhrase(cell)}: for 12 hours the hex is ${Math.round((FORT_DEF-1)*100)}% harder to take.`;
  toast('Hex fortified for 12 hours.');wrRefresh();
}
/* the war's modifiers in a battle: the capital's last stand, a fortified hex, a rally to win back land lost within the
   day (or while away, during a grace), a city rising for its own nation, and a risen nation's former land */
BATTLE_MODS.push((T,cell,ai,bi)=>{
  const A=T.list[ai],B=T.list[bi];if(!A||!B)return null;const now=Date.now(),notes=[];let att=1,def=1;
  if(T.isCap[cell]&&B.cap===cell){def*=CAP_DEF;notes.push(`${B.me?'Your':'The'} capital’s last defenders make it ${Math.round((CAP_DEF-1)*100)}% harder to take.`);}
  if(!B.npc&&wrForts(B.n,now)[cell]){def*=FORT_DEF;notes.push(`${B.me?'You have':'They have'} fortified the hex: ${Math.round((FORT_DEF-1)*100)}% harder to take.`);}
  if(T.occ[cell]&&T.orig[cell]===ai&&!A.npc){const tk=(T.tk&&T.tk[cell])||0,g=A.n.grc;if(now-tk<=RALLY_MS||(g&&g.u>now&&tk<=g.t)){att*=RALLY;notes.push(`${A.me?'Your':'Their'} troops rally to win back land lost ${now-tk<=RALLY_MS?'within the day':'while away'}: ${Math.round((RALLY-1)*100)}% stronger.`);}}
  try{const ct=cityState(T).byCell.get(cell);if(ct&&ct.fid===A.id&&ct.hi===bi&&!A.npc){att*=LIBERATE;notes.push(`The people of ${ct.nm} rise to free their own city: ${Math.round((LIBERATE-1)*100)}% stronger.`);}}catch(e){}
  if(T.spoil&&T.spoil.get(cell)===A.id&&A.n.fel){att*=OLD_LAND;notes.push(`This was ${A.me?'your':'their'} land before the fall: ${Math.round((OLD_LAND-1)*100)}% stronger.`);}
  return att===1&&def===1?null:{att,def,note:notes.join(' ')};
});

/* ── raids ── */
/* what a raid carries off from a hex: something of each material, more where the land yields it */
function wrLoot(cell){const o={};for(const r of ['food','timber','iron','oil'])o[r]=Math.round(8+6*(CELL_RES[r][cell]||0));o.goods=10;return o;}
/* the hexes raided in the last RAID_IDLE that their holder still holds: they yield nothing meanwhile */
function wrRaided(T,now){
  const out=new Set();if(!T)return out;
  const add=(id,n)=>{if(!n||!Array.isArray(n.raid))return;for(const e of n.raid){if(!e||now-e.t>RAID_IDLE||e.t>now+60000)continue;if(!sealed(id,e,n))continue;const di=T.byId[e.d];if(di===undefined||T.owner[e.c]!==di)continue;if(!warCovers(id,e.d,e.t)&&!(e.w&&warCovers(id,e.w,e.t)))continue;out.add(e.c);}};
  if(S.nation)add(myId(),S.nation);if(S.mode!=='local')for(const id of Object.keys(S.world))if(id!==S.uid)add(id,S.world[id]);
  return out;
}
/* hexes this nation has taken from id since the war began (a border war's limit) */
function wrTakenIn(n,id,since){return ((n&&n.conq)||[]).filter(e=>e&&!e.n&&e.d===id&&e.t>=since).length;}
/* before an attack: '' or why it may not go ahead (a border war's limit) */
function wrAttackWhy(en){
  const w=warWith(en.id);if(!w.war||!w.direct||!w.byMe)return '';
  if(w.g==='b'&&wrTakenIn(S.nation,en.id,w.since)>=BORDER_CAP)return `This is a border war, and your army has taken the ${BORDER_CAP} hexes it may. Make peace, or end this war and declare another.`;
  return '';
}
function wrRaidOn(en){const w=warWith(en.id);return !!(w.war&&w.direct&&w.byMe&&w.g==='r');}

/* ── how many wars a nation is fighting, and what they cost ── */
let wrWarMemo={k:'',m:null};
/* every nation's direct wars, as [{id, g}] by nation id.
   Two nations in the same defence pact are not at war, whatever their records still say: atWar() has always said so,
   so the War page shows no front and no peace button. A war with a computer nation that the pact's leader then
   brought into the pact (only the leader's own wars stop that) went on counting here, so weariness climbed every day,
   with upkeep, a war mood in every city and lost people, against a war the player could neither see nor end (bug
   report VIT-ZZ84O, 15 Dec 2026). */
function wrWarMap(){
  politics();const k=polMemo.k+'|'+WR.rev+'|'+Math.floor(Date.now()/60000);if(wrWarMemo.k===k&&wrWarMemo.m)return wrWarMemo.m;
  const m=new Map(),seen=new Set(),docs=[];if(S.nation)docs.push([myId(),S.nation]);if(S.mode!=='local')for(const id of Object.keys(S.world))if(id!==S.uid)docs.push([id,S.world[id]]);
  const add=(a,b,g,s)=>{let l=m.get(a);if(!l)m.set(a,l=[]);l.push({id:b,g,s});};
  for(const [a,d] of docs)for(const b of Object.keys((d&&d.wars)||{})){const key=a<b?a+'|'+b:b+'|'+a;if(seen.has(key))continue;seen.add(key);let w;try{w=pairWar(a,b);}catch(e){continue;}if(!w||!w.war)continue;try{if(sameAlliance(a,b))continue;}catch(e){}add(a,b,w.g||'c',w.since||0);add(b,a,w.g||'c',w.since||0);}
  wrWarMemo={k,m};return m;
}
function wrWarsOf(id){try{return wrWarMap().get(id)||[];}catch(e){return [];}}
/* how fast war wears a nation down: its wars, each weighed by its aim, more than adding up. One it began without a casus belli
   counts more, for its share of them (cundTimes, 2026-12-24-ca-undeclared.js); so does one on a nation others attack too (cpsGang, 2027-01-06-ca-caps.js). at: only the wars that had begun by then */
function wrWarWeight(id,at){let s=0,x=0;const mine=id===myId()&&typeof cundTimes==='function';for(const w of wrWarsOf(id)){if(at&&w.s>at)continue;const v=(WAR_GOALS[w.g]||WAR_GOALS.c).w;s+=v;x+=v*(mine?cundTimes(w.id)*(typeof cpsGang==='function'?cpsGang(w.id):1):1);}return s>0?Math.pow(s,1.3)*(x/s):0;}
/* a war's upkeep, a day, as a share of what the nation uses in peacetime; k wars cost k^1.5 times one. A garrison holds
   each occupied city, and its cost is per city rather than per war, so it is left as it was.
   2026-11-26: doubled. War was cheap enough to run on the side, and the material bill is what makes a long war a
   choice rather than a habit. */
const WAR_UP={food:0.24,timber:0.16,iron:0.36,oil:0.3,goods:0.2},GARRISON={food:6,iron:3,goods:2};
function wrUpkeep(T,CSt,dem,L){
  const war=Object.fromEntries(RES.map(r=>[r,new Float64Array(L)])),gar=new Int32Array(L),wars=new Int32Array(L);
  T.list.forEach((x,i)=>{if(x.npc||x.hid)return;const k=wrWarsOf(x.id).length;if(!k)return;wars[i]=k;const z=econSize(x),f=Math.pow(k,1.5);for(const r of RES){const v=z*DEMAND[r]*WAR_UP[r]*f;dem[r][i]+=v;war[r][i]+=v;}});
  for(const ct of CSt.all){if(!ct.active||ct.npc||ct.hi<0||ct.hi===ct.fi)continue;const i=ct.hi;if(!T.list[i]||T.list[i].npc)continue;gar[i]++;for(const r in GARRISON){dem[r][i]+=GARRISON[r];war[r][i]+=GARRISON[r];}}
  return {war,gar,wars};
}
/* the worst shortage a nation has, 0..1 (1: none), from the last economy worked out (cities read it while the economy is
   still being made, so they take the one before) */
function wrShort(n,id,skip){const E=econMemo&&econMemo.v;if(!E||!n)return {q:1,r:''};let i=E.byDoc.get(n);if(i===undefined&&id)i=E.T.byId[id];if(i===undefined)return {q:1,r:''};let q=1,r='';for(const k of RES){if(k===skip)continue;const v=Math.min(1,E.ratio[k][i]);if(v<q){q=v;r=k;}}return {q,r};}
/* Weariness runs 0 to 100. A government may overrule the call for peace with a decree (wwFight below): the people
   will then bear WW_OR_TOP, and the ceiling bleeds back to 100 across WW_OR_DAYS, so the room bought drains away. */
const WW_OR_TOP=120,WW_OR_EXTRA=WW_OR_TOP-100,WW_OR_DAYS=3,WW_OR_MS=WW_OR_DAYS*DAY;
function wrWeary(n){return clamp(+((n&&n.wwy)||0),0,WW_OR_TOP);}
/* the ceiling the people will bear now: 100, or more while an overrule still holds */
function wwCeil(n,now){
  const t=+((n&&n.wwo)||0);if(!t)return 100;
  const k=1-Math.max(0,(now||Date.now())-t)/WW_OR_MS;
  return k<=0?100:Math.round((100+WW_OR_EXTRA*k)*10)/10;
}

/* ── cities at war: shortages, weariness, occupation, strikes ── */
function wrCityMood(ct,now){
  const out=[],T=ct.tT;if(!T)return out;const hi=T.owner[ct.c];if(hi<0)return out;const x=T.list[hi];if(!x||x.npc)return out;
  const fi=T.byId[ct.fid];
  if(fi!==hi&&!ct.npc){const tk=(T.tk&&T.tk[ct.c])||0;out.push([now-tk<7*DAY?-20:-10,'Under occupation']);}
  if(!wrWarsOf(x.id).length)return out;
  const t2=typeof ct2LineOf==='function',sh=wrShort(x.n,x.id,t2&&ct2LineOf(ct,'farm')==='stores'?'food':'');if(sh.q<0.995)out.push([-Math.round(40*(1-sh.q)),`Wartime shortages (${sh.r})`]);
  const ww=wrWeary(x.n);if(ww>=5){const hf=t2&&ct2LineOf(ct,'theatre')==='people';out.push([-Math.round(ww/(hf?10:5)),hf?'War weariness, halved by the People’s Theatre':'War weariness']);}
  const b=x.n.wmb;if(b&&b.u>now&&b.v)out.push([clamp(Math.round(b.v),-20,20),'How the government met the war’s complaints']);
  return out;
}
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);let ps=[];try{ps=wrCityMood(ct,now||Date.now());}catch(e){}
  if(!ps.length)return m;let v=55;for(const [d] of m.parts)v+=d;for(const p of ps){v+=p[0];m.parts.push(p);}
  m.v=clamp(Math.round(v),0,100);return m;
})(cxMood);
/* a city at war whose mood falls under STRIKE_AT goes on strike: its buildings stop work */
function wrAtWarCity(ct){const T=ct.tT;if(!T)return false;const hi=T.owner[ct.c];return hi>=0&&!!T.list[hi]&&!T.list[hi].npc&&wrWarsOf(T.list[hi].id).length>0;}
cxMoodOn=(f=>function(ct,now){f.apply(this,arguments);try{ct.strike=ct.mood<STRIKE_AT&&wrAtWarCity(ct);if(ct.strike)ct.mk=0;}catch(e){ct.strike=false;}})(cxMoodOn);
/* this nation's cities as the war leaves them: complaining (Restless for want of materials or for weariness), striking */
function wrUnrest(){
  const out={complain:[],strike:[],short:{},ww:0,at:false};if(!S.nation)return out;
  out.at=wrWarsOf(myId()).length>0;if(!out.at)return out;out.ww=wrWeary(S.nation);
  try{const E=economy(),i=E.T.byId[myId()];if(i!==undefined)for(const r of RES)out.short[r]=Math.min(1,E.ratio[r][i]);}catch(e){}
  try{const T=territory(),mi=T.byId[myId()];for(const ct of cityState(T).all){if(!ct.active||ct.hi!==mi)continue;if(ct.strike)out.strike.push(ct);else if(ct.mood<30)out.complain.push(ct);}}catch(e){}
  return out;
}

/* weariness v from at to now: it climbs from the day each war began, and falls on the days before. Every day since the last
   save counted as a day of war until 2 January 2027: a player back after 24 days, 31 hours into a war, went from 0 to 100 */
function wwCarry(n,v,at,now){
  const id=myId(),k=WW_DAY*(1-(typeof ct2Cinema==='function'?ct2Cinema(n,now):0));let t=Math.max(at,now-30*DAY);
  for(const u of [...new Set(wrWarsOf(id).map(w=>w.s).filter(s=>s>t&&s<now))].sort((a,b)=>a-b).concat(now)){
    const wl=wrWarWeight(id,t),d=Math.max(0,u-t)/DAY;v=wl>0?v+d*k*wl:Math.max(0,v-d*WW_PEACE);t=u;}
  return v;
}

/* ── war weariness, the comeback grace, and wartime losses, at each save ──
   Both wait for the server's map (landSure): on this browser's older copy the wars and the land lost are not there yet. An
   absence (GRACE_AWAY) brings weariness to WW_BACK at most, the days and the hexes lost together, so nobody comes back to a
   peace their government made without them; not where it stood there when they left, or a player who looks in once a day
   would never tire of a war */
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[];if(!n||n.npc||OBS||S.mode==='readonly'||cellOf(n.loc)<0||!landSure())return out;
  const at=+n.wwyAt||now,wl=wrWarWeight(myId()),v0=wrWeary(n);let v=wwCarry(n,v0,at,now);
  try{const T=territory(),mi=T.byId[myId()];if(mi!==undefined){const lost=T.lost[mi]||0,prev=+n.wwL||0;if(lost>prev&&wl>0)v+=lost-prev;if(lost!==prev)n.wwL=lost;}}catch(e){}
  if(now-at>=GRACE_AWAY&&v0<WW_BACK)v=Math.min(v,WW_BACK);
  const cl=wwCeil(n,now),or=cl>100;
  v=Math.round(clamp(v,0,or?WW_OR_TOP:100)*100)/100;if(v>0||n.wwy)n.wwy=v;else delete n.wwy;n.wwyAt=now;
  /* weariness at the ceiling forces the government to sue for peace on current lines with every enemy. An overrule
     raises that ceiling for three days; when it lapses, or when weariness outruns it, the peace comes anyway. */
  if(v>=cl&&wl>0){const k=wrSueAll(n,now,'wwpeace');delete n.wwo;
    if(k)out.push(`War weariness has broken the nation’s will to fight.${or?' The days the government bought are over.':''} The government has sued for peace on current lines with ${k===1?'its enemy':'all '+k+' of its enemies'}.`);}
  else if(n.wwo&&now-n.wwo>=WW_OR_MS)delete n.wwo;
  return out;
});
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[];if(!n||n.npc||OBS||S.mode!=='world'||!worldHeardAt||cellOf(n.loc)<0||!landSure())return out;
  const prev=+n.gck||+(old&&old.popAt)||0;n.gck=now;
  if(!prev||now-prev<GRACE_AWAY||(n.grc&&now-n.grc.t<GRACE_GAP))return out;
  let k=0;try{const T=territory(),mi=T.byId[myId()];if(mi===undefined)return out;for(let c=0;c<MAP.N;c++)if(T.occ[c]&&T.orig[c]===mi&&T.tk[c]>prev)k++;}catch(e){return out;}
  if(!k)return out;
  n.grc={t:now,u:now+GRACE_MS,k};n.log.unshift({t:now,k:'grace',a:String(k)});n.log=n.log.slice(0,60);
  out.push(`While you were away, enemies took ${hexWord(k)} of your land. Your people rally: nobody may attack ${n.name} until ${fmtTime(now+GRACE_MS)}${dayTail(now+GRACE_MS,now)}, and your army fights ${Math.round((RALLY-1)*100)}% harder to win the land back. The grace ends if your army attacks land that was never yours.`);
  return out;
});
/* sue for peace on current lines with every direct enemy (forced by weariness, or chosen in a war edict): the number */
function wrSueAll(n,now,why){
  let k=0;const names=[];
  for(const w of wrWarsOf(myId())){const id=w.id;if(n.peace&&n.peace[id]&&n.peace[id]>=((n.wars&&n.wars[id]&&n.wars[id].t)||0)&&!NPC_SET.has(id)){continue;}
    n.peace={...(n.peace||{}),[id]:now};n.pterm={...(n.pterm||{}),[id]:'keep'};k++;names.push(nameOf(id));}
  if(k){n.log.unshift({t:now,k:why||'sue',a:String(k),b:names.slice(0,3).join(', ')});n.log=n.log.slice(0,60);}
  return k;
}
/* the people a nation at war loses: its growth slows with each war, and it loses a share of its people a day for each
   war, for want of food and for weariness (pwl, popNow) */
function wrPopFx(n){
  const k=wrWarsOf(myId()).length;if(!k)return {m:1,l:0};
  let qf=1;try{const E=economy(),i=E.T.byId[myId()];if(i!==undefined)qf=Math.min(1,E.ratio.food[i]);}catch(e){}
  return {m:Math.max(0,1-0.45*k),l:Math.round((0.004*k+0.03*(1-qf)+0.01*wrWeary(n)/100)*1e5)/1e5};
}
growthSnap=(f=>function(n){f.apply(this,arguments);try{if(n&&!n.npc&&cellOf(n.loc)>=0){const x=wrPopFx(n);if(x.l>0)n.pwl=x.l;else delete n.pwl;if(x.m<1&&n.pr>0)n.pr=Math.round(n.pr*x.m*1e5)/1e5;}}catch(e){}})(growthSnap);

/* ── what the record keeps ── */
NORM_HOOKS.push((n,d)=>{
  const now=Date.now(),ok=v=>typeof v==='number'&&isFinite(v)&&v>0;
  if(d.surr&&typeof d.surr==='object'){const o={};for(const k of Object.keys(d.surr).slice(0,20))if(k.length<=128&&ok(d.surr[k]))o[k]=d.surr[k];if(Object.keys(o).length)n.surr=o;}
  if(Array.isArray(d.trib)){const t=d.trib.filter(x=>x&&typeof x.to==='string'&&x.to.length<=128&&ok(x.t)&&ok(x.u)&&x.u>x.t&&x.u-x.t<=TRIB_MS+60000).slice(-6).map(x=>({to:x.to,t:x.t,u:x.u}));if(t.length)n.trib=t;}
  if(d.grc&&ok(d.grc.t)&&ok(d.grc.u)&&d.grc.u>d.grc.t&&d.grc.u-d.grc.t<=GRACE_MS+60000)n.grc={t:d.grc.t,u:d.grc.u,k:clamp(Math.round(+d.grc.k||0),0,999)};
  if(ok(d.gck))n.gck=d.gck;
  if(ok(d.shd)&&d.shd<=(+d.founded||0)+SHIELD_MS+60000)n.shd=d.shd;
  if(d.fort&&typeof d.fort==='object'){const o={};for(const [c,u] of Object.entries(d.fort).slice(0,FORT_MAX*3)){const ci=+c;if(Number.isInteger(ci)&&ci>=0&&ci<MAP.N&&ok(u)&&u>now)o[ci]=u;}if(Object.keys(o).length)n.fort=o;}
  if(ok(d.wwy))n.wwy=clamp(d.wwy,0,WW_OR_TOP);if(ok(d.wwyAt))n.wwyAt=d.wwyAt;if(ok(d.wwL))n.wwL=Math.round(d.wwL);
  /* the overrule: when it was made, never later than now, so a forged record cannot hold the ceiling up for ever */
  if(ok(d.wwo)&&d.wwo<=now+60000)n.wwo=d.wwo;
  if(ok(d.pwl))n.pwl=Math.min(0.2,d.pwl);
  if(Array.isArray(d.raid)&&d.cv===MAP_VER){const r=d.raid.filter(e=>e&&Number.isInteger(e.c)&&e.c>=0&&e.c<MAP.N&&ok(e.t)&&typeof e.d==='string'&&e.d.length<=128&&now-e.t<30*DAY).slice(-60).map(e=>{const o={c:e.c,t:e.t,d:e.d};if(typeof e.s==='string'&&e.s.length<=100)o.s=e.s;if(typeof e.s2==='string'&&e.s2.length<=100)o.s2=e.s2;if(typeof e.w==='string'&&e.w.length<=60)o.w=e.w;if(e.ok===1)o.ok=1;return o;});if(r.length)n.raid=r;}
  if(d.fel&&typeof d.fel==='object'&&ok(d.fel.ft)){const s=(v,k)=>String(v||'').slice(0,k);n.fel={ft:d.fel.ft,by:s(d.fel.by,128),bn:s(d.fel.bn,40),nm:s(d.fel.nm,40),cap:s(d.fel.cap,40),reg:s(d.fel.reg,40),df:+d.fel.df||0};}
  if(d.wmb&&ok(d.wmb.u)&&d.wmb.u>now)n.wmb={v:clamp(Math.round(+d.wmb.v||0),-20,20),u:d.wmb.u};
  if(ok(d.wed))n.wed=d.wed;
});

/* ── edict effects: weariness (wwy), the cities' war mood (wmb {v, d days}), and suing for peace (wpeace) ── */
applyEffects=(f=>function(n,e){
  if(e&&n&&!n.npc&&(e.wwy||e.wmb||e.wpeace)){e=Object.assign({},e);const now=Date.now();
    if(e.wwy){const v=clamp((+n.wwy||0)+e.wwy,0,100);if(v>0)n.wwy=v;else delete n.wwy;}
    if(e.wmb&&typeof e.wmb==='object')n.wmb={v:clamp(Math.round(+e.wmb.v||0),-20,20),u:now+clamp(+e.wmb.d||1,0.1,14)*DAY};
    if(e.wpeace)wrSueAll(n,now,'sue');
    delete e.wwy;delete e.wmb;delete e.wpeace;}
  return f.call(this,n,e);
})(applyEffects);

/* ── the five war edicts: they come while the nation is at war and its cities complain or strike ── */
const WAR2_ISSUES=[
{id:'wr-bread',c:'world',t:'Bread Queues',q:'The war has emptied the bakeries of {CAP}. Queues form before dawn and end in shouting, and this morning a crowd tipped over a bread van outside the Ministry of Supply. Every city in {N} is asking the same question: who eats first, the army or the people?',o:[
 {t:'“Open the army’s granaries,” says Welfare Minister {HEA}. “Soldiers fight for their families. Let the families eat, and the soldiers will fight all the harder.”',e:{happy:3,health:1,mil:-2,dmst:{food:-80},wmb:{v:8,d:3}},fx:'the army’s grain went to the city bakeries, and the queues shortened'},
 {t:'“Ration it, and ration it fairly,” says Interior Minister {INT}. “A book of coupons for every household, the same for a minister as for a miner. Nobody gets fat, and nobody starves.”',e:{equal:3,civil:-2,happy:-1,wmb:{v:5,d:3}},fx:'every household carries a ration book stamped with the national crest'},
 {t:'“The enemy emptied those shelves, not us,” says Defence Minister {DEF}. “Put that on a poster, put it on every bakery door, and the queues will cheer the army instead of cursing it.”',e:{pol:-2,happy:-1,mil:2,wwy:-5},fx:'posters on every bakery door blame the enemy for the empty shelves'},
 {t:'“No war is worth a hungry child,” says Foreign Minister {FOR}. “Offer peace on the lines we hold today, and bring the bread home.”',e:{happy:2,mil:-3,wpeace:1},fx:'the government sued for peace on current lines to end the bread queues'}]},
{id:'wr-foundry',c:'world',t:'The Foundry Walkout',q:'With iron and fuel going to the front, the foundries of {N} are working double shifts on half rations. This morning the furnace crews walked out. “We make the guns,” reads the banner over the gates, “so we can name the price.”',o:[
 {t:'“Pay them, and pay them now,” says Labour Minister {WRK}. “A war bonus for every shift. It costs less than a week without shells.”',e:{equal:2,econ:-2,wealth:-1,dmst:{goods:-50},wmb:{v:12,d:3}},fx:'every foundry worker gets a war bonus, paid in cash at the gate'},
 {t:'“A strike in wartime is desertion,” says Defence Minister {DEF}. “Put the strikers in uniform and send them back to the furnaces under orders.”',e:{mil:3,civil:-6,happy:-4,wwy:5,wmb:{v:6,d:2}},fx:'the furnace crews were drafted and sent back to work in uniform'},
 {t:'“There are always more hands,” says Finance Minister {FIN}. “Bring in workers from the farms and the towns, and let the strikers sit at home.”',e:{econ:1,crime:2,equal:-3,wmb:{v:4,d:2}},fx:'farmhands crossed the picket lines to keep the furnaces burning'},
 {t:'“They are right that it cannot go on,” says Foreign Minister {FOR}. “Offer peace on current lines, and the iron can go back to building bridges.”',e:{happy:2,mil:-3,wpeace:1},fx:'the government sued for peace on current lines after the foundry walkout'}]},
{id:'wr-mothers',c:'world',t:'The March of the Mothers',q:'Thousands of mothers, wives and sisters of soldiers marched on {CAP} today, carrying photographs of sons who have not come home. They stood in silence outside the {L}’s office until dark. The newspapers are calling it the quietest protest in the history of {N}, and the hardest to ignore.',o:[
 {t:'“Meet them, and honour the fallen,” says Culture Minister {CUL}. “A memorial in every town square, and a day of mourning. Grief that is shared is grief that can be borne.”',e:{culture:2,happy:2,relig:1,wwy:-15,dmst:{goods:-40,timber:-40}},fx:'a memorial to the war’s dead stands in every town square'},
 {t:'“Keep the photographs out of the newspapers,” says Interior Minister {INT}. “A nation at war cannot afford to look at its losses every morning.”',e:{civil:-4,pol:-1,wwy:-8},fx:'the newspapers no longer print the names of the war’s dead'},
 {t:'“Promise them it will end,” says Foreign Minister {FOR}. “Offer peace on the lines we hold, and tell the mothers their sons are coming home.”',e:{happy:3,wpeace:1,wwy:-10},fx:'the government sued for peace on current lines after the March of the Mothers'}]},
{id:'wr-general',c:'world',t:'General Strike',q:'The strikes have spread. Trams stand in their depots, the docks are silent and the post is piling up in sorting offices across {N}. The unions have issued one demand, printed on a single sheet and pasted to every wall: “Bread, fuel, and an end to the war.”',o:[
 {t:'“Martial law, until the trams run,” says Defence Minister {DEF}. “Soldiers in the depots and the docks. The nation is at war, and it will work like it.”',e:{civil:-8,safety:3,happy:-5,wwy:5,wmb:{v:10,d:2}},fx:'soldiers stood guard in the depots and docks until the strike broke'},
 {t:'“Give them what we can,” says Labour Minister {WRK}. “Higher wages, the fuel ration doubled, and a seat for the unions at the war council.”',e:{equal:3,econ:-3,wealth:-2,dmst:{goods:-60,oil:-40},wmb:{v:15,d:3}},fx:'the unions won higher wages and a seat at the war council'},
 {t:'“A government of national unity,” says the {L}. “Every party, every union, every chamber of commerce at one table. Nobody strikes against a government they sit in.”',e:{pol:3,happy:2,wwy:-10,wmb:{v:6,d:3}},fx:'a government of national unity, unions included, now runs the war'},
 {t:'“They have asked for an end to the war,” says Foreign Minister {FOR}. “It is the one demand we can grant today. Offer peace on current lines.”',e:{happy:3,mil:-3,wpeace:1},fx:'the government sued for peace on current lines to end the general strike'}]},
{id:'wr-profit',c:'world',t:'The Profiteers’ Warehouses',q:'While the shops of {N} stand empty, a newspaper has found warehouses on the edge of {CAP} stacked to the ceiling with timber, cloth and tinned food. Their owners are selling it a crate at a time, at ten times the price, to anyone who can pay.',o:[
 {t:'“Seize every crate,” says Interior Minister {INT}. “Hoarding in wartime is theft from the nation. The goods go to the shops at the old price, and the hoarders go to court.”',e:{econ:-2,corrupt:-3,equal:2,dmst:{goods:60,timber:60},wmb:{v:6,d:3}},fx:'the hoarders’ warehouses were seized and their goods sold at the old price'},
 {t:'“Fix the prices, and the hoarding stops by itself,” says Finance Minister {FIN}. “A legal price for bread, cloth and timber, posted in every shop window.”',e:{econ:-3,equal:2,wmb:{v:8,d:3}},fx:'a legal price for bread, cloth and timber is posted in every shop window'},
 {t:'“Somebody has to keep goods moving,” says a well-dressed adviser who will not give his name. “Leave the merchants alone. The shops will fill up in time.”',e:{corrupt:4,crime:2,wealth:1,wmb:{v:-4,d:3}},fx:'the profiteers kept their warehouses, and their prices'}]}];
for(const is of WAR2_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
/* which war edict is due: one at a time and a day apart, while the nation is at war and its cities complain or strike;
   the one that fits the trouble first, then any not seen for three days */
const WAR2_GAP=20*3600000,WAR2_AGAIN=3*DAY;
function wrEdictDue(n,now){
  if(OBS||!n||n.npc||!Array.isArray(n.inbox)||S.mode==='readonly'||n!==S.nation&&n.founded!==(S.nation&&S.nation.founded))return null;
  if(n.inbox.some(x=>x&&WAR2_ISSUES.some(i=>i.id===x.id)))return null;
  if(n.wed&&now-n.wed<WAR2_GAP)return null;
  const U=wrUnrest();if(!U.at||(!U.complain.length&&!U.strike.length))return null;
  const seen=id=>(n.answered||[]).some(a=>a.id===id&&now-(+a.t||0)<WAR2_AGAIN);
  const want=[];
  if(U.strike.length>=2)want.push('wr-general');
  if(U.strike.length&&((U.short.iron??1)<1||(U.short.oil??1)<1))want.push('wr-foundry');
  if((U.short.food??1)<1)want.push('wr-bread');
  if((U.short.goods??1)<1||(U.short.timber??1)<1)want.push('wr-profit');
  if(U.ww>=40)want.push('wr-mothers');
  for(const is of WAR2_ISSUES)want.push(is.id);
  const id=want.find(x=>!seen(x));
  return id?{id,at:now}:null;
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;try{if(m&&Array.isArray(m.inbox)&&deskN(m.inbox)<EDICT_KEEP)due=wrEdictDue(m,now);}catch(e){console.warn('war edicts',e);}if(!due)return m;
  const out=m===n?clone(m):m;out.wed=now;out.inbox.push(due);return out;
})(syncInbox);

/* ── the fall: the screen a fallen nation's player sees, and rising again ── */
const WR_KEEP=['ach','tly','tlf','tlx','rpt','cpt','cdc','ptu','ptz','cuS','cuI','cuV','cuC','cuP','scr','hx'],WR_FALL_KEY='edictum.fallen';
function wrCarry(v){try{if(v===undefined){const o=JSON.parse(localStorage.getItem(WR_FALL_KEY)||'null');return o&&o.uid&&Date.now()-o.t<7*DAY?o:null;}
  if(v===null)localStorage.removeItem(WR_FALL_KEY);else localStorage.setItem(WR_FALL_KEY,JSON.stringify(v));}catch(e){}return null;}
/* a nation risen from its fall is founded from the charter, as Start over is (foundView) */
function wrCarryMine(){const c=wrCarry();return !!c&&c.uid===S.uid;}
function wrRiseStock(n){const o={};try{const st=stockNow(n,Date.now());for(const r of RES)o[r]=Math.floor(num0(st[r])*0.25);}catch(e){}return o;}
function wrRise(mode){
  const n=S.nation,F=myFall();if(!n||!F||OBS)return;
  const d=Object.assign(newDraft(),{name:n.name,pretitle:n.pretitle,motto:n.motto||'',capital:n.capital||'Port Alder',leader:n.leader||'President',currency:n.currency||'crown',animal:n.animal||'otter',demonym:n.demonym||demonymOf(n.name),demonymTouched:true,nmAuto:false,flag:clone(n.flag||DEF_FLAG)});
  const keep={};for(const f of SG_CARRY.concat(WR_KEEP))if(n[f]!=null&&n[f]!=='')keep[f]=clone(n[f]);
  const reg=n.reg||REG.id;
  wrCarry({uid:S.uid,t:Date.now(),mode:mode==='anew'?'anew':'same',reg,keep,stock:mode==='anew'?null:wrRiseStock(n),fel:{ft:F.ft,by:F.a,bn:F.an,nm:n.name,cap:F.cn||n.capital||'',reg,df:n.founded||0}});
  sgCarry(null);
  dissolve(d);
}
/* at the founding: what comes along, and in the same region the small start */
function wrFoundCarry(n,now){
  const c=wrCarry();if(!c||c.uid!==S.uid||!c.keep)return;wrCarry(null);
  for(const f of SG_CARRY.concat(WR_KEEP))if(f in c.keep)n[f]=clone(c.keep[f]);
  if(c.fel)n.fel=c.fel;
  if(c.mode==='same'&&REG.id===c.reg){
    n.lcb=(+n.lcb||0)+3;
    if(c.stock){const st={};for(const r of RES)st[r]=Math.max(num0((START_STOCK||{})[r]),num0(c.stock[r]));n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;}
    n.shd=now+SHIELD_MS;
  }
  n.log.push({t:now-1,k:'fallen',a:c.fel?c.fel.nm:'',b:c.fel?c.fel.bn:'',fx:c.fel?c.fel.cap:''});
}
regionsForFounding=(f=>function(){const L=f.apply(this,arguments);if(S.nation)return L;const c=wrCarry();return c&&c.uid===S.uid&&c.mode==='anew'?L.filter(R=>R.id!==c.reg):L;})(regionsForFounding);
found=(f=>function(){
  const c=wrCarry();
  if(c&&c.uid===S.uid&&c.mode==='anew'&&!S.nation&&REG.id===c.reg){S.foundErr=`Your people are making a new start away from ${REGION}. Choose another region at the top of the page.`;render();return;}
  return f.apply(this,arguments);
})(found);
sgRestartNote=(f=>function(d){
  const c=wrCarry();if(!c||c.uid!==S.uid||!c.fel)return f.apply(this,arguments);
  const same=c.mode==='same';
  return `<p class="info sg-rs wr-rs" role="status"><b>${same?`${esc(c.fel.nm)} rises again in ${esc(REGION)}.`:`The survivors of ${esc(c.fel.nm)} make a new start.`}</b> ${same?`Found it again here: it starts with 3 bonus land credits, a quarter of its old materials, and 7 days in which nobody may attack it.`:`Choose a region other than the one where ${esc(c.fel.nm)} fell, and found your nation there.`} Your achievements, portrait, flag, coat of arms, currency, script, history and culture come along.</p>`;
})(sgRestartNote);
function wrFallenView(F){
  const n=S.nation,now=Date.now(),cap=F.cn||n.capital||'the capital';
  const st=wrRiseStock(n),stTxt=RES.filter(r=>st[r]>0).map(r=>`${Math.round(st[r]).toLocaleString('en-US')} ${r}`);
  return `<section class="wr-fall" aria-labelledby="wr-fall-h"><p class="eyebrow">The fall of ${esc(n.name)}</p><h1 class="wr-fall-h" id="wr-fall-h">${esc(n.name)} has fallen</h1>
    <p class="wr-fall-lead">On ${esc(fmtDate(F.ft))}${esc(relDays(F.ft))}, the army of ${esc(F.an||'its enemy')} broke through the walls of ${esc(cap)}. The government of ${esc(n.name)} is gone, and its name has left the map of ${esc(REGION)}. The land its enemies took stays theirs, and the rest lies open.</p>
    <p>The story does not have to end here. Your people can rise again:</p>
    <div class="wr-fall-opts">
      <div class="wr-fall-opt"><h2 class="h3">Rise again in ${esc(REGION)}</h2><ul class="wr-fall-ul"><li>3 bonus land credits</li><li>A quarter of your materials${stTxt.length?`: ${esc(list(stTxt))}`:''}</li><li>7 days in which nobody may attack you, computer nations included</li><li>Your army fights ${Math.round((OLD_LAND-1)*100)}% harder to win back your old land</li></ul>
        <button class="btn solid" data-act="wr-rise" data-m="same">Rise again here</button></div>
      <div class="wr-fall-opt"><h2 class="h3">Start anew elsewhere</h2><p>Found a new nation in another region: new neighbours, no old enemies, and a clean slate.</p>
        <button class="btn" data-act="wr-rise" data-m="anew">Choose another region</button></div>
    </div>
    <p class="hint">Either way you keep what you earned: achievements, portrait pieces, flag, coat of arms, banknotes and coins, script, history edicts, culture and Customise choices. Shop purchases and the Chancery Club stay with your account.</p></section>`;
}
nationView=(f=>function(){const F=myFall();if(F)try{return wrFallenView(F);}catch(e){console.warn('fallen',e);}return f.apply(this,arguments);})(nationView);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='wr-rise'){wrRise(b.dataset.m);return;}
  if(!S.nation)return;
  if(a==='wr-siege'){wrSiegeStart(b.dataset.id);return;}
  if(a==='wr-surr-ask'){S.wrSurr=b.dataset.id;wrRefresh();return;}
  if(a==='wr-surr-no'){S.wrSurr=null;wrRefresh();return;}
  if(a==='wr-surr'){wrSurrender(b.dataset.id);return;}
  if(a==='wr-fort'){wrFortify(+b.dataset.c);return;}
  if(a==='wr-goal'){S.warGoal=b.dataset.g;wrRefresh();return;}
  if(a==='wr-open'){try{openMapAt(b.dataset.id);}catch(e){go('map');}return;}
});

/* ── notices: sieges either way, a grace, weariness ── */
function wrNotice(){
  if(!S.nation||S.mode!=='world')return '';const me=myId(),now=Date.now(),bits=[];
  for(const s of wrSiegesOn(me,now)){const at=wrSiegeReady(s);bits.push(`<button class="notice war wr-siege-n" data-act="wr-open" data-id="${esc(s.a)}"><span class="notice-k">Siege</span><span>${esc(s.an||nameOf(s.a))} has laid siege to ${esc(S.nation.capital)}. ${s.npc?esc(wrNpcLift(s,now)):now<at?`The final assault can come from ${esc(peaceWhen(at,now))}.`:'The final assault can come at any moment.'} Surrender, or hold out: fortify the capital and win back land.</span><span class="notice-go">Open the war map →</span></button>`);}
  for(const x of WR.docs.values()){if(x.a!==me||x.st!=='on')continue;const s=wrSiege(me,x.d,now);if(!s||s!==x)continue;const at=wrSiegeReady(s);bits.push(`<button class="notice war" data-act="wr-open" data-id="${esc(s.d)}"><span class="notice-k">Siege</span><span>Your army besieges ${esc(s.dn||nameOf(s.d))}’s capital. ${now<at?`The final assault can go in from ${esc(peaceWhen(at,now))}`:'The final assault can go in now'}, until ${esc(peaceWhen(s.t+SIEGE_MAX,now))}.</span><span class="notice-go">Open the war map →</span></button>`);}
  const g=S.nation.grc;if(g&&g.u>now&&g.t<=now)bits.push(`<button class="notice" data-act="go" data-v="war"><span class="notice-k">War office</span><span>Your people rally after the losses while you were away: nobody may attack ${esc(S.nation.name)} until ${esc(peaceWhen(g.u,now))}.</span><span class="notice-go">Open the war office →</span></button>`);
  if(S.nation.shd>now)bits.push(`<span class="notice"><span class="notice-k">War office</span><span>${esc(S.nation.name)} has risen again: nobody may attack it until ${esc(peaceWhen(S.nation.shd,now))}.</span></span>`);
  return bits.join('');
}
warNotice=(f=>function(){let h='';try{h=wrNotice();}catch(e){}return h+f.apply(this,arguments);})(warNotice);
/* who condemned the fall of a computer nation, in words after the news of it */
function wrCondSay(F){return F&&F.cd&&F.cd.length?` ${list(F.cd.map(nameOf))} ${F.cd.length===1?'condemns':'condemn'} ${F.a===myId()?'you':F.an||'the attacker'} for it.`:'';}
NOTIF_SOURCES.push((n,now)=>{
  const out=[];if(!n||S.mode!=='world')return out;const me=myId();
  for(const s of wrSiegesOn(me,now))out.push({t:s.t,k:'war',kl:'War office',txt:`${s.an||nameOf(s.a)} has laid siege to ${n.capital}. ${s.npc?wrNpcLift(s,now):`The final assault can come from ${peaceWhen(wrSiegeReady(s),now)}.`}`,go:'map'});
  for(const F of wrFallsAt(null))if(F.a===me&&now-F.ft<7*DAY)out.push(F.ni?{t:F.ft,k:'war',kl:'War office',txt:`${F.cn||'The capital'} has fallen to your army. The government of ${F.dn} has fled to ${F.nn||'another city'}, and the war goes on.`,go:'map'}
    :{t:F.ft,k:'war',kl:'War office',txt:`${F.cn||'The capital'} has fallen to your army, and ${F.dn} is no more.${wrCondSay(F)}`,go:'region'});
  return out;
});

/* ── the war box: the aim of a war, sieges, surrender ── */
function wrGoalPicker(x){
  const g=WAR_GOALS[S.warGoal]?S.warGoal:'b';
  return `<fieldset class="wr-goals"><legend>What is this war for?</legend>${Object.entries(WAR_GOALS).map(([k,G])=>`<label class="wr-goal${g===k?' on':''}"><input type="radio" name="wr-goal" data-act="wr-goal" data-g="${k}"${g===k?' checked':''}> <b>${esc(G.n)}</b><span class="hint">${esc(k==='c'&&x.npc?'Take as much as your army can. Once its other cities are yours you may besiege its capital, and if that falls the nation is gone for good.':G.d)}</span></label>`).join('')}</fieldset>`;
}
/* the siege part of the war box on an enemy's page or the map panel. A computer nation lays no siege but in a Forbidden
   Reach scenario (functions/fr-scenario.js, part 0 PR 13); its own capital can be besieged like any other */
function wrSiegeBox(x){
  if(S.mode!=='world')return '';const me=myId(),now=Date.now(),ws=warWith(x.id);if(!ws.war||!ws.direct)return '';
  const mine=wrSiege(me,x.id,now),theirs=wrSiege(x.id,me,now),parts=[];
  if(mine){const at=wrSiegeReady(mine);parts.push(`<p class="wr-sg"><b>Your army besieges ${esc(x.n.capital)}.</b> ${now<at?`The final assault can go in from ${esc(peaceWhen(at,now))}`:'The final assault can go in now: select the capital on the map'}, until ${esc(peaceWhen(mine.t+SIEGE_MAX,now))}.</p>`);}
  else if(ws.g==='c'&&!ws.iOffered){const T=territory(),why=wrSiegeWhy(T,x.id,now);
    parts.push(why?`<p class="hint wr-sg">${esc(why)}</p>`:`<p class="wr-sg">${esc(x.n.capital)} stands alone. Lay siege to it: after a day your army may make the final assault, and if it falls, ${esc(wrFallWords(T,x))}.${x.npc?' It will not rise again, and each of the region’s other computer nations may condemn you for it.':''}</p><div class="row"><button class="btn danger" data-act="wr-siege" data-id="${esc(x.id)}"${WR.busy?' disabled':''}>${WR.busy==='siege'?'Laying siege…':'Lay siege to '+esc(x.n.capital)}</button></div>`);}
  if(theirs){const at=wrSiegeReady(theirs);
    parts.push(`<p class="wr-sg"><b>${esc(x.n.name)} besieges ${esc(S.nation.capital)}.</b> ${now<at?`Its final assault can come from ${esc(peaceWhen(at,now))}.`:'Its final assault can come at any moment.'} Fortify the capital, win back land, call your allies, or surrender.</p>`);
    if(x.npc)parts.push(`<p class="hint wr-sg">A computer nation makes no final assault: the siege lifts when its time is up, with a peace, or with a surrender.</p>`);
    parts.push(S.wrSurr===x.id?`<div class="wr-surr" role="group" aria-label="Surrender"><p class="dz-sure">Surrender to ${esc(x.n.name)}? The war ends on current lines, ${esc(S.nation.name)} pays ${Math.round(TRIB_SHARE*100)}% of its spare materials in tribute for 14 days, and a truce holds for ${truceWord(x.id,true)}.</p><div class="row"><button class="btn danger solid" data-act="wr-surr" data-id="${esc(x.id)}">Yes, surrender</button><button class="btn ghost" data-act="wr-surr-no">Fight on</button></div></div>`
      :`<div class="row"><button class="btn ghost" data-act="wr-surr-ask" data-id="${esc(x.id)}">Surrender…</button></div>`);}
  return parts.length?`<div class="wr-siege">${parts.join('')}</div>`:'';
}
warControls=(f=>function(x){
  let h=f.apply(this,arguments);if(!h||!x||x.me||!S.nation)return h;
  try{
    /* the aim, chosen before declaring */
    if(S.confirmWar===x.id&&h.includes('data-act="war-declare"'))h=h.replace(/(<div class="row"><button class="btn danger solid" data-act="war-declare" data-id="[^"]*")>/,(m,a)=>`${wrGoalPicker(x)}${a} data-g="${esc(WAR_GOALS[S.warGoal]?S.warGoal:'b')}">`);
    const ws=warWith(x.id);
    if(ws.war&&ws.direct){const G=WAR_GOALS[ws.g]||WAR_GOALS.c,tk=ws.byMe&&ws.g==='b'?wrTakenIn(S.nation,x.id,ws.since):0;
      const aim=`<p class="hint wr-aim">${ws.byMe?'Your':'Their'} aim: <b>${esc(G.n)}</b>${ws.g==='b'?(ws.byMe?` (${tk} of ${BORDER_CAP} hexes taken)`:'. Your capital is safe.'):ws.g==='r'?(ws.byMe?'. Your victories take no land.':'. They take no land, only materials.'):''}.</p>`;
      h=h.replace('</p><div class="row">',`</p>${aim}${wrSiegeBox(x)}<div class="row">`);}
    if(!ws.war&&ws.surr){const su=pairWar(myId(),x.id);if(su.truceUntil>Date.now())h=`<div class="war-box calm"><p>${ws.surr===myId()?`You surrendered to ${esc(x.n.name)}`:`${esc(x.n.name)} surrendered to you`}. A truce holds until ${esc(peaceWhen(su.truceUntil,Date.now()))}.</p></div>`;}
  }catch(e){console.warn('war box',e);}
  return h;
})(warControls);
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-act="war-ask"]');if(b)S.warGoal='b';},true);
declareWar=(f=>function(id){
  const g=WAR_GOALS[S.warGoal]?S.warGoal:'b',before=S.nation;f.apply(this,arguments);
  try{if(S.nation&&S.nation!==before&&S.nation.wars&&S.nation.wars[id]&&!S.nation.wars[id].g){
    const n=clone(S.nation),now=Date.now();n.wars={...n.wars,[id]:{...n.wars[id],g}};
    /* a war of conquest: more unhappiness at home, and every other nation of the region thinks less of it */
    if(g==='c'){applyEffects(n,{happy:-2,civil:-1});if(!NPC_SET.has(id)){const gw={...(n.gw||{})};for(const y of allNations()){if(y.me||y.npc||y.id===id)continue;gw[y.id]=clamp((gw[y.id]||0)-5,-GW_MAX,GW_MAX);}n.gw=gw;}}
    if(n.log[0]&&n.log[0].k==='war'&&n.log[0].a===id)n.log[0]={...n.log[0],fx:WAR_GOALS[g].n};
    commit(n);S.warGoal=null;
  }}catch(e){console.warn('war aim',e);}
})(declareWar);

/* ── the hex panel: fortify one's own hex in wartime ── */
MAP_PANEL.push(ctx=>{
  const c=ctx.cell;if(c==null||!(c>=0&&c<MAP.N)||!S.nation||S.mode==='readonly')return '';
  const T=territory(),mi=T.byId[myId()];if(mi===undefined||T.owner[c]!==mi||!enemies().length)return '';
  const now=Date.now(),live=wrForts(S.nation,now),u=live[c],rd=readiness(S.nation,now);
  if(u)return `<div class="wr-fort"><p class="eyebrow">Fortified</p><p class="mp-note">Your engineers hold this hex until ${esc(peaceWhen(u,now))}: it is ${Math.round((FORT_DEF-1)*100)}% harder to take.</p></div>`;
  const full=Object.keys(live).length>=FORT_MAX;
  return `<div class="wr-fort"><p class="eyebrow">Active defence</p><p class="mp-note">Spend a point of readiness to dig in here for 12 hours: the hex becomes ${Math.round((FORT_DEF-1)*100)}% harder to take.${full?` You already hold ${FORT_MAX} fortified hexes, the most at a time.`:''}</p><button class="btn sm" data-act="wr-fort" data-c="${c}"${rd.r<1||full?' disabled':''}>Fortify this hex</button></div>`;
});

/* ── the army block: weariness and what the wars cost ── */
function wrArmyLines(){
  if(!S.nation)return '';const me=myId(),k=wrWarsOf(me).length,ww=wrWeary(S.nation),bits=[];
  /* the same number the war office carries, with the rate it is moving at, so the two pages agree */
  if(ww>=1||k){let rt='';try{const W=wwState(S.nation,Date.now());rt=W.at?`, +${fmt1(W.rate)} a day`:`, falling ${WW_PEACE} a day`;}catch(e){}
    bits.push(`<div><dt>War weariness</dt><dd><span class="wr-ww" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(ww)}" aria-label="War weariness"><i style="width:${Math.round(ww)}%"></i></span> ${Math.round(ww)} of 100${rt}</dd></div>`);}
  try{const E=economy(),i=E.T.byId[me];if(i!==undefined&&E.wup){const parts=RES.map(r=>[r,E.wup.war[r][i]]).filter(([,v])=>v>=0.05);if(parts.length)bits.push(`<div><dt>War upkeep</dt><dd>${esc(parts.map(([r,v])=>`${fmt1(v)} ${r}`).join(', '))} a day${E.wup.gar[i]?` (${E.wup.gar[i]===1?'a garrison':E.wup.gar[i]+' garrisons'} included)`:''}</dd></div>`);}}catch(e){}
  try{const U=wrUnrest();if(U.strike.length)bits.push(`<div><dt>On strike</dt><dd>${esc(list(U.strike.map(c=>c.nm)))}</dd></div>`);else if(U.complain.length)bits.push(`<div><dt>Complaining</dt><dd>${esc(list(U.complain.map(c=>c.nm)))}</dd></div>`);}catch(e){}
  return bits.join('');
}
armyBlock=(f=>function(T,mi){
  let h=f.apply(this,arguments);try{const add=wrArmyLines();if(add)h=h.replace('</dl>',add+'</dl>');
    const k=wrWarsOf(myId()).length;if(k)h=h.replace('<p class="mp-note">',`<p class="mp-note">${k>1?`Fighting ${k} wars at once costs ${fmt1(Math.pow(k,1.5))} times the materials of one. `:''}War wears the nation down: at 100 weariness it sues for peace. `);}catch(e){}
  return h;
})(armyBlock);

/* ── the record: log lines, the bell, the region's happenings ── */
logLine=(f=>function(l,n,id){
  if(l&&l.k==='siege')return `${n&&n.name||'The nation'} laid siege to ${l.fx||'the capital'}, the capital of ${l.b}.`;
  if(l&&l.k==='csack')return `${n&&n.name||'The nation'} took ${l.fx||'the capital'} after a siege, and ${l.b} fell.`;
  if(l&&l.k==='surr')return `${n&&n.name||'The nation'} surrendered to ${l.b}.`;
  if(l&&l.k==='grace')return `Enemies took ${l.a==='1'?'a hex':l.a+' hexes'} while the government was away; the people rallied.`;
  if(l&&l.k==='raid')return `${n&&n.name||'The nation'} raided ${l.b} ${l.fx?'on '+l.fx:''}.`;
  if(l&&(l.k==='wwpeace'||l.k==='sue'))return `${l.k==='wwpeace'?'Worn down by war, ':''}${n&&n.name||'The nation'} sued for peace on current lines with ${l.b||'its enemies'}.`;
  if(l&&l.k==='wwfight')return `${n&&n.name||'The nation'} overruled the call for peace and fought on.`;
  if(l&&l.k==='fallen')return `${n&&n.name||'The nation'} was founded by the survivors of ${l.a||'a fallen nation'}${l.b?', which fell to '+l.b:''}.`;
  return f.apply(this,arguments);})(logLine);
Object.assign(ST_LOG,{siege:['war','Laid siege to {b}’s capital, {fx}'],csack:['war','Took {fx}, the capital of {b}, which fell'],surr:['war','Surrendered to {b}'],grace:['war','Rallied after losing {a} hexes while away'],
  raid:['war','Raided {b} on {fx}'],wwpeace:['war','Sued for peace, worn down by war'],sue:['war','Sued for peace with {b}'],wwfight:['war','Overruled the call for peace'],fallen:['land','Rose again from the fall of {a}']});
Object.assign(NOTIF_K,{siege:'War office',csack:'War office',surr:'War office',grace:'War office',raid:'War office'});
/* a capital taken was logged as 'sack' until 23 November 2026, the kind a sacked minister has always had: the Dispatch
   read "X sacks its <the fallen nation's id>", the cabinet's record counted the fall as a sacking, a sacked minister's
   line said a capital had fallen, and sacking a minister earned The Fall of a Capital. Such a line names the fallen
   nation (a minister's names the office), and is a 'csack' now, in every record as it is read */
const WR_PF_TITLES=new Set(PORTFOLIOS.map(p=>p[2]));
function wrSackFix(l){return !!l&&l.k==='sack'&&!WR_PF_TITLES.has(l.a)&&(!!l.fx||!/\s/.test(String(l.a||'')));}
NORM_HOOKS.push(n=>{if(Array.isArray(n.log))for(const l of n.log)if(wrSackFix(l))l.k='csack';});
/* an edition filed with such a story keeps it in the archive: read, it tells what happened ("{N}’s <id>, {B}, has been
   dismissed" names the fallen nation where the office should be) */
dspThawSt=(f=>function(s){
  const r=f.apply(this,arguments);if(!r||!/:sack$/.test(r.k))return r;
  const m=/^(.+?)’s? ([A-Za-z0-9]{16,}), (.+?), has been dismissed\./.exec(r.b||'');if(!m)return r;
  return {...r,sec:'world',kick:'War',h:`${m[1]} takes the capital of ${m[3]}`,b:`${m[1]} has taken the capital of ${m[3]} after a siege, and ${m[3]} has fallen.`,go:'map'};
})(dspThawSt);
HAP_REGION_SOURCES.push(now=>{
  const out=[];for(const F of wrFallsAt(null)){if(now-F.ft>30*DAY)continue;if(F.ni){out.push({t:F.ft,txt:`The army of ${F.an} took ${F.cn||'the capital'} of ${F.dn} after a siege. Its government fled to ${F.nn||'another city'}, and the war goes on.`});continue;}out.push({t:F.ft,txt:monIsFirst(F)?`${F.dn}, the nation of Edictum’s first player, fell: the army of ${F.an} took its capital, ${F.cn||'its capital'}, after a siege. The First Flame burns where it stood.`:`${F.dn} fell: the army of ${F.an} took its capital, ${F.cn||'its capital'}, after a siege. A monument stands where it stood.${wrCondSay(F)}`});}
  return out;
});
/* the region page: the fallen nations */
function wrFallenCard(){
  const FL=wrEndsAt(null).slice().reverse().slice(0,8);if(!FL.length)return '';
  return `<section class="rgn-card" aria-labelledby="rgn-fallen-h"><p class="eyebrow">In memoriam</p><h2 class="h3" id="rgn-fallen-h">Fallen nations</h2><ul class="wr-fl-list">${FL.map(F=>`<li><b>${esc(F.dn||'A nation')}</b> fell to ${esc(F.an||'an enemy')} on ${esc(fmtDate(F.ft))}${F.cn?`. ${monIsFirst(F)?'The First Flame, the monument to the first nation, burns':'A monument stands'} where its capital, ${esc(F.cn)}, stood`:''}.</li>`).join('')}</ul></section>`;
}
rgnOverview=(f=>function(){let h=f.apply(this,arguments);try{const c=wrFallenCard();if(c)h=h.replace('<div class="rgn-cards">','<div class="rgn-cards">'+c);}catch(e){}return h;})(rgnOverview);
/* the Dispatch: the fall of a nation is front-page news */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];const out=[];
  for(const F of wrFallsAt(null)){if(!(F.ft>=ctx.from&&F.ft<ctx.to))continue;
    if(F.ni){out.push({t:F.ft,sec:'front',h:`${F.cn||'The capital'} falls, ${F.dn} fights on`,b:`After a day under siege, the army of ${F.an} stormed ${F.cn||'the capital'} of ${F.dn}. Its government got out in time and has set up in ${F.nn||'another city'}, the new capital, and the war goes on.`,who:[F.a],w:8,k:'fall:'+F.id});continue;}
    if(monIsFirst(F)){out.push({t:F.ft,sec:'front',h:`The first nation has fallen: ${F.dn}`,b:`After a day under siege, the army of ${F.an} stormed ${F.cn||'the capital'}, and ${F.dn}, the nation of Edictum’s first player, founded before any border was drawn, is no more. Where its capital stood, a column of white stone now carries a flame that is never to go out: the First Flame, the only monument of its kind in the world.`,who:[F.a],w:10,k:'fall:'+F.id});continue;}
    out.push({t:F.ft,sec:'front',h:`The fall of ${F.dn}`,b:`After a day under siege, the army of ${F.an} stormed ${F.cn||'the capital'} and the government of ${F.dn} is no more. Its land taken in war now flies the flag of its conquerors. ${NPC_SET.has(F.d)?`Its seat in the Assembly is empty.${F.cd&&F.cd.length?` ${list(F.cd.map(nameOf))} ${F.cd.length===1?'has':'have'} condemned the attack and will put it to the Assembly.`:' Its neighbours have said nothing, at some length.'}`:'Survivors are said to be gathering, and talk of rising again.'}`,who:[F.a],w:9,k:'fall:'+F.id});}
  return out;
});
/* the history card: a nation risen from the fall of another */
function wrFelLine(n){const f=n&&n.fel;if(!f)return '';return `<p class="wr-fel">Founded by the survivors of <b>${esc(f.nm)}</b>, which fell to ${esc(f.bn||'its enemies')} on ${esc(fmtDate(f.ft))}${f.cap?`, when ${esc(f.cap)} was taken`:''}.</p>`;}
hxCard=(f=>function(x){let h=f.apply(this,arguments);try{if(h&&x&&x.n&&x.n.fel)h=h.replace('</h3>','</h3>'+wrFelLine(x.n));}catch(e){}return h;})(hxCard);

/* ── achievements ── */
achDef('war','war-sack','g','The Fall of a Capital','Take an enemy capital after a siege.',1,x=>Math.max(aT(x,'log:csack'),aT(x,'log:ctake')),{sec:'Some walls are only a matter of time.'});
achDef('war','war-fallen','b','Ashes and Embers','Rise again after your capital fell.',1,x=>x.n&&x.n.fel?1:0,{sec:'Every nation falls in the end. Not every nation gets up.'});
achDef('war','war-phoenix','g','Phoenix','Rise again after your fall and grow to 10 million people.',1,x=>x.n&&x.n.fel&&popNow(x.n,x.now)>=10?1:0,{sec:'From the ashes.'});
achDef('war','war-surr','b','Live to Fight Another Day','Surrender under siege.',1,x=>aT(x,'log:surr'),{sec:'Discretion, valour, and so on.'});
achDef('war','war-hold','s','The Walls Held','Fortify a hex in wartime.',1,x=>x.n&&x.n.fort&&Object.keys(x.n.fort).length?1:0);

/* the attack panel: the final assault on a capital, a raid, a border war's count */
targetPanel=(f=>function(T,cell,reach){
  let h=f.apply(this,arguments);
  try{const bi=T.owner[cell],x=T.list[bi],bits=[];
    if(x&&T.isCap[cell]){const nc=x.npc?null:wrNextCap(T,x);bits.push(nc?`<b>The final assault.</b> If ${esc(x.n.capital||'the capital')} falls, the government of ${esc(x.n.name)} moves to ${esc(cityLabel(x.n,nc))}, its biggest city, and the war goes on. You decide the fate of the city you take.`:`<b>The final assault.</b> If ${esc(x.n.capital||'the capital')} falls, ${esc(x.n.name)} falls with it: its government is gone and it leaves the map.${x.npc?' It will not rise again, and each of the region’s other computer nations may condemn you for it.':''}`);h=h.replace('data-act="attack"','data-act="attack" data-cap="1"').replace(/(data-cap="1"[^>]*>)Attack</,'$1Storm the capital<');}
    if(x&&wrRaidOn(x))bits.push('<b>A raid.</b> Victory takes no land: your raiders bring back materials, and the hex yields nothing for them for a day.');
    if(x){const w=warWith(x.id);if(w.war&&w.direct&&w.byMe&&w.g==='b')bits.push(`<b>A border war:</b> ${wrTakenIn(S.nation,x.id,w.since)} of the ${BORDER_CAP} hexes it may take.`);}
    /* after the figures, above what counts: the panel has no one paragraph to inject into any more */
    if(bits.length)h=h.replace('</dl>',`</dl><p class="mp-note wr-tp">${bits.join(' ')}</p>`);
  }catch(e){}
  return h;
})(targetPanel);
/* the ruins of a fallen capital, on the map's panel: its monument's card (monuments to fallen nations, below) */
/* a nation risen again may not be declared on; one in its grace may not be attacked */
declareWar=(f=>function(id){
  const x=findNation(id),now=Date.now();
  if(x&&!x.npc&&x.n.shd>now){toast(`${x.n.name} has just risen again from its fall, and nobody may declare war on it until ${fmtTime(x.n.shd)}${dayTail(x.n.shd,now)}.`);return;}
  return f.apply(this,arguments);
})(declareWar);
warControls=(f=>function(x){
  let h=f.apply(this,arguments);if(!h||!x||x.me||x.npc||!S.nation)return h;
  try{const now=Date.now(),ws=warWith(x.id),su=wrSafeUntil(x.n,now);
    if(!ws.war&&x.n.shd>now)return `<div class="war-box calm"><p>${esc(x.n.name)} has risen again from its fall. Nobody may declare war on it until ${esc(peaceWhen(x.n.shd,now))}.</p></div>`;
    if(ws.war&&su)h=h.replace('<p class="war-k">',`<p class="hint wr-safe">${esc(x.n.name)} ${x.n.shd>now?'has just risen again':'is rallying after losing land while away'}: nobody may attack it until ${esc(peaceWhen(su,now))}.</p><p class="war-k">`);
  }catch(e){}
  return h;
})(warControls);
