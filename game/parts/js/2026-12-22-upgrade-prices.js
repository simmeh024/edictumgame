/*@eager: a save's upgrades under way are checked against these prices as the game loads*/
/* ───────── upgrade steps with a price of their own (22 December 2026, the owner's price workbook) ─────────
   Most buildings' five upgrades follow from the building's own price (CX_UG, cxUpQuote). The owner priced every step of
   the buildings below by hand: food, timber, iron, oil and goods as the game shows them, so the extra 20% on food, timber
   and oil (bMaterialCost) and the share of timber asked in iron (ugIron) are already in them. A line is a tier, a bracket
   a step, grey to gold. The cabinet's, the provinces' and research's price changes still count (upCut), gold bars stay
   in BTIER (ugg), and the hours follow the building as before. A building's price no longer moves its steps here: to
   change one, change it here. Seven more buildings joined them on 26 December 2026, with the owner's second workbook
   (docs/building-prices.md). */
const UP_PRICE={
  farm:{1:[[0,8,4,0,3],[0,12,8,0,5],[0,15,10,0,10],[0,18,15,0,10],[5,22,18,5,15]],
    2:[[0,30,25,0,20],[0,40,30,0,25],[0,50,35,0,30],[5,80,50,0,35],[25,110,65,10,40]]},
  sawmill:{1:[[33,0,0,0,4],[44,0,0,0,6],[55,0,0,0,9],[89,0,0,0,13],[120,25,0,5,18]],
    2:[[200,0,0,0,8],[250,0,0,0,12],[300,0,0,0,18],[350,0,0,0,30],[700,50,0,10,50]]},
  factory:{1:[[50,22,10,0,0],[60,33,16,0,0],[70,50,22,0,5],[80,77,35,0,15],[150,100,54,25,25]],
    2:[[200,120,77,0,0],[225,150,100,0,0],[250,176,124,0,10],[300,200,150,0,20],[350,400,188,50,40]]},
  harbour:{1:[[30,10,7,0,0],[60,16,9,0,0],[90,23,14,0,0],[120,33,20,0,0],[150,46,27,0,0]],
    2:[[155,21,12,15,0],[180,30,19,20,0],[250,46,27,29,0],[300,66,39,50,0],[500,92,54,120,0]],
    3:[[800,30,19,150,0],[1200,46,27,300,0],[1500,69,41,400,0],[2000,99,59,700,0],[2705,136,82,950,0]]},
  tslodge:{1:[[50,9,15,0,6],[88,12,25,0,9],[170,18,59,0,13],[300,27,89,0,19],[600,38,111,0,26]],
    2:[[90,17,139,0,12],[120,24,166,0,18],[200,38,248,0,26],[300,53,320,0,38],[600,74,459,0,52]]},
  tsmason:{1:[[0,9,9,0,6],[0,12,18,0,9],[0,18,28,0,13],[0,27,52,0,19],[0,38,63,0,26]],
    2:[[0,17,77,0,12],[0,24,88,0,18],[0,38,99,0,26],[0,53,128,0,38],[0,74,176,0,52]]},
  rail:{1:[[25,10,14,0,6],[50,16,20,0,8],[88,23,30,0,12],[100,33,44,0,16],[150,46,60,0,22]]},
  granary:{1:[[0,15,5,0,5],[25,60,10,0,8],[50,120,20,0,11],[80,150,50,0,16],[120,190,90,250,22]]},
  mine:{1:[[15,9,0,0,0],[22,12,5,0,0],[33,18,7,0,0],[47,27,10,0,0],[65,38,13,0,0]]},
  tsbeacon:{1:[[20,9,9,0,0],[30,12,14,0,0],[45,18,20,0,0],[65,27,29,0,0],[90,38,39,0,0]],
    2:[[60,17,18,0,0],[90,24,27,0,0],[135,38,39,0,0],[195,53,57,0,0],[270,74,78,0,0]]},
  maproom:{1:[[32,8,2,0,12],[48,10,3,0,18],[72,15,5,0,27],[104,21,7,0,39],[144,28,10,0,54]],
    2:[[96,12,5,0,24],[144,18,7,0,36],[216,28,10,0,54],[312,40,14,0,78],[432,54,20,0,108]],
    3:[[216,18,7,0,36],[324,28,10,0,54],[486,41,15,0,81],[702,60,21,0,117],[972,83,29,0,162]]},
  diplo:{1:[[0,50,19,10,15],[0,73,28,14,22],[0,105,42,22,33],[0,151,61,31,47],[0,211,84,43,65]]},
  aqueduct:{1:[[4,9,8,0,4],[8,12,13,0,6],[12,23,18,0,9],[33,55,26,0,13],[80,88,35,0,18]]},
  dockyard:{1:[[27,12,37,36,3],[41,18,55,54,4],[61,28,82,81,6],[88,40,117,117,8],[123,54,163,161,11]]},
  milhosp:{1:[[52,8,26,46,10],[78,10,39,69,15],[117,15,59,104,22],[169,21,85,149,32],[234,28,118,206,44]]}
};
/* the owner's price for step to (1-5) at tier tr, or null */
function upPriced(k,to,tr){const T=Object.hasOwn(UP_PRICE,k)?UP_PRICE[k][tr>=2?tr:1]:null;return T&&T[to-1]||null;}
/* what the nation pays of a list price: the cabinet and the provinces, then research */
function upCut(n){return cabFx(n).cost*(1-(n?rsFxN(n).cost||0:0));}
function upPriceOf(P,f){const c={};RES.forEach((r,i)=>{if(P[i])c[r]=Math.max(1,Math.ceil(P[i]*f-1e-9));});return c;}
/* ── twice as dear from 50 million people (31 December 2026, the owner: "make upgrading buildings twice as expensive, only
   the buildings unlocked from 50m pop") ── the five steps of every building that unlocks at UP_DEAR_AT million people or
   later (bldUnlockAt, so a later building joins by itself) and the Stock Exchange's economy levels cost UP_DEAR times the
   rule's price, at every tier. Hours, retools and the buildings' own prices stay. A step with a price of its own
   (UP_PRICE) is asked as typed: it is put in place after this. m: a raise to an old level keeps its old rule. */
const UP_DEAR_AT=50,UP_DEAR=2;
function upDear(k,c){if(!c||bldUnlockAt(k)<UP_DEAR_AT)return c;const o={};for(const r in c)o[r]=c[r]*UP_DEAR;return o;}
cxUpQuote=(f=>function(n,ct,k){const q=f.apply(this,arguments);return {...q,cost:upDear(k,q.cost)};})(cxUpQuote);
cxUpList=(f=>function(k,to,m){const c=f.apply(this,arguments);return m?c:upDear(k,c);})(cxUpList);
elQuote=(f=>function(n,ct,k){const q=f.apply(this,arguments);return {...q,cost:upDear(k,q.cost)};})(elQuote);
elList=(f=>function(k){return upDear(k,f.apply(this,arguments));})(elList);
cxUpQuote=(f=>function(n,ct,k,to,tr){const q=f.apply(this,arguments),P=upPriced(k,to,tr);return P?{...q,cost:upPriceOf(P,upCut(n))}:q;})(cxUpQuote);
/* m: a raise to an old level, still under way when the five steps came, keeps its old rule */
cxUpList=(f=>function(k,to,m,tr){const P=m?null:upPriced(k,to,tr);return P?upPriceOf(P,1):f.apply(this,arguments);})(cxUpList);
/* the retool's words: these steps are not simply twice or three times the first ones (tierUgWords) */
for(const k in UP_PRICE)for(const t in UP_PRICE[k])if(t>1)bTier(k,t).own=1;
