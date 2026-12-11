/* ───────── Staff (#staff, 6 December 2026) ─────────
   The Edictum team as an organisation chart, opened from the link beside Refunds at the foot of the menu (and by
   #staff, and the page search): the Developer & Founder (the admins: a staff/ mark without m) at the top, below them
   the moderators beside the wiki administrators, then the ambassadors, then the mentors. A player with two roles is in
   both tiers. Every list is public and the game already listens to it (connect: staff, ambassadors, wikiAdmins;
   mtrListen: mentors). A name comes from the nation itself in this region, or from its summary (summaries/, public)
   for a nation elsewhere; each card opens that nation's page (natGo, read-only in another region). */
const STF={nm:new Map(),at:new Map()};
const stfSvg=p=>{const m=/<svg[\s\S]*?<\/svg>/.exec(p);return m?m[0]:'';};
const STF_TIERS=[
  {k:'dev',cls:'',h:'Developer & Founder',one:'Developer & Founder',x:'Designs and builds Edictum, and runs it.',has:id=>isStaff(id)&&!isModId(id),ic:()=>stfSvg(STAFF_PILL)},
  {k:'mod',cls:'mod',h:'Moderators',one:'Moderator',x:'Read the players’ reports and look after the chats of every region.',has:id=>isModId(id),ic:()=>stfSvg(MOD_PILL)},
  {k:'wiki',cls:'wiki',h:'Wiki Administrators',one:'Wiki Administrator',x:'Look after the players’ Edictum Wiki.',has:id=>isWikiId(id),ic:()=>stfSvg(WIKI_PILL)},
  {k:'amb',cls:'amb',h:'Ambassadors',one:'Ambassador',x:'Welcome new players and help keep the chats friendly.',has:id=>isAmbId(id),ic:()=>stfSvg(AMB_PILL)},
  {k:'mentor',cls:'mentor',h:'Mentors',one:'Mentor',x:'Players who know the game well and answer other players’ questions.',has:id=>typeof isMentorId==='function'&&isMentorId(id),ic:()=>typeof MENTOR_SVG==='string'?MENTOR_SVG:''}
];
/* a summary read at most once a minute for each nation, and only while the page is open */
function stfLoad(id){
  if(!S.db||!id||Date.now()-(STF.at.get(id)||0)<60e3)return;STF.at.set(id,Date.now());
  Promise.resolve().then(()=>S.db.doc('summaries/'+id).get()).then(sn=>{const d=sn&&sn.exists?sn.data()||{}:null;
    STF.nm.set(id,d&&d.name?{name:String(d.name).slice(0,80),reg:String(d.reg||'')}:null);if(S.view==='staff')quietRender();},()=>{});
}
/* {name, reg}, null (no nation), or undefined (still being read) */
function stfWho(id){
  const x=findNation(id);if(x&&x.n&&x.n.name)return {name:x.n.name,reg:REG?REG.id:''};
  const f=typeof XN!=='undefined'&&XN.get(id);if(f&&f.n&&f.n.name&&f.reg)return {name:f.n.name,reg:f.reg};
  if(STF.nm.has(id))return STF.nm.get(id);
  stfLoad(id);
  const m=typeof MTR!=='undefined'&&MTR.mentors&&MTR.mentors.get(id);
  return m&&m.nm?{name:m.nm,reg:m.reg||''}:undefined;
}
/* everyone on a list, and this player if their own claim says so before the lists do */
function stfIds(){
  const ids=new Set();for(const L of [S.staff,S.ambs,S.wikis,S.mentors])if(L)for(const id of L)if(typeof id==='string'&&id)ids.add(id);
  if(S.uid&&!PV&&(S.isOwner||S.isMod||S.isAmb))ids.add(S.uid);
  return [...ids];
}
function stfTiers(){
  const ids=stfIds(),me=S.uid||'',out={};
  for(const t of STF_TIERS){
    const rows=ids.filter(id=>t.has(id)).map(id=>({id,w:stfWho(id),me:!!me&&id===me}));
    rows.sort((a,b)=>(a.w?0:1)-(b.w?0:1)||(a.w&&b.w?a.w.name.localeCompare(b.w.name,'en',{sensitivity:'base'}):0)||(a.id<b.id?-1:1));
    out[t.k]=rows;
  }
  return out;
}
function stfCard(t,r){
  const av=txt=>`<span class="staff-pill ${t.cls} stf-av" aria-hidden="true">${esc(txt)}</span>`;
  const also=STF_TIERS.filter(o=>o.k!==t.k&&o.has(r.id)).map(o=>o.one);
  const sub=[r.w&&r.w.reg?regName(r.w.reg):'',r.me?'you':'',also.length?'also '+also.join(', '):''].filter(Boolean).join(' · ');
  if(r.w===undefined)return `<li><span class="stf-card wait">${av('·')}<span class="stf-n"><b>Reading the name…</b></span></span></li>`;
  if(r.w===null)return `<li><span class="stf-card">${av('?')}<span class="stf-n"><b>No nation just now</b>${sub?`<span class="hint">${esc(sub)}</span>`:''}</span></span></li>`;
  const ini=(Array.from(r.w.name.trim())[0]||'?').toUpperCase();
  const act=r.me?'data-act="go" data-v="nation"':`data-act="visit" data-id="${esc(r.id)}"${r.w.reg?` data-reg="${esc(r.w.reg)}"`:''}`;
  return `<li><button type="button" class="stf-card" ${act} aria-label="${esc(r.w.name+(sub?', '+sub:'')+', open its page')}">${av(ini)}<span class="stf-n"><b>${esc(r.w.name)}</b>${sub?`<span class="hint">${esc(sub)}</span>`:''}</span></button></li>`;
}
function stfTier(t,rows,live){
  const n=rows.length,id='stf-h-'+t.k;
  const foot=t.k==='mentor'&&live?`<p class="hint stf-foot">Stuck on something? <button type="button" class="linkish" data-act="go" data-v="gethelp">Ask a mentor</button>. Know the game well? You can apply to be one on the same page.</p>`:'';
  return `<section class="stf-tier ${t.k}" aria-labelledby="${id}" data-stf="${t.k}">
    <div class="stf-hd"><span class="staff-pill ${t.cls} stf-ic" aria-hidden="true">${t.ic()}</span><h2 id="${id}">${esc(t.h)}</h2>${t.k==='dev'?'':`<span class="stf-k">${n}</span>`}</div>
    <p class="stf-x">${esc(t.x)}</p>
    ${n?`<ul class="stf-ppl">${rows.map(r=>stfCard(t,r)).join('')}</ul>`:`<p class="hint stf-none">${live?'Nobody just now.':'Shown once the game is connected.'}</p>`}${foot}</section>`;
}
function stfView(){
  try{if(typeof mtrListen==='function')mtrListen();}catch(e){}
  const live=!!S.db&&S.mode==='world',T=stfTiers(),by=k=>STF_TIERS.find(t=>t.k===k);
  const head=`<header class="vh"><p class="eyebrow">The Edictum team</p><h1>Staff</h1><p>The people who make Edictum and look after it, from the top down. Each of them plays a nation of their own: open one to visit it.</p></header>`;
  const off=live?'':`<p class="stf-off">${S.mode==='local'?'This game is saved only in this browser, so the team’s lists are not here. They show when you play online.':'The team’s lists show once the game is connected.'}</p>`;
  return head+off+`<div class="stf" id="stf">
    ${stfTier(by('dev'),T.dev,live)}
    <div class="stf-fork" aria-hidden="true"><i></i></div>
    <div class="stf-pair">${stfTier(by('mod'),T.mod,live)}${stfTier(by('wiki'),T.wiki,live)}</div>
    <div class="stf-fork up" aria-hidden="true"><i></i></div>
    ${stfTier(by('amb'),T.amb,live)}
    <div class="stf-link" aria-hidden="true"></div>
    ${stfTier(by('mentor'),T.mentor,live)}
  </div>`;
}
EXT_PAGES.push('staff');
NAV_LABELS.staff='Staff';
NAV_WORDS.staff='staff team organisation organization founder developer admin moderators mods wiki administrators ambassadors mentors who runs';
NAV_ICONS.staff=NAV_SVG('<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>');
VIEWS_EXT.staff=()=>stfView();
/* in the menu's foot (beside Refunds) and the page search, not as one more button in the menu itself */
{const base=navGroups;navGroups=function(){return base.apply(this,arguments).map(x=>({...x,items:x.items.filter(([v])=>v!=='staff')})).filter(x=>x.items.length);};}
/* the link at the foot of the menu opens the page here; the browser does not also follow its #staff */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.side-legal a[data-v="staff"]');if(a&&!(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))e.preventDefault();});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.stf={STF,STF_TIERS,stfIds,stfTiers,stfWho,stfView,regName};}catch(e){}
if(hot&&typeof hot.snapshot==='function'){try{hot.snapshot(()=>({view:S.view,openIssue:S.openIssue,result:S.result,visit:S.visit,censusKey:S.censusKey,settings:S.settings,draft:S.draft,mapViews:S.mapViews,mapSel:S.mapSel,mapPick:S.mapPick}));}catch(e){}}
/* the lost tribes' first-contact edicts: after every other edict, so no number moves */
for(const is of TB_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
/* Gerald, the cloud: his ten edicts, after every other edict, so no number moves */
for(const is of GR_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.gr=grStep(is.id);}
/* the Ministry of Culture's National Academy of Music, which opens the Anthem Studio: after every other edict, so no number moves */
for(const is of AN_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.an=1;}
/* the Assembly's summons (5 December 2026): after every other edict, so no number moves */
for(const is of ASJ_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.asj=1;}
/* Bartholomew the snail (6 December 2026): his three edicts, after every other edict, so no number moves */
for(const is of SN_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.snl=snStep(is.id);}
/* the Bigger Hammer (6 December 2026): its five edicts, after every other edict, so no number moves */
for(const is of BH_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.bhk=bhStep(is.id);}
/* canals (7 December 2026): the edict when a neighbour's canal stops at the border, after every other edict, so no number moves */
for(const is of CNL_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;}
/* the echo of war (7 December 2026): its six edicts, after every other edict, so no number moves */
for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;}
/* the siege's edicts (7 December 2026): after every other edict, so no number moves */
for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.csg=1;}
/* the gold rush (7 December 2026): its edict when the first gold town is founded, after every other edict, so no number moves */
for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.gru=1;}
/* provincial titles (11 December 2026): abolish, restore, for life; after every other edict, so no number moves */
for(const is of PLT_ISSUES){ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;ISSUES_RANDOM.push(is);}
HELP_EXT.push({k:'terrain-specialties',t:'City terrain specialties',body:()=>`<p>At 10 million people a city can build one terrain specialty that matches one of its terrain badges: a Forester’s Lodge in Forest, Oasis Gardens in Desert, a Lighthouse in Coastal, a Mountain Observatory in Mountain, a Stoneworkers’ Guild in Hills, or a Grain Exchange in Plains. A city with two badges may choose either, but may hold only one specialty including one in the construction queue.</p><p>Each specialty has five upgrades. At gold, choose one of its two Tier II retools: the building keeps working while it is retooled, then its upgrade blocks start again. The choice is permanent. Resource amounts are base output before upgrades and city mood; science and eco-friendliness awards are paid once on completion. Solar Caravanserais reduce national oil upkeep by 2% each, up to 10%; Harvest Exchanges reduce food spoilage by 2% each, up to 10% of the remaining spoilage.</p>`});
