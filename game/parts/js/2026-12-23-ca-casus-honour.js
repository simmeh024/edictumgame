/*@eager: the achievements must be in the register and checked at every commit from the start*/
/* ───────── Citadel Ares: Won Without a Shot (#842; docs/ca-casus.md; idea 353) ─────────
   The demands of its casus belli met with no war at all. The server counts it, in the nation's public summary (wn), and
   never inside one alliance, nor twice against one nation in 60 days (functions/ca-casus-settle.js); casWon reads it
   (2026-12-23-ca-casus.js). Hidden while the part is dark, or the lever Casus belli is closed. */
{const o={mp:1,need:()=>caHere('ca1')&&caLvHere('cb')},won=x=>x.npc?0:casWon(x.id);
achDef('dip','dip-noshot','g','Won Without a Shot','Have the demands of a casus belli of yours met, with no war.',1,won,o);
achDef('dip','dip-noshot5','p','The Pen, the Sword and the Pen Again','Have the demands of 5 casus belli of yours met, with no war. The sword was only ever in the picture.',5,won,o);}
