/* ───────── Doctrina Imperii behind the gate (#960; docs/doctrina-gate.md) ─────────
   Doctrina Imperii ships dark like every part of the update (the ship-dark gate, 0190-regions-after-load.js): in a real
   region, before its switch, nothing of it is written or shown. Its two parts each have a lever beside the part switch
   (CA_GROUPS, Admin portal › Forbidden Reach › Feature switches):
     - di1, the identity layer (lever gov): names, the settled government, its edicts, the Ministry of Custard and the
       institutions' history. It goes live with the update;
     - di2, doctrines and modifiers (lever doc). It goes live with its own switch.
   For a builder of Doctrina, every piece goes through one of these, and the gate tests (test/doctrina-gate.test.mjs and
   the browser suite ca-dark) find any that does not:
     - before anything shows or runs: docHere(part), or docOn(reg, part) for another region's nation (its part and its
       lever);
     - a line on a page (the Government page, the Museum, anywhere): docLine(part, html), which is '' while the part is dark
       and marks the line's first element data-ca="<part>";
     - an institution's name: docName(part, name, today), which is today's name while the part is dark, and '' for an
       institution there is none of today (the Ministry of Custard is not listed);
     - edicts: docMark(part, list), which marks each with its part and lever, so regionIssueOk keeps them out of every
       pool while the part is dark. The builder then adds them after every other edict, as each new set of edicts is
       added (a nation's seen list keeps edict numbers), and moves the tests that pin the last ISSUES.push along;
     - a field of the record: CA_FIELDS (gv, ih, inm; dc, dct), kept at load as it was saved (below) and saved by the server
       only where its part is on (functions/ca-gate.js, caHold);
     - reading a record: docGv(n) and docDc(n). A record without gv counts as settled in its current category since the
       switch, and one without dc holds no doctrine, so no save needs a migration (gov-rules, below). */
/* each part's lever */
const DOC_LV=Object.freeze({di1:'gov',di2:'doc'});
/* the gate's page marker (data-ca), which docLine puts on a line of the part it names */
const DOC_MARK='data-ca';
/* whether a part of Doctrina is on in a region: its part's switch (always in the Forbidden Reach) and its lever. Only di1
   and di2 have a lever; dil (deeper pools, 2027) has none yet, so every helper here answers "off" for it, in the Forbidden
   Reach too: dil gets its lever, here and in CA_GROUPS, before anything of it is built */
function docOn(reg,part){return caHas(DOC_LV,part)&&caOn(reg,part)&&caLvOpen(reg,DOC_LV[part]);}
/* for the nation on this page (an observed region's, in observing and the player view) */
function docHere(part){return docOn(REG&&REG.id,part);}
/* a line of a page: nothing while the part is dark; else the line, its first element marked data-ca="<part>" (a line of
   text alone is wrapped in a span) */
function docLine(part,html,reg=REG&&REG.id){
  if(!docOn(reg,part)||html==null||html==='')return '';
  const s=String(html),mark=DOC_MARK+'="'+part+'"';
  return /^\s*<[a-zA-Z]/.test(s)?s.replace(/^(\s*<[a-zA-Z][\w-]*)/,'$1 '+mark):'<span '+mark+'>'+s+'</span>';
}
/* an institution's name: Doctrina's where its part is on, today's elsewhere ('' when there is none today) */
function docName(part,name,today,reg=REG&&REG.id){return docOn(reg,part)?String(name==null?'':name):String(today==null?'':today);}
/* Doctrina's edicts, each marked with its part (ca) and lever (lv), in "Government and politics" unless it says
   otherwise. For any other part (dil, a part of Citadel Ares, a misspelling) or a list that is not one it marks nothing and
   answers [], so an edict marked with no lever never ships: test/doctrina-gate.test.mjs holds every call of docMark to di1/di2 */
