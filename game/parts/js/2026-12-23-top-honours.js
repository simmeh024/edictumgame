/*@eager: the achievements must be in the register and checked at every commit from the start*/
/* ───────── the top honours: 20 Platinum, 23 Prismatic and 14 Obsidian (23 December 2026; docs/top-honours.md) ─────────
   The owner asked (23 December 2026) to balance the achievements and the prestige ranks at the top end. Two things were
   out of balance. Some counts had been outrun: the furthest nations stood at 956 buildings where the last goal was 120,
   3,824 claims where it was 150, 54 cities where it was 30. And some categories stopped at Gold or a step above it:
   Cabinet, Currency, Passport, the press and Certamen had no Obsidian, and the first two nothing above Gold at all.
   So each count that was outrun goes on, a Prismatic about where the furthest few stand and an Obsidian well past them
   all, and each of those categories has a top of its own, more often a hard thing to do than a long thing to wait for.
   The ladder of ranks goes on with them (ACH_RANKS, from Volume Two at 45,000 to The Ledger Itself at 68,000).
   Every Obsidian is secret until it is earned (OBS_HINT). test/top-honours.test.mjs runs each goal. */

/* ── land and cities ── */
achDef('land','land-claim1000','p','The Land Registry','Claim 1,000 hexes with land credits. The registry has moved to a bigger building, on land you claimed.',1000,aClaims);
achDef('land','land-claim2500','x','Every Blade of Grass','Claim 2,500 hexes with land credits.',2500,aClaims);
achDef('land','land-city50','x','Fifty Mayors, One Dinner','Have 50 cities, counting the capital. The seating plan took a year.',50,x=>(x.n.cities||[]).length);
achDef('land','land-wc25','x','The Lights Never Go Out','Have twenty-five World Cities.',25,x=>aTiN(x,'World City'));
achDef('land','prv-add40','x','A Map of Maps','Add forty provinces to your nation over time.',40,x=>Math.max(0,prvPeak(x.n)-1));
achDef('land','obs-hex5000','o','The Horizon Belongs to You','Hold 5,000 hexes of land at once.',5000,aHexes,{sec:OBS_HINT});

/* ── buildings ── */
achDef('bld','bld-tier50','p','Smoke on Every Horizon','Have fifty buildings at tier II.',50,x=>aTiers(x).length);
achDef('bld','bld-tier200','x','The Second Industrial Revolution','Have two hundred buildings at tier II.',200,x=>aTiers(x).length);
achDef('bld','bld-sky400','x','Skyline Without End','Have 400 buildings standing at once.',400,aBldN);
achDef('bld','bld-ug-gold150','x','The Gilded Age','Have 150 buildings with the gold block.',150,x=>aCxLv(x,5));
achDef('bld','obs-gold','o','The Golden Country','Have 1,000 buildings with the gold block. From orbit it looks like a second sunrise.',1000,x=>aCxLv(x,5),{sec:OBS_HINT});

/* ── economy ── */
achDef('eco','eco-income200','p','Champagne for the Postman','Raise average income to 200,000.',200000,aIncome,{fm:'inc'});
achDef('eco','eco-income1000','x','A Nation of Millionaires','Raise average income to a million. Nobody will fix the pipes.',1e6,aIncome,{fm:'inc'});
achDef('eco','eco-hoard2500','p','Room for One More Crate','Hold 2,500 of every resource, all at once.',2500,aStock);
achDef('eco','eco-hoard10000','x','The Warehouse of Warehouses','Hold 10,000 of every resource, all at once.',10000,aStock);
achDef('eco','eco-gdp1000','x','Too Many Zeros',`Reach an economic output of ${achMoney(1e15)} a year.`,1e15,aGdp,{fm:'money'});
achDef('eco','obs-gdp','o','The Economy of Everything',`Reach an economic output of ${achMoney(1e16)} a year.`,1e16,aGdp,{fm:'money',sec:OBS_HINT});

/* ── freedoms and government: the 27 kinds of state (CATS) are kept for good once seen (n.gcs) ── */
achDef('gov','gov-cats12','p','Constitution in Pencil','Be classified as 12 different kinds of state over the years.',12,aClasses);
achDef('gov','gov-cats20','x','A Hat for Every Season','Be classified as 20 different kinds of state over the years.',20,aClasses);
achDef('gov','obs-cats','o','Every Kind of Country',`Be classified as every one of the ${CATS.length} kinds of state. You have been all of them, and you kept the hats.`,CATS.length,aClasses,{sec:OBS_HINT});
achDef('gov','pol-100','x','The Unabridged Rulebook','Have 100 policies in force at the same time.',100,aPolN);
achDef('gov','gv-seats1000','p','Standing Room in the Chamber','Have a parliament of 1,000 seats or more.',1000,x=>{const P=aParl(x);return P?P.seats:0;});

