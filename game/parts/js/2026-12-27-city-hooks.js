/* ───────── hooks of cities (27 December 2026; docs/server-pages.md, Hooks) ─────────
   capLook  0 puts it away; its words are {l, d}      capMood  points of mood      seats  blocks, its choice {id, r} a city
   busts    places in a row, its choice [{t: the day, x: the words, p: the pose, at} | null]
   Only while the nation holds the city itself. War, ages and the people of a nation know one capital, as before. */

/* the second city's record, or null: named, in this region, still the nation's and not its first */
function cthTwo(n){
  const c=sxC(n,'seats');if(!c||typeof c!=='object'||!(sxN(n,'seats')>0)||c.r!==(n.reg||REG.id))return null;
  const r=(Array.isArray(n.cities)?n.cities:[]).find(q=>q&&q.id===c.id);return r&&r.c!==cellOf(n.loc)?r:null;
}
const cthHeld=ct=>!!ct&&!ct.npc&&!!ct.fn&&!ct.fn.npc&&ct.hi===ct.fi;
const cthIsTwo=ct=>{if(!cthHeld(ct)||ct.cap||!ct.rec||!ct.fn.sx)return false;const r=cthTwo(ct.fn);return !!r&&r.id===ct.id;};
/* is it a capital here, the first or the second */
const cthCap=ct=>cthHeld(ct)&&!!ct.fn.sx&&(!!ct.cap||cthIsTwo(ct));

/* ── the look, on the map and the city's own page ── */
DC_LOOK.f=(x,ct)=>{
  if(!cthCap(ct)||!(sxN(ct.fn,'capLook')>0)||sxC(ct.fn,'capLook')===0)return null;
  const w=sxW(ct.fn,'capLook');return w.l&&w.d?w:null;
};
DC_LOOK.two=cthIsTwo;
DC_LOOK.star=ct=>!!ct&&!!ct.cap&&cthHeld(ct)&&!!cthTwo(ct.fn);
/* what was drawn and worked out before this file came is so again */
cityMemo.k=null;redrawMaps();

/* ── the mood ── */
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);if(!cthCap(ct))return m;const d=sxN(ct.fn,'capMood');if(!d)return m;
  let v=55;for(const [q] of m.parts)v+=q;m.parts.push([d,sxW(ct.fn,'capMood').n||'The capital']);m.v=clamp(Math.round(v+d),0,100);return m;
})(cxMood);

/* ── the blocks: seat says how many of n are the capital's own, on top of what its people give ── */
blkOf=(f=>function(ct,T){
  const b=f.apply(this,arguments),k=cthCap(ct)?Math.round(clamp(sxN(ct.fn,'seats'),0,10)):0;return k?Object.assign(b,{n:b.n+k,seat:k}):b;
})(blkOf);
buildProblem=(f=>function(n,ct,key,st){
  const r=f.apply(this,arguments);if(r&&r.k!=='cost'||!BUILDINGS[key]||BUILDINGS[key].c!=='def')return r;
  const b=blkOf(ct);return b.seat&&blkUsed(ct)>=BLK_MAX?{k:'room',t:`The last ${b.seat} blocks of a capital take no military building.`}:r;
})(buildProblem);

/* ── both names, where the capital is named ── */
capsList=(f=>function(n){const l=f.apply(this,arguments),r=n&&n.sx?cthTwo(n):null;return r&&r.nm?[...l,r.nm]:l;})(capsList);

/* ── the row of moments on the Nation page ── */
const cthRow=n=>{const l=sxC(n,'busts'),k=sxN(n,'busts');return k>0&&Array.isArray(l)?l.slice(0,k).map(q=>q&&typeof q==='object'&&typeof q.x==='string'&&STA_SUB[q.p]?q:null):[];};
function cthRowShow(x,own){
  const n=x&&x.n;if(!n||n.npc||!n.sx)return '';const L=cthRow(n).filter(Boolean),w=sxW(n,'busts');if(!L.length)return '';
  return `<section class="section sta-show cth-row"><h2 class="h2">${esc(fill(w.n||'From our history',n))}</h2><ul class="sta-row">${L.map(q=>`<li class="sta-i"><details name="cth-${esc(x.id)}"><summary>${staSVG(q.p,cthFin(w.f),q.x)}<span class="hint">${esc(fmtDate(q.t))}</span></summary><p class="cth-x">“${esc(q.x)}”</p></details></li>`).join('')}</ul>${own&&w.h?`<p class="hint">${esc(w.h)}</p>`:''}</section>`;
}
/* a finish that came with the hook, or bronze */
const cthFin=f=>f&&['c','l','d','s'].every(k=>/^#[0-9a-f]{6}$/i.test(f[k]))?f:'bronze';
NATION_SECTIONS.push(nvTag('honours',x=>cthRowShow(x,true)));
vsAdd('cth',x=>cthRowShow(x,false));

/* ── what a page that names these may ask of the game ── */
/* the nation's own moments, the latest first: its timeline and Our history, as plain words */
function cthPast(n){
  /* names in it are other players' words: read as text, never as markup */
  const out=[],flat=s=>String(s).replace(/<[^>]*>/g,'').replace(/[<>]/g,'').replace(/\s+/g,' ').trim();
  for(const e of timelineOf(n,myId()).ev)if(e.t>0)out.push({t:e.t,x:flat(e.txt)});
  for(const {o,t} of hxList(n)){let s='';try{s=fill(o.hx,n);}catch(e){}if(s&&t>0)out.push({t,x:flat(s),h:1});}
  const seen=new Set();return out.filter(q=>q.x&&!seen.has(q.t+q.x)&&seen.add(q.t+q.x)).sort((a,b)=>b.t-a.t);
}
/* its cities as they stand: [{id, nm, cap, two, held, u: blocks in use, n: blocks}] */
function cthCities(){
  const {T,mine}=myCityStates();return mine.map(ct=>({id:ct.id,nm:ct.nm,cap:!!ct.cap,two:cthIsTwo(ct),held:ct.active&&cthHeld(ct),u:blkUsed(ct),n:blkOf(ct,T).n}));
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.cityHooks={cthTwo,cthCap,cthIsTwo,cthPast,cthCities,cthRow,DC_LOOK,capsOf:n=>capsOf(n),blkOf:(...a)=>blkOf(...a)};}catch(e){}
