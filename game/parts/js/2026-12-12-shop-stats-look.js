/* ───────── the Shop statistics page's new look (12 December 2026) ─────────
   The owner's picks from the page's visual ideas: the figures as cards, a bar of the page's sections, where the money
   comes from, the Club's health and its members by the month they joined, grey shapes while the figures are counted.
   Only admins open the page, so its look is a lazy page (game/lazy/shopstats.js, since 18 December 2026: about 6 KB
   brotli out of game.js, under the start-up ceiling in scripts/load-budget.json). adminShopView (0510-statistics.js)
   asks for it (lzMod('shopstats')) and draws the page with it once it has arrived. What stays here: what the file may
   use of the game, and the word of an empty section for the page's own sections drawn in 0510-statistics.js. */
LZ_API.shopstats=()=>({S,esc,stN,NAV_SVG,AO_GO,shTwo,shSumTwo});
const shlEmpty=(title,line,ic)=>{const m=lzMod('shopstats');return m?m.empty(title,line,ic):'';};
