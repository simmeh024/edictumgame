/* ───────── Embassies, drawn (23 December 2026; docs/embassies.md › The missions, drawn) ─────────
   The drawing itself is a lazy page, game/lazy/embart.js, made of the laboratory's pieces (game/lazy/labart.js): emFig
   here puts a mission's picture on the page, with the flags of the two nations laid over it. */
/* the page's theme or accent has changed: the pictures are images, and must be made again */
function emRedraw(){if(S.view==='diplomacy')try{render();}catch(e){}}
LZ_API.embart=()=>({flagSVG,redraw:emRedraw,lab:()=>lzMod('labart')});
/* the pictures are asked for only while the Embassies tab is the one shown: the page draws every tab, and changes tabs
   without being drawn again, so the first time this one is opened it is */
dpSetTab=(f=>function(t){const r=f.apply(this,arguments);if(t==='embassies'&&!document.querySelector('#dp-p-embassies .em-pic'))try{render();}catch(e){}return r;})(dpSetTab);
/* what lies behind a host's capital: 0 inland, 1 the coast, 2 hills or mountains */
const EM_SITES=new Map();
function emSiteOf(id){
  try{const T=territory(),i=T.byId[id],c=i===undefined?-1:T.list[i].cap;if(!(c>=0))return hash(String(id))%3;
    const k=id+':'+c;if(EM_SITES.has(k))return EM_SITES.get(k);let high=MAP.T[c]>=3?2:0;for(let d=0;d<6;d++){const b=MAP.nbr[c*6+d];if(b>=0&&MAP.T[b]>=3)high++;}
    const v=high>=3?2:isCoastal(c)?1:0;EM_SITES.set(k,v);return v;}catch(e){return hash(String(id))%3;}
}
/* a picture: slot, its own place on the page; P what emPicOf read; st how the mission stands; n whose mission it is, x its
   host (none: any street); label its words ('' where the words beside it say it all); over what lies on it; who: the
   opener's id when the mission is another nation's here */
function emFig(slot,P,st,n,x,label,over,who){
  const m=AL.tab==='embassies'?lzMod('embart'):null;let pic='',fl=[];
  if(m)try{
    const id=x?x.id:'',mine=!who,g=!x?0:mine?(x.npc?gwOf(n,id):gwOf(x.n,myId())):gwOf(x.n,who);
    const D={L:P.L,done:!!P.done,st:P.st|0,f:P.f||0,state:st,mood:g<=-10?-1:g>=10?1:0,site:x?emSiteOf(id):0,seed:hash(String(who||id||(n&&n.name)||'')+':street')};
    pic=m.pic(slot,D);if(pic)fl=m.flags(slot,D,n&&n.flag,x&&x.n&&x.n.flag,who||'');
  }catch(e){pic='';}
  const tag=label?'figure':'span';
  return `<${tag} class="em-fig${st==='war'||st==='expelled'?' shut':''}"${label?` role="group" aria-label="${esc(label)}"`:''}>${pic?`<img class="em-pic" src="${pic}" alt="" decoding="async">`:''}${fl.map(([u,l,t,w,k])=>`<img class="em-fl ${k}" src="${u}" alt="" style="left:${l.toFixed(2)}%;top:${t.toFixed(2)}%;width:${w.toFixed(2)}%">`).join('')}${over||''}</${tag}>`;
}
