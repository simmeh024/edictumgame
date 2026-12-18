/* ───────── The Pax switches on the page (#931; docs/forbidden-reach.md › The Pax switches) ─────────
   Pax Aeterna ships dark like every part of the update, and each of its own features has a switch besides its part's:
   pax.neutral, pax.appeals, pax.centres, pax.eras and pax.prize (PAX_SW, paxOn and paxHere in the ca-core block,
   0190-regions-after-load.js). A Pax feature runs in the Forbidden Reach always, and in a real region only once its part
   and its switch are both on. The switches come with the regions' status, like the part switches: no read of their own.
   For a builder of a Pax feature, besides paxHere(switch, part) and the markers data-ca="<part>" data-pax="<switch>":
     - an edict: give its ISSUES entry pax:'<switch>', ca:'<part>'. regionIssueOk and safeReq (below) keep it out of
       every pool and chain where its feature is off. Computer nations never choose one (npcPoolMake, whose laws are
       replayed from their first day);
     - an honour: achDef(…, paxAch('<switch>', '<part>', need?)). It is off (achOn) where its feature is off, so it is
       neither listed nor earned;
     - a page: paxView('<switch>', '<part>', '<view>'). Where its feature is off, the page draws the nation's page
       instead, also for an old link to it;
     - a map layer: MAP_LAYERS.push(paxLayer('<switch>', '<part>', {stage, kinds, draw})), and the same for MFX_LAYERS.
       It draws nothing where its feature is off;
     - any other map hook (MAP_TERR_COL, MAP_CONTROLS, MAP_LEGEND, MAP_PANEL_TOP, MAP_PANEL, MAP_CLICK, MAP_TIP,
       BATTLE_MODS, EXP_MODS): MAP_TIP.push(paxHook('<switch>', '<part>', ctx => …)). It answers null where its feature
       is off, which every hook list takes as nothing.
   A file of a Pax feature adds every map hook through paxLayer or paxHook, written in the push itself:
   test/pax-gate.test.mjs fails one that does not.
   The browser suite ca-dark walks a real region with the Pax parts on and every Pax switch off, and checks all of it. */
/* the pages, map layers and other map hooks of Pax features, as registered; each layer and hook counts the times it ran */
const PAX_VIEWS=Object.create(null),PAX_LAYERS=[],PAX_HOOKS=[];
function paxView(sw,part,v){PAX_VIEWS[v]={sw,part};return v;}
function paxLayer(sw,part,layer){
  const L=Object.assign({},layer,{pax:sw,ca:part,n:0});
  L.draw=function(){if(!paxHere(sw,part))return;L.n++;return layer.draw.apply(this,arguments);};
  if(typeof layer.busy==='function')L.busy=function(){return paxHere(sw,part)&&layer.busy.apply(this,arguments);};
  if(typeof layer.build==='function')L.build=function(){if(paxHere(sw,part))return layer.build.apply(this,arguments);};
  PAX_LAYERS.push(L);return L;
}
function paxHook(sw,part,fn){
  const h=function(){if(!paxHere(sw,part))return null;h.n++;return fn.apply(this,arguments);};
  h.pax=sw;h.ca=part;h.n=0;PAX_HOOKS.push(h);return h;
}
function paxAch(sw,part,need){return {pax:sw,ca:part,need:()=>paxHere(sw,part)&&(typeof need!=='function'||!!need())};}
/* an edict of a Pax feature joins a pool only where its feature is on: the pools ask regionIssueOk (the page's region),
   and every edict a nation may be given, follow-ups included, safeReq (the nation's own). Computer nations' pool leaves
   Pax edicts out altogether (npcPoolMake) */
regionIssueOk=(f=>function(i){if(i&&i.pax&&!paxHere(i.pax,i.ca))return false;return f.apply(this,arguments);})(regionIssueOk);
safeReq=(f=>function(is,n){if(is&&is.pax&&!paxOn(n&&typeof n.reg==='string'?n.reg:REG&&REG.id,is.pax,is.ca))return false;return f.apply(this,arguments);})(safeReq);
/* a page of a Pax feature that is off here draws the nation's page */
shell=(f=>function(){const w=PAX_VIEWS[S.view];if(w&&!paxHere(w.sw,w.part))S.view='nation';return f.apply(this,arguments);})(shell);

/* Admin portal › Forbidden Reach, below the part switches: the Pax switches, read only. Only the go-live turns one on
   (Pax's go-live issues register them: #950, #959, #1003, #1014) */
function paxAdmSection(){
  const P=caLive(),X=paxLive(),keys=Object.keys(PAX_SW),on=keys.filter(k=>X[k]);
  const where=k=>{
    if(!X[k])return 'The Forbidden Reach only';
    const parts=PAX_SW[k].parts,live=parts.filter(p=>P[p]),dark=parts.filter(p=>!P[p]);
    if(!live.length)return `The Forbidden Reach (${parts.length===1?'its part is':'its parts are'} not live yet)`;
    if(!dark.length)return 'The Forbidden Reach and every real region';
    return `Every real region for ${live.join(', ')}; the Forbidden Reach alone for ${dark.join(', ')}`;
  };
  const parts=k=>PAX_SW[k].parts.map(p=>`<abbr title="${esc(CA_PARTS[p]+(P[p]?': live':': not live yet'))}">${p}</abbr>${P[p]?' <span class="pax-adm-live">live</span>':''}`).join(', ');
  return `<section class="section pax-adm" aria-labelledby="pax-adm-h"><h2 class="h2" id="pax-adm-h">The Pax switches</h2>
    <p class="hint" id="pax-adm-sum">Each of Pax Aeterna’s own features has a switch besides its part’s. It runs in the Forbidden Reach always, and in a real region only once its part and its switch are both on. ${on.length?`On in the real regions: ${on.length} of ${keys.length}.`:'All of them are off in the real regions.'} The go-live turns them on.</p>
    <div class="tbl-wrap"><table class="tbl pax-adm-t"><thead><tr><th>Feature</th><th>Switch</th><th>Parts</th><th>Real regions</th><th>Where it runs now</th></tr></thead><tbody>${keys.map(k=>`<tr data-pax-sw="${k}"><td>${esc(PAX_SW[k].n)}</td><td><code>pax.${k}</code></td><td>${parts(k)}</td><td>${X[k]?'<b>On</b>':'Off'}</td><td>${esc(where(k))}</td></tr>`).join('')}</tbody></table></div></section>`;
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.pax={PAX_SW,PAX_VIEWS,PAX_LAYERS,PAX_HOOKS,MAP_LAYERS,HOOKS:{MAP_LAYERS,MAP_TERR_COL,MFX_LAYERS,MAP_CONTROLS,MAP_LEGEND,MAP_PANEL_TOP,MAP_PANEL,MAP_CLICK,MAP_TIP,BATTLE_MODS,EXP_MODS},ISSUES,ISSUES_RANDOM,ACH,paxView,paxLayer,paxHook,paxAch,npcPoolMake:()=>npcPoolMake(),npcPool:()=>npcPoolGet(),paxAdmSection,paxHere,paxOn,paxLive,paxSees,regionIssueOk:i=>regionIssueOk(i),safeReq:(i,n)=>safeReq(i,n),achOn:a=>achOn(a),redrawMaps:()=>redrawMaps()};}catch(e){}
