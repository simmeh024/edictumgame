/*@eager: the Build tab and a city's tiles sort and colour buildings by their group as they render*/
/* ───────── Wealth (21 December 2026, the owner's word) ─────────
   A building group of its own, in gold, for the buildings of money: the Treasury first (1110, c:'wealth'), more to come;
   a new one only needs c:'wealth'. It follows Society in the Build tab's filter and lists (BLD_CATS), and bldTag and
   bldIco colour it through .bc-wealth (css/2026-12-21-wealth.css). Moving the Treasury out of Society changes nothing it
   does: the 3 mood a Society building gives its city by default (the mood list, 0710) it now has by name, as
   CX_MOOD_B.treasury, so every line it is retooled to keeps it too. */
BLD_CATS.splice(BLD_CATS.findIndex(c=>c[0]==='soc')+1,0,['wealth','Wealth']);
CX_MOOD_B.treasury=3;
