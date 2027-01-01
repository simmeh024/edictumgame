/* ───────── Par Pari: the ranked head-to-head of every region (20 December 2026; docs/par-pari.md) ─────────
   Two nations from anywhere in the world each lay the two stats of the week's hand they think they win with, the Lot
   draws one more, and each card goes to the better number. Seals move Paper to Porphyry. The server decides every
   match (functions/parpari.js, civic ops ppState, ppDefend, ppPlay, ppFriendly, ppSeen and ppDesign) from both nations' saved records, so a
   nation defends with its defence hand while its player is away.
   The page (view parpari, under Abroad) is two lazy pages (docs/game-source.md › Lazy pages): ppcore, the rules
   (written from functions/parpari-core.js, which the server runs, by node tools/pp-lazy.mjs) and parpari, the drawing
   and the buttons. This part keeps what must work before they arrive: the menu entry, How to play, the page's clicks
   and the redraw when a flag the page asked for comes in.
   PRP: the server's state (st, from ppState), when it came (at), a load running (loading) or failed (err), the press
   being sent (busy), the two cards picked (pick), the match drawn (match, from ppPlay or a past match; mine: 'a' or
   'b'), how many of its cards are turned (show), the hand dealt this visit (dealt), ppSeen asked for (seen), the Card Studio open (studio), the design being tried
   (cdd) a group reached that unlocked new pieces (newTop), and the tutorial's game (tu: {k, n, fin}); the boards open
   (boards) and which (bv; bg: the group shown), the boards' records read (bd: {path: {t, v}}), the places the server
   counted (pos, when: posAt) and the record page open (rec); the theme chosen for the next match (th), the four themes
   turned over (found, when: flip), the theme whose defence is being chosen (defTh), the defences' list open (defs) and
   the theme on the themes' board (bt); the ladders read (lad: {group: {rows, up, down, n, own, at, t, busy, err}}), the
   ladder to open at the player's row (ladTo: its group + 1) and the nation the player picked itself (ch: the row challenged; k 'fr' a friendly match, k 'rv' a revenge);
   want: a friendly match asked for on a nation's page (prpFriend), taken up once the page has the server's state. */
const PRP={st:null,lost:null,at:0,err:'',loading:false,busy:'',msg:'',pick:[],match:null,mine:'a',show:0,tick:0,after:null,dealt:-1,dealtAt:0,peek:false,peekAt:0,seen:false,past:'',how:false,studio:false,cdd:null,newTop:0,tu:null,
  boards:false,bv:'world',bg:-1,bd:{},pos:null,posAt:0,posW:-1,rec:false,th:'',found:false,defTh:'',flip:0,defs:false,bt:'',lad:{},ladTo:0,ch:null,want:null};
/* the classic back of a card, before the rules' file is in and on the Card Studio's card in Customise */
const PRP_BACK0='<svg viewBox="0 0 60 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="84" fill="#4a1d45"/><path d="M0 0l60 84M60 0 0 84" stroke="#6b2a5e" stroke-width="7"/><rect x="5" y="5" width="50" height="74" rx="4" fill="none" stroke="#d9b75f" stroke-width="1.2"/><circle cx="30" cy="42" r="13" fill="#4a1d45" stroke="#d9b75f" stroke-width="1.4"/><text x="30" y="46.5" text-anchor="middle" font-family="Georgia,serif" font-size="12" font-weight="700" fill="#e9cf86">PP</text></svg>';
LZ_API.ppcore=()=>({});
LZ_API.parpari=()=>({S,PRP,REG,UI_D,lang:()=>uiLang(),esc,ordinal,regName,rel,fmtDate,
  render:(...a)=>render(...a),toast:(...a)=>toast(...a),cbCall:(...a)=>cbCall(...a),alErrText,lzMod,
  nations:()=>allNations(),findNation:(...a)=>findNation(...a),obs:()=>!!OBS,
  flagOf:(f,nm)=>flagSVG(f,'Flag of '+nm),flagOfKey:(...a)=>prpFlagKey(...a),ppc:typeof ppcLend==='function'?ppcLend():null,rungs:typeof pruLend==='function'?pruLend():null,
  awayClear:()=>ppAwayClear(),myAlly:()=>prpMyAlly(),themes:tr=>pptSync(tr),npcFlag:id=>prpNpcFlag(id),prest:id=>prpPrest(id),
  awards:aw=>ppaHear(aw),freePack:()=>ppaOpen(),resIco:r=>resIco(r),honours:h=>ppoSync(h),achs:()=>ppoRows(),achGo:id=>ppoGo(id),
  packBacks:()=>pkBacks(),packWins:()=>pclWins(),club:()=>pclMod(),gold:k=>pclMark(k),winArt:pclWinArt,
  back0:PRP_BACK0,cdKept:cd=>cdsKept(cd),cdSaved:(cd,was)=>cdsSaved(cd,was),keep:(k,h)=>prpKeep(k,h)});
