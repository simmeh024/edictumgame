/*@eager: the achievements must be in the register and checked at every commit from the start*/
/* ───────── the World Gateway's achievements (30 December 2026; docs/world-gateway.md) ─────────
   In the category Aviation, after the airlines' own: stamps, exports and what was linked. A link is in the region's list and
   not in the record, so what this nation takes part in is counted as it is saved: gw:<kind> once for each kind of link that
   stood, gw:aid for an aid flight it sent. */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!WG.docs.size)return [];const T=n.tly||{},me=myId();
  try{for(const V of WG.docs.values()){if(!wgLive(V)||T['gw:'+V.k]||(n.tly||{})['gw:'+V.k])continue;if(V.k==='fleet'?V.m[me]&&V.m[me].ok:V.a===me||V.b===me&&V.k!=='aid')gbBump(n,'gw:'+V.k,1,now);}}catch(e){}
  return [];
});
const wgStamps=x=>Object.keys(x.n.psp||{}).length;
achDef('air','gwy-stamp','b','Stamped','Have a stamp of another region in your nation’s passport.',1,x=>Math.min(1,wgStamps(x)));
achDef('air','gwy-twin','b','Sister Cities','Have a twin city in another region.',1,x=>achYes(aT(x,'gw:twin')),{fm:'bool'});
achDef('air','gwy-aid','s','Help From Afar','Send an aid flight to a nation in another region.',1,x=>achYes(aT(x,'gw:aid')),{fm:'bool'});
achDef('air','gwy-fleet','s','No Region of Its Own','Be a member of a world airline that flies.',1,x=>achYes(aT(x,'gw:fleet')),{fm:'bool'});
achDef('air','gwy-gate','g','Gateway to the World','Finish a World Gateway of your own.',1,x=>achYes(wgPorts(x.n,x.now).some(p=>p.t>=WG_RULES.tier)),{fm:'bool'});
achDef('air','gwy-ten','g','Ten Stamps','Have the stamps of ten regions in your nation’s passport.',10,x=>wgStamps(x));
achDef('air','gwy-exports','g','Something From Everywhere','Have the exports of twenty regions in the Museum.',20,x=>Object.keys(x.n.gwx||{}).length);
achDef('air','gwy-round','p','All the Way Round','Have stamps all round the world, with no gap of more than a third of the way.',1,x=>achYes(wgRound(x.n)),{fm:'bool'});
