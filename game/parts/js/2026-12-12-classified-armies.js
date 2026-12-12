/* ───────── classified armies outside the nation page (bug VIT-I286S, 12 Dec 2026) ─────────
   A nation that classifies its armed forces (CLS 'mil') had its brigades blacked out on its page and in its statistics,
   but the Alliances pages still printed them: each member's army in the list and the war room, the alliance's total,
   the war table's tokens and the war planner's count, and the map's panel for a selected nation did too. They now ask
   armyHid, the nation page's own clearance (clsHide): the nation's own player, staff observing, or a reader whose
   agents read the army in the last 7 days. Being allies gives no clearance, as on the nation page. A total counts the
   armies the reader may see and names how many are classified, so no figure can be had by subtraction. */
function armyHid(x,now){try{return !!(x&&x.n&&!x.me&&clsHide(x,'mil',now||Date.now()));}catch(e){return false;}}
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
