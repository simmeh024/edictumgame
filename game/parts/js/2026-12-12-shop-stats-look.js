/*@lazy staff*/
/* ───────── the Shop statistics page's new look (12 December 2026) ─────────
   The owner's picks from the page's visual ideas: the figures as cards, a bar of the page's sections, where the money
   comes from, the Club's health and its members by the month they joined, grey shapes while the figures are counted.
   Only admins open the page, so the page and its look are a lazy page (game/lazy/shopstats.js: the look since
   18 December 2026, 2.8 KB brotli out of game.js, the page since 19 December, about 3 KB more; the start-up ceiling is
   in scripts/load-budget.json). adminShopView (0510-statistics.js) starts the count and asks for it (lzMod('shopstats')).
   What stays here: what the file may use of the game. */
LZ_API.shopstats=()=>({S,ADSH,esc,rel,cap1,stN,stPc,stBar,stCols,stDay,NAV_SVG,AO_GO,admShell,fdAdminHTML,shMoney,shTo,shTwo,shSumTwo,shAsPaid,shOther});
/*@lazy-end*/
