/* ───────── A region's symbols (24 December 2026; docs/region-symbols.md) ─────────
   Each region chooses a thing and two or three colours, which make its seal and its flag: any member sends in a suggestion,
   the Delegate puts two to four to the vote, the region chooses one, and lines in the region's chat lead its members there.
   The server decides (functions/region-symbols.js); what it decided is in the region's identity (asmIdent: sy the symbols,
   sv the vote open now). Everything drawn is a lazy page, game/lazy/regsym.js; this part only says where. */
/* a part of that page: k its name, d what stands there while the file is on its way */
function rsymPart(k,d,...a){
  if(!S.nation||S.mode!=='world')return d;
  const m=lzMod('regsym');if(!m)return d;
  try{return m[k](...a);}catch(e){return d;}
}
const rsymRaw=()=>ASM_IDENT.reg===REG.id&&ASM_IDENT.v||{};
/* the region has symbols, or votes on them */
function rsymOn(){asmIdentLoad();const v=rsymRaw();return !!(v.sy||v.sv);}
const rsymName=id=>{const R=id?REG_BY_ID[id]:REG;return R?R.the||R.name:'the region';};
function rsymDraw(){if(S.view==='assembly'||S.view==='region')quietRender();}
LZ_API.regsym=()=>({S,esc,fmtDate,fmtTime,fmtWait,flagSVG,asmFlag,findNation,regName,rgcRxs,rgcAsk,RGC,ASMX,go,call:cbCall,toast,
  me:()=>myId(),reg:()=>REG,region:rsymName,ident:()=>asmIdent(Date.now()),raw:rsymRaw,identLoad:asmIdentLoad,
  redraw:rsymDraw,paint:()=>rgcPaint(),away:rgcAway,obs:()=>!!OBS||!!PV,tab:()=>rgcTab(),closeChat:()=>rgcOpen(false,true),
  busyText:e=>cbSays(e)?e.message:'That did not go through. Try again in a moment.'});
/* the Assembly page: the ballot over its own vote, the suggestions under the proposals, the Delegate's way there, and the
   region's flag over the chamber */
asmVoteCard=(f=>function(){return rsymPart('ballot','')+f.apply(this,arguments);})(asmVoteCard);
asmQueueSec=(f=>function(){return f.apply(this,arguments)+rsymPart('round','');})(asmQueueSec);
asmChairSec=(f=>function(){return f.apply(this,arguments)+rsymPart('chair','');})(asmChairSec);
asmLkHead=(f=>function(){const h=f.apply(this,arguments);return rsymOn()?rsymPart('head',h,h):h;})(asmLkHead);
/* the Region page's card, and the Rulebook's */
asmIdentHTML=(f=>function(now,full){const h=f.apply(this,arguments);return rsymOn()?rsymPart('card',h,full,h):h;})(asmIdentHTML);
/* the region's chat: its flag at the top, the Assembly's lines about the symbols as cards, and the last call */
rgcIdent=(f=>function(){const o=f.apply(this,arguments);return rsymOn()?rsymPart('chatId',o,o):o;})(rgcIdent);
rgcLineOf=(f=>function(d,w){const o=f.apply(this,arguments);try{const v=d.data()||{};if(!w&&o&&v.sys==='sym'&&v.tm===true&&v.sy){o.sys='sym';o.sy=v.sy;}}catch(e){}return o;})(rgcLineOf);
rgcLine=(f=>function(m,run,by,me,mod){
  if(!m||m.sys!=='sym')return f.apply(this,arguments);
  const d=m.mix?'':rgcCastLine(m,me,mod).replace('System · To every region','Regional symbols');
  return rsymPart('chat',d,m,d,mod);
})(rgcLine);
gmChatMix=(f=>function(){const L=f.apply(this,arguments);return rsymOn()?rsymPart('mix',L,L):L;})(gmChatMix);
