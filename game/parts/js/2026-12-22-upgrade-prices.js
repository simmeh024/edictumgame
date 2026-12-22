/*@eager: a save's upgrades under way are checked against these prices as the game loads*/
/* ───────── upgrade steps with a price of their own (22 December 2026, the owner's price workbook) ─────────
   Most buildings' five upgrades follow from the building's own price (CX_UG, cxUpQuote). The owner priced every step of
   the buildings below by hand: food, timber, iron, oil and goods as the game shows them, so the extra 20% on food, timber
   and oil (bMaterialCost) and the share of timber asked in iron (ugIron) are already in them. A line is a tier, a bracket
   a step, grey to gold. The cabinet's, the provinces' and research's price changes still count (upCut), gold bars stay
   in BTIER (ugg), and the hours follow the building as before. A building's price no longer moves its steps here: to
   change one, change it here. */
const UP_PRICE={
  farm:{1:[[0,8,4,0,3],[0,12,8,0,5],[0,15,10,0,10],[0,18,15,0,10],[5,22,18,5,15]],
    2:[[0,30,25,0,20],[0,40,30,0,25],[0,50,35,0,30],[5,80,50,0,35],[10,110,65,10,40]]},
  sawmill:{1:[[16,0,0,0,4],[22,0,0,0,6],[32,0,0,0,9],[40,0,0,0,13],[50,25,0,5,18]],
    2:[[55,0,0,0,8],[80,0,0,0,12],[115,0,0,0,18],[200,0,0,0,30],[250,50,0,10,50]]},
  factory:{1:[[50,22,10,0,0],[60,33,16,0,0],[70,50,22,0,5],[80,77,35,0,15],[150,100,54,25,25]],
    2:[[200,120,77,0,0],[225,150,100,0,0],[250,176,124,0,10],[300,200,150,0,20],[350,400,188,50,40]]},
  harbour:{1:[[30,10,7,0,0],[60,16,9,0,0],[90,23,14,0,0],[120,33,20,0,0],[150,46,27,0,0]],
    2:[[155,21,12,15,0],[180,30,19,20,0],[250,46,27,29,0],[300,66,39,50,0],[500,92,54,120,0]],
    3:[[800,30,19,150,0],[1200,46,27,300,0],[1500,69,41,400,0],[2000,99,59,700,0],[2705,136,82,950,0]]},
  tslodge:{1:[[0,9,15,0,6],[0,12,25,0,9],[0,18,59,0,13],[0,27,89,0,19],[0,38,111,0,26]],
    2:[[0,17,139,0,12],[0,24,166,0,18],[0,38,248,0,26],[300,53,320,0,38],[600,74,459,0,52]]},
  tsmason:{1:[[0,9,9,0,6],[0,12,18,0,9],[0,18,28,0,13],[0,27,52,0,19],[0,38,63,0,26]],
    2:[[0,17,77,0,12],[0,24,88,0,18],[0,38,99,0,26],[0,53,128,0,38],[0,74,176,0,52]]},
  rail:{1:[[25,10,14,0,3],[50,16,20,0,4],[88,23,30,0,6],[100,33,44,0,8],[150,46,60,0,11]]},
  granary:{1:[[0,15,5,0,5],[25,60,10,0,8],[50,120,20,0,11],[80,150,50,0,16],[120,190,90,250,22]]}
};
/* the owner's price for step to (1-5) at tier tr, or null */
function upPriced(k,to,tr){const T=Object.hasOwn(UP_PRICE,k)?UP_PRICE[k][tr>=2?tr:1]:null;return T&&T[to-1]||null;}
/* what the nation pays of a list price: the cabinet and the provinces, then research */
function upCut(n){return cabFx(n).cost*(1-(n?rsFxN(n).cost||0:0));}
function upPriceOf(P,f){const c={};RES.forEach((r,i)=>{if(P[i])c[r]=Math.max(1,Math.ceil(P[i]*f-1e-9));});return c;}
cxUpQuote=(f=>function(n,ct,k,to,tr){const q=f.apply(this,arguments),P=upPriced(k,to,tr);return P?{...q,cost:upPriceOf(P,upCut(n))}:q;})(cxUpQuote);
/* m: a raise to an old level, still under way when the five steps came, keeps its old rule */
cxUpList=(f=>function(k,to,m,tr){const P=m?null:upPriced(k,to,tr);return P?upPriceOf(P,1):f.apply(this,arguments);})(cxUpList);
/* the retool's words: these steps are not simply twice or three times the first ones (tierUgWords) */
for(const k in UP_PRICE)for(const t in UP_PRICE[k])if(t>1)bTier(k,t).own=1;
