/* ───────── The laboratory, drawn (23 December 2026; docs/research.md › The laboratory, drawn) ─────────
   The drawing itself is a lazy page, game/lazy/labart.js: rsLabArt (1010) asks it for the picture of the laboratory as it
   stands, and labCards here for the small ones, on the five building stages and the nine institutions. */
/* the page's theme or accent has changed: the small pictures are images, and must be made again */
function laRedraw(){if(S.view==='research')try{render();}catch(e){}}
LZ_API.labart=()=>({flagSVG,redraw:laRedraw});
/* cards with a picture each: kind 's' (the building stages) or 'i' (the institutions), rows [state, number, name, words,
   tag, share built or null]; the picture is left out until its file is in */
function labCards(n,kind,cls,rows){
  const m=lzMod('labart'),site=(rsOf(n)||{}).o|0,pic=j=>{try{return m?m.pic(kind,j,n,site):'';}catch(e){return '';}};
  return `<ol class="${cls} la-cards${rows.length===5||rows.length===9?' la-five':''}">${rows.map(([st,no,nm,d,tag,f],j)=>{const u=pic(j);
    return `<li class="${st}"><span class="la-pic">${u?`<img src="${u}" alt="" decoding="async">`:''}${tag?`<span class="la-tag">${esc(tag)}</span>`:''}${f==null?'':`<span class="la-bar"><i style="width:${(f*100).toFixed(1)}%"></i></span>`}<span class="rs-sn num">${no}</span></span><span class="la-cb"><b>${esc(nm)}</b><span class="hint">${esc(d)}</span></span></li>`;}).join('')}</ol>`;
}
