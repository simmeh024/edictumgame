/* ───────── the Forbidden Reach's computer nations, the second wave: their roads and bridges (PR 10, 11 Dec 2026) ─────────
   A Reach nation whose record asks for them (roads: true; bridges: how many) has a network of its own, of the kind a
   player builds (n.infra, as mpRouteShape reads it): roads joining its cities over its own land, and bridges where its
   land faces itself across a strait or a bay, each with a road on to the nearest city. It is laid out on the land the
   computer nations hold with no players around (npcCities, npcCityLand), so it is the same on every page, and only once a
   page needs it. It was finished long ago (FR_NET_T0); a hex a player takes from it cuts it as it would a player's own
   (mpRouteStatus, mpLiveCells). Only the Reach's records ask for one, so no real region has any of it. */
const FR_NET_T0=Date.UTC(2026,9,1);
let FR_NET=null;
function frNpcRoutes(id){
  if(!FR_NET){FR_NET={};try{frNetBuild(FR_NET);}catch(e){console.warn('frNpcRoutes',e);}}
  return FR_NET[id]||[];
}
function frNetBuild(out){
  for(const d of REG.npcs){
    if(!d.roads&&!(d.bridges>0))continue;
    const cities=npcCities(d.id),L=npcCityLand;if(!cities.length||!L||L.at[d.id]===undefined)continue;
    const ei=L.at[d.id],mine=c=>c>=0&&MAP.T[c]>=2&&L.own[c]===ei,list=[],jumps=new Map(),ends=[];
    /* every hex of its land a walk from `from` reaches (over land, and over the bridges already laid), with the hex it
       was reached from */
    const walk=(from,over)=>{const prev=new Map([[from,-1]]),q=[from];for(let h=0;h<q.length;h++){const c=q[h];
      for(let k=0;k<6;k++){const nb=MAP.nbr[c*6+k];if(nb>=0&&!prev.has(nb)&&mine(nb)){prev.set(nb,c);q.push(nb);}}
      if(over)for(const j of jumps.get(c)||[])if(!prev.has(j)){prev.set(j,c);q.push(j);}}return prev;};
    const pathTo=(prev,to)=>{const p=[];for(let c=to;c!==-1;c=prev.get(c))p.push(c);return p.reverse();};
    const add=(k,path)=>{const t=FR_NET_T0+list.length*60000;list.push({id:d.id.slice(4)+'-'+k+list.length,k,a:path[0],b:path[path.length-1],path,t,d:t+(path.length-1)*MP_TYPES[k].mins*60000,reg:REG.id});};
    /* a road over land from the nearest city in `from` to hex `to` (no jumps: a road walks), or null */
    const roadTo=(from,to)=>{let best=null;
      for(const u of from){const prev=walk(u,false);if(prev.has(to)){const p=pathTo(prev,to);if(p.length<=65&&(!best||p.length<best.length))best=p;}}
      return best;};
    /* roads: each city joined to the nearest one already on the network; a city they cannot reach over land starts a
       network of its own */
    if(d.roads){
      const on=[cities[0].c],left=cities.slice(1).map(c=>c.c);
      while(left.length){
        let best=null;for(const v of left){const p=roadTo(on,v);if(p&&(!best||p.length<best.length))best=p;}
        if(best){add('road',best);const v=best[best.length-1];on.push(v);left.splice(left.indexOf(v),1);}
        else on.push(left.shift());
      }
    }
    /* bridges: across one or two water hexes (MP_BRIDGE steps at most), between two hexes of its land that are 5 steps
       or more apart over land, or not joined at all (best), as near its cities as may be; 4 hexes or more from another
       bridge */
    const near=c=>Math.min(...cities.map(ct=>hexDist(ct.c,c)));
    for(let n=0;n<(d.bridges|0);n++){
      let best=null,bs=-Infinity;const far=new Map();
      for(let a=0;a<MAP.N;a++){
        if(!mine(a)||ends.some(e=>hexDist(e,a)<4))continue;
        const tries=[];
        for(let k1=0;k1<6;k1++){const w1=MAP.nbr[a*6+k1];if(w1<0||MAP.T[w1]>=2)continue;
          for(let k2=0;k2<6;k2++){const x=MAP.nbr[w1*6+k2];if(x<0||x===a)continue;
            if(MAP.T[x]>=2){tries.push([a,w1,x]);continue;}
            if(MP_BRIDGE<3)continue;
            for(let k3=0;k3<6;k3++){const b=MAP.nbr[x*6+k3];if(b>=0&&b!==a&&MAP.T[b]>=2)tries.push([a,w1,x,b]);}}}
        for(const p of tries){
          const b=p[p.length-1];if(b<=a||!mine(b)||mpAdjacent(a,b)||ends.some(e=>hexDist(e,b)<4))continue;
          if(!far.has(a))far.set(a,walk(a,true));const prev=far.get(a),dist=prev.has(b)?pathTo(prev,b).length-1:100;
          if(dist<5)continue;
          const sc=Math.min(dist,40)*10-near(a)-near(b)-p.length*2;
          if(sc>bs){bs=sc;best=p;}
        }
      }
      if(!best)break;
      add('bridge',best);const a=best[0],b=best[best.length-1];
      jumps.set(a,(jumps.get(a)||[]).concat(b));jumps.set(b,(jumps.get(b)||[]).concat(a));ends.push(a,b);
      if(d.roads)for(const e of [a,b]){if(cities.some(ct=>ct.c===e))continue;const p=roadTo(cities.map(ct=>ct.c),e);if(p&&p.length>1)add('road',p);}
    }
    out[d.id]=list;
  }
}
/* the Reach's computer nations with a network carry it as a player's record does (n.infra), so the map draws it
   (MAP_LAYERS, 'over') and the cities count it (mpNetworkBonuses). Not enumerable: it is worked out, never saved */
if(REG.id===REGION_FR.id)for(const n of NPC_NATIONS){const d=REG.npcs.find(x=>x.id===n.id);
  if(d&&(d.roads||d.bridges>0))Object.defineProperty(n,'infra',{get:()=>frNpcRoutes(n.id),enumerable:false,configurable:true});}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.frNet={frNpcRoutes,npcCities,npcLandOf,mpRouteShape,mpRouteStatus,cityState};}catch(e){}
