/*@eager: it answers the map's clicks and hovers and follows every claim; the tool itself is a lazy page, pickmany*/
/* ───────── picking many hexes at once (24 December 2026; docs/picking-hexes.md) ─────────
   The owner: "add a mode for the hex map to quickly pick multiple hexes", and of the ideas picked 3 (a brush of 1, 7 or 19
   hexes), 7 (fill the holes in the nation's own land), 12 (undo right after a claim) and 15 (the same brush in land deals).
   All of it is game/lazy/pickmany.js, asked for once the map is open with credits to spend, a plan or a land deal: game.js is
   nearly full, so this part has only the hooks and what was chosen. PKM.z: the brush of each tool (claim 0: the blocks of
   seven, as always); PKM.sel: the hexes chosen in Claim; PKM.last: the claim its notice can still undo. */
const PKM={z:{claim:0,plan:1,ld:1},sel:[],msg:'',last:null,who:''};
const pkmWho=()=>REG.id+'|'+myId();
/* the tool the brush works in now, or '' */
function pkmTool(){
  if(!S.nation||OBS||S.view!=='map'||S.lsw||bdDraft()||cellOf(S.nation.loc)<0)return '';
  const w=pkmWho();if(PKM.who!==w){PKM.who=w;PKM.sel=[];PKM.last=null;PKM.msg='';PKM.z.claim=0;}
  return LD.ed?'ld':S.mpMode==='plan'?'plan':mprOn()&&mprMode()==='claim'?'claim':'';
}
/* the brush answers the map's clicks: a size chosen in Claim, more than one hex in Plan and in a land deal. In Claim it is
   put away with nothing to spend, or no room for more land */
const pkmCan=()=>landCredits(S.nation)>0&&claimRoom(S.nation)>0;
function pkmOn(){const t=pkmTool();return t==='claim'?PKM.z.claim>0&&pkmCan():!!t&&PKM.z[t]>1;}
const pkmClaim=()=>pkmTool()==='claim'&&pkmOn();
const pkmMod=()=>pkmTool()?lzMod('pickmany'):null;
LZ_API.pickmany=()=>({P:PKM,S,LD,MAP,HEX_R,HEX_W,PLAN_MAX:MP_PLAN_MAX,esc,list,tool:pkmTool,who:pkmWho,territory,myId,isLake,freeCell,landCredits,claimRoom,claimShortWhy,
  mpDraft,mpClaimSequence,mpHarbourFrontier,blockFacts,hexFill,hexPath,ldToggle,ldCityCells,ldSiteCells,dealMax:LD_RULES.hexes,
  writeClaims,releaseClaims,placePhrase,toastClose,TOASTQ,updateMapPanel,redrawMaps,region:()=>REG.id});
MAP_CLICK.unshift(ctx=>{const m=ctx.kind==='main'&&mpCell(ctx.cell)&&pkmOn()&&pkmMod();if(m)m.stamp(ctx.cell);return !!m;});
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{const m=PKM.sel.length&&pkmTool()==='claim'&&pkmMod();if(m)m.draw(M);}});
/* the hexes the pointer lights up: all those under the brush (mfxHoverDraw) */
function pkmHover(cv,c){const m=cv.dataset.map==='main'&&pkmOn()&&pkmMod();return m?m.under(c):[c];}
/* a tap with the brush lands where it was made, not on the one hex beside it that could be claimed */
mprNear=(f=>function(c){return pkmOn()?c:f.apply(this,arguments);})(mprNear);
/* the panel; the land office's own box, card and proposal wait while the brush is out, and "Show me the best land" puts it
   away. Asked for with any credits to spend, so that the tool, and the undo with it, is there by the first claim */
MAP_PANEL_TOP.unshift(()=>{if(S.nation&&!OBS&&pkmCan())lzMod('pickmany');const m=pkmTool()==='claim'&&pkmCan()&&pkmMod();return m?m.panel():'';});
mapPanel0=(f=>function(){return pkmClaim()?'':f.apply(this,arguments);})(mapPanel0);
lcCoachHTML=(f=>function(){return pkmOn()?'':f.apply(this,arguments);})(lcCoachHTML);
lcPick=(f=>function(force){if(pkmOn()){if(!force)return false;PKM.z.claim=0;}return f.apply(this,arguments);})(lcPick);
mpPlanHTML=(f=>function(T){const h=f.apply(this,arguments),m=pkmMod();return m?h.replace('<dl class="mp-dl">',x=>m.controls(T)+x):h;})(mpPlanHTML);
ldEditorHTML=(f=>function(){const h=f.apply(this,arguments),m=h?pkmMod():null;return m?h.replace('<label class="field"><span class="cz-flab">With</span>',x=>m.controls(territory())+x):h;})(ldEditorHTML);
/* on a phone the folded sheet stays folded while hexes are chosen in Claim, and its handle counts them (mapxTitle) */
const pkmGrab=()=>pkmClaim()?`${PKM.sel.length} chosen · open to claim`:'';
/* credits are not spent for the player while hexes are being chosen (as with a plan, and with a block on the panel) */
autoLandTry=(f=>function(){return PKM.sel.length&&pkmTool()==='claim'?false:f.apply(this,arguments);})(autoLandTry);
/* a claim the player made can be undone from its notice (writeClaims, part 0550, with the record as it was before) */
function pkmUndoFor(was,plan){const m=lzMod('pickmany');return m?m.undoFor(was,plan):null;}
MPR_HINT.claim[1]+=' Or take a brush and choose the hexes yourself.';
HELP_EXT.push({k:'pick-many',t:'Choosing many hexes at once',body:()=>{const m=lzMod('pickmany');return m?m.help():lzWait('pickmany');}});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.pickMany={P:PKM,tool:pkmTool,on:pkmOn,mod:pkmMod};}catch(e){}
