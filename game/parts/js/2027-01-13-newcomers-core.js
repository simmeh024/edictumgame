/*@eager: a nation's save must keep the halves of its gift box it opened (n.nwb), and the cleaners drop a card pattern they do not know*/
/* ───────── newcomers, what every page needs at once (2 January 2027; docs/newcomers.md) ─────────
   n.nwb says which halves of its mentor's gift box a nation opened (1 the first, 2 the second); it is public, so others
   see the card pattern that comes with the second. The rest is in 2027-01-13-newcomers.js. */
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.nwb)?d.nwb&3:0;if(v)n.nwb=v;else delete n.nwb;});
UNLOCKS['p-lantern']={k:'pattern',n:'Lanterns',src:'mentor'};
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc&&(n.nwb&2)?['p-lantern']:[],how:id=>id==='p-lantern'?'In the second half of a mentor’s gift box. Only a mentor can give it, to a nation in its first days.':null});
/* the Lanterns: paper lanterns hung at different heights, one of them lit, drawn flat */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-lantern')return f.apply(this,arguments);
  const lamp=(x,y,k,lit)=>{const w=26*k,h=34*k,q=v=>(+v).toFixed(1);let o=`<path d="M${q(x)},0V${q(y-h-7*k)}M${q(x-9*k)},${q(y-h-7*k)}h${q(18*k)}v${q(7*k)}h${q(-18*k)}zM${q(x-9*k)},${q(y+h)}h${q(18*k)}v${q(6*k)}h${q(-18*k)}zM${q(x)},${q(y+h+6*k)}v${q(16*k)}"/><ellipse cx="${q(x)}" cy="${q(y)}" rx="${q(w)}" ry="${q(h)}"${lit?' fill="currentColor" fill-opacity=".3"':''}/><path d="M${q(x)},${q(y-h)}v${q(2*h)}M${q(x-w*.5)},${q(y-h*.86)}Q${q(x-w*.95)},${q(y)} ${q(x-w*.5)},${q(y+h*.86)}M${q(x+w*.5)},${q(y-h*.86)}Q${q(x+w*.95)},${q(y)} ${q(x+w*.5)},${q(y+h*.86)}" stroke-opacity=".6"/>`;
    if(lit)for(let i=0;i<16;i++){const a=i*Math.PI/8,r=h*1.5,s=h*(i%2?1.72:1.95);o+=`<path d="M${q(x+r*Math.cos(a))},${q(y+r*Math.sin(a))}L${q(x+s*Math.cos(a))},${q(y+s*Math.sin(a))}" stroke-linecap="round"/>`;}return o;};
  let o='<path d="M0,10H1000" stroke-opacity=".5"/>';for(const [x,y,k,l] of [[60,92,.8],[170,168,1],[290,104,.9],[400,196,1.1],[520,112,.9],[640,206,1],[800,142,1.7,1],[940,216,1]])o+=lamp(x,y,k,l);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3">${o}</g></svg>`;
})(czPatSVG);
