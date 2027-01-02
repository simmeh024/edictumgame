/* ───────── Citadel Ares: marches and divisions on the map (#836; docs/ca-marches.md › On the map; ideas 32, 148 and 476) ─────────
   The World map shows a nation its own marches, an arrow each with the time of arrival, and a marker where its divisions
   are: at its bases, on the hexes they hold or stand on, and on the way. Nobody else sees any of it. The defender's view of
   a hostile march comes with the warnings (#859), and a defence pact's with #885.
   It reads nothing: the page follows its own marches (ca.marches), its army (ca.army) and its bases (ca.bases) already,
   and the server's rules let each nation read only its own. It is drawn on the World map alone (kind main), so it is never
   on a nation's page, on a poster of the map or on anything else a player can share.
   The drawing and the words are a lazy page, camarchmap, asked for once the nation has a division or a march: a player with
   neither downloads nothing. This part keeps the map's hooks. The map's own War switch hides the arrows and markers.
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
/* taken: a city, a capital or a base stands on the hex */
LZ_API.camarchmap=()=>({S,caPzClock,CMR,CDV,CAB,MAP,HEX_W,MAP_FONT,clamp,esc,list,lzMod,mapTW,fmtDur,peaceWhen,placePhrase,nameOf,
  taken:(T,c)=>!!(T&&(T.isCap[c]||cityState(T).byCell.has(c)))||!!cabAt(c),
  flag:T=>cabFlag(T,myId()),bold:()=>typeof axMapB==='function'?axMapB():1,big:()=>typeof axMapL==='function'?axMapL():1});
/* a page that only looks (an admin observing a region, or a player's view) draws none: the marches it reads are its own */
const cmmHere=()=>caHere('ca1')&&!OBS&&!PV&&!!S.nation&&!!(CMR.all&&CMR.all.size||CDV.army&&CDV.army.div&&Object.keys(CDV.army.div).length);
/* the drawing once it is here, with the rules it draws by; asked for together, and the page is drawn again as each arrives */
const cmmMod=()=>{if(!cmmHere())return null;const m=lzMod('camarchmap'),r=lzMod('camarchcore'),d=lzMod('cadivcore');return m&&r&&d?m:null;};
MAP_LAYERS.push({stage:'screen',kinds:['main'],draw:M=>{const m=wr3On()?cmmMod():null;if(m&&M.T)m.lines(M);}});
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:M=>{const m=wr3On()?cmmMod():null;if(m&&M.T)m.marks(M);}});
MAP_LEGEND.push(()=>cmmHere()&&wr3On()?`<span class="lg" data-ca="ca1"><svg class="lg-ico cmm-ico" viewBox="0 0 26 16" aria-hidden="true"><path class="cmm-l" d="M2 13C7 13 9 5 17 5"/><path class="cmm-h" d="M16 .8 24.5 5 16 9.2z"/></svg>Your march, with the time it arrives (dashed: going home)</span><span class="lg" data-ca="ca1"><svg class="lg-ico cmm-ico" viewBox="0 0 26 16" aria-hidden="true"><rect class="cmm-p" x="2" y="2" width="22" height="12" rx="2"/><path class="cmm-b" d="M3 3h4v10H3z"/></svg>Your division: its number, or how many (×3)</span>`:'');
MAP_TIP.push(({kind,cell})=>{if(kind!=='main'||cell<0)return '';const m=cmmMod();return m?m.tip(cell):'';});
/* a claim the page itself proposes (S.mapClaim, with no hex clicked) is not a hex the player chose */
MAP_PANEL.push(ctx=>{if(S.mpMode)return '';const m=cmmMod();return m?m.panel(S.mapCell==null&&S.mapTarget==null&&S.mapInspect==null?{cell:null,sel:ctx.sel}:ctx):'';});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cmm-show"]');if(!el||!cmmHere())return;const c=+el.dataset.c;if(!Number.isSafeInteger(c)||c<0||c>=MAP.N)return;
  e.preventDefault();centerMain(c,NEAR_Z);redrawMaps();});
/* for the tests (test/ca-march-map-e2e.mjs): what the last picture drew */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caMarchMap={here:cmmHere,mod:cmmMod,drawn:()=>{const m=wr3On()?cmmMod():null;return m?m.drawn():null;},tip:c=>{const m=cmmMod();return m?m.tip(c):'';},view:(c,z)=>{centerMain(c,z||NEAR_Z);redrawMaps();}};}catch(e){}