/* The rank-up rewards and the crates are some 240 KB of drawings, five sixths of the page's markup, and seldom change, while
   the page is drawn again at every press. So the page as drawn holds an empty place for each (prpKeep) with the number of
   its last change, filled once the page is drawn (prpKeepFill, before anything is measured or scrolled) and not compared
   with the next drawing (rpOwn). A new number has the part patched as the page is (rpKids), so what did not change in it,
   and the focus on it, stays. */
const PRP_KEEP={};
function prpKeep(k,h){
  const o=PRP_KEEP[k]||(PRP_KEEP[k]={h:'',key:'',n:0});
  if(o.h!==h){const key=renderKey(h);if(o.key!==key){o.key=key;o.n++;}o.h=h;}
  return `<div class="prp-keep" data-prpk="${k}" data-prpn="${o.n}"></div>`;
}
function prpKeepFill(){
  for(const el of document.querySelectorAll('.prp-keep')){const o=PRP_KEEP[el.dataset.prpk];let b=el.firstElementChild;if(!o||b&&el._pn===o.n)continue;
    const h=gamesLocal(o.h);el._pn=o.n;el.dataset.prpn=o.n;
    if(b)try{const t=document.createElement('template');t.innerHTML=h;rpKids(b,t.content);continue;}catch(e){b.remove();}
    b=document.createElement('div');b.className='prp-kept';b.innerHTML=h;el.appendChild(b);}
}
initMaps=(f=>function(){if(S.view==='parpari')try{prpKeepFill();}catch(e){}return f.apply(this,arguments);})(initMaps);
/* a nation's Currency Prestige as the region's Bureau of Exchange rates it (its union's, cuE), for the places on the Currency Prestige card; null until rated */
function prpPrest(id){try{if(typeof cuLoad==='function')cuLoad();const e=typeof cuE==='function'&&id?cuE(id):null;return e&&Number.isFinite(+e.p)?+e.p:null;}catch(e){return null;}}
/* a computer nation's flag, from any region's (Par Pari meets them from every open region, the draw and the match) */
let prpNpcs=null;
function prpNpcFlag(id){
  if(!prpNpcs){const L=REGIONS.map(regnOf),M=new Map();for(const x of [].concat(typeof NPCS!=='undefined'?NPCS:[],...L.map(l=>l||[])))if(x&&x.id&&x.flag&&!M.has(x.id))M.set(x.id,x);
    if(L.some(l=>!l)){const x=M.get(id);return x?flagSVG(x.flag,'Flag of '+x.name):'';}prpNpcs=M;}
  const x=prpNpcs.get(id);return x?flagSVG(x.flag,'Flag of '+x.name):'';
}
/* a nation's flag by its chatFlags key, the way the chat draws them (fetched once, then drawn again: rgcFkHeard below) */
function prpFlagKey(fk,nm){const fl=fk?rgcFl({fk}):'';return fl?rgwFlag(fl,nm):'';}
/* another nation's page: a friendly match against it (docs/par-pari.md › Friendly matches), an ally or not */
function prpFriendBtn(x){return x&&x.n&&!x.npc&&!x.me&&!x.prev&&x.id!==S.uid&&S.mode==='world'&&S.nation&&!S.nation.npc&&!OBS?`<button class="btn ghost" data-act="prp-friend" data-id="${esc(x.id)}">Par Pari friendly</button>`:'';}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="prp-friend"]');if(!el)return;
  const x=findNation(el.dataset.id);if(!x||x.npc||OBS)return;
  PRP.want={u:x.id,nm:x.n.name,rg:x.n.reg||REG.id};go('parpari');});
