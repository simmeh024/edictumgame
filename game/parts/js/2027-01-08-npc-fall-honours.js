/*@eager: the achievements must be in the register and checked at every commit from the start*/
/* ───────── honours for the fall of computer nations (1 January 2027; docs/npc-falls.md) ─────────
   The owner, of taking over computer nations: "Add achievements as well for this". A fall stands in the region's list of
   sieges and not in the nation's record, so it is counted as the nation is saved, whatever page the assault was made from:
   nf:<npc> once for each computer nation whose capital this one stormed, and nfx:<what> once for what was special about it:
     big    it had NPX_BIG million people or more     under  it had more people than the conqueror
     quiet  none of the others condemned it, with NPX_REST or more of them left to do so
     loud   NPX_LOUD or more condemned it at once     city   its capital was taken over as a city
     all    it brought down every computer nation of the region itself
     let    the Assembly voted down the motion to condemn this nation for it
     vote   this nation voted to condemn another for one (its own vote, not one cast on its behalf)
   A region has four to eight computer nations and none comes back, so no goal asks for more than three but the last,
   which is secret, as every Obsidian is; and every region has one of NPX_BIG million or more. */
const NPX_BIG=50,NPX_REST=3,NPX_LOUD=3;
/* first among the hooks, so before the one that awards achievements: the save that brings the conquest brings its honour. (An
   outcome of the Assembly is written by a later hook, so it is counted at the save after it) */
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n||n.npc||S.mode!=='world')return [];
  const T=k=>n.tly&&n.tly[k],once=k=>{if(!T(k))gbBump(n,k,1,now);};
  try{
    const me=myId(),L=wrEndsAt(null).filter(F=>NPC_SET.has(F.d)),mine=L.filter(F=>F.a===me&&F.ft>=(n.founded||0));
    for(const F of mine){
      const p=F.m&&F.m.pop||0,cd=(F.cd||[]).length;
      /* against its people as they are when the fall is first counted: at the assault, or at the next save after it */
      if(!T('nf:'+F.d)){gbBump(n,'nf:'+F.d,1,now);if(p>popNow(n,now))once('nfx:under');}
      if(p>=NPX_BIG)once('nfx:big');
      if(cd>=NPX_LOUD)once('nfx:loud');
      if(!cd&&!T('nfx:quiet')&&NPC_NATIONS.filter(x=>x.id!==F.d&&!(x.founded>F.ft)&&!L.some(G=>G.d===x.id&&G.ft<F.ft)).length>=NPX_REST)once('nfx:quiet');
      if((n.cities||[]).some(c=>c&&c.cq&&c.c===F.c))once('nfx:city');
    }
    if(mine.length&&NPC_NATIONS.every(x=>mine.some(F=>F.d===x.id)))once('nfx:all');
    /* the Assembly's counts on such motions, by the key of the motion (asmFallKey) */
    for(const h of n.asm&&n.asm.h||[])if(String(h.k).startsWith('npcx~')){
      if(h.tg===me){if(!h.ok)once('nfx:let');}else if(h.mv===1&&!h.mb)once('nfx:vote');
    }
  }catch(e){console.warn('falls counted',e);}
  return [];
});
const npxGot=k=>x=>achYes(aT(x,'nfx:'+k));
achDef('war','npx-city','s','New Locks on the Palace','Take over the capital of a computer nation you conquered as a city of your own.',1,npxGot('city'),{fm:'bool'});
achDef('war','npx-quiet','s','Not a Murmur','Conquer a computer nation without one of the others condemning you, while at least three others still stand.',1,npxGot('quiet'),{fm:'bool'});
achDef('war','npx-loud','s','Three Stiff Letters','Be condemned by three computer nations at once for the same conquest.',1,npxGot('loud'),{fm:'bool',sec:'The neighbours have been comparing notes about you.'});
achDef('war','npx-one','g','Hostile Takeover','Conquer a computer nation: storm its capital after a siege.',1,x=>Math.min(1,aKeys(x,'nf:')));
achDef('war','npx-under','g','Punching Up','Conquer a computer nation with more people than your own.',1,npxGot('under'),{fm:'bool'});
achDef('war','npx-big','g','Too Big to Fail',`Conquer a computer nation of ${NPX_BIG} million people or more.`,1,npxGot('big'),{fm:'bool'});
achDef('war','npx-three','p','Domino Theory','Conquer three computer nations.',3,x=>aKeys(x,'nf:'));
achDef('war','obs-npx','o','The Last Flag Flying','Conquer every computer nation of your region yourself. The mail is very quiet now.',1,npxGot('all'),{fm:'bool',sec:OBS_HINT});
achDef('dip','npx-let','g','Motion Denied','See the Assembly vote down a motion to condemn you for conquering a computer nation.',1,npxGot('let'),{fm:'bool'});
achDef('dip','npx-vote','b','For the Empty Chair','Vote in the Assembly to condemn a nation for conquering a computer nation.',1,npxGot('vote'),{fm:'bool'});
