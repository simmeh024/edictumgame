/*@eager: what a passenger route earns, and which flights stand still, count in every economy from the first page on*/
/* ───────── air routes, part 4: the rules (30 December 2026; docs/air-routes.md) ─────────
   The owner picked ten ideas of the second list (23 to 41): 23 the best routes, 24 a first flight, 25 figures for the
   staff, 26 an oil warning, 30 the destination of the week, 32 open skies, 33 closed airspace, 34 landing fees, 35 the
   airlines' ranking and 36 achievements. This part holds the rules that change what a flight earns or burns; the notices
   are in 2026-12-30-air-more.js, the achievements in 2026-12-30-air-achievements.js, the page in game/lazy/airroutes.js, the staff's figures in functions/stats-air.js.
   All of it is worked out from the shared records, as the rest of the air routes is, so everyone sees the same:
   - the destination of the week (airDest): one Airport of the region, the same for everyone, from Monday 00:00 UTC. In even
     weeks a computer nation's capital, in odd weeks a player's city, when there is one. Its nation is drawn first and its
     city after that, so a nation with ten Airports is drawn no more often than a newcomer with one. An Airport takes part
     once it has stood a week when the week begins: next week's destination is known a week ahead.
   - n.airsh {id: {t}}, the nations this one's airspace is closed to. Neither flies to the other, and a flight of theirs that
     would cross this nation's land goes round it: every hex of it under the way adds a hex to the distance its oil is
     reckoned by. Its reach stays what it was, or a nation could ground its neighbours' flights to others.
   - n.airtl {p, t}, the landing fee in percent of what a passenger route to this nation earns the one who flies it.
   - an open skies treaty (treaties/, kind skies): half the price of a route, no fee, and no closed airspace between the two.
   - n.airs0, since when the nation has cancelled no flight, and n.airlo, since when its oil runs short (2026-12-30-air-more.js).
   The numbers are AIR_RULES' (0050) and TY_RULES.fx.skies. */

/* ── what a record keeps ── */
function airShutClean(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};
  for(const id of Object.keys(v).slice(0,20)){const e=v[id];if(id.length<=128&&e&&Number.isFinite(e.t)&&Object.keys(o).length<AIR_RULES.shut.max)o[id]={t:e.t};}
  return Object.keys(o).length?o:null;
}
/* {p, t}: 0 is kept while the wait after the last change runs, so that a fee cannot be put off and on again */
function airTollClean(v){return v&&typeof v==='object'&&AIR_RULES.toll.p.includes(v.p)&&Number.isFinite(v.t)?{p:v.p,t:v.t}:null;}
NORM_HOOKS.push((n,d)=>{
  const s=airShutClean(d&&d.airsh),f=airTollClean(d&&d.airtl);if(s)n.airsh=s;else delete n.airsh;if(f)n.airtl=f;else delete n.airtl;
  for(const k of ['airs0','airlo']){const t=d&&d[k];if(Number.isFinite(t)&&t>0)n[k]=t;else delete n[k];}
});

/* ── open skies, and what a route to a nation costs to open ── */
const airSkies=(a,b)=>!!tyOf(a,b,'skies');
/* {goods: 40}, or half of it to a nation of an open skies treaty */
function airPrice(to){const k=to&&to!==myId()&&airSkies(myId(),to)?TY_RULES.fx.skies:1;return k===1?AIR_RULES.fee:Object.fromEntries(Object.entries(AIR_RULES.fee).map(([r,v])=>[r,v*k]));}