EXT_PAGES.push('parpari');NAV_LABELS.parpari='Par Pari';
(()=>{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(g&&!g.v.includes('parpari')){const i=g.v.indexOf('certamen');g.v.splice(i<0?g.v.length:i+1,0,'parpari');}})();
NAV_WORDS.parpari='par pari ranked head to head versus match duel cards hand seals paper parchment vellum bronze marble lapis gold porphyry ladder league compete every region';
NAV_ICONS.parpari=NAV_SVG('<rect x="3.2" y="5.2" width="9.6" height="13.6" rx="1.6" transform="rotate(-9 8 12)"/><rect x="11.2" y="5.2" width="9.6" height="13.6" rx="1.6" transform="rotate(9 16 12)"/><circle cx="16" cy="12" r="2.2"/>');
VIEWS_EXT.parpari=()=>{const c=lzMod('ppcore'),m=lzMod('parpari');
  return c&&m?m.view():`<header class="vh"><p class="eyebrow">Every region together</p><h1>Par Pari</h1></header>${lzWait(c?'parpari':'ppcore','Par Pari')}`;};
/* leaving the page puts a match being shown away; coming back asks the server again */
go=(f=>function(v){if(v!=='parpari'&&S.view==='parpari'){if(PRP.tick)clearTimeout(PRP.tick);PRP.tick=0;PRP.match=null;PRP.past='';PRP.msg='';}
  if(v==='parpari'&&S.view!=='parpari'){PRP.at=0;PRP.err='';PRP.peek=false;}return f.apply(this,arguments);})(go);
for(const ev of ['click','change'])document.addEventListener(ev,e=>{const el=e.target.closest&&e.target.closest('[data-prp]');if(!el||S.view!=='parpari')return;const m=lzMod('parpari');if(m)m.on(e,el);});
/* a flag the page asked for by its key (chatFlags) has come: drawn again, unless a match's cards are turning */
rgcFkHeard=(f=>function(){const r=f.apply(this,arguments);try{if(S.view==='parpari'&&!PRP.tick)render();}catch(e){}return r;})(rgcFkHeard);
/* ── while you were away (docs/par-pari.md › While you were away): what the nation's defence hand did since the player
   last looked at its matches, kept on its ladder record (ay: functions/parpari-core.js ppSettle; cleared by ppSeen).
   The record is read once in a while (every PP_AWAY_EVERY, never while away from home) and told as one entry in the
   bell, which opens Par Pari. ── */
