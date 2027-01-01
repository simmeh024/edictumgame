/* ───────── classified armies outside the nation page (bug VIT-I286S, 12 Dec 2026) ─────────
   A nation that classifies its armed forces (CLS 'mil') had its brigades blacked out on its page and in its statistics,
   but the Alliances pages still printed them: each member's army in the list and the war room, the alliance's total,
   the war table's tokens and the war planner's count, and the map's panel for a selected nation did too. They now ask
   armyHid, the nation page's own clearance (clsHide): the nation's own player, staff observing, or a reader whose
   agents read the army in the last 7 days. Being allies gives no clearance, as on the nation page. A total counts the
   armies the reader may see and names how many are classified, so no figure can be had by subtraction.
   16 Dec 2026 (bug VIT-P7R4W): the Census still ranked every nation by its brigades and printed each count, so
   classifying the army hid nothing. The rankings of armies now ask armyHid too: the Census's Army Strength scale
   (censusView: its list, your rank, the nation you compare with, the bars and the leader an observer sees), the
   Military part of a Potentia badge (potentiaBadge), the region page's strongest army (rgnLeadersCard) and the map's
   Military strength lens (lensInfo, lensLine). A classified army has no figure and no rank: it stands at the foot of
   the list, and the ranks, the bars and the lens's five steps are counted from the armies the reader may see, so no
   gap in the ranks gives its place away.
   1 Jan 2027: the Census ranks GDP, the factbook's Economic output. A nation that classifies its economy (CLS 'eco') has
   that line blacked out, so the scale asks ecoHid and treats it as it does a classified army. */
function armyHid(x,now){try{return !!(x&&x.n&&(!x.me||LOOK)&&clsHide(x,'mil',now||Date.now()));}catch(e){return false;}}
function ecoHid(x,now){try{return !!(x&&x.n&&(!x.me||LOOK)&&clsHide(x,'eco',now||Date.now()));}catch(e){return false;}}
const ARMY_CLS=`<span class="cls-st sm" title="${CLS_TIP}">Classified</span>`;
/* one nation's army as the reader may see it: "1,240 brigades", or "Army CLASSIFIED" */
function armyWords(x,now){return armyHid(x,now)?'Army '+ARMY_CLS:brig(x.n);}
/* several nations' armies added up: the brigades the reader may see (b) and how many armies are classified (h) */
function armiesOf(ids,now){let b=0,h=0;for(const id of ids){const x=findNation(id);if(!x)continue;if(armyHid(x,now))h++;else b+=brigades(x.n);}return {b,h};}
/* the same in words: "3,100 brigades", "3,100 brigades + 1 classified army", or "2 classified armies" */
function armiesWords(ids,now){
  const {b,h}=armiesOf(ids,now),s=fmt0(b)+(b===1?' brigade':' brigades');
  return !h?s:(b?s+' + ':'')+h+' classified '+(h===1?'army':'armies');
}
