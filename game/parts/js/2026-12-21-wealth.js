/*@eager: the Build tab and a city's tiles sort and colour buildings by their group as they render*/
/* ───────── Wealth (21 December 2026, the owner's word) ─────────
   A building group of its own, in gold, for the buildings of money: the Treasury (1110), the Central Bank (0560), the
   Royal Mint and the Stock Exchange (0270), more to come; a new one only needs c:'wealth'. It follows Society in the Build tab's filter and lists
   (BLD_CATS), and bldTag and bldIco colour it through .bc-wealth (css/2026-12-21-wealth.css).
   Moving a building here changes nothing it does. The Treasury and the Central Bank came from Society, whose buildings
   give their city 3 mood unless they name their own (the mood list, 0710): they keep that 3 by name in CX_MOOD_B, so a
   retooled line keeps it too. The Royal Mint (the crown's) and the Stock Exchange (the free market's) came from Leadership
   and are still their leadership's alone (B.lead: buildProblem, bldTop and the grace rules read that, not the group); the
   list below shows them as Leadership does, to their own kind of government, once built or under way, or to all with
   "Show the buildings of other kinds of government" (S.ldrAll). */
BLD_CATS.splice(BLD_CATS.findIndex(c=>c[0]==='soc')+1,0,['wealth','Wealth']);
CX_MOOD_B.treasury=3;CX_MOOD_B.cbank=3;
bldCatKeys=(f=>function(cat,n,ct){
  const ks=f(cat,n,ct);if(cat==='lead')return ks;
  const g=ldrOf(n),own=k=>!BUILDINGS[k].lead||g.includes(BUILDINGS[k].lead)||ct.done.includes(k)||ct.prog.some(b=>b.k===k);
  return ks.filter(own).concat(S.ldrAll?ks.filter(k=>!own(k)):[]);
})(bldCatKeys);