/* ── closed airspace ── */
/* has nation by closed its airspace to nation id: a treaty of open skies keeps it open whatever the record says */
function airShutTo(by,id){const x=sxRec(by);return !!(x&&!x.npc&&x.airsh&&x.airsh[id])&&!airSkies(by,id);}
const airShutPair=(a,b)=>airShutTo(a,b)||airShutTo(b,a);
/* the places in T.list of the nations a flight of nation id goes round */
function airShutters(T,id){const out=[];T.list.forEach((x,i)=>{if(!x.npc&&x.n&&x.n.airsh&&x.n.airsh[id]&&airShutTo(x.id,id))out.push(i);});return out;}
/* the way from hex a to hex b as the crow flies: {n, by}, how many hexes of it lie over land of the nations `shut`, and whose */
function airCross(T,a,b,shut){
  const o={n:0,by:[]},d=hexDist(a,b);if(!shut.length||d<2)return o;
  const x=MAP.cx[a],y=MAP.cy[a],dx=wrapDx(MAP.cx[b]-x),dy=MAP.cy[b]-y;
  for(let i=1;i<d;i++){const c=cellAt(x+dx*i/d,y+dy*i/d),h=c>=0?T.owner[c]:-1;if(h>=0&&shut.includes(h)){o.n++;if(!o.by.includes(h))o.by.push(h);}}
  return o;
}
/* the detour of a flight of nation hi between two hexes, now */
const airRound=(T,hi,a,b)=>airCross(T,a,b,airShutters(T,T.list[hi].id));

/* ── the destination of the week ── */
const airWeekNo=now=>Math.floor((now/DAY+3)/7),airWeekAt=w=>(w*7-3)*DAY;
/* the Airport that is the destination of week w, as airPorts has it, or null */
function airDest(T,w,now=Date.now()){
  const P=airPorts(T,now);if(w===undefined)w=airWeekNo(now);if(!P.dest)P.dest=new Map();if(P.dest.has(w))return P.dest.get(w);
  const by=[new Map(),new Map()],old=airWeekAt(w)-7*DAY;
  for(const p of P.at.values()){const x=T.list[p.hi];if(!p.npc&&!(p.d<=old))continue;const M=by[x.npc?0:1],L=M.get(x.id);if(L)L.push(p);else M.set(x.id,[p]);}
  const M=by[w&1].size?by[w&1]:by[1-(w&1)],draw=(L,key)=>L.reduce((a,v)=>{const h=hash(`air:${REG.id}:${w}:${key(v)}`);return !a||h<a.h||h===a.h&&String(key(v))<String(key(a.v))?{h,v}:a;},null);
  const who=draw([...M.keys()],v=>v),p=who?draw(M.get(who.v),v=>v.c).v:null;P.dest.set(w,p);return p;
}
/* does this passenger route fly there: q as airList has it, or {A, B, j} of one not opened yet */
const airToDest=(T,q,now)=>{const p=q.B?airDest(T,undefined,now):null;return !!p&&p.c===q.B.c;};

/* ── landing fees ── */
/* the share (0 to 1) nation j asks of a passenger route of nation hi: nothing of a partner in open skies */
function airToll(T,hi,j){const x=T.list[j],y=T.list[hi],v=x&&!x.npc&&x.n&&x.n.airtl;return v&&v.p>0&&y&&!airSkies(x.id,y.id)?v.p/100:0;}
/* the share of the passengers that still comes at fee f: a small fee scares few away, a high one many */
const airCrowd=f=>1-AIR_RULES.toll.crowd*f*f;
/* a passenger route's goods a day: {fly for the nation that flies it, host for the one it flies to, toll the part of host that
   is the fee, all what its passengers spend}. hi flies it, q is as airToDest takes it, f another fee than today's */
function airPaxOf(T,q,hi,now=Date.now(),f=airToll(T,hi,q.j)){
  const R=AIR_RULES,tour=i=>{const o=T.list[i],t=o&&o.n&&o.n.s&&typeof o.n.s.tour==='number'?clamp(o.n.s.tour,0,100):40;return R.pax[0]+t/R.pax[1];};
  const k=airCrowd(f)*(airToDest(T,q,now)?R.week.x:1)*(1-airLate(q.r,now)),all=tour(q.j)*airTerm(q.A)*k;
  return {fly:all*(1-f),host:tour(hi)*R.host*airTerm(q.B)*k+all*f,toll:all*f,all};
}