/* the page clears the report once the server was told the matches are seen; whether the nation is in an alliance */
function ppAwayClear(){PP_AWAY.ay=null;PP_AWAY.at=Date.now();}
function prpMyAlly(){try{const n=S.nation;return !!(n&&(n.allyOf||(n.alli&&n.alli.name)));}catch(e){return false;}}
const PP_AWAY={ay:null,at:0,busy:false},PP_AWAY_EVERY=10*60000;
function ppAwayRead(now){
  if(PP_AWAY.busy||now-PP_AWAY.at<PP_AWAY_EVERY||!S.db||!S.uid||!S.nation||S.nation.npc||OBS)return;
  PP_AWAY.busy=true;PP_AWAY.at=now;
  S.db.doc('ppLadder/'+S.uid).get().then(s=>{
    const a=s&&s.exists?(s.data()||{}).ay:null,was=JSON.stringify(PP_AWAY.ay);
    PP_AWAY.ay=a&&typeof a==='object'&&Math.floor(+a.n||0)>0?{n:Math.floor(+a.n),w:Math.floor(+a.w||0),l:Math.floor(+a.l||0),d:Math.floor(+a.d||0),s:Math.round(+a.s||0),f:+a.f||0,t:+a.t||0}:null;
    PP_AWAY.busy=false;if(s&&s.exists)ppaHear((s.data()||{}).aw);
    if(JSON.stringify(PP_AWAY.ay)!==was&&!PRP.tick)try{render();}catch(e){}
  },()=>{PP_AWAY.busy=false;});
}
/* the report's words: "Your Par Pari defence hand played 4 matches while you were away: held 3, lost 1. −6 Seals." */
function ppAwayText(a){
  const parts=[a.w?`held ${a.w}`:'',a.l?`lost ${a.l}`:'',a.d?`drew ${a.d}`:''].filter(Boolean);
  const sl=a.s>0?`+${a.s} Seals`:a.s<0?`−${-a.s} Seals`:'no Seals won or lost';
  return `While you were away, your Par Pari defence hand played ${a.n===1?'a match':a.n+' matches'}: ${parts.join(', ')}. ${sl[0].toUpperCase()+sl.slice(1)}.`;
}
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc)return [];
  ppAwayRead(now);
  const a=PP_AWAY.ay;
  return a&&a.t?[{t:a.t,k:'parpari',kl:'Par Pari',go:'parpari',txt:ppAwayText(a)}]:[];
});
/* How to play › Your region › Par Pari */
{const c=HELP_CH.find(x=>x[0]==='reg');if(c&&!c[2].includes('parpari')){const i=c[2].indexOf('certamen');c[2].splice(i<0?c[2].length:i+1,0,'parpari');}}
HELP_SUM.parpari='The ranked head-to-head of every region: the week’s hand, picking two cards, Seals and the groups from Paper to Porphyry.';
HELP_FOR.parpari='parpari';HELP_T.parpari='Par Pari';
HELP_EXT.push({k:'parpari',t:'Par Pari',body:()=>`<p><b>Par Pari</b> (<i>par pari refertur</i>: like for like) puts your nation head to head with another, from any region. Every week has one hand of five cards, the same for every nation. Each card is one of your stats, with a face: <b>Most</b> (the higher number wins) or <b>Least</b> (the lower number wins). A gold edge means winning it is a good thing, a red edge a bad thing, a purple edge a stance that is neither.</p>
  <p>Pick the two cards you think your nation wins with and press Play. The server finds a nation of your own group, never one of your own alliance or one you met today. Its two cards are its defence hand, which plays for it while its player is away. The Lot draws one more card from the rest. Each card is a point for the better number; a level match goes to sudden death.</p>
  <p>A win earns Seals, more against a nation above you; a loss costs Seals. Everyone starts in Paper and climbs through Parchment, Vellum, Bronze, Marble, Lapis and Gold to Porphyry, three divisions to each group but the last. You can play 25 ranked matches a day (UTC), and 25 more come at 12:00 UTC. Every ranked result is shown in the Par Pari chat.</p>
  <p>Once a day you may take <b>revenge</b> on a nation that beat you in the last seven days, even one you met today. A <b>friendly match</b> moves no Seals and is open to every nation, your allies too: press Friendly on a ladder, or Par Pari friendly on a nation’s page.</p>
  <p>The week turns on Monday at 00:00 UTC. Par Pari plays a preseason until Season I starts on Thursday 28 January 2027; from then on a season lasts a month, and each one starts every nation again in Paper, Parchment or Vellum by the group it ended the last one in.</p>
  <p>When a season ends, the preseason too, the ten best nations of <b>Porphyry</b> win awards. First: 250 goods and a free pack from the Shop. Second: 100 goods and 5 days of The Chancery Club. Third, fourth and fifth: 50, 25 and 10 goods. All ten get iron and timber as well: 100 of each for the first, and 10 less for every place after it.</p>`});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.parpari=()=>({PRP,PP_AWAY,ppAwayText,mods:()=>({core:lzMod('ppcore'),ui:lzMod('parpari')})});}catch(e){}