/* ── society: the good figures, all together ── */
const TPH_SIX=['happy','health','edu','safety','equal','env'],TPH_NINE=TPH_SIX.concat(['wealth','culture','sci']);
const tphAll=(ks,min)=>x=>ks.map(k=>achPC(x,k,min));
const tphNames=ks=>list(ks.map(aCen));
achParts('soc','soc-six80','p','The Good Society',`Have ${tphNames(TPH_SIX)} all at 80 or more at the same time.`,tphAll(TPH_SIX,80));
achParts('soc','soc-six90','x','Heaven, Approximately',`Have ${tphNames(TPH_SIX)} all at 90 or more at the same time.`,tphAll(TPH_SIX,90));
achParts('soc','obs-day','o','The Perfect Day',`Have ${tphNames(TPH_NINE)} all at 90 or more at the same time. Somebody still wrote in to complain.`,tphAll(TPH_NINE,90),{sec:OBS_HINT});
achDef('soc','soc-wb50','p','The Whole Village Came','Add to the welcome baskets of 50 newcomers.',50,x=>aTP(x,'wlg'));

/* ── exploration ── */
achDef('exp','exp-250','x','The Map Ran Out First','Send 250 expeditions.',250,x=>Math.max(aT(x,'exp'),(x.n.disc||[]).length));
achDef('exp','exp-first50','x','First, Again','Make 50 first discoveries.',50,aFirst);
/* the kinds of lunar building with one at the highest level, those that have levels at all */
const tphMoonTop=x=>{const col=achMoon(x);return col?new Set(col.blds.filter(b=>b.d<=x.now&&SP_BLDS.moon[b.k]&&!SP_BLDS.moon[b.k].nu&&spLvAt(b,x.now)>=SP_LV_MAX).map(b=>b.k)).size:0;};
achDef('exp','sp-moon-top5','p','The City on the Quiet Sea','Raise five kinds of lunar building to level III.',5,tphMoonTop);
achParts('exp','obs-worlds','o','Two Worlds and a Rock',`Grow colonies on the Moon and on Mars to a hundred million people each, and finish all ${BT_RS.length} nodes of mining research for the belt.`,x=>{
  const k=!x.npc&&x.n.belt?btCount(x.n.belt.rd):0;
  return [achP('A hundred million people on the Moon',!x.npc&&spMileHit(x.n,'moon',2)),achP('A hundred million people on Mars',!x.npc&&spMileHit(x.n,'mars',2)),achP(`All ${BT_RS.length} nodes of mining research (now ${k})`,k>=BT_RS.length)];},{sec:OBS_HINT});

/* ── war: strength and walls, neither of which needs a war ── */
achDef('war','war-army1000','p','The Ground Shook','Field an army of 1,000 brigades.',1000,aArmy);
achDef('war','war-wall20','p','The Long Wall',`Have walls at level ${WALL_TOP} around twenty cities.`,20,x=>aWalls(x).filter(v=>v>=WALL_TOP).length);

/* ── peace and diplomacy ── */
const tphTyAge=x=>Math.floor(aTyLive(x).reduce((m,T)=>Math.max(m,T.at>0?(x.now-T.at)/DAY:0),0));
achDef('dip','dip-tyold100','p','Ink That Never Faded','Keep a treaty in force for 100 days.',100,tphTyAge);
achDef('dip','dip-tyold365','x','A Year and a Handshake','Keep a treaty in force for 365 days.',365,tphTyAge);
achParts('dip','obs-concert','o','The Concert of Nations',`Fill all ${TY_ALL} places for treaties, keep three Embassies open and belong to an alliance of level 10, with a hundred days gone by since your last war.`,x=>{
  const t=TY_ACH.reduce((s,k)=>s+Math.min(aTyK(x,k),TY_RULES.max[k]),0),e=emCorps(x.n),l=alLvOf(x),w=ofcLastWar(x);
  return [achP(`All ${TY_ALL} places for treaties filled (now ${t})`,t>=TY_ALL),achP(`Three Embassies open at once (now ${e})`,e>=3),achP(`An alliance of level 10 (now ${l})`,l>=10),achP('No war for 100 days',w!==Infinity&&x.now-w>=100*DAY)];},{mp:1,sec:OBS_HINT});

/* ── cabinet and succession ── */
const tphCab=(x,f)=>aCab(x).filter(f).length;
achDef('cab','cab-dynasty5','p','Five Portraits on the Stairs','Hand power to a new leader five times.',5,x=>aT(x,'log:leader'));
achDef('cab','cab-loyal85','p','No Knives in the Drawer','Have every minister’s loyalty at 85 or more at once.',PF_KEYS.length,x=>tphCab(x,m=>m.lo>=85));
achDef('cab','cab-best','x','The Dream Cabinet','Have every minister at skill 5, the most there is.',PF_KEYS.length,x=>tphCab(x,m=>m.sk>=5));
achDef('cab','obs-cab','o','Seven Chairs, One Mind','Have every minister at skill 5 and at a loyalty of 90 or more, all at the same time.',PF_KEYS.length,x=>tphCab(x,m=>m.sk>=5&&m.lo>=90),{sec:OBS_HINT});

