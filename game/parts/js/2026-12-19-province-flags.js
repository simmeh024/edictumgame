/* ───────── A division's flag in the Flag Studio (19 December 2026) ─────────
   Provinces, states or counties had a designer of their own on the divisions page; now their flags are designed in the
   Flag Studio, as the nation's flag and an alliance's banner are. The Studio edits the division's flag as its draft
   (fsPv, 0160: the division, its name, its flag as saved, the nation's draft put aside until the Studio closes or goes
   back to the nation's flag), with the nation's own patterns and emblems (a banner has the alliance's level instead) and
   the banner's tabs: no uploads, versions, variants or meaning, which are the national flag's. Save writes it into the
   division (prvEdit, normalised by prvFlagNorm). The Studio's bar picks whose flag it designs: the nation's, or any of
   its divisions'. A division's arms stay on the divisions page. */

/* the flag a division's design starts from: its own, or when it flies arms (or nothing yet) its default flag */
function prvFsStart(n,q){
  let f=prvFlagOf(n,q);
  if(f.k!=='f'){const d=prvDefFlag(n,q);f=d.k==='f'?d:Object.assign({},(n.flag||DEF_FLAG),{k:'f'});}
  const g=clone(f);delete g.k;return fgCanon(g);
}
function prvFsOk(){return !!(S.nation&&!S.nation.npc&&prvOnRec(S.nation)&&!(typeof PV!=='undefined'&&PV)&&!(typeof OBS!=='undefined'&&OBS));}
/* open the Studio on a division's flag (or move the open Studio to it) */
function prvFsOpen(id){
  if(!prvFsOk()||fsAl)return;const n=S.nation,q=n.prov.l.find(x=>x.id===id);if(!q)return;
  const stash=fsPv?fsPv.stash:{f:S.czFlag,b:S.czFlagBase};
  fsPv={id,name:q.nm,base:'',arms:prvFlagOf(n,q).k!=='f'||!q.f,stash};
  S.czFlag=prvFsStart(n,q);fsPv.base=JSON.stringify(S.czFlag);S.czFlagBase=fsPv.base;
  const fresh={hist:[],fut:[],tab:FS_AL_TABS.includes(FS.tab)?FS.tab:'style',guide:-1,sel:'emb',lock:{},multi:new Set(),cmp:-1};
  if(!FS.on){Object.assign(FS,fresh);fsOpen();}else{Object.assign(FS,fresh);fsPaint();}
}
/* back to the nation's own flag, the draft put aside coming back */
function prvFsNation(){
  if(!fsPv)return;S.czFlag=fsPv.stash.f;S.czFlagBase=fsPv.stash.b;fsPv=null;fsDraft();
  Object.assign(FS,{hist:[],fut:[],sel:'emb',lock:{},multi:new Set(),cmp:-1});fsPaint();
}
/* the bar's choice of whose flag: kept while the open one has changes */
function prvFsWhose(){
  const n=S.nation;if(!n||!prvOnRec(n)||!prvFsOk())return '';
  return `<label class="cst-g cst-sel fs-whose"><span>Flag of</span><select data-fst-sel="whose" id="fs-whose">
    <option value=""${fsPv?'':' selected'}>${esc(n.name)}</option>
    <optgroup label="${esc(prvT2(n))}">${n.prov.l.map(q=>`<option value="${q.id}"${fsPv&&fsPv.id===q.id?' selected':''}>${esc(q.nm)}${q.f&&q.f.k==='a'?' (flies arms)':''}</option>`).join('')}</optgroup></select></label>`;
}
function prvFsWhoseSet(v,sel){
  const cur=fsPv?String(fsPv.id):'';if(v===cur)return;
  if(czFlagDirty()){if(sel)sel.value=cur;toast(`Save or discard the changes to ${fsPv?'the flag of '+fsPv.name:'your flag'} first.`);return;}
  if(!v)prvFsNation();else prvFsOpen(+v);
  const s=document.getElementById('fs-whose');if(s)s.focus({preventScroll:true});
}
function prvFsNote(){
  const n=S.nation,P=fsPv;if(!n||!P)return '';
  return `<p class="hint fs-alnote">The flag of ${esc(P.name)}, one of the ${esc(prvLow(prvT2(n)))} of ${esc(n.name)}: your own patterns and emblems. Uploads, versions and variants stay with the national flag.${P.arms?` Saving it here makes ${esc(P.name)} fly this flag${prvFlagOf(n,n.prov.l.find(q=>q.id===P.id)||{}).k==='a'?' instead of its arms':''}.`:''}</p>`;
}
function prvFsSave(){
  const P=fsPv,n=S.nation;if(!P||!prvFsOk())return;
  const q=n.prov.l.find(x=>x.id===P.id);if(!q){toast(`${P.name} is no longer one of your ${prvLow(prvT2(n))}.`);return;}
  if(!czFlagDirty()&&!P.arms){toast(`The flag of ${q.nm} is already as it is here.`);return;}
  const want=Object.assign({k:'f'},clone(S.czFlag)),fl=prvFlagNorm(want,n);if(!fl){toast('This flag could not be kept.');return;}
  const T=territory();if(T.byId[myId()]===undefined){toast('Settle your nation on the map first.');return;}
  const lost=JSON.stringify(fgCanon(Object.assign({},fl,{k:undefined})))!==JSON.stringify(fgCanon(Object.assign({},want,{k:undefined})));
  if(!prvEdit((m,L)=>{const x=L.l.find(y=>y.id===P.id);if(!x)return 'That division is gone.';x.f=prvFlagNorm(want,m)||fl;return '';},''))return;
  const g=prvFsStart(S.nation,S.nation.prov.l.find(x=>x.id===P.id)||q);
  S.czFlag=g;P.base=JSON.stringify(g);S.czFlagBase=P.base;P.arms=false;FS.hist=[];FS.fut=[];
  toast(`The flag of ${q.nm} is saved.`+(lost?' What your nation does not hold was left out.':''));fsPaint();
}
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-act="prv-fs"]');if(!el)return;e.preventDefault();prvFsOpen(+el.dataset.id);
});
/* the browser tests' window */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.PFS={prvFsOpen,prvFsSave,prvFsNation,prvFsStart,prvHolds,prvFlagUses,state:()=>({pv:fsPv&&{id:fsPv.id,name:fsPv.name,arms:fsPv.arms},on:FS.on,dirty:czFlagDirty(),draft:S.czFlag})};}catch(e){}
