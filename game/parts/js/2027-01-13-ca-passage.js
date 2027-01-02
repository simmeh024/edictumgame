/* ───────── Citadel Ares: friendly armies passing through (#925; docs/ca-marches.md › Passage) ─────────
   The land of a nation is open to the armies of every nation it shares an alliance with. They go through by its roads, and never
   fight, take a hex or stop there. The nation whose land it is hears of it quietly, and only once they are on it: one line in the
   notices, which counts for no number and is pushed to nobody, and one under the World map while they are there. They say whose
   troops they are and until when; not how many, nor where they are going. The server keeps what they are drawn from
   (caForces/<uid>/pas, functions/ca-pass.js). Where a march may go, and the question whether to go to war for the rest, are the
   planner's (game/lazy/casend.js).
   Dark: only where Citadel Ares 1 is on (caHere('ca1')); anywhere else nothing is read and nothing is drawn. */
const CPA={all:new Map(),off:null,key:'',err:'',reads:0,t:0};
/* how long the notices keep the line once they have gone */
const CPA_KEEP=3*864e5;
const cpaHere=()=>caHere('ca1')&&!OBS&&!PV&&!!S.nation;
const cpaName=p=>casName(p.f,p.gr?'A nation':'A friendly nation');
/* gr: it is no friend, and this nation let it over its land (#927, 2027-01-15-ca-ask.js) */
const cpaAs=p=>p.gr?'as you let them':'as your friends';
/* those on its land now, the first to leave first */
const cpaNow=now=>[...CPA.all.values()].filter(p=>p.a<=now&&p.x>now).sort((a,b)=>a.x-b.x||(a.f<b.f?-1:1));
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n!==S.nation||!cpaHere())return [];const t=now||Date.now();
  return [...CPA.all.values()].filter(p=>p.a<=t&&p.x>t-CPA_KEEP).map(p=>({t:p.a,k:'war',kl:'War office',read:true,go:'map',
    txt:p.x>t?`Troops of ${cpaName(p)} are passing through your land, ${cpaAs(p)}, until ${peaceWhen(p.x,t)}.`:`Troops of ${cpaName(p)} passed through your land, ${cpaAs(p)}.`}));
});
/* under the map: while nothing is chosen, or a hex of its own is */
MAP_PANEL.push(ctx=>{
  if(S.mpMode||!cpaHere()||!CPA.all.size||(ctx&&ctx.sel!=null))return '';const now=Date.now(),l=cpaNow(now);if(!l.length)return '';
  return `<p class="hint" data-ca="ca1">${esc(list(l.slice(0,3).map(p=>`Troops of ${cpaName(p)} are passing through your land until ${peaceWhen(p.x,now)}`)))}${l.length>3?', and others with them':''}. ${l.some(p=>p.gr)?'They':'Friends'} never fight, take a hex or stop on it.</p>`;
});
/* drawn again when the next of them leaves */
function cpaTick(){clearTimeout(CPA.t);const now=Date.now(),l=cpaNow(now);if(!l.length)return;
  CPA.t=setTimeout(()=>{try{if(S.view==='map')updateMapPanel();cpaTick();}catch(e){}},Math.min(Math.max(1000,l[0].x-now+500),36e5));}
function cpaStop(){if(CPA.off)try{CPA.off();}catch(e){}clearTimeout(CPA.t);Object.assign(CPA,{all:new Map(),off:null,key:'',err:''});}
function cpaFollow(){
  const on=!!(S.db&&S.uid&&REG&&cpaHere()),key=on?S.uid+'|'+REG.id:'';if(key===CPA.key)return;
  cpaStop();if(!on)return;CPA.key=key;
  CPA.off=S.db.collection('caForces/'+S.uid+'/pas').as('ca.passing').onSnapshot(qs=>{CPA.reads++;if(CPA.key!==key)return;
    CPA.all=new Map(qs.docs.map(d=>[d.id,d.data()]).filter(([,p])=>p.reg===REG.id&&typeof p.f==='string'&&typeof p.a==='number'&&typeof p.x==='number'));CPA.err='';
    cpaTick();if(S.view==='map')updateMapPanel();refreshBell(Date.now());},()=>{CPA.err='The passing troops could not be read just now.';});
}
shell=(f=>function(){try{cpaFollow();}catch(e){}return f.apply(this,arguments);})(shell);
/* for the tests (test/ca-passage-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caPassage={CPA,here:cpaHere,now:()=>cpaNow(Date.now()),bell:()=>notifItems(Date.now()).ev.filter(x=>/passing through your land|passed through your land/.test(x.txt||'')),friend:id=>alSame(myId(),id)};}catch(e){}
