/*@eager: the achievements must be in the register and checked at every commit from the start*/
/* ───────── the summit honours: 9 Prismatic and 13 Obsidian (1 January 2027; docs/top-honours.md) ─────────
   The owner asked (1 January 2027) for more ranks of prestige at the top end. Ten went on top, from The Light Left On at
   69,000 to Light, in Triplicate at 78,000 (ACH_RANKS), and a rank nobody could reach would be no rank: everything there
   was to earn paid 74,185 prestige, about 71,300 of it still open to a nation founded today. These pay 8,300 more.
   As in the round before (2026-12-23-top-honours.js) each goes on where a count has been outrun or a category stopped
   short: the furthest nations stood at 5,023 claims, 1,388 buildings, 73 cities and 46,612 of every resource, tier IV was
   a day old, and Aviation had nothing above Platinum. Every goal lies inside what a nation may hold (HEX_MAX, the air
   routes' own limit, PRV_MAXL). Every Obsidian is secret until it is earned. test/summit-honours.test.mjs runs each goal. */

/* ── land and cities ── */
achDef('land','land-claim5000','x','The Registry Surrenders','Claim 5,000 hexes with land credits. The clerks sent you the stamp and went home.',5000,aClaims);
achDef('land','obs-hexmax','o','No Room on the Map',`Hold ${fmt0(HEX_MAX)} hexes of land at once, the most a nation may.`,HEX_MAX,aHexes,{sec:OBS_HINT});
achDef('land','obs-city100','o','A Hundred Mayors','Have 100 cities, counting the capital. They have formed a union.',100,x=>(x.n.cities||[]).length,{sec:OBS_HINT});
achDef('land','obs-prv80','o','An Atlas All Your Own','Add eighty provinces to your nation over time.',80,x=>Math.max(0,prvPeak(x.n)-1),{sec:OBS_HINT});

/* ── buildings: the tier of each that stands (cxTier) ── */
const smtTop=x=>achM(x,'tier4',()=>{let k=0;for(const c of x.n.cities||[])for(const b of c.b||[]){try{if(b.d<=x.now&&BUILDINGS[b.k]&&cxTier(b,x.now).t>=4)k++;}catch(e){}}return k;});
achDef('bld','bld-sky1000','x','A Thousand Front Doors','Have 1,000 buildings standing at once.',1000,aBldN);
achDef('bld','obs-sky2000','o','The City Without End','Have 2,000 buildings standing at once. The postman has not been seen since spring.',2000,aBldN,{sec:OBS_HINT});
achDef('bld','bld-top25','x','Nothing Left to Retool','Have 25 buildings at tier IV.',25,smtTop);
achDef('bld','obs-top100','o','The Last Word in Everything','Have 100 buildings at tier IV.',100,smtTop,{sec:OBS_HINT});

/* ── economy ── */
achDef('eco','eco-hoard50000','x','The Reach, in Crates','Hold 50,000 of every resource, all at once.',50000,aStock);
achDef('eco','obs-hoard','o','Enough, for Once','Hold 200,000 of every resource, all at once. You may sit down now.',200000,aStock,{sec:OBS_HINT});
achDef('eco','obs-trade1000','o','A Thousand Handshakes','Sign 1,000 trade deals.',1000,x=>aT(x,'log:trade'),{sec:OBS_HINT});

/* ── exploration ── */
achDef('exp','exp-500','x','Boots by the Crate','Send 500 expeditions.',500,x=>Math.max(aT(x,'exp'),(x.n.disc||[]).length));
achDef('exp','obs-exp1000','o','The Long Way Home','Send 1,000 expeditions.',1000,x=>Math.max(aT(x,'exp'),(x.n.disc||[]).length),{sec:OBS_HINT});

/* ── walls and the succession, neither of which needs a war ── */
achDef('war','war-wall50','x','Fifty Gates, All Shut',`Have walls at level ${WALL_TOP} around fifty cities.`,50,x=>aWalls(x).filter(v=>v>=WALL_TOP).length);
achDef('cab','cab-dynasty10','x','Ten Portraits and a Spare Nail','Hand power to a new leader ten times.',10,x=>aT(x,'log:leader'));

/* ── Aviation, which stopped at Platinum ── */
const SMT_AIR=100,SMT_YEAR=365;
achDef('air','air-days365','x','A Year Without Delays','Fly for 365 days without cancelling a flight.',SMT_YEAR,x=>airStreak(x.n,x.now));
achParts('air','obs-air','o','The Sky, by Timetable',`Keep ${SMT_AIR} air routes at once, fly ${SMT_YEAR} days without cancelling a flight, and have opened a long-haul flight to every other open region.`,x=>{
  const k=airUp(x.n).length,d=airStreak(x.n,x.now),g=Math.max(1,AIR_REGS()),r=aKeys(x,'airreg:');
  return [achP(`${SMT_AIR} air routes at once (now ${k})`,k>=SMT_AIR),achP(`${SMT_YEAR} days without a cancelled flight (now ${d})`,d>=SMT_YEAR),achP(`A long-haul flight to every other open region (now ${r} of ${g})`,r>=g)];},{sec:OBS_HINT});
achDef('air','obs-stamps30','o','The World Has Signed','Have the stamps of thirty regions in your nation’s passport.',30,wgStamps,{sec:OBS_HINT});

/* ── Certamen: first place in each of its categories (tphCtCats counts the first three) ── */
const smtCtWon=x=>{const by=new Map((Array.isArray(x.n.cte)?x.n.cte:[]).map(k=>String(k).split(':')));return new Set(ctPlaces(x).filter(p=>/\/1$/.test(p)).map(p=>by.get(String(p).split('/')[0])).filter(c=>CT_RULES.CATS.includes(c))).size;};
achDef('cert','obs-ctall','o','Summa Cum Laude','Win Certamen in every one of its seven categories.',CT_RULES.CATS.length,smtCtWon,{sec:OBS_HINT});

/* ── the achievements themselves, by tier ── */
const smtTier=t=>x=>Object.keys(x.n.ach||{}).filter(id=>ACH_BY_ID[id]&&ACH_BY_ID[id].t===t).length;
achDef('odd','odd-plat100','x','A Hundredweight of Platinum','Hold 100 Platinum achievements.',100,smtTier('p'));
achDef('odd','obs-prism40','o','The Whole Spectrum','Hold 40 Prismatic achievements.',40,smtTier('x'),{sec:OBS_HINT});
achDef('odd','obs-obs12','o','The Black Cabinet','Hold 12 Obsidian achievements. This one will make it thirteen.',12,smtTier('o'),{sec:OBS_HINT});