function docMark(part,list){
  if(!caHas(DOC_LV,part)||!Array.isArray(list))return [];
  for(const is of list){is.ca=part;is.lv=DOC_LV[part];if(!is.c)is.c='gov';}
  return list;
}
/* Doctrina's fields at load: kept as they were saved, never made up. A page where Doctrina is dark keeps what the record
   has (saved while its part was on, before a turn-back) and adds nothing; an old record has none and gains none. Each
   kept within its size (five times the design's: gv and dc about 40 characters, dct under 100, ih under 4,000, inm under
   1,000). The history (ih) over its size keeps its latest entries that fit; any other field over its size, which no page
   writes, is not read, and is saved without it once its part is on */
const DOC_KEEP=Object.freeze({gv:[0,200],dc:[0,200],dct:[0,400],ih:[1,8000],inm:[0,2000]});
NORM_HOOKS.push((n,d)=>{
  for(const k of Object.keys(DOC_KEEP)){
    const v=d[k],[list,max]=DOC_KEEP[k];
    if(!v||typeof v!=='object'||Array.isArray(v)!==!!list)continue;
    let j='';try{j=JSON.stringify(v);}catch(e){continue;}
    if(j.length<=max){n[k]=JSON.parse(j);continue;}
    if(!list)continue;
    let a=JSON.parse(j);while(a.length&&JSON.stringify(a).length>max)a=a.slice(Math.max(1,a.length>>3));
    if(a.length)n[k]=a;
  }
});
/* gov-rules: the server's functions/gov-rules.js, answering alike (test/doctrina-gate.test.mjs) */
const GV_CATS=27,GV_NONE=-1;
const gvPlain=v=>!!v&&typeof v==='object'&&!Array.isArray(v),gvIsCat=v=>Number.isInteger(v)&&v>=0&&v<GV_CATS,
  gvIsTime=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0,gvIsKey=v=>typeof v==='string'&&/^[a-z][a-zA-Z0-9]{1,23}$/.test(v);
function gvOk(g){return gvPlain(g)&&gvIsCat(g.c)&&gvIsCat(g.o)&&gvIsTime(g.t)&&(g.p===GV_NONE||gvIsCat(g.p))&&gvIsTime(g.pt);}
function gvOf(n,cat,at=0){
  const g=gvPlain(n)?n.gv:null;
  if(gvOk(g))return {c:g.c,o:g.o,t:g.t,p:g.p,pt:g.pt};
  return gvIsCat(cat)?{c:cat,o:cat,t:gvIsTime(at)?at:0,p:GV_NONE,pt:0}:null;
}
function dcOk(d){return gvPlain(d)&&gvIsKey(d.k)&&(d.f===''||gvIsKey(d.f))&&gvIsTime(d.t)&&gvIsTime(d.pt);}
function dcOf(n){const d=gvPlain(n)?n.dc:null;return dcOk(d)?{k:d.k,f:d.f,t:d.t,pt:d.pt}:null;}
/* gov-rules end */
/* a nation's settled government: its own, or the category the Bureau gives it now, settled since di1 went live */
function docGv(n){return n&&n.s?gvOf(n,CATS.indexOf(classify(n.s)),caSinceLive().di1):null;}
/* a nation's doctrine, or null */
function docDc(n){return dcOf(n);}
/* for the browser suite ca-dark: the edicts of the update and whether each may come up here, the lists the self-test adds
   its edict to, the draw, and Settings' count */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.doc={DOC_LV,DOC_KEEP,GV_CATS,GV_NONE,docOn,docHere,docLine,docName,docMark,docGv,docDc,gvOf,dcOf,pickIssue,
  lists:{ISSUES,ISSUES_RANDOM,ISSUE_BY_ID},
  edicts:()=>ISSUES.filter(i=>i.ca).map(i=>({id:i.id,ca:i.ca,lv:i.lv||'',may:regionIssueOk(i)})),topicCount:c=>ISSUES.filter(i=>i.c===c&&(!i.ca||caIssueOn(i))).length};}catch(e){}
