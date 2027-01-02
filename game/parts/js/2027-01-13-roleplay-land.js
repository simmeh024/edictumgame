/*@eager: land credits are counted from the first draw on, and the designs kept in a move must be in cz.u at the first save*/
/* ───────── the roleplay region, The Crownlands [RP]: half the land credits, and what was unlocked before the move (2 January 2027; docs/roleplay-region.md) ─────────
   In the region, achievements (their ranks and their own credits), the museum's sets and digs, and the passport pay half
   their land credits, earned before the move or after it; elsewhere in full again. Each is rounded down by itself. What a
   ruler unlocked in Customise before moving stays theirs, though the building, story or letter it came from is gone: n.rpu
   holds those pieces by name, n.rp the move itself ({k: its ticket, t, h: the region it came from}). The move is in
   2027-01-13-roleplay-move.js and functions/roleplay-move.js. */
const RP_RID='storiedrealms';
const rpIn=n=>!!n&&n.reg===RP_RID,rpLc=(n,v)=>rpIn(n)?Math.floor(v/2):v;
achRankCredits=(f=>function(n){return rpLc(n,f.apply(this,arguments));})(achRankCredits);
achTierCredits=(f=>function(n){return rpLc(n,f.apply(this,arguments));})(achTierCredits);
/* museum and passport are added to landEarned and earnedAt by name (0330, 0530, 0630), so the halves reach both */
dsCredits=(f=>function(n){return rpLc(n,f.apply(this,arguments));})(dsCredits);
digCredits=(f=>function(n){return rpLc(n,f.apply(this,arguments));})(digCredits);
ppCredits=(f=>function(n){return rpLc(n,f.apply(this,arguments));})(ppCredits);
/* and the honours pages say what is paid there: a Prismatic achievement's 15 is 7.5 */
hrLand=(f=>function(k){if(!rpIn(S.nation)||OBS)return f.apply(this,arguments);const v=k/2;return `${Number.isInteger(v)?fmt0(v):v} land ${v===1?'credit':'credits'}`;})(hrLand);
/* a founding there waits for the page that asks for the promise (found in 2027-01-13-roleplay-move.js, which comes after start-up) */
found=(f=>function(){if(REG.id===RP_RID&&S.mode==='world'&&!S.nation&&typeof rpmJoins!=='function'){setTimeout(()=>found(),300);return;}return f.apply(this,arguments);})(found);
/* a piece that may be kept by name: one of the game's own, not one that is paid for (the shop, the Club), which its
   owner has for as long as it is theirs */
function rpuOk(id){const u=czU(id);return !!u&&u.src!=='free'&&u.src!=='club'&&u.src!=='ppclub'&&!shopIs(id);}
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc&&Array.isArray(n.rpu)?n.rpu.filter(rpuOk):[],how:id=>S.nation&&Array.isArray(S.nation.rpu)&&S.nation.rpu.includes(id)?'Yours since before your nation moved.':null});
NORM_HOOKS.push((n,d)=>{
  const r=d&&d.rp;if(r&&typeof r==='object'&&typeof r.k==='string'&&r.k)n.rp={k:r.k.slice(0,40),t:num0(r.t),...(typeof r.h==='string'&&REG_BY_ID[r.h]?{h:r.h}:{})};
  if(d&&Array.isArray(d.rpu)){const u=[...new Set(d.rpu)].filter(rpuOk);if(u.length)n.rpu=u;}
});