/* ── currency and finance: a union holds CU_UN_MAX members at most ── */
const tphAlb=x=>Object.keys(cuAlbOf(x.n)).length,tphUn=x=>x.me?cuMembers(x.id||myId()).length:0;
achDef('cur','cu-alb-50','p','The Collector’s Cabinet','Collect fifty nations’ banknotes in your album.',50,tphAlb,{mp:1});
achDef('cur','cu-alb-150','x','Money from Everywhere','Collect a hundred and fifty nations’ banknotes in your album.',150,tphAlb,{mp:1});
achDef('cur','cur-union4','p','One Purse for Five',`Have ${CU_UN_MAX} nations use your currency at once, the most a currency union holds.`,CU_UN_MAX,tphUn,{mp:1});
achParts('cur','obs-coin','o','The Coin of the Reach',`Have the most trusted currency in your region, classed as Highly Trusted, with ${CU_UN_MAX} other nations using it and a hundred nations’ banknotes in your album.`,x=>{
  const u=tphUn(x),b=tphAlb(x);
  return [achP('The most trusted currency in your region',!x.npc&&cuTop1(x.n)),achP('Classed as Highly Trusted',!x.npc&&cuTrust(x.n,4)),achP(`${CU_UN_MAX} nations use your currency (now ${u})`,u>=CU_UN_MAX),achP(`A hundred nations’ banknotes in your album (now ${b})`,b>=100)];},{mp:1,sec:OBS_HINT});

/* ── passport and travel ── */
achDef('pass','pass-reg10','p','Ten Time Zones','Carry stamps from ten regions.',10,x=>ppStats(x.n).reg);
achDef('pass','pass-reg20','x','Nothing Left to Declare','Carry stamps from twenty regions.',20,x=>ppStats(x.n).reg);
achDef('pass','pass-visa25','p','Trade Follows the Stamp','Carry 25 stamps with a trade visa.',25,x=>ppEndo(x.n).trade);
achParts('pass','obs-pass','o','The Book of Everywhere',`Fill your passport with ${PP_MAX} stamps from twenty regions, ten of them bearing a trade visa, an alliance seal and a letters endorsement.`,x=>{
  const s=ppStats(x.n),e=ppEndo(x.n).all;
  return [achP(`${PP_MAX} entry stamps (now ${s.n})`,s.n>=PP_MAX),achP(`Stamps from twenty regions (now ${s.reg})`,s.reg>=20),achP(`Ten stamps with all three endorsements (now ${e})`,e>=10)];},{mp:1,sec:OBS_HINT});

/* ── the press ── */
const tphRead=x=>(x.n.dsp&&x.n.dsp.rb)||0;
achDef('press','press-read100','p','Ink on Your Fingers','Read the newspaper 100 days in a row.',100,tphRead);
achDef('press','press-read365','x','The Morning Edition, Always','Read the newspaper 365 days in a row.',365,tphRead);
achDef('press','rdl-52','x','A Year of Riddles','Solve fifty-two riddles of the week.',52,x=>aT(x,'rdl'),{mp:1});
achDef('press','obs-press','o','The News Is You','Be the lead story of the newspaper 100 times.',100,x=>aT(x,'dsp:lead'),{sec:OBS_HINT});

/* ── Certamen: a category a week, so a place (n.ctp 'E/place') was won in the category that edition was entered in
   (n.cte 'E:category') ── */
const tphCtCats=x=>{const by=new Map((Array.isArray(x.n.cte)?x.n.cte:[]).map(k=>String(k).split(':')));return new Set(ctPlaces(x).map(p=>by.get(String(p).split('/')[0])).filter(c=>CT_RULES.CATS.includes(c))).size;};
achDef('cert','ct-enter50','p','Every Week, the Arena','Enter fifty editions of Certamen.',50,x=>aT(x,'ctin'));
achDef('cert','ct-win7','x','Seven Laurels','Win seven editions of Certamen.',7,x=>ctPlaces(x).filter(p=>/\/1$/.test(p)).length);
achDef('cert','obs-cert','o','Septem Coronae','Finish in the first three of Certamen in every one of its seven categories.',CT_RULES.CATS.length,tphCtCats,{sec:OBS_HINT});

/* ── the achievements themselves ── */
achDef('odd','odd-ach600','x','The Jacket Retires','Earn 600 achievements. It is asking for a pension.',600,aAchN);
achDef('odd','obs-ach800','o','A Museum of Medals','Earn 800 achievements.',800,aAchN,{sec:OBS_HINT});
achDef('odd','obs-ach1000','o','The Thousandth Ribbon','Earn 1,000 achievements.',1000,aAchN,{sec:OBS_HINT});
