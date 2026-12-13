/* ───────── Citadel Ares: the battle formula (#788; docs/ca-battle.md) ─────────
   The formula is functions/ca-battle.js, which the referee imports. The game runs the same file as its lazy page cabattle
   (game/lazy/cabattle.js, written from it by node tools/ca-battle-lazy.mjs), so a page and the server always agree on the
   odds. Nothing draws or fights with it yet: caBattle() is the way in for what will (the odds panel, part 1d).
   It is fetched only where Citadel Ares 1 is on, the Forbidden Reach while the switch is off. Anywhere else caBattle() is
   null and nothing is fetched (docs/forbidden-reach.md › The ship-dark gate). It needs nothing of the game: its numbers
   come in as cfg, from the config this page follows (caCfg, docs/ca-config.md). */
LZ_API.cabattle=()=>({});
function caBattle(){return caHere('ca1')?lzMod('cabattle'):null;}
/* the formula's numbers as this page has them: {cfg, missing}, missing listing the keys with no value yet (the formula
   runs only once it is empty), or null while the formula is not here */
function caBattleCfg(){const m=caBattle();return m?m.cfgFrom(k=>caCfg(k)):null;}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caBattle={caBattle,caBattleCfg};}catch(e){}
