/* ───────── party names: the player's own names, colours, emblems, slogans and leaders for the parties ───────── */
/* A player's suggestion (29 Nov 2026): rename the parties to fit the nation's story, and nothing else changes. Votes,
   seats and coalitions still come from the scores (partyVotes, gvParl): only the labels are the player's.
   n.pty = {k: {nm, sh, sl, ld, c, e, at, was, w}} for the seven parties (PTY_KEYS) and the bloc that holds every seat
   under Suspended Elections (one): nm the name as typed, which may carry {D} {N} {L} {A} {CAP}, filled at each reading;
   sh a short name; sl a slogan; ld the party's leader; c a colour (PTY_COLS); e an emblem; at when the name last
   changed; was the name before, shown for a week; w a party that asked the leader for a name (the rebrand edict), which
   may be renamed at once. A name changes once a day per party (PTY_GAP). Every rename is noted in the event log
   (ptyren: the region's happenings, the nation's history and the Dispatch) and kept in n.ptyH for the Museum; the
   parties ever given a name of the player's own are in n.ptyE, for the platinum achievement. Without a name of the
   player's, a party's name follows the laws (PTY_SMART): a crown, a state church, conscription and so on. */
const PTY_KEYS=['cons','soc','lib','grn','fam','def','ani'],PTY_ALL=PTY_KEYS.concat('one');
const PTY_LEN=32,PTY_SH=6,PTY_SL=60,PTY_LD=40,PTY_GAP=DAY,PTY_WAS=7*DAY,PTY_H=40,PTY_RB_ID='pty-rebrand';
/* the default names, as partyVotes and gvParl give them (test/party-names.test.mjs holds them to it) */
const PTY_DEF={cons:n=>`${n.demonym} Conservative Union`,soc:()=>'Social Democrats',lib:n=>`Free ${n.demonym} Liberals`,grn:()=>'Green Coalition',fam:()=>'Faith and Family',def:()=>'National Defence League',ani:n=>`The ${cap1(n.animal)} Party`,one:n=>`Loyal Friends of the ${n.leader}`};
/* defaults that follow the laws: the first that applies wins */
const PTY_SMART=[
  ['monarchy','cons',n=>`${n.demonym} Royalist Union`],
  ['stateReligion','fam',()=>'Church and Family'],
  ['monarchy','fam',()=>'Faith, Family and Crown'],
  ['conscription','def',()=>'National Service League'],
  ['space','def',()=>'Defence and Space League'],
  ['emissions','grn',()=>'Clean Air Coalition'],
  ['ubi','soc',()=>'Social Democrats for Basic Income'],
  ['censorship','ani',n=>`The Unofficial ${cap1(n.animal)} Party`]
];
const PTY_TAG={cons:'Conservative',soc:'Social democratic',lib:'Liberal',grn:'Green',fam:'Religious',def:'Hawkish',ani:'Eccentric',one:'Loyal to the leader'};
/* what wins each party its votes (partyVotes): [score, weight]; a negative weight counts the score's low end */
const PTY_WHY={cons:[['cons',1],['relig',.3]],soc:[['equal',.8],['econ',-.5]],lib:[['econ',.6],['civil',.4]],grn:[['env',.9]],fam:[['relig',.9]],def:[['mil',.7],['cons',.3]],ani:[['weird',.85]]};
/* colours that read in both themes, [name, light, dark]; the first eight are the parties' own (the CSS --gp-*) */
const PTY_COLS=[['Blue','#2f5d9e','#7fa6e6'],['Red','#c0392b','#f08a7e'],['Gold','#c48a07','#efc25a'],['Green','#2f8a4c','#72cf8f'],['Purple','#7a4b8c','#c79ad8'],['Slate','#56606b','#a9b4c0'],['Rose','#c2577f','#ee9cbc'],['Bronze','#8c6a1f','#e0bf6e'],['Teal','#0f7c7a','#5fd0c8'],['Orange','#c25a12','#f5a564'],['Sky','#2b7fbd','#8fc8ef'],['Brown','#7a4a2a','#c89a78'],['Olive','#5f6e14','#c3d36a'],['Maroon','#8e1b2f','#e07a8c']];
const PTY_COL0={cons:0,soc:1,lib:2,grn:3,fam:4,def:5,ani:6,one:7};
const PTY_EMBS=['star','sun','crescent','diamond','crown','tree','mountain','anchor','cog','heart','bird','lion','fish','sheaf','book','key','tower','ship','leaf','hand','flower','snowflake','compass'];
/* names in one style for all eight (idea 10) */
const PTY_SETS=[
  ['classical','Classical',{cons:'Party of the Old Senate',soc:'Tribunes of the People',lib:'Free Citizens of the Forum',grn:'Friends of the Sacred Groves',fam:'Keepers of the Hearth',def:'League of the Legions',ani:'Cult of the {A}',one:'Senate and People of {N}'}],
  ['royal','Royal court',{cons:'Crown and Country',soc:'The Commons',lib:'Merchants’ Guild',grn:'Royal Forest Society',fam:'Chapel and Hearth',def:'Knights of the Realm',ani:'Most Noble Order of the {A}',one:'The Royal Household'}],
  ['revolution','Revolutionary',{cons:'Committee of Public Order',soc:'Workers’ Front',lib:'Free Thinkers’ Club',grn:'Land and Water Collective',fam:'People’s Faith Circle',def:'Vanguard of the Revolution',ani:'{A} Liberation Front',one:'Central Committee of {N}'}],
  ['spiritual','Spiritual',{cons:'Guardians of Tradition',soc:'Fellowship of Alms',lib:'Seekers of Light',grn:'Stewards of Creation',fam:'Holy Family Union',def:'Defenders of the Faith',ani:'Sacred Order of the {A}',one:'Council of Elders'}],
  ['corporate','Corporate',{cons:'Legacy Holdings',soc:'Shared Dividend Party',lib:'Free Market Partners',grn:'Sustainable Futures Group',fam:'Family Values Ltd',def:'Security Solutions Bloc',ani:'{A} Brand Party',one:'The Board of Directors'}],
  ['frontier','Frontier',{cons:'Old Settlers’ Union',soc:'Homesteaders’ Alliance',lib:'Free Traders of {CAP}',grn:'Rivers and Ranges League',fam:'Kith and Kin',def:'Border Rangers',ani:'Friends of the {A}',one:'Founders’ Council'}],
  ['space','Space age',{cons:'Ground Control Party',soc:'Equal Orbit Party',lib:'Free Launch Liberals',grn:'Blue Planet Party',fam:'Hearth and Hangar',def:'Orbital Defence League',ani:'Cosmic {A} Party',one:'The Flight Directorate'}],
  ['whimsy','Whimsical',{cons:'Party for Things As They Were',soc:'Fair Shares for Everyone',lib:'Leave Us Be Party',grn:'Party of Small Green Things',fam:'Sunday Lunch Party',def:'Big Wall Party',ani:'The Even More {A} Party',one:'The Only Party in Town'}]
];
const PTY_PH=/\{(D|N|L|A|CAP)\}/g;
const ptyThe=nm=>/^the\s/i.test(nm)?nm:'the '+nm,ptyBare=nm=>String(nm||'').replace(/^the\s+/i,'');
function ptyFill(raw,n){
  return String(raw||'').replace(PTY_PH,(m,k)=>String((k==='D'?n.demonym:k==='N'?n.name:k==='L'?n.leader:k==='A'?cap1(String(n.animal||'')):n.capital)||'')).replace(/\s+/g,' ').trim();
}
function ptyRec(n,k){const p=n&&n.pty,r=p&&typeof p==='object'?p[k]:null;return r&&typeof r==='object'?r:null;}
function ptyDefault(n,k){const p=(n&&n.policies)||{};for(const [pk,kk,f] of PTY_SMART)if(kk===k&&p[pk])return f(n);return PTY_DEF[k](n);}
function ptyName(n,k){const r=ptyRec(n,k),nm=r&&r.nm?ptyFill(r.nm,n):'';return nm||ptyDefault(n,k);}
function ptyInitials(nm){
  const w=String(nm||'').replace(/^the\s+/i,'').split(/[\s-]+/).filter(x=>x&&!/^(of|the|and|for|to|in|on|a|an|by)$/i.test(x));
  let s=w.map(x=>{const m=x.match(/[\p{L}\d]/u);return m?m[0].toUpperCase():'';}).join('');
  if(s.length<2&&w[0])s=w[0].replace(/[^\p{L}\d]/gu,'').slice(0,3).toUpperCase();
  return s.slice(0,PTY_SH);
}
function ptyShort(n,k){const r=ptyRec(n,k);return r&&r.sh?r.sh:ptyInitials(ptyName(n,k));}
function ptyLeaderDef(n,k){
  if(k==='one')return n&&n.ruler?`${n.leader} ${n.ruler}`:`the ${(n&&n.leader)||'Leader'}`;
  const g=rng(hash(String((n&&n.seed)||'1')+':pty:'+k)),pk=a=>a[Math.floor(g()*a.length)];return pk(MIN_FIRST)+' '+pk(MIN_LAST);
}
function ptyLeader(n,k){const r=ptyRec(n,k);return r&&r.ld?r.ld:ptyLeaderDef(n,k);}
function ptyCol(n,k){const r=ptyRec(n,k);return r&&Number.isInteger(r.c)&&PTY_COLS[r.c]?r.c:PTY_COL0[k];}
const ptyEmbs=()=>PTY_EMBS.filter(e=>EMBLEMS[e]);
function ptyIcon(n,k,o){
  o=o||{};const e=o.e!==undefined?o.e:((ptyRec(n,k)||{}).e||'');let svg='';
  if(e&&EMBLEMS[e])try{svg=`<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${emblemSVG(e,50,50,40,'currentColor')}</svg>`;}catch(err){svg='';}
  return `<span class="pty-emb gp-${k}${o.cls?' '+o.cls:''}" aria-hidden="true">${svg||`<b>${esc((o.sh!==undefined?o.sh:ptyShort(n,k)).slice(0,4))}</b>`}</span>`;
}
/* the player's own colours, over the parties' defaults wherever the Government page draws them */
function ptyCSSRules(sel,pairs){
  if(!pairs.length)return '';
  const L=pairs.map(([k,c])=>`--gp-${k}:${PTY_COLS[c][1]}`).join(';'),D=pairs.map(([k,c])=>`--gp-${k}:${PTY_COLS[c][2]}`).join(';');
  /* the same selectors as the defaults' (:root, and the two dark ones), so these, coming later, win */
  if(sel===':root')return `:root{${L}}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${D}}}:root[data-theme="dark"]{${D}}`;
  return `${sel}{${L}}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) ${sel}{${D}}}:root[data-theme="dark"] ${sel}{${D}}`;
}
const ptyPairs=n=>PTY_ALL.map(k=>{const r=ptyRec(n,k);return r&&Number.isInteger(r.c)&&PTY_COLS[r.c]?[k,r.c]:null;}).filter(Boolean);
function ptyCSS(n){const pairs=ptyPairs(n);return pairs.length?`<style id="pty-css">${ptyCSSRules(':root',pairs)}</style>`:'';}
/* when a party may next be renamed: 0 when it may now */
function ptyNextAt(n,k,now){const r=ptyRec(n,k);if(!r||!r.at||r.w)return 0;const t=r.at+PTY_GAP;return t>now?t:0;}
function ptyProblem(n,k,raw){
  if(!raw)return '';
  if(raw.length<2||!/\p{L}/u.test(raw))return 'Give the party a name of at least two characters, with a letter in it.';
  if(/[{}]/.test(raw.replace(PTY_PH,'')))return 'Only {D}, {N}, {L}, {A} and {CAP} may go in curly brackets.';
  const full=ptyFill(raw,n).toLowerCase();
  for(const o of PTY_ALL)if(o!==k&&ptyName(n,o).toLowerCase()===full)return `Another party is already called ${ptyName(n,o)}.`;
  return '';
}
function ptyLog(n,k,old,nw,now){
  n.log=Array.isArray(n.log)?n.log:[];const a=nw.slice(0,60),b=old.slice(0,60),l=n.log[0];
  /* a quick run of renames of one party is one entry in the region's happenings, as with cities */
  if(l&&l.k==='ptyren'&&l.fx===k&&now-l.t<6*3600e3){if(l.b===a)n.log.shift();else{l.a=a;l.t=now;}}
  else n.log.unshift({t:now,k:'ptyren',a,b,fx:k});
  n.log=n.log.slice(0,60);
}
function ptyHist(n,k,old,nw,now){
  const H=Array.isArray(n.ptyH)?n.ptyH.map(h=>Object.assign({},h)):[],last=H[H.length-1];
  if(last&&last.k===k&&now-last.t<6*3600e3){if(last.b===nw)H.pop();else{last.a=nw.slice(0,80);last.t=now;}}
  else H.push({k,a:nw.slice(0,80),b:old.slice(0,80),t:now});
  if(H.length)n.ptyH=H.slice(-PTY_H);else delete n.ptyH;
}
function ptyTidy(n){
  if(!n.pty||typeof n.pty!=='object')return;
  for(const k of Object.keys(n.pty)){const r=n.pty[k];if(!r||typeof r!=='object'){delete n.pty[k];continue;}for(const f of Object.keys(r))if(r[f]===''||r[f]==null)delete r[f];if(!Object.keys(r).length)delete n.pty[k];}
  if(!Object.keys(n.pty).length)delete n.pty;
}
/* a new name for party k in the record n (a copy): the name as typed ('' for the default), the log, the history, the
   achievement. Returns whether the name shown changed. */
function ptyRename(n,k,raw,now,force){
  const old=ptyName(n,k),r=Object.assign({},ptyRec(n,k)||{});
  if(raw)r.nm=raw;else delete r.nm;
  const pty=Object.assign({},n.pty&&typeof n.pty==='object'?n.pty:{});pty[k]=r;n.pty=pty;
  const nw=ptyName(n,k);if(nw===old){ptyTidy(n);return false;}
  r.at=now;r.was=old.slice(0,80);delete r.w;
  ptyLog(n,k,old,nw,now);ptyHist(n,k,old,nw,now);
  if(raw&&PTY_KEYS.includes(k))n.ptyE=[...new Set((Array.isArray(n.ptyE)?n.ptyE:[]).concat(k))].filter(x=>PTY_KEYS.includes(x));
  ptyTidy(n);return true;
}
const PTY_UI={edit:null,draft:null,err:'',style:'',reset:false};
function ptyDraftOf(n,k){const r=ptyRec(n,k)||{};return {nm:r.nm||'',sh:r.sh||'',sl:r.sl||'',ld:r.ld||'',c:ptyCol(n,k),e:r.e||''};}
function ptyColTaken(n,k,c){return PTY_ALL.some(o=>o!==k&&ptyCol(n,o)===c);}
function ptySave(k,d){
  const n0=S.nation,now=Date.now();if(!n0||!PTY_ALL.includes(k)||!d)return;
  const nm=c3CleanName(d.nm,PTY_LEN),sh=c3CleanName(d.sh,PTY_SH),sl=c3CleanName(d.sl,PTY_SL),ld=c3CleanName(d.ld,PTY_LD);
  const bad=m=>{PTY_UI.err=m;render();};
  const why=ptyProblem(n0,k,nm);if(why)return bad(why);
  if(ld&&(ld.length<2||!/\p{L}/u.test(ld)))return bad('Give the leader a name of at least two characters, with a letter in it.');
  if(sh&&!/[\p{L}\d]/u.test(sh))return bad('A short name needs a letter or a number.');
  const c=+d.c;if(!Number.isInteger(c)||!PTY_COLS[c])return bad('Choose a colour.');
  if(ptyColTaken(n0,k,c))return bad(`${PTY_COLS[c][0]} is already another party’s colour.`);
  const e=d.e&&ptyEmbs().includes(d.e)?d.e:'';
  const was=ptyName(n0,k),newName=nm?ptyFill(nm,n0):ptyDefault(n0,k),renamed=newName!==was,next=ptyNextAt(n0,k,now);
  if(renamed&&next)return bad(`${cap1(ptyThe(was))} can be renamed again at ${fmtTime(next)}${dayTail(next,now)}. Its colour, emblem, slogan and leader can change now.`);
  const n=clone(n0),r=Object.assign({},ptyRec(n,k)||{});
  r.sh=sh;r.sl=sl;r.ld=ld;r.e=e;if(c===PTY_COL0[k])delete r.c;else r.c=c;
  n.pty=Object.assign({},n.pty&&typeof n.pty==='object'?n.pty:{},{[k]:r});
  const did=ptyRename(n,k,nm,now);ptyTidy(n);
  commit(n);PTY_UI.edit=null;PTY_UI.draft=null;PTY_UI.err='';render();
  toast(did?`New name: ${ptyName(S.nation,k)}, formerly ${ptyThe(was)}. Every player in ${REGION} sees the change in the happenings.`:'Saved.');
}
function ptyStyleUse(id,now){
  const set=PTY_SETS.find(s=>s[0]===id),n0=S.nation;if(!set||!n0)return;
  const n=clone(n0);let done=0,kept=0;
  for(const k of PTY_ALL){const raw=set[2][k];if(!raw)continue;if(ptyNextAt(n,k,now)){kept++;continue;}
    if(ptyProblem(n,k,raw)){kept++;continue;}if(ptyRename(n,k,raw,now))done++;}
  if(!done){PTY_UI.err=kept?'Every party was renamed in the last day, so none can take a new name yet.':'Your parties already have these names.';render();return;}
  /* one entry for the lot, in place of a line per party */
  n.log=n.log.filter(l=>!(l.k==='ptyren'&&l.t===now));n.log.unshift({t:now,k:'ptyset',a:set[1],b:String(done)});n.log=n.log.slice(0,60);
  commit(n);PTY_UI.style='';PTY_UI.err='';render();
  toast(`${done===1?'One party has':done+' parties have'} new names in the ${set[1].toLowerCase()} style.${kept?` ${kept===1?'One was':kept+' were'} renamed in the last day and kept ${kept===1?'its':'their'} name.`:''}`);
}
function ptyResetAll(now){
  const n0=S.nation;if(!n0||!n0.pty)return;const n=clone(n0);let done=0;
  for(const k of PTY_ALL)if(ptyRename(n,k,'',now))done++;
  delete n.pty;
  n.log=n.log.filter(l=>!(l.k==='ptyren'&&l.t===now));if(done){n.log.unshift({t:now,k:'ptydef',a:String(done),b:''});n.log=n.log.slice(0,60);}
  commit(n);PTY_UI.reset=false;PTY_UI.edit=null;render();toast(done?'Every party has its own name, colour and emblem back.':'Every party has its own colour and emblem back.');
}

/* ── the names wherever the game shows a party ── */
partyVotes=(f=>function(n){const r=f.apply(this,arguments);try{for(const q of r)if(PTY_DEF[q.k])q.nm=ptyName(n,q.k);}catch(e){}return r;})(partyVotes);
gvParl=(f=>function(n){const P=f.apply(this,arguments);try{if(P&&P.sys==='none'&&P.parties[0]&&P.parties[0].k==='one')P.parties[0].nm=ptyName(n,'one');}catch(e){}return P;})(gvParl);
/* the legend: a name of the player's own shows what the party stands for, and for a week the name it had before */
gvLegend=function(P,parties){
  const n=S.nation,now=Date.now();
  return `<ul class="gv-leg">${parties.map(q=>{
    const r=n?ptyRec(n,q.k):null,own=!!(r&&r.nm)&&P.sys!=='lot',was=r&&r.was&&r.at&&now-r.at<PTY_WAS&&P.sys!=='lot'?r.was:'';
    return `<li><i class="gv-sw gp-${q.k}" aria-hidden="true"></i><span class="gv-pn">${esc(q.nm)}${P.gov.includes(q.k)&&P.sys!=='none'?' <span class="chip gv-in">In government</span>':''}${own?` <span class="chip pty-tag">${esc(PTY_TAG[q.k])}</span>`:''}${was?`<span class="pty-was">Formerly ${esc(ptyThe(was))}</span>`:''}</span><b>${fmt0(q.seats)}</b><span class="gv-vs">${P.sys==='none'?'every seat':P.sys==='lot'?pctS(q.v)+' lean this way':pctS(q.v)+' of the vote'}</span></li>`;}).join('')}</ul>`;
};
/* the Overview's parliament: seats by short name */
function ptyChips(P){
  const n=S.nation;if(!n||!P||P.sys==='lot')return '';const L=P.parties.filter(q=>q.seats>0);if(L.length<2)return '';
  return `<ul class="pty-chips" aria-label="Seats by party">${L.map(q=>`<li><i class="gv-sw gp-${q.k}" aria-hidden="true"></i><abbr title="${esc(q.nm)}">${esc(ptyShort(n,q.k))}</abbr><span class="sr"> ${esc(q.nm)}</span> ${fmt0(q.seats)}</li>`).join('')}</ul>`;
}
function ptyBadge(n){return PTY_ALL.some(k=>{const r=ptyRec(n,k);return r&&r.w===1;})?'<i class="gv-dot" title="A party is waiting for its new name"></i>':'';}
GV_ID_TAB['pty-h']='parties';GV_ID_TAB['pty-list-h']='parties';

/* ── the Parties tab ── */
function ptyWhyHTML(n,k){
  if(k==='one')return '<p class="hint">It holds every seat while Suspended Elections is in force, and none otherwise. Its name, colour and emblem are the only things about it you choose.</p>';
  const W=PTY_WHY[k],word=w=>w<0?'the lower, the more votes':Math.abs(w)>=.6?'the main reason people vote for it':'helps a little';
  const up=W.filter(([,w])=>w>0).map(([s])=>cenName(s).toLowerCase()),dn=W.filter(([,w])=>w<0).map(([s])=>cenName(s).toLowerCase());
  return `<ul class="pty-why">${W.map(([s,w])=>`<li><span>${esc(cenName(s))}</span><b>${Math.round(n.s[s])}</b><span class="hint">${word(w)}</span></li>`).join('')}${k==='fam'?'<li class="hint">It stands only while Religiousness is above 35.</li>':''}</ul>
    <p class="hint">Edicts that raise ${list(up)}${dn.length?` or lower ${list(dn)}`:''} win it votes. Its name does not.</p>`;
}
function ptyStatus(n,k,P,q,v){
  if(k==='one')return P.sys==='none'?`Holds all ${fmt0(P.seats)} seats`:'Sits only while elections are suspended';
  if(!v)return k==='fam'?'Not standing: it needs Religiousness above 35':'Not standing: nobody votes for it at the moment';
  if(P.sys==='none')return `Kept out of parliament while elections are suspended; ${pctS(v.v)} would vote for it`;
  if(P.sys==='lot')return `${pctS(v.v)} of citizens lean this way; the members drawn by lot sit without parties`;
  const s=q?q.seats:0;return `${pctS(v.v)} of the vote, ${fmt0(s)} ${s===1?'seat':'seats'}`;
}
function ptyFormHTML(n,k,now){
  const d=PTY_UI.draft||ptyDraftOf(n,k),def=ptyDefault(n,k),next=ptyNextAt(n,k,now),nm=ptyName(n,k);
  const cols=PTY_COLS.map((c,i)=>{const taken=ptyColTaken(n,k,i);return `<label class="pty-ck" title="${esc(c[0])}${taken?', another party’s colour':''}"><input class="pty-radio" type="radio" name="pty-c" value="${i}"${+d.c===i?' checked':''}${taken?' disabled':''}><span class="pty-sw" style="--sw-l:${c[1]};--sw-d:${c[2]}"></span><span class="sr">${esc(c[0])}${taken?', taken':''}</span></label>`;}).join('');
  const embs=['',...ptyEmbs()].map(e=>`<label class="pty-ck" title="${esc(e?EMBLEMS[e]:'No emblem: the short name')}"><input class="pty-radio" type="radio" name="pty-e" value="${e}"${d.e===e?' checked':''}><span class="pty-eb">${e?`<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${emblemSVG(e,50,50,40,'currentColor')}</svg>`:'<b>Aa</b>'}</span><span class="sr">${esc(e?EMBLEMS[e]:'No emblem')}</span></label>`).join('');
  return `<form id="pty-form" class="pty-form" data-k="${k}" novalidate>
    <div class="pty-f"><label for="pty-nm">Name</label><input class="input" id="pty-nm" maxlength="${PTY_LEN}" value="${esc(d.nm)}" placeholder="${esc(def)}" autocomplete="off">
      <p class="hint">Leave it empty for the default, ${esc(def)}. You may write {D}, {N}, {L}, {A} or {CAP}: today they read ${esc(n.demonym)}, ${esc(n.name)}, ${esc(n.leader)}, ${esc(cap1(n.animal||''))} and ${esc(n.capital)}, and they follow any later change.${next?` <b>${esc(cap1(ptyThe(nm)))} can be renamed again at ${esc(fmtTime(next))}${esc(dayTail(next,now))}.</b>`:''}</p></div>
    <div class="pty-row">
      <div class="pty-f"><label for="pty-sh">Short name</label><input class="input" id="pty-sh" maxlength="${PTY_SH}" value="${esc(d.sh)}" placeholder="${esc(ptyInitials(d.nm?ptyFill(c3CleanName(d.nm,PTY_LEN),n):def))}" autocomplete="off"></div>
      <div class="pty-f"><label for="pty-ld">Party leader</label><input class="input" id="pty-ld" maxlength="${PTY_LD}" value="${esc(d.ld)}" placeholder="${esc(ptyLeaderDef(n,k))}" autocomplete="off"></div>
    </div>
    <div class="pty-f"><label for="pty-sl">Slogan</label><input class="input" id="pty-sl" maxlength="${PTY_SL}" value="${esc(d.sl)}" placeholder="One line the party puts on its posters" autocomplete="off"></div>
    <fieldset class="pty-pick"><legend>Colour</legend><div class="pty-cols">${cols}</div><p class="hint">Two parties never share a colour, so the chamber stays readable.</p></fieldset>
    <fieldset class="pty-pick"><legend>Emblem</legend><div class="pty-embs">${embs}</div></fieldset>
    <div class="pty-prev" id="pty-prev" aria-live="polite">${ptyPrevHTML(n,k,d)}</div>
    ${PTY_UI.err?`<p class="err" role="alert">${esc(PTY_UI.err)}</p>`:''}
    <div class="pty-btns"><button class="btn" type="submit">Save</button><button class="btn ghost" type="button" data-act="pty-edit-no">Cancel</button></div>
    <p class="hint">A party’s name can change once a day, and every player in ${REGION} sees the change in the happenings. Its short name, slogan, leader, colour and emblem can change at any time.</p>
  </form>`;
}
/* the preview while editing (idea 9): the chamber and the government as they would read with the draft */
function ptyPrevHTML(n,k,d){
  const raw=c3CleanName(d.nm,PTY_LEN),bad=ptyProblem(n,k,raw),r=Object.assign({},ptyRec(n,k)||{},{nm:bad?'':raw,sh:c3CleanName(d.sh,PTY_SH),sl:c3CleanName(d.sl,PTY_SL),ld:c3CleanName(d.ld,PTY_LD),e:d.e||'',c:+d.c});
  const n2=Object.assign({},n,{pty:Object.assign({},n.pty&&typeof n.pty==='object'?n.pty:{},{[k]:r})});
  let P;try{P=gvParl(n2);}catch(e){return '';}
  const nm=ptyName(n2,k),q=P.parties.find(x=>x.k===k),c=PTY_COLS[+d.c]?+d.c:PTY_COL0[k];
  const css=`<style>${ptyCSSRules('#pty-prev',[[k,c]])}</style>`;
  return `${css}<p class="lbl">Preview</p><div class="pty-prev-in">${q&&q.seats>0?gvHemi(P.parties,P.seats,'sm'):''}<div><p class="pty-prev-n">${ptyIcon(n2,k,{e:r.e,sh:ptyShort(n2,k),cls:'pty-emb-s'})}<b>${esc(nm)}</b> <span class="pty-sh">${esc(ptyShort(n2,k))}</span></p>${r.sl?`<p class="pty-sl">“${esc(r.sl)}”</p>`:''}<p class="hint">${gvGovLine(P)}</p></div></div>`;
}
function ptyCard(n,k,P,q,v,now){
  const nm=ptyName(n,k),r=ptyRec(n,k)||{},own=!!r.nm,open=PTY_UI.edit===k;
  const gov=P.sys!=='lot'&&P.sys!=='none'&&P.gov.includes(k)||(P.sys==='none'&&k==='one');
  const was=r.was&&r.at&&now-r.at<PTY_WAS?`<p class="pty-was">Formerly ${esc(ptyThe(r.was))}, until ${esc(fmtDate(r.at))}</p>`:'';
  const wait=r.w===1?`<p class="pty-wait">The party has asked the ${esc(n.leader)} for a new name, and may take one at once.</p>`:'';
  return `<article class="pty-card${open?' open':''}" id="pty-c-${k}" style="--pc:var(--gp-${k})" aria-labelledby="pty-n-${k}">${ptyIcon(n,k)}
    <div class="pty-b"><h3 class="pty-n" id="pty-n-${k}">${esc(nm)} <span class="pty-sh">${esc(ptyShort(n,k))}</span></h3>
      <p class="pty-tags"><span class="chip pty-tag">${esc(PTY_TAG[k])}</span>${gov?'<span class="chip gv-in">In government</span>':''}${own?'':'<span class="chip">Default name</span>'}</p>
      ${r.sl?`<p class="pty-sl">“${esc(r.sl)}”</p>`:''}
      <p class="pty-meta">Led by ${esc(ptyLeader(n,k))} · ${esc(ptyStatus(n,k,P,q,v))}</p>${was}${wait}
      <details class="pty-det"><summary>What wins it votes</summary>${ptyWhyHTML(n,k)}</details>
      ${open?'':`<p class="pty-act"><button type="button" class="btn ghost small-btn" data-act="pty-edit" data-k="${k}">Edit ${esc(ptyBare(nm))}</button></p>`}
    </div>${open?ptyFormHTML(n,k,now):''}</article>`;
}
function ptyStyleHTML(n,now){
  const id=PTY_UI.style,set=PTY_SETS.find(s=>s[0]===id);
  const sel=`<div class="pty-style-row"><label class="lbl" for="pty-style">Name them all in one style</label><span class="pty-style-c"><select class="input" id="pty-style"><option value="">Choose a style</option>${PTY_SETS.map(s=>`<option value="${s[0]}"${s[0]===id?' selected':''}>${esc(s[1])}</option>`).join('')}</select></span></div>`;
  if(!set)return `<div class="pty-style">${sel}</div>`;
  const rows=PTY_ALL.map(k=>{const raw=set[2][k],next=ptyNextAt(n,k,now),why=!next&&ptyProblem(n,k,raw);
    return `<li><i class="gv-sw gp-${k}" aria-hidden="true"></i><span>${esc(ptyName(n,k))}</span><span aria-hidden="true">→</span><b>${esc(ptyFill(raw,n))}</b>${next?'<span class="hint">renamed in the last day: keeps its name</span>':why?`<span class="hint">${esc(why)}</span>`:''}</li>`;}).join('');
  return `<div class="pty-style">${sel}<ul class="pty-style-l">${rows}</ul>${PTY_UI.err&&!PTY_UI.edit?`<p class="err" role="alert">${esc(PTY_UI.err)}</p>`:''}<p class="pty-btns"><button type="button" class="btn" data-act="pty-style-use" data-v="${set[0]}">Use these names</button><button type="button" class="btn ghost" data-act="pty-style-no">Cancel</button></p></div>`;
}
function ptyPane(n,now){
  let P,V;try{P=gvParl(n,now);V=new Map(partyVotes(n).map(q=>[q.k,q]));}catch(e){return `<section class="section"><h2 class="h2" id="pty-h">Parties</h2><p class="hint">The parties cannot be shown just now.</p></section>`;}
  const byK=new Map(P.parties.map(q=>[q.k,q])),keys=P.sys==='none'?['one'].concat(PTY_KEYS):PTY_ALL;
  const any=PTY_ALL.some(k=>ptyRec(n,k));
  const reset=!any?'':PTY_UI.reset?`<div class="pty-reset" role="group" aria-label="Reset every party"><p><b>Give every party back its own name, colour and emblem?</b> Slogans and leaders go too. The day’s limit on names does not apply.</p><p class="pty-btns"><button type="button" class="btn" data-act="pty-reset-yes">Reset every party</button><button type="button" class="btn ghost" data-act="pty-reset-no">Keep them</button></p></div>`:`<p><button type="button" class="linkish small" data-act="pty-reset">Reset every party to its default</button></p>`;
  return `${ptyCSS(n)}<section class="section pty-top" aria-labelledby="pty-h"><h2 class="h2" id="pty-h">Parties</h2>
    <p>Give the parties of ${esc(n.name)} names that fit its story. A name is only a name: votes, seats and coalitions still come from your scores, whatever a party is called.</p>
    ${ptyStyleHTML(n,now)}${reset}</section>
  <section class="section" aria-labelledby="pty-list-h"><h2 class="h2" id="pty-list-h">The parties</h2><div class="pty-list">${keys.map(k=>ptyCard(n,k,P,byK.get(k),V.get(k),now)).join('')}</div></section>`;
}
function ptyReadForm(){
  const f=document.getElementById('pty-form');if(!f)return null;const v=id=>{const e=document.getElementById(id);return e?e.value:'';};
  const c=f.querySelector('input[name="pty-c"]:checked'),e=f.querySelector('input[name="pty-e"]:checked');
  PTY_UI.draft={nm:v('pty-nm'),sh:v('pty-sh'),sl:v('pty-sl'),ld:v('pty-ld'),c:c?+c.value:(PTY_UI.draft?PTY_UI.draft.c:0),e:e?e.value:''};
  return PTY_UI.draft;
}
function ptyPrevNow(){const el=document.getElementById('pty-prev'),k=PTY_UI.edit,n=S.nation,d=PTY_UI.draft;if(!el||!k||!n||!d)return;try{el.innerHTML=ptyPrevHTML(n,k,d);}catch(e){}
  /* the short name the party gets when none is typed follows the name */
  const sh=document.getElementById('pty-sh'),raw=c3CleanName(d.nm,PTY_LEN);if(sh)sh.placeholder=ptyInitials(raw&&!ptyProblem(n,k,raw)?ptyFill(raw,n):ptyDefault(n,k));}
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.closest)return;if(t.closest('#pty-form')){ptyReadForm();ptyPrevNow();}});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;
  if(t.id==='pty-style'){PTY_UI.style=t.value;PTY_UI.err='';render();return;}
  if(t.closest&&t.closest('#pty-form')){ptyReadForm();ptyPrevNow();}});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='pty-form'){e.preventDefault();const d=ptyReadForm();ptySave(e.target.dataset.k,d);}});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(!/^pty-/.test(a))return;
  const n=S.nation;if(!n)return;
  if(a==='pty-edit'){const k=el.dataset.k;if(!PTY_ALL.includes(k))return;PTY_UI.edit=k;PTY_UI.draft=ptyDraftOf(n,k);PTY_UI.err='';render();const i=document.getElementById('pty-nm');if(i)i.focus();return;}
  if(a==='pty-edit-no'){const k=PTY_UI.edit;PTY_UI.edit=null;PTY_UI.draft=null;PTY_UI.err='';render();const b=document.querySelector(`[data-act="pty-edit"][data-k="${k}"]`);if(b)b.focus();return;}
  if(a==='pty-style-use'){ptyStyleUse(el.dataset.v,Date.now());return;}
  if(a==='pty-style-no'){PTY_UI.style='';PTY_UI.err='';render();return;}
  if(a==='pty-reset'){PTY_UI.reset=true;render();return;}
  if(a==='pty-reset-no'){PTY_UI.reset=false;render();return;}
  if(a==='pty-reset-yes'){ptyResetAll(Date.now());return;}
  /* from the toast after the rebrand edict: the party waiting for a name, its form open */
  if(a==='pty-open'){const k=PTY_ALL.includes(el.dataset.k)?el.dataset.k:PTY_ALL.find(x=>{const r=ptyRec(n,x);return r&&r.w===1;});if(k){PTY_UI.edit=k;PTY_UI.draft=ptyDraftOf(n,k);PTY_UI.err='';}GV.tab='parties';
    if(S.view==='government'){render();gvShow('parties');}else go('government');const i=document.getElementById('pty-nm');if(i)i.focus();return;}
});
/* leaving the page drops a half-made edit */
go=(f=>function(v){if(v!=='government'&&S.view==='government'){PTY_UI.edit=null;PTY_UI.draft=null;PTY_UI.err='';PTY_UI.style='';PTY_UI.reset=false;}return f.apply(this,arguments);})(go);

/* ── loading: what a record may hold ── */
NORM_HOOKS.push((n,d)=>{
  const src=d&&d.pty&&typeof d.pty==='object'&&!Array.isArray(d.pty)?d.pty:null,out={};
  if(src)for(const k of PTY_ALL){const r=src[k];if(!r||typeof r!=='object')continue;const o={},t=(v,m)=>typeof v==='string'?c3CleanName(v,m):'';
    const nm=t(r.nm,PTY_LEN);if(nm)o.nm=nm;const sh=t(r.sh,PTY_SH);if(sh)o.sh=sh;const sl=t(r.sl,PTY_SL);if(sl)o.sl=sl;const ld=t(r.ld,PTY_LD);if(ld)o.ld=ld;
    if(Number.isInteger(r.c)&&PTY_COLS[r.c])o.c=r.c;if(typeof r.e==='string'&&PTY_EMBS.includes(r.e))o.e=r.e;
    if(typeof r.at==='number'&&isFinite(r.at)&&r.at>0)o.at=r.at;const was=t(r.was,80);if(was)o.was=was;if(r.w===1)o.w=1;
    if(Object.keys(o).length)out[k]=o;}
  if(Object.keys(out).length)n.pty=out;else delete n.pty;
  const H=Array.isArray(d&&d.ptyH)?d.ptyH.filter(h=>h&&PTY_ALL.includes(h.k)&&typeof h.a==='string'&&typeof h.b==='string'&&typeof h.t==='number'&&isFinite(h.t)).slice(-PTY_H).map(h=>({k:h.k,a:c3CleanName(h.a,80),b:c3CleanName(h.b,80),t:h.t})):[];
  if(H.length)n.ptyH=H;else delete n.ptyH;
  const E=Array.isArray(d&&d.ptyE)?[...new Set(d.ptyE.filter(k=>PTY_KEYS.includes(k)))]:[];
  if(E.length)n.ptyE=E;else delete n.ptyE;
});

/* ── edicts that name the parties (idea 15): {GP} the governing party, {OPP} the largest party outside the government,
   {GPL} the governing party's leader, {OPPL} "opposition leader <name> of the <party>"; the rebrand edict's {RBP} the
   party, {RBN} the name it asks for, {RBL} its leader ── */
const ptyGoMemo=new WeakMap();
function ptyGovOpp(n){
  if(!n||typeof n!=='object')return {gp:null,opp:null};let m=ptyGoMemo.get(n);if(m)return m;m={gp:null,opp:null};
  try{if(!n.npc&&n.s){const P=gvParl(n),v=partyVotes(n);
    if(P.sys==='none'){m.gp='one';m.opp=v[0]?v[0].k:null;}
    else if(P.sys==='lot'){m.gp=v[0]?v[0].k:null;m.opp=v[1]?v[1].k:null;}
    else{m.gp=P.gov[0]||null;const o=P.parties.filter(q=>!P.gov.includes(q.k)).sort((a,b)=>b.seats-a.seats||b.v-a.v)[0];m.opp=o?o.k:null;}}}catch(e){}
  ptyGoMemo.set(n,m);return m;
}
const ptyRbFallback=k=>({cons:'New {D} Right',soc:'{D} Labour Movement',lib:'Open {N}',grn:'{D} Greens',fam:'Hearth and Home',def:'Strong {N}',ani:'Party of the Unexpected {A}'})[k]||'New {D} Movement';
/* the party that asks for a new name, and the name: drawn from the edict's arrival time, so it reads the same each time */
function ptyRbPick(n,at){
  let P=[];try{P=partyVotes(n).map(q=>q.k).filter(k=>PTY_KEYS.includes(k)).sort();}catch(e){}
  if(!P.length)return null;
  const g=rng(hash(String((n&&n.seed)||'1')+':ptyrb:'+(at||0))),k=P[Math.floor(g()*P.length)],taken=new Set(PTY_ALL.map(o=>ptyName(n,o).toLowerCase()));
  const C=PTY_SETS.map(s=>s[2][k]).filter(v=>!taken.has(ptyFill(v,n).toLowerCase()));
  return {k,nm:C.length?C[Math.floor(g()*C.length)]:ptyRbFallback(k)};
}
let PTY_NOW=null;
function ptyRbCtx(n,x){
  const c=x&&x.id===PTY_RB_ID?x:PTY_NOW;if(!c)return null;
  let k=c.pk,nm=c.pn;if(!PTY_KEYS.includes(k)){const r=ptyRbPick(n,c.at);if(!r)return null;k=r.k;nm=r.nm;}
  return {k,nm:nm||ptyRbFallback(k)};
}
function ptyFillText(s,n,x){
  return s.replace(/\{(GPL|GP|OPPL|OPP|RBP|RBN|RBL)\}/g,(m,k)=>{
    if(k[0]!=='R'){const G=ptyGovOpp(n),p=k.startsWith('GP')?G.gp:G.opp;
      if(k==='GP')return p?ptyBare(ptyName(n,p)):'governing party';if(k==='OPP')return p?ptyBare(ptyName(n,p)):'opposition';
      if(k==='GPL')return p?ptyLeader(n,p):'the party leader';return p?`opposition leader ${ptyLeader(n,p)} of ${ptyThe(ptyName(n,p))}`:'the opposition leader';}
    const c=ptyRbCtx(n,x);if(!c)return k==='RBL'?'the party leader':k==='RBN'?'a new name':'party';
    return k==='RBP'?ptyBare(ptyName(n,c.k)):k==='RBL'?ptyLeader(n,c.k):ptyBare(ptyFill(c.nm,n));
  });
}
fill=(f=>function(s,n,x){
  if(typeof s==='string'&&s.indexOf('{')>=0&&/\{(GP|OPP|RB[PNL])/.test(s))try{s=ptyFillText(s,n||S.nation,x);}catch(e){}
  return f.apply(this,[s,...[].slice.call(arguments,1)]);
})(fill);
const PTY_ISSUES=[
{id:'pty-rebrand',c:'gov',t:'A Party by Any Other Name',q:'The {RBP} want a new name. Their leader, {RBL}, says the old one polls badly with anyone under sixty, and has written to ask the {L} to approve “{RBN}”. An old rule gives the head of government the last word on what a party may call itself, and nobody has read it since it was written.',o:[
 {t:'“Let them have it,” says the {L}. “A party should be called whatever its members want to be called.”',e:{pol:1,happy:1,ptyRb:1},fx:'the {RBP} are now the {RBN}, and every party mug in {N} has had to be reprinted'},
 {t:'“A new name, yes, but one that fits {N},” says Interior Minister {INT}. “The {L} will choose it personally.”',e:{pol:1,cons:1,ptyRb:2},fx:'the {RBP} have asked the {L} to choose their new name, and are waiting by the telephone'},
 {t:'“A name is a promise,” says constitutional historian Bartholomew Quayle. “The {RBP} have kept theirs for years. They can keep it a little longer.”',e:{cons:2,pol:-1},fx:'the {RBP} keep their old name, and their old mugs'}]}];
for(const is of PTY_ISSUES){ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;
  is.req=n=>{try{const p=pol(n);return !n.npc&&!p.noElections&&!p.sortition&&!(n.answered||[]).some(a=>a&&a.id===PTY_RB_ID&&Date.now()-(+a.t||0)<30*DAY);}catch(e){return false;}};
  ISSUES_RANDOM.push(is);}
if(typeof ADME_EXTRA==='object')ADME_EXTRA.ptyRb='Party name (1: the one the party asked for, 2: the leader chooses)';
/* the party and the name ride on the edict (normalize keeps pk and pn), so the question and the answer agree */
nextEntry=(f=>function(m){const e=f.apply(this,arguments);try{if(e&&e.id===PTY_RB_ID&&!e.pk){const r=ptyRbPick(m,e.at);if(r){e.pk=r.k;e.pn=r.nm;}}}catch(err){}return e;})(nextEntry);
answer=(f=>function(id){
  if(id!==PTY_RB_ID||!S.nation)return f.apply(this,arguments);
  let ent=null;try{ent=(syncInbox(S.nation,Date.now()).inbox||[]).find(x=>x.id===id)||null;}catch(e){}
  const c=ent?ptyRbCtx(S.nation,ent):null,was=PTY_NOW,w0=c?(ptyRec(S.nation,c.k)||{}).w:0;
  PTY_NOW=c?Object.assign({},ent,{pk:c.k,pn:c.nm}):null;
  try{return f.apply(this,arguments);}finally{PTY_NOW=was;
    const r=c?ptyRec(S.nation,c.k):null;
    if(r&&r.w===1&&w0!==1){PTY_UI.edit=c.k;PTY_UI.draft=ptyDraftOf(S.nation,c.k);PTY_UI.err='';
      toast({m:`Choose the new name for ${ptyThe(ptyName(S.nation,c.k))} in Government › Parties.`,act:{a:'pty-open',l:'Name it'}});}}
})(answer);
applyEffects=(f=>function(n,e){
  if(!(e&&typeof e==='object'&&'ptyRb' in e))return f.apply(this,arguments);
  const v=e.ptyRb,rest=Object.assign({},e);delete rest.ptyRb;const r=f.call(this,n,rest);
  try{const c=PTY_NOW;if(n&&!n.npc&&c&&PTY_KEYS.includes(c.pk)){const now=Date.now();
    if(v===1){const raw=c3CleanName(c.pn||ptyRbFallback(c.pk),PTY_LEN);if(!ptyProblem(n,c.pk,raw))ptyRename(n,c.pk,raw,now);}
    else if(v===2){const rec=Object.assign({},ptyRec(n,c.pk)||{},{w:1});n.pty=Object.assign({},n.pty&&typeof n.pty==='object'?n.pty:{},{[c.pk]:rec});}}}catch(err){}
  return r;
})(applyEffects);

/* ── the record: the Dispatch, the admin statistics, the Museum and the achievement ── */
if(typeof DSP_LOG==='object'){
  DSP_LOG.ptyren={sec:'politics',w:4,kick:'Parties',go:'government',h:['{B} rename themselves {A1}','A new name in {N}: {A1}'],b:'The party known until this week as {B} will be called {A1} from now on. Members have been asked to hand in their old badges, which will be melted down and made into new badges.'};
  DSP_LOG.ptyset={sec:'politics',w:4,kick:'Parties',go:'government',h:['Every party in {N} has a new name','{N} renames its parties'],b:'All of {N}’s parties took new names on the same day, in what officials in {CAP} call the {A1} style. Political reporters have asked for a week off to learn them.'};
  DSP_LOG.ptydef={sec:'politics',w:3,kick:'Parties',go:'government',h:['{N}’s parties go back to their old names'],b:'The parties of {N} have their old names back. Sign-writers in {CAP} report a busy week, and a feeling of having been here before.'};
}
if(typeof ST_LOG==='object'){ST_LOG.ptyren=['gov','Renamed a party from {b} to {a}'];ST_LOG.ptyset=['gov','Renamed its parties in the {a} style'];ST_LOG.ptydef=['gov','Gave its parties their default names'];}
if(typeof ST_LAST==='object'){ST_LAST.ptyren='Renamed a party';ST_LAST.ptyset='Renamed its parties';ST_LAST.ptydef='Reset its parties’ names';}
/* idea 22: every name each party has had, in the Leaders hall */
function ptyMuHTML(x){
  const n=x&&x.n;if(!n||n.npc)return '';const H=Array.isArray(n.ptyH)?n.ptyH:[];if(!H.length)return '';
  const out=[];
  for(const k of PTY_ALL){const L=H.filter(h=>h.k===k);if(!L.length)continue;
    const rows=[`<li><b>${esc(ptyName(n,k))}</b><span class="mu-when">since ${muDate(L[L.length-1].t)}</span></li>`];
    for(let i=L.length-1;i>=0;i--)rows.push(`<li><span>${esc(L[i].b)}</span><span class="mu-when">until ${muDate(L[i].t)}</span></li>`);
    out.push(`<article class="pty-mu-p" style="--pc:var(--gp-${k})"><p class="lbl">${esc(PTY_TAG[k])}</p><ol class="pty-mu-l">${rows.join('')}</ol></article>`);}
  /* the nation's own colours, for this section only: a visitor's page keeps its own parties' */
  const pairs=ptyPairs(n),css=pairs.length?`<style>${ptyCSSRules('#pty-mu',pairs)}</style>`:'';
  return out.length?`<section class="section" id="pty-mu">${css}<h2 class="h2">The parties and their names</h2><p class="hint">Every name each party has gone by, the newest first.</p><div class="pty-mu">${out.join('')}</div></section>`:'';
}
/* idea 23: a name of your own for all seven */
achDef('gov','gov-parties','p','Name Them All','Give all seven of your parties names of your own.',PTY_KEYS.length,x=>Array.isArray(x.n&&x.n.ptyE)?x.n.ptyE.filter(k=>PTY_KEYS.includes(k)).length:0);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.PTY=()=>({PTY_KEYS,PTY_ALL,PTY_SETS,PTY_COLS,PTY_UI,ptyName,ptyDefault,ptyShort,ptyLeader,ptyCol,ptyFill,ptyProblem,ptyNextAt,ptyRename,ptyRbPick,ptyGovOpp,ptyFillText,ptySave,ptyStyleUse,ptyResetAll});}catch(e){}

/* ───────── the Cities page, redesigned (30 November 2026) ─────────
   The owner found the page long, and a chore with nineteen cities ("make it better and easier to use"): 26 ideas, all
   picked, built from the clickable mockup. Three views under one head (S.cxv):
   · 'all', every city: one "Needs you" line, a slim stockpile, the construction queue folded to one line, the matters
     waiting (with "Let the councils decide all"), the totals, and the cities as cards with their scenes (or the table),
     sorted and filtered. With one city there is nothing to choose between, and the city's own page opens instead.
   · 'city', one city: the list of cities beside it scrolls on its own; the city's scene stays full size above its name
     bar, which stays at the top with a switcher and four tabs (Buildings, People, Defence, More); a strip at a glance;
     the buildings as tiles in their upgrade colours, empty blocks as "+ Build"; a tile opens the building's panel and
     Build… the plans, each in a drawer (a sheet on a phone), the plans with the best three for the city first.
   · 'up', every building of every city that can take its next upgrade or a retool, on one page: the gold ↑ block on
     the right of the search opens it (U), its badge counts the upgrades that can start now.
   The search over every building (cxFindHTML) sits in the head and opens under the field. Only what is open is drawn.
   Keys: F find, U upgrades, [ and ] the city before and after, B build, 1 to 4 the tabs, Esc closes a drawer. The view,
   the city, the tab and the cards' order are kept in this browser (edictum.cx). Matters come slower with many cities
   (cxPace, below). */
const CXV_KEY='edictum.cx',CXV_TABS=[['b','Buildings'],['ppl','People'],['def','Defence'],['more','More']],CXV_EMPTY_MAX=3;
function cxvPrefs(){try{const o=JSON.parse(localStorage.getItem(CXV_KEY)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}}
function cxvSave(){try{localStorage.setItem(CXV_KEY,JSON.stringify({v:S.cxv,sel:S.cxSel,tab:S.cxTab,bv:S.cxBv,cards:S.cxCards,sort:S.cxCsort,f:S.cxCf,q:S.bqOpen?1:0,uf:Object.assign({},cxUpFilt(),{c:'all',b:'all'})}));}catch(e){}}
function cxvInit(){
  if(S.cxvInit)return;S.cxvInit=1;const p=cxvPrefs();
  if(!S.cxv)S.cxv=['all','city','up'].includes(p.v)?p.v:'all';
  if(!S.cxvLanded){if(typeof p.sel==='string'&&!S.cityOpen)S.cxSel=p.sel;if(CXV_TABS.some(t=>t[0]===p.tab))S.cxTab=p.tab;}
  if(!S.cxBv)S.cxBv=p.bv==='list'?'list':'tiles';if(!S.cxCards)S.cxCards=p.cards==='table'?'table':'cards';
  if(!S.cxCsort)S.cxCsort=['need','pop','mood','blocks','ti','til','name'].includes(p.sort)?p.sort:'need';if(!S.cxCf)S.cxCf=['all','need','idle','empty','mayor'].includes(p.f)?p.f:'all';
  if(S.bqOpen==null)S.bqOpen=p.q===1;
}
/* a landing from elsewhere (a link, the search, a notice) on one city's building, plan, roads, walls or form opens
   that city's page; a retool's lines open in its building's panel */
function cxvLand(t){
  S.cxvLanded=1;cxvInit();S.cxfOpen=false;if(typeof t!=='string')return;
  if(/^#(bld-|bk-|tier-|city-|cx-new|cx-roads|cx-matter|cx-mayor|cx-seat)|\.cat-wrap|\.cx-def/.test(t)){S.cxv='city';S.cxRailC=1;S.cxBp=null;}
  if(S.tierPick&&/^#tier-/.test(t)&&S.cxBv!=='list')S.cxBp=S.tierPick;
  if(S.cxTab==='cr'||S.cxTab==='sta')S.cxTab='more';
  if(/^#bq/.test(t))S.bqOpen=true;
  if(t==='#cx-nw'||t==='#cx-inbox'){S.cxv='all';S.cxInboxOpen=true;}
}
const cxvTab=t=>t==='cr'||t==='sta'?'more':CXV_TABS.some(x=>x[0]===t)?t:'b';
/* the city before or after keeps the tab; a drawer closes */
cxStep=(f=>function(d){S.cxBp=null;S.cxRailC=1;const r=f.apply(this,arguments);cxvSave();cxRailCenter();return r;})(cxStep);
/* the open city in view in the list beside it, once it changes (the list keeps its own place otherwise) */
function cxRailCenter(){requestAnimationFrame(()=>{const L=document.querySelector('.cx-v-city .cx-list');if(!L||L.scrollHeight<=L.clientHeight+2){S.cxRailC=0;return;}
  const on=L.querySelector('.cx-item[aria-current="true"]');S.cxRailC=0;if(!on)return;const r=on.getBoundingClientRect(),lr=L.getBoundingClientRect(),hd=L.querySelector('.cx-rh'),top=lr.top+(hd?hd.offsetHeight:0);
  if(r.top<top-1||r.bottom>lr.bottom+1)L.scrollTop+=r.top-lr.top-L.clientHeight/2+r.height/2;});}
function cxvTop(){requestAnimationFrame(()=>{const h=document.querySelector('.vh.cx-vh');if(h&&h.getBoundingClientRect().top<0)window.scrollTo({top:Math.max(0,h.getBoundingClientRect().top+window.scrollY-8),behavior:'instant'});});}
/* ⓘ: the long words wait behind a small button */
function cxTipBtn(k,lab){return `<button type="button" class="cx-i" data-act="cx-tip" data-k="${k}" aria-expanded="${!!(S.cxTips&&S.cxTips[k])}" aria-label="${esc(lab)}" title="${esc(lab)}">i</button>`;}
const cxTipOn=k=>!!(S.cxTips&&S.cxTips[k]);
/* costs and gains as small icons with the figure; the words for a screen reader */
function cxCostIco(cost,st){
  const L=RES.filter(r=>cost&&cost[r]>0);if(!L.length)return '';
  return `<span class="cx-cost"><span class="u-sr">${esc(costText(cost))}</span>${L.map(r=>{const s=st&&st[r]+1e-6<cost[r];return `<span class="cx-ci${s?' short':''}" aria-hidden="true" title="${esc(Math.round(cost[r])+' '+resName(r))}${s?', more than you have':''}">${resIco(r,'s')}${Math.round(cost[r])}</span>`;}).join('')}</span>`;
}
function cxGainSum(ct,T){const o={};for(const k of ct.done||[]){let g=null;try{g=bldGain(ct,k,T);}catch(e){}if(g&&!g.dorm)for(const q of g.res||[])if(q.v>0)o[q.r]=(o[q.r]||0)+q.v;}return o;}
function cxGainIco(o,lead){const L=RES.filter(r=>o&&o[r]>0.05);if(!L.length)return '';
  return `<span class="cx-gain"><span class="u-sr">${esc(lead||'')}${esc(L.map(r=>'+'+fmtAmt(o[r])+' '+resName(r)).join(', '))}</span>${L.map(r=>`<span class="cx-ci" aria-hidden="true">${resIco(r,'s')}+${fmtAmt(o[r])}</span>`).join('')}</span>`;}

/* ── the head: the search and the ↑ block ── */
function cxUpBlock(rows){
  const k=rows.filter(r=>r.kind==='up'&&!r.why&&!r.busy).length,on=S.cxv==='up';
  return `<button type="button" class="cx-upb ugb-gold" data-act="cx-view" data-v="${on?'all':'up'}" aria-pressed="${on}" title="Upgrades in every city (U)" aria-label="Upgrades in every city${k?`: ${k} can start now`:''}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect class="cx-upb-sq" x="2" y="2" width="20" height="20" rx="3"/><path d="M12 17.5V7M7.2 11.6 12 6.8l4.8 4.8" fill="none" stroke="#1b1404" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>${k?`<span class="cx-upb-n" aria-hidden="true">${k>99?'99+':k}</span>`:''}</button>`;
}
function cxHead(sub,tools){
  const more='Buildings raise your output, army, growth and culture. They keep working for whoever holds the city, so guard them well, and take your enemies’ cities to put theirs to work for you.';
  return `<header class="vh cx-vh"><div class="cx-vh-t"><p class="eyebrow">Ministry of Works${sub?' · '+esc(sub):''}</p><h1>Cities</h1></div>${tools?`<div class="cx-tools">${tools}</div>`:''}<p class="cx-lede">Found cities on your land and put up buildings in them. ${cxTipBtn('lede','More about cities')}</p>${cxTipOn('lede')?`<p class="cx-tip">${more}</p>`:''}</header>`;
}

/* ── the overview's lines: needs you, the stockpile, the queue ── */
function cxNeedsLine(T,mine,n,now,canFound,cards){
  let ev=0,idle=0,empty=0,may=0;
  for(const ct of mine){if(!cxOk(ct,T))continue;ev+=cxEvWait(ct,now).length;const b=blkOf(ct,T),u=blkUsed(ct);if(u<b.n){empty+=b.n-u;if(!ct.prog.length)idle++;}if(ct.rec&&!cxCityExtras(ct.rec).my)may++;}
  ev+=cxNwWait(n,now).length;
  const W=bqWaiting(n,now).length,cap=bqCap(now),pill=(on,act,v,t,k)=>`<button type="button" class="chip-btn cx-need${on?' on':''}" data-act="${act}"${v?` data-v="${v}"`:''} aria-pressed="${on}">${t} <b>${k}</b></button>`;
  const L=[ev?pill(S.cxInboxOpen,'cx-mt','',ev===1?'Matter':'Matters',ev):'',
    idle?pill(cards&&S.cxCf==='idle','cx-cf','idle','Idle builders',idle):'',
    empty?pill(cards&&S.cxCf==='empty','cx-cf','empty','Empty blocks',empty):'',
    may?pill(cards&&S.cxCf==='mayor','cx-cf','mayor','No mayor',may):'',
    W>=cap?pill(S.bqOpen,'cx-ql','','Queue full',`${W}/${cap}`):'',
    canFound?`<button type="button" class="chip-btn cx-need" data-act="cx-sel" data-id="new">Found a city <b>+</b></button>`:''].filter(Boolean);
  return `<div class="cx-needs" role="group" aria-labelledby="cx-needs-h"><span class="lbl-h" id="cx-needs-h">${L.length?'Needs you':'Nothing needs you'}</span>${L.join('')||'<span class="hint">Every crew is busy and every matter answered.</span>'}</div>`;
}
function cxStockSlim(n,now){
  const st=stockNow(n,now),rt=stockRates(n),cap=stockCap(n);
  return `<div class="cx-ss" role="group" aria-label="Stockpile">${RES.map(r=>{const full=st[r]>=cap;return `<button type="button" class="cx-ss-r stk-${r}${full?' full':''}" data-act="res-bd" data-r="${r}" aria-haspopup="dialog" title="${esc(RES_INFO[r][0])}: ${fmtStock(st[r])} of ${cap}. See where it comes from">${resIco(r,'s')}<span class="u-sr">${esc(RES_INFO[r][0])} </span><b data-live="stock" data-r="${r}">${fmtStock(st[r])}</b><small>${full?'full':rt[r]>0.05?'+'+fmtAmt(rt[r])+'/day':'not growing'}</small></button>`;}).join('')}<span class="cx-ss-c hint">of ${cap} each</span></div>`;
}
function cxQLine(n,now){
  if(typeof bqPanel!=='function')return '';
  const W=bqWorks(n,now),act=bqActiveOf(n,now),wait=W.filter(w=>w.wait),cap=bqCap(now),open=!!S.bqOpen,res=wait.reduce((a,w)=>bqCostAdd(a,w.p),{});
  const next=act.reduce((m,w)=>w.d>now&&(!m||w.d<m)?w.d:m,0);
  return `<div class="cx-ql${open?' open':''}"><button type="button" class="cx-ql-b" data-act="cx-ql" aria-expanded="${open}"><span class="cx-ql-h">Construction Queue · <span class="bq-n${wait.length>=cap?' full':''}">${wait.length} / ${cap}</span></span><span class="cx-ql-m">${act.length?`${act.length} ${act.length===1?'work':'works'} under way`:'No crew at work'}${next?` · next done ${esc(c3When(next))}`:''}</span>${wait.length?`<span class="cx-ql-m cx-ql-r">holds ${cxCostIco(res)}</span>`:''}<span class="cx-ql-o" aria-hidden="true">${open?'Close':'Open'}</span></button>${open?bqPanel(n,now):''}</div>`;
}
/* the matters waiting, and the councils that may decide them all at once */
function cxCouncilBits(T,mine,n,now){
  let k=cxNwWait(n,now).length;for(const ct of mine)if(cxOk(ct,T))k+=cxEvWait(ct,now).length;if(!k)return '';
  if(S.cxCouncilAsk)return `<div class="cx-council" role="group" aria-label="Let the councils decide?"><p>Each council gives its matter the answer that costs nothing and needs no building, as it would after two days. ${k===1?'The matter is':'All '+k+' matters are'} settled now, for good.</p><div class="row"><button type="button" class="btn small-btn" data-act="cx-council-yes">Let the councils decide</button><button type="button" class="linkish small" data-act="cx-council-no">Not now</button></div></div>`;
  return `<div class="row cx-council-b"><button type="button" class="btn ghost small-btn" data-act="cx-council">Let the councils decide all (${k})</button><span class="hint">${esc(cxPaceWords(n))}</span></div>`;
}
function cxCouncilAll(){
  const n0=S.nation;if(!n0||OBS)return;const now=Date.now(),fid=myId(),{T,mine}=myCityStates(),n=ensureCities(clone(n0));let k=0;
  for(const ct of mine){if(!cxOk(ct,T))continue;const c=n.cities.find(x=>x.id===ct.id);if(!c)continue;
    for(const w of cxEvWait(ct,now)){const e=cxCouncil(fid+':'+ct.id,w.ev,w.a,Math.max(0,now-w.a));if(!e)continue;c.ch=[e].concat(cxChOf(c).filter(x=>x.a!==w.a)).slice(0,CX_CH_MAX);k++;}}
  for(const w of cxNwWait(n0,now)){const e=cxCouncil(fid+':nw',w.ev,w.a,Math.max(0,now-w.a));if(!e)continue;n.wch=[e].concat(cxChClean(n.wch,4).filter(x=>x.a!==w.a)).slice(0,4);k++;}
  S.cxCouncilAsk=false;if(!k){S.cityMsg='No council could decide: every matter waiting asks for something only you can give.';render();return;}
  commit(n);S.cityMsg='';render();toast(`The councils decided ${k===1?'the matter':k+' matters'}, each with the answer that costs nothing. Each city’s People tab keeps its chronicle.`);
}

/* ── the overview: totals and the cities as cards ── */
function cxNeedsOf(r){const o=[];if(r.ev)o.push('a matter');if(r.idle)o.push('idle builders');if(r.ct.fid===myId()&&!r.occ&&r.ct.rec&&!r.my)o.push('no mayor');return o;}
function cxCrews(ct,T,now){
  const mine=ct.fid===myId(),ok=mine&&cxOk(ct,T),b=blkOf(ct,T),u=blkUsed(ct),cur=ct.prog.find(x=>x.s<=now&&x.d>now),q=ct.prog.filter(x=>x.s>now).length,up=ok?cxUpNow(ct,now):null,e=ok&&ct.rec?cxCityExtras(ct.rec,now):{},wu=e.wu&&e.wu.d>now?e.wu:null;
  return [['b','Builders',cur?'busy':u<b.n&&ok?'idle':'',cur?`${BUILDINGS[cur.k].n} · ${fmtDur(cur.d-now)} left${q?`, ${q} waiting`:''}`:ok&&u<b.n?'Idle, with room to build':'Free'],
    ['u','Upgrade crew',up?'busy':'',up?`${BUILDINGS[up.k].n} · ${up.w} · ${fmtDur(Math.max(0,up.d-now))} left`:'Free'],
    ['w','Masons',wu?'busy':'',wu?`Walls level ${wu.l} · ${fmtDur(wu.d-now)} left`:'Free']];
}
function cxCardHTML(r,T,now){
  const ct=r.ct,nd=cxNeedsOf(r),cr=cxCrews(ct,T,now);
  return `<button type="button" class="cx-card${r.occ?' occ':''}${ct.rec?blkTiCls(ct.rec):''}" data-act="cx-sel" data-id="${esc(ct.id)}" aria-label="${esc(ct.nm)}${cxTerrain(ct).length?', '+esc(cxTerrain(ct).join(', ')):''}${nd.length?': '+esc(list(nd)):''}"><span class="cx-sky cx-card-sky" aria-hidden="true"><canvas class="cx-sky-cv" data-cx-sky="${esc(ct.fid+'|'+ct.id)}" width="1" height="1"></canvas></span>${nd.length?`<span class="cx-card-n" title="${esc(cap1(list(nd)))}" aria-hidden="true">${nd.length}</span>`:''}
    <span class="cx-card-t">${ct.rec&&ct.fn?ccSVG(ct,'cc-s'):''}<b>${esc(ct.nm)}</b>${ct.cap?'<span class="chip">Capital</span>':''}${ct.rec?blkTiChip(ct.rec):''}${ct.rec&&ct.rec.cq?'<span class="chip">Captured</span>':''}${r.occ?'<span class="chip war">Occupied</span>':''}${cxTerrainHTML(ct)}</span>
    <span class="cx-card-s">${r.pop?`<span>${cpFmt(r.pop)} people</span>`:''}${r.band?`<span class="cx-mood-t ${r.band[3]}">${r.band[1]}</span>`:''}<span>${r.u}/${r.n} blocks</span></span>
    ${r.n&&ct.active?`<span class="cx-blks" aria-hidden="true">${cxBlks(ct,r.n,r.up)}</span>`:''}
    <span class="cx-crews">${cr.map(([k,l,s,t])=>`<span class="cx-crew" title="${esc(l)}: ${esc(t)}"><i class="cx-cd${s?' '+s:''}" aria-hidden="true"></i>${esc(l.split(' ')[0])}</span>`).join('')}</span></button>`;
}
function cxTotHTML(T,all,own,n,now,a,lim){
  const fx=bldEffects(a),ub=all.reduce((s,ct)=>s+Object.values(ct.ug||{}).reduce((t,v)=>t+v,0)+Object.values(ct.tr||{}).reduce((t,v)=>t+(v.t-1)*5,0),0),pop=all.reduce((s,ct)=>s+(ct.active?cpPop(ct,T):0),0);
  const out={};for(const ct of all)if(cxOk(ct,T)){const g=cxGainSum(ct,T);for(const r in g)out[r]=(out[r]||0)+g[r];}
  const oq=own.filter(ct=>ct.rec&&ct.rec.cq).length,founded=own.length-oq,occ=all.length-own.length,cqm=cqCap(n);
  const tot=`<section class="cx-tot" aria-labelledby="cx-tot-h"><div class="cx-sec-h"><h2 class="h2" id="cx-tot-h">${all.length} ${all.length===1?'city':'cities'}</h2><span class="hint">${founded} of ${lim} allowed${oq||cqm>CQ_MAX?` · ${oq} of ${cqm} captured`:''}${occ?` · ${occ} occupied`:''}${pop?` · ${cpFmt(pop)} people`:''}</span></div>
    <div class="cx-tots"><div><b>${a.dev}</b><span>${a.dev===1?'building':'buildings'}</span></div><div><b>${ub}</b><span>${ub===1?'upgrade':'upgrades'} fitted</span></div>${RES.filter(r=>out[r]>0.05).map(r=>`<div><b>${resIco(r,'s')}+${fmtAmt(out[r])}</b><span>${esc(resName(r))} a day from buildings</span></div>`).join('')}${a.wonders.length?`<div><b>${a.wonders.length}</b><span>${a.wonders.length===1?'wonder':'wonders'}</span></div>`:''}</div>
    <details class="cx-more"><summary>What they give you</summary><p class="fig-s-big">${fx.length?esc(fx.join('; ')).replace(/^./,c=>c.toUpperCase())+'.':'Nothing yet. Start with a sawmill or farm.'}</p>${cpSummary(T,n)}${whSummary(n,now)}
    <p class="hint">Whatever your nation produces beyond what it needs collects in the stockpile every day, up to ${stockCap(n)} of each. Buildings are paid for from it. Short of something? Build a sawmill, mine or factory, or trade for it.</p></details></section>`;
  return tot;
}
function cxOverviewPage(T,all,own,n,st,now,a,lim,have,canFound,room,mine){
  const tot=cxTotHTML(T,all,own,n,now,a,lim);
  let rows=all.map(ct=>cxOvwRow(ct,T,now));const f=S.cxCf||'all';
  if(f==='need')rows=rows.filter(r=>cxNeedsOf(r).length);else if(f==='idle')rows=rows.filter(r=>r.idle);else if(f==='empty')rows=rows.filter(r=>!r.occ&&r.u<r.n);else if(f==='mayor')rows=rows.filter(r=>r.ct.fid===myId()&&!r.occ&&r.ct.rec&&!r.my);
  const by={need:(x,y)=>cxNeedsOf(y).length-cxNeedsOf(x).length||y.pop-x.pop,pop:(x,y)=>y.pop-x.pop,mood:(x,y)=>(x.band?x.ct.mood:999)-(y.band?y.ct.mood:999),blocks:(x,y)=>(y.n-y.u)-(x.n-x.u),ti:(x,y)=>y.ti-x.ti||y.pop-x.pop,til:(x,y)=>x.ti-y.ti||x.pop-y.pop,name:(x,y)=>x.nm.localeCompare(y.nm)}[S.cxCsort]||null;if(by)rows.sort(by);
  const fl=[['all','All'],['need','Needs you'],['idle','Idle builders'],['empty','Empty blocks'],['mayor','No mayor']].filter(([k])=>k==='all'||k==='need'||k===f);
  const sortSel=`<label class="u-sr" for="cx-csort">Sort the cities</label><select class="input cx-sel-s" id="cx-csort" data-act="cx-csort">${[['need','Needs you first'],['pop','Population'],['mood','Mood, lowest first'],['blocks','Most empty blocks'],['ti','Title, biggest first'],['til','Title, smallest first'],['name','Name']].map(([k,l])=>`<option value="${k}"${S.cxCsort===k?' selected':''}>${l}</option>`).join('')}</select>`;
  const seg=`<span class="cx-seg" role="group" aria-label="Show the cities as">${[['cards','Cards'],['table','Table']].map(([k,l])=>`<button type="button" data-act="cx-cards" data-v="${k}" aria-pressed="${S.cxCards===k}">${l}</button>`).join('')}</span>`;
  const add=`<button type="button" class="cx-card cx-card-add" data-act="cx-sel" data-id="new"><b>+ Found a city</b><span class="hint">${canFound?`${lim-have} more allowed`:have>=MAX_CITIES?'Every city founded':room?'No free site: grow your land':cityBonusHint(n)?'After your first building':nextCityWhen(n,myArea(T,T.byId[myId()]),true)?`Next at ${esc(nextCityWhen(n,myArea(T,T.byId[myId()]),true))}`:'No room for another'}</span></button>`;
  const body=S.cxCards==='table'?cxOverview(T,all,S.cxSel,now):`<div class="cx-cards">${rows.map(r=>cxCardHTML(r,T,now)).join('')||`<p class="hint">No city matches. <button type="button" class="linkish small" data-act="cx-cf" data-v="all">Show all</button></p>`}${f==='all'?add:''}</div>`;
  return `${tot}<section class="cx-cl" aria-labelledby="cx-cl-h"><div class="cx-sec-h"><h2 class="h2" id="cx-cl-h">Your cities</h2><div class="cx-filt">${S.cxCards==='table'?'':`<span class="cx-seg" role="group" aria-label="Show">${fl.map(([k,l])=>`<button type="button" data-act="cx-cf" data-v="${k}" aria-pressed="${f===k}">${l}</button>`).join('')}</span>${sortSel}`}${seg}</div></div>${body}</section>
    <p class="hint cx-keys">Keys: <kbd>F</kbd> find · <kbd>U</kbd> upgrades · on a city <kbd>[</kbd> <kbd>]</kbd> the city before and after · <kbd>B</kbd> build · <kbd>1</kbd>–<kbd>4</kbd> the tabs · <kbd>?</kbd> every key</p>`;
}

/* ── the Upgrades page: every building of every city that can take its next upgrade or a retool ── */
const CXU={n:null,t:0,rows:null};
function cxUpRows(n,now){
  if(CXU.n===n&&CXU.t===Math.floor(now/30000)&&CXU.rows)return CXU.rows;
  const rows=[];let T;try{T=territory();}catch(e){return [];}
  const {mine}=myCityStates(),own=cxJoinSorted(mine),st=stockNow(n,now);
  own.forEach((ct,ci)=>{if(!cxOk(ct,T)||!ct.rec)return;const busy=!!cxUpBusy(ct.rec,now);
    for(const k of ct.done){if(!cxUpgradable(k))continue;const b=ct.rec.b.find(x=>x.k===k);if(!b||!(b.d<=now))continue;const e=cxBldExtras(b,now),g=cxUps(b,now),tq=cxTier(b,now);
      if(e.tu&&e.tu.d>now)continue;
      const P=bqUpPlan(n,ct,ct.rec,k,now,1);
      if(P.top<CX_UG_MAX&&P.blocks.length){const x=P.blocks[0];rows.push({id:ct.id+':'+k,kind:'up',ct,ci,k,b,e,g,tq,u:x.u,cost:x.p,gold:x.g||0,h:x.h,wait:x.s>now,busy:busy||x.s>now,s:x.s,why:P.why||'',short:!!P.short,full:!!P.full,left:CX_UG_MAX-P.top,top:P.top,tot:Object.values(x.p||{}).reduce((s,v)=>s+v,0)});}
      if(bTierNext(k,tq.t)&&g>=bTierFrom(k,bTierNext(k,tq.t))&&P.top===g){const to=bTierNext(k,tq.t),q=tierQuote(n,ct,k,to),p=tierProblem(n,ct,k,st,now);rows.push({id:ct.id+':'+k+':t',kind:'tier',ct,ci,k,b,e,g,tq,to,cost:q.cost,gold:q.gold||0,h:q.hours,busy,why:p||'',short:!!(p&&/^You need/.test(p)),tot:Object.values(q.cost||{}).reduce((s,v)=>s+v,0)});}
    }});
  /* a crew raising an economy level starts no upgrade now (cxUpProblem says so too) */
  for(const r of rows){const eb=r.kind==='up'&&!r.why&&!r.wait?elBusy(r.ct.rec,now):null;if(eb)r.why=`The builders are raising the ${BUILDINGS[eb.k].n} first.`;}
  CXU.n=n;CXU.t=Math.floor(now/30000);CXU.rows=rows;return rows;
}
/* the filters: the state of the next step, the city, the building (one, or g: and its group), the colours, the tier, the
   hours of work, and the price. All but the city and the building are kept in this browser (edictum.cx, uf) */
const CXU_ST=[['all','All'],['ok','Available now'],['now','Can start now'],['q','Can be queued'],['no','Not available']];
const CXU_SORT=[['cheap','Cheapest first'],['dear','Most expensive first'],['quick','Quickest first'],['colour','Lowest colour first'],['high','Highest colour first'],['city','By city']];
const CXU_H=[4,8,12,24,48],CXU_F0={st:'all',c:'all',b:'all',k:'all',col:[],t:0,h:0,a:false,s:'cheap'};
function cxUpFilt(){
  if(S.cxUpF)return S.cxUpF;
  const p=cxvPrefs().uf||{},F=Object.assign({},CXU_F0),one=(k,L)=>{if(L.includes(p[k]))F[k]=p[k];};
  one('st',CXU_ST.map(x=>x[0]));one('s',CXU_SORT.map(x=>x[0]));one('k',['up','tier']);one('t',[1,2,3,4]);one('h',CXU_H);F.a=p.a===true;
  if(Array.isArray(p.col))F.col=CX_UG.map((u,i)=>i+1).filter(u=>p.col.includes(u));
  return S.cxUpF=F;
}
function cxUpSet(o){S.cxUpF=Object.assign({},cxUpFilt(),o);cxvSave();render();}
/* a row can start at once, join the queue, or neither: its button is grey */
const cxUpState=r=>r.why?'no':r.kind==='up'&&r.wait?'q':'now';
/* the rows the filters leave, in their order, and how many each state would show */
function cxUpShown(n,now){
  const R0=cxUpRows(n,now),F=cxUpFilt(),g=F.b.startsWith('g:')?F.b.slice(2):'',col=F.k==='tier'?[]:F.col,N={all:0,ok:0,now:0,q:0,no:0};
  /* the colour of the upgrade on offer; gold also keeps the retools, the step after gold */
  const L=R0.filter(r=>(F.c==='all'||r.ct.id===F.c)&&(F.b==='all'||(g?BUILDINGS[r.k].c===g:r.k===F.b))&&(F.k==='all'||r.kind===F.k)&&(!col.length||col.includes(r.kind==='up'?r.u:CX_UG_MAX))&&(!F.t||r.tq.t===F.t)&&(!F.h||r.h<=F.h)&&(!F.a||!r.short));
  for(const r of L){const s=cxUpState(r);N.all++;N[s]++;if(s!=='no')N.ok++;}
  const R=L.filter(r=>F.st==='all'||(F.st==='ok'?!r.why:cxUpState(r)===F.st));
  const by={dear:(a,b)=>b.tot-a.tot,quick:(a,b)=>a.h-b.h,colour:(a,b)=>(a.u||9)-(b.u||9)||a.tot-b.tot,high:(a,b)=>(b.u||9)-(a.u||9)||a.tot-b.tot,city:(a,b)=>a.ci-b.ci||a.tot-b.tot}[F.s]||((a,b)=>a.tot-b.tot);
  return {R0,R:R.sort(by),N,F};
}
function cxUpBar(all,R0,N,F){
  const opt=(v,l,on)=>`<option value="${esc(v)}"${on?' selected':''}>${esc(l)}</option>`,sel=(f,l,o)=>`<label class="cx-uf" for="cx-u${f}"><span>${l}</span><select class="input cx-sel-s" id="cx-u${f}" data-act="cx-uf" data-f="${f}">${o}</select></label>`;
  const chip=(f,v,on,h)=>`<button type="button" class="chip-btn${on?' on':''}" id="cx-uf-${f}-${v}" data-act="cx-uf" data-f="${f}" data-v="${v}" aria-pressed="${on}">${h}</button>`;
  /* a city or building chosen stays in its list, also once nothing of it is left to upgrade */
  const cs=all.filter(c=>c.id===F.c||R0.some(r=>r.ct.id===c.id)),ks=new Set(R0.map(r=>r.k));if(BUILDINGS[F.b])ks.add(F.b);
  const gs=BLD_CATS.map(([c,l])=>[c,l,[...ks].filter(k=>BUILDINGS[k].c===c).sort((a,b)=>BUILDINGS[a].n.localeCompare(BUILDINGS[b].n))]).filter(x=>x[2].length||F.b==='g:'+x[0]);
  const ts=[1,2,3,4].filter(t=>t===F.t||R0.some(r=>r.tq.t===t)),more=[F.c!=='all',F.b!=='all',F.k!=='all',F.k!=='tier'&&F.col.length>0,F.t>0,F.h>0,F.a].filter(Boolean).length;
  return `<div class="cx-ust" role="group" aria-label="Show">${CXU_ST.map(([k,l])=>chip('st',k,F.st===k,`<span>${l}</span> <span class="cx-ust-n">${N[k]}</span>`)).join('')}<button type="button" class="chip-btn cx-umore" id="cx-uf-more" data-act="cx-uf" data-f="more" aria-expanded="${!!S.cxUpMore}" aria-controls="cx-ufs"><span>More filters</span>${more?` <span class="cx-ust-n">${more}</span>`:''}</button></div>
    <div class="cx-ubar${S.cxUpMore?' open':''}" id="cx-ufs" role="group" aria-label="More filters">${sel('c','City',opt('all','All cities',F.c==='all')+cs.map(c=>opt(c.id,c.nm,F.c===c.id)).join(''))}${sel('b','Building',opt('all','All buildings',F.b==='all')+gs.map(([c,l,L])=>`<optgroup label="${esc(l)}">${opt('g:'+c,'All of '+l,F.b==='g:'+c)}${L.map(k=>opt(k,BUILDINGS[k].n,F.b===k)).join('')}</optgroup>`).join(''))}
      ${ts.length>1?sel('t','Tier',opt(0,'Any tier',!F.t)+ts.map(t=>opt(t,'Tier '+TIER_ROMAN[t],F.t===t)).join('')):''}${sel('h','Work time',opt(0,'Any length',!F.h)+CXU_H.map(h=>opt(h,`Up to ${h} hours`,F.h===h)).join(''))}
      <span class="cx-seg" role="group" aria-label="Kind">${[['all','All'],['up','Upgrades'],['tier','Retools']].map(([k,l])=>`<button type="button" id="cx-uf-k-${k}" data-act="cx-uf" data-f="k" data-v="${k}" aria-pressed="${F.k===k}">${l}</button>`).join('')}</span>
      ${F.k==='tier'?'':`<span class="cx-ucol" role="group" aria-label="Colour of the next upgrade">${CX_UG.map((u,i)=>chip('col',i+1,F.col.includes(i+1),`<i class="ugb-dot ugb-${u.c}" aria-hidden="true"></i><span>${cap1(u.c)}</span>`)).join('')}</span>`}
      <label class="cx-afford"><input type="checkbox" id="cx-uf-a" data-act="cx-uf" data-f="a"${F.a?' checked':''}> Only what I can afford</label></div>
    <div class="cx-usort">${sel('s','Sort',CXU_SORT.map(([k,l])=>opt(k,l,F.s===k)).join(''))}${more||F.st!=='all'?'<button type="button" class="linkish small" data-act="cx-uf" data-f="x">Clear filters</button>':''}</div>`;
}
function cxUpRowHTML(r,n,st,now,room){
  const B=BUILDINGS[r.k],BN=r.tq.t>=2?bEff(r.k,r.tq.t,r.tq.ln):B,ct=r.ct,sel=!!(S.cxUpSel&&S.cxUpSel[r.id]),wip=r.e.uu&&r.e.uu.d>now?r.e.uu.u:0;
  let act='',more='';
  if(r.kind==='tier'){more=tierBits(ct,r.k,r.b,r.e,now);}
  else{const U=CX_UG[r.u-1],off=r.short||room<r.left-(r.wait?0:1);
    act=`<button type="button" class="btn small-btn${r.short?' ghost':''}" data-act="${r.wait?'bq-up-add':'cx-up'}" data-id="${esc(ct.id)}" data-k="${r.k}" data-n="1"${r.why?' disabled':''} title="${esc(r.why||'')}"><i class="ugb-dot ugb-${U.c}" aria-hidden="true"></i>${r.wait?`Queue ${U.c}`:`Upgrade to ${U.c}`}</button>${r.left>1&&!(off&&/^(ok|now|q)$/.test(cxUpFilt().st))?`<button type="button" class="btn ghost small-btn" data-act="bq-up-add" data-id="${esc(ct.id)}" data-k="${r.k}" data-n="${r.left}"${off?' disabled':''}>Up to gold (${r.left})</button>`:''}`;
  }
  const what=r.kind==='tier'?`<span class="tier-b">Tier ${TIER_ROMAN[r.to]}</span>`:`<span class="cx-up-c"><i class="ugb-dot ugb-${CX_UG[r.u-1].c}" aria-hidden="true"></i>${CX_UG[r.u-1].c}, ${r.u} of ${CX_UG_MAX}</span>`;
  const crew=r.busy?(r.kind==='up'&&r.wait?`Upgrade crew busy: starts ${esc(c3When(r.s))}`:'Upgrade crew busy'):'Upgrade crew free';
  return `<li class="cx-ur${r.busy?' busy':''}${r.why?' off':''}">${r.kind==='up'?`<input type="checkbox" class="cx-ur-x" data-act="cx-upsel" data-id="${esc(r.id)}"${sel?' checked':''}${r.why?' disabled':''} aria-label="Choose the ${esc(BN.n)} in ${esc(ct.nm)}">`:'<span></span>'}${bldIco(r.k,'b-ic-s')}
    <span class="cx-ur-m"><span class="cx-ur-h"><b>${esc(BN.n)}</b>${r.tq.t>=2?tierBadge(r.k,r.tq):''}${cxUgBar(r.g,wip)}${what}</span>
      <span class="cx-ur-s"><button type="button" class="linkish small" data-act="cx-bpgo" data-id="${esc(ct.id)}" data-k="${r.k}">${esc(ct.nm)}</button>${cxCostIco(r.cost,st)}${r.gold>0?(typeof xu3GoldTag==='function'?xu3GoldTag(r.gold):`<span>${r.gold} gold</span>`):''}<span>${r.h} h</span>${r.kind==='up'?`<span>${r.k==='granary'?esc(granaryLine(r.u).replace(/ instead of .*/,'')):nbUgLine(r.k,r.u)?esc(nbUgLine(r.k,r.u,n.policies)):`+${Math.round(CX_UG[r.u-1].fx*100)}% of its base effect`}</span>`:''}<span class="cx-ur-crew">${crew}</span>${r.kind==='up'&&r.why?`<span class="cx-ur-why">${esc(r.why)}</span>`:''}</span>${more?`<span class="cx-ur-t">${more}</span>`:''}</span>
    <span class="cx-ur-a">${act}</span></li>`;
}
/* the chosen among the rows shown: one a filter hides is not ordered with the rest */
const cxUpCan=R=>R.filter(r=>r.kind==='up'&&!r.why),cxUpChosen=R=>cxUpCan(R).filter(r=>S.cxUpSel&&S.cxUpSel[r.id]);
/* the chosen as an order: the cheapest first */
const cxUpOrder=R=>cxUpChosen(R).sort((a,b)=>a.tot-b.tot).map(r=>({id:r.ct.id,k:r.k}));
function cxUpPage(T,all,n,st,now){
  if(cxUpFilt().c!=='all'&&!all.some(c=>c.id===S.cxUpF.c))S.cxUpF=Object.assign({},S.cxUpF,{c:'all'});
  const {R0,R,N,F}=cxUpShown(n,now),W=bqWaiting(n,now).length,cap=bqCap(now),room=Math.max(0,cap-W);
  /* what ordering the chosen would do, tried on a copy of the cities: its price is of those that can go ahead */
  const can=cxUpCan(R),sel=cxUpChosen(R),whole=can.length>0&&sel.length===can.length,O=sel.length?cxUpTry({cities:clone(n.cities)},cxUpOrder(R),now):null;
  let body='';
  if(F.s==='city'&&F.c==='all'){let last='';for(const r of R){if(r.ct.id!==last){last=r.ct.id;body+=`<li class="cx-ug" role="presentation">${r.ct.rec&&r.ct.fn?ccSVG(r.ct,'cc-s'):''}<b>${esc(r.ct.nm)}</b><span class="hint">upgrade crew ${r.ct.rec&&cxUpBusy(r.ct.rec,now)?'busy':'free'}</span></li>`;}body+=cxUpRowHTML(r,n,st,now,room);}}
  else body=R.map(r=>cxUpRowHTML(r,n,st,now,room)).join('');
  const fillN=new Set(R0.filter(r=>r.kind==='up'&&!r.why).map(r=>r.ct.id)).size;
  return `<section class="cx-up" aria-labelledby="cx-up-h"><div class="cx-sec-h"><h2 class="h2" id="cx-up-h">Upgrades</h2><button type="button" class="linkish small" data-act="cx-view" data-v="all">← All cities</button></div>
    <p class="hint cx-up-l">Every building that can take its next upgrade or a retool, in all your cities. A city fits one upgrade at a time; more wait in the construction queue, paid for when ordered. ${cxTipBtn('ug','About upgrades')}</p>${cxTipOn('ug')?cxUgLegend():''}
    ${cxUpBar(all,R0,N,F)}
    <div class="cx-uroom"><span>Construction Queue: <b class="bq-n${W>=cap?' full':''}">${W} / ${cap}</b> · ${room?`room for ${room}`:'full'}</span>
      <button type="button" class="btn ghost small-btn" id="cx-up-all" data-act="cx-up-all"${can.length?'':' disabled'}><span>${whole?'Choose none':'Choose all shown'}</span> (${can.length})</button>
      <button type="button" class="btn small-btn" data-act="cx-up-go"${sel.length?'':' disabled'}>Upgrade or queue the chosen (${sel.length})</button>${O&&O.go?cxCostIco(O.cost,st)+(O.gold>0&&typeof xu3GoldTag==='function'?xu3GoldTag(O.gold):''):''}
      <button type="button" class="btn ghost small-btn" data-act="cx-up-fill"${fillN?'':' disabled'}>Fill the queue: the cheapest in each city</button>
      ${O&&O.go<sel.length?`<span class="hint cx-up-part">${O.go} of the ${sel.length} chosen can go ahead now; for the others ${cxUpNo(O)}.</span>`:!room?`<span class="hint">The Chancery’s construction ledger is full: the next work to start makes room.</span>`:''}</div>
    <ul class="cx-upl" aria-label="Upgrades and retools">${body||`<li class="cx-ur cx-ur-none"><span class="hint">${R0.length?'Nothing to show with these choices. <button type="button" class="linkish small" data-act="cx-uf" data-f="x">Clear filters</button>':'No building can take an upgrade now: build an upgradable building, or wait for one to finish.'}</span></li>`}</ul>
    <p class="hint">${R.length} of ${R0.length} shown · <kbd>U</kbd> opens this page from anywhere on Cities</p></section>`;
}
/* several upgrades at once (L: {id city, k building}, in the order wanted): which of them can go ahead together, put into
   the cities of n, a copy. First those whose crew is free, then the ones that wait in the queue; one that cannot go
   ahead is passed over for the next. st is the stockpile once they are paid; paying is the caller's */
function cxUpTry(n,L,now){
  const n0=S.nation,{T,mine}=myCityStates(),held={st:stockNow(n0,now),w:bqWaiting(n0,now).length},O={go:0,wait:0,cost:{},gold:0,st:held.st,no:{}},rest=[];
  const put=x=>{
    const ct=mine.find(c=>c.id===x.id),c=(n.cities||[]).find(c=>c.id===x.id),b=c&&(c.b||[]).find(b=>b.k===x.k);if(!ct||!cxOk(ct,T)||!b)return 'city';
    tierSettle(b,now);if(bqUpEnd(c,now)>now&&!x.last){rest.push(Object.assign({},x,{last:1}));return '';}
    const P=bqUpPlan(n0,ct,c,x.k,now,1,held);if(P.why)return P.full?'full':P.short?'short':P.later?'gold':'city';
    if(P.gold>0&&tierGoldShort(n0,O.gold+P.gold,now))return 'short';
    bqUpPut(b,P,now);for(const r of RES)held.st[r]-=P.cost[r]||0;held.w+=P.wait;
    O.go++;O.wait+=P.wait;O.gold+=P.gold||0;bqCostAdd(O.cost,P.cost);return '';
  };
  for(const M of [L,rest])for(const x of M){const w=put(x);if(w)O.no[w]=(O.no[w]||0)+1;}
  return O;
}
/* why some of them stay behind, in a few words */
const CXU_NO={full:'the queue is full',short:'the materials run short',gold:'an upgrade that takes gold bars does not wait in the queue',city:'the city is busy'};
const cxUpNo=O=>Object.keys(CXU_NO).filter(k=>O.no[k]).map(k=>CXU_NO[k]).join(', or ');
/* ordered with one save and one word for all of them */
function cxUpBulk(L,why){
  if(!L.length)return;const now=Date.now(),n0=S.nation,n=ensureCities(clone(n0)),O=cxUpTry(n,L,now);
  if(O.go){cxPay(n,O.st,{},now);if(O.gold>0)rareAdd(n,'gold',-O.gold);bqStat(n,'a',O.wait);bqPeak(n,now);commit(n);}
  const ok=S.nation===n0?0:O.go,a=ok-O.wait,no=L.length-ok;
  if(ok)S.cxUpSel={};S.cityMsg='';CXU.rows=null;render();
  toastFirst(ok?`${ok===1?'One upgrade':ok+' upgrades'} ${why||'ordered'}: ${[a?`${a} ${a===1?'begins':'begin'} now`:'',O.wait?`${O.wait} ${O.wait===1?'waits':'wait'} in the construction queue`:''].filter(Boolean).join(', ')}.${no?` ${no} could not: ${cxUpNo(O)}.`:''}`:`Nothing could be ordered${no&&cxUpNo(O)?': '+cxUpNo(O):''}.`);
}
function cxUpFill(){
  const n=S.nation,now=Date.now(),R=cxUpRows(n,now).filter(r=>r.kind==='up'&&!r.why&&!r.gold).sort((a,b)=>a.tot-b.tot),seen=new Set(),L=[];
  for(const r of R){if(seen.has(r.ct.id))continue;seen.add(r.ct.id);L.push({id:r.ct.id,k:r.k});}
  cxUpBulk(L,'ordered, the cheapest in each city');
}
function cxQNext(cid){
  const n=S.nation,now=Date.now(),L=cxUpRows(n,now).filter(r=>r.kind==='up'&&r.ct.id===cid&&!r.why&&!r.gold).sort((a,b)=>a.tot-b.tot).map(r=>({id:cid,k:r.k}));
  cxUpBulk(L,'ordered in this city');
}

/* ── one city ── */
function cxGlance(ct,T,ok,now){
  const b=blkOf(ct,T),u=blkUsed(ct),g=ok?cxGainSum(ct,T):{},cr=cxCrews(ct,T,now),ev=ok&&cxEvDue(ct,now),up=ok?cxUpNow(ct,now):null;
  return `<div class="cx-gl" role="group" aria-label="${esc(ct.nm)} at a glance">
    <div><p class="cx-gl-l">Makes a day</p><p class="cx-gl-v">${cxGainIco(g)||'<span class="hint">Nothing yet</span>'}</p></div>
    <div><p class="cx-gl-l">Blocks · ${u} of ${b.n}</p><p class="cx-gl-v"><span class="cx-blks" aria-hidden="true">${cxBlks(ct,b.n,up)}</span>${u<b.n&&ct.active?` <span class="chip cx-gl-e">${b.n-u} empty</span>`:''}</p></div>
    ${ok?cr.map(([k,l,s,t])=>`<div><p class="cx-gl-l">${esc(l)}</p><p class="cx-gl-v"><i class="cx-cd${s?' '+s:''}" aria-hidden="true"></i>${esc(t)}</p></div>`).join(''):''}
    ${ok?`<div><p class="cx-gl-l">Matter</p><p class="cx-gl-v">${ev?'<button type="button" class="linkish" data-act="cx-tab" data-k="ppl">One waits for you</button>':'<span class="hint">None waiting</span>'}</p></div>`:''}</div>`;
}
/* a building as a tile: its colour bar, what it makes here, how it stands, and its one action */
function cxTile(ct,k,b,ok,now,st,T){
  const B=BUILDINGS[k],id='bld-'+ct.id+'-'+k,on=S.cxBp===ct.id+':'+k,open=`data-act="cx-bp" data-id="${esc(ct.id)}" data-k="${k}" aria-haspopup="dialog" aria-expanded="${on}"`;
  if(b&&b.d>now){const q=b.s>now,pct=q?0:clamp((now-b.s)/Math.max(1,b.d-b.s)*100,0,100);
    const art0=typeof bldArt==='function'?bldArt(k):'';
    return `<li class="cx-tile ${q?'q':'wip'}${on?' on':''}${art0?' has-art':''}" id="${id}"><button type="button" class="cx-tl" ${open}><span class="cx-th">${bldIco(k,'b-ic-s')}<b>${esc(B.n)}</b></span><span class="cx-ts">${q?`Queued · starts ${esc(c3When(b.s))}`:`Going up · <span data-live="build" data-d="${b.d}">${fmtDur(b.d-now)}</span> left`}</span>${q?'':`<span class="bar cx-tbar"><i data-live="buildbar" data-s="${b.s}" data-d="${b.d}" style="width:${pct.toFixed(1)}%"></i></span>`}</button>${art0}</li>`;}
  const rec=ct.rec&&(ct.rec.b||[]).find(x=>x.k===k),e=rec?cxBldExtras(rec,now):{},upg=cxUpgradable(k)&&!ct.npc&&!!rec,g=upg?cxUps(rec,now):0,tq=rec?cxTier(rec,now):(ct.npc&&ct.ntr&&ct.ntr[k])||{t:1,ln:''},BN=tq.t>=2?bEff(k,tq.t,tq.ln):B;
  const wip=e.uu&&e.uu.d>now?e.uu.u:0,tu=e.tu&&e.tu.d>now?e.tu:null;let gain='';try{const G=bldGain(ct,k,T);if(G&&!G.dorm){const o={};for(const q of G.res||[])if(q.v>0)o[q.r]=(o[q.r]||0)+q.v;gain=cxGainIco(o,'Makes ');}}catch(err){}
  let stt='',act='';
  if(tu)stt=`Retooling · <span data-live="build" data-d="${tu.d}">${fmtDur(tu.d-now)}</span> left`;
  else if(wip)stt=`Fitting ${CX_UG[wip-1].c} · <span data-live="build" data-d="${e.uu.d}">${fmtDur(e.uu.d-now)}</span>${e.uq&&e.uq.length?` · then ${e.uq.length} more`:''}`;
  else if(upg&&g>=CX_UG_MAX){const to=bTierNext(k,tq.t);stt=to?'All five upgrades · ready to retool':'All five upgrades';
    if(ok&&to)act=`<button type="button" class="cx-ta tier-choose" data-act="cx-bp" data-retool="1" data-id="${esc(ct.id)}" data-k="${k}" aria-label="Choose tier ${TIER_ROMAN[to]} retool for ${esc(BN.n)}">Choose tier ${TIER_ROMAN[to]} retool →</button>`;}
  else if(upg){const P=bqUpPlan(S.nation,ct,ct.rec,k,now,1);
    if(P.top>=CX_UG_MAX)stt=`${e.uq&&e.uq.length?e.uq.length+' queued, ':''}up to gold`;
    else{const x=P.blocks[0],U=CX_UG[P.top];stt=`Next: ${U.c} ${x?cxCostIco(x.p,st):''}`;
      if(ok&&x){const q=x.s>now,lab=q?`Queue ${U.c}`:`Upgrade to ${U.c}`,say=`${lab}: the ${BN.n} in ${ct.nm}, ${costText(x.p)}, ${x.h} h${P.why?'. '+P.why:''}`;
        act=`<button type="button" class="cx-ta" data-act="${q?'bq-up-add':'cx-up'}" data-id="${esc(ct.id)}" data-k="${k}" data-n="1"${P.why?' disabled':''} title="${esc(say)}" aria-label="${esc(say)}"><i class="ugb-dot ugb-${U.c}" aria-hidden="true"></i>${q?'+ Queue':'↑ Upgrade'}</button>`;}}}
  else if(k==='warehouse'&&typeof whRecord==='function'){const wr=whRecord(ct);
    if(wr&&!(wr.d>now)){const lv=whLevel(wr,now),u=whBusy(ct,now),q=lv<4?whQuote(S.nation,lv+1):null;
      stt=u?`Tier ${u.l+1} going up · <span data-live="build" data-d="${u.d}">${fmtDur(u.d-now)}</span>`:`Tier ${lv+1} · +${WH_BONUS[lv]} storage of each`;
      if(ok&&!u&&q){const why=whUpgradeProblem(S.nation,ct,st,now),sx=typeof whSurText==='function'?whSurText(q):'',say=`Tier ${lv+2}: ${costText(q.cost)}, ${q.hours} h${sx?'. '+sx:''}${why?'. '+why:''}`;act=`<button type="button" class="cx-ta" data-act="wh-upgrade" data-id="${esc(ct.id)}"${why?' disabled':''} title="${esc(say)}" aria-label="${esc(say)}">↑ Tier ${lv+2}</button>`;}}}
  else stt=B.w?'A wonder':tq.t>=2?`Retooled · tier ${TIER_ROMAN[tq.t]}`:'Takes no upgrades';
  if(!gain)gain=`<span class="cx-td">${esc(String(BN.d||'').replace(/\.\s.*$/,'.'))}</span>`;
  const art=typeof bldArt==='function'?bldArt(k,tq,rec&&rec.l2,bldArtLv(k,rec,now)):'';
  return `<li class="cx-tile${on?' on':''}${wip||tu?' up':''}${art?' has-art':''}" id="${id}"><button type="button" class="cx-tl" ${open}><span class="cx-th">${bldIco(k,'b-ic-s')}<b>${esc(BN.n)}</b>${tq.t>=2?tierBadge(k,tq):''}</span>${upg?cxUgBar(g,wip):''}<span class="cx-tg">${gain}</span><span class="cx-ts">${stt}</span></button>${act}${art}</li>`;
}
/* a drawer: the building's panel, or the plans; a sheet from the bottom on a phone */
function cxDrawer(kind,head,sub,body){
  return `<div class="cx-scrim" data-act="cx-drw-x" aria-hidden="true"></div><aside class="cx-drw cx-drw-${kind}" id="cx-drw" role="dialog" aria-modal="true" aria-labelledby="cx-drw-h"><div class="cx-drw-hd"><h3 class="cx-drw-t" id="cx-drw-h" tabindex="-1">${head}</h3>${sub?`<span class="hint">${sub}</span>`:''}<button type="button" class="cx-drw-x" data-act="cx-drw-x" aria-label="Close">×</button></div>${S.cityMsg?`<p class="war-msg cx-drw-msg" role="alert">${esc(S.cityMsg)}</p>`:''}<div class="cx-drw-b">${body}</div></aside>`;
}
function cxBpHTML(ct,T,ok,now){
  const [cid,k]=(S.cxBp||'').split(':');if(cid!==ct.id||!BUILDINGS[k])return '';const pb=ct.prog.find(x=>x.k===k);if(!pb&&!ct.done.includes(k)){S.cxBp=null;return '';}
  const tq=ct.tr&&ct.tr[k],BN=tq?bEff(k,tq.t,tq.ln):BUILDINGS[k];
  const row=bldRow(ct,pb||k,ok,now).replace(`id="bld-${esc(ct.id)}-${k}"`,`id="bp-${esc(ct.id)}-${k}"`);
  return cxDrawer('bp',`${bldIco(k,'b-ic-s')}${esc(BN.n)}`,esc(ct.nm),`<ul class="blds cx-bp-l">${row}</ul>`);
}
/* the best three for this city: ready, affordable, and the most they would make here */
function cxBestHere(ct,n,st,T){
  const out=[],now=Date.now(),full=ct.done.length+ct.prog.length>=slotsOf(ct),busy=ct.prog.length>0;if(full||busy&&bqWaiting(n,now).length>=bqCap(now))return '';
  for(const [cat] of BLD_CATS)for(const k of bldCatKeys(cat,n,ct)){if(out.some(o=>o.k===k)||ct.done.includes(k)||ct.prog.some(b=>b.k===k))continue;const p=buildProblem(n,ct,k,st);if(p&&p.k!=='busy')continue;if(lacking(bCost(n,k),st).length)continue;
    let v=0,G=null;try{G=bldGain(ct,k,T);}catch(e){}if(G&&!G.dorm)for(const q of G.res||[])if(q.v>0)v+=q.v;out.push({k,v,G});}
  out.sort((a,b)=>b.v-a.v);const L=out.filter(o=>o.v>0).slice(0,3);if(!L.length)return '';
  return `<section class="cx-best" aria-labelledby="cx-best-h"><h4 class="lbl-h" id="cx-best-h">Best here</h4><ul class="cx-best-l">${L.map(o=>{const B=BUILDINGS[o.k],gi={};for(const q of o.G.res||[])if(q.v>0)gi[q.r]=(gi[q.r]||0)+q.v;
    return `<li>${bldIco(o.k,'b-ic-s')}<span class="cx-best-m"><b>${esc(B.n)}</b><span class="hint">${cxGainIco(gi,'Would make ')} a day here · ${cxCostIco(bCost(n,o.k),st)} · ${qbMs(n,o.k)?esc(fmtDur(qbMs(n,o.k))):cxHours(n,ct,o.k)+' h'}</span></span><button type="button" class="btn small-btn" data-act="cx-best" data-id="${esc(ct.id)}" data-k="${o.k}">${ct.prog.some(b=>b.s<=Date.now()&&b.d>Date.now())?'Add to queue':'Build'}</button></li>`;}).join('')}</ul></section>`;
}
function cxPickHTML(ct,n,st,T){
  const free=Math.max(0,slotsOf(ct)-ct.done.length-ct.prog.length);
  const sort=`<div class="cx-psort"><label for="cx-ps">Sort</label><select class="input cx-sel-s" id="cx-ps" data-act="cx-ps"><option value=""${!S.cxPs?' selected':''}>By kind</option><option value="gain"${S.cxPs==='gain'?' selected':''}>What it makes here</option><option value="time"${S.cxPs==='time'?' selected':''}>Quickest</option><option value="cost"${S.cxPs==='cost'?' selected':''}>Cheapest</option></select></div>`;
  return cxDrawer('pick',`Build in ${esc(ct.nm)}`,free?`${free===1?'one empty block':free+' empty blocks'}`:'every block in use',`${cxBestHere(ct,n,st,T)}${sort}${catalog(ct,n,st)}`);
}
function cxMoreTab(ct,T,n,now,ok,mine){
  const facts=ct.active?siteFacts(ct.c,T,ct.hi):[];
  const tools=`<div class="row cx-foot cx-mtools"><button class="btn ghost" data-act="ct-map" data-c="${ct.c}">Show on the map</button>${cxPrvSeatBtn(ct,ok)}${c3Tools(ct,ok)}</div>${cxPrvSeatPanel(ct,ok)}${c3Panel(ct,ok)}`;
  return `${tools}${facts.length||ct.rec?`<p class="city-tags cx-facts">${ct.rec?blkTiChip(ct.rec):''}${cxPrvChip(ct)}${facts.map(f=>`<span class="chip">${esc(f)}</span>`).join('')}</p>`:''}${ct.active?mpInfluenceHTML(ct,T):''}${cxReachLine(ct,n)}
    ${ct.rec&&ct.fn?`<section class="cx-sec cx-msec"><h4 class="lbl-h">Crest</h4>${cxCrest(ct,ok&&mine)}</section>`:''}${ok&&ct.cap&&typeof staPane==='function'?`<section class="cx-sec cx-msec"><h4 class="lbl-h">Statues</h4>${staPane(ct,n,now)}</section>`:''}`;
}
/* one more word for the matters' pace, on the People tab and beside the councils' button */
function cxPaceWords(fn){const k=cxPaceAt(cxPaceOf(fn),Date.now());return k<=1?'Each city brings a matter every one to three days.':`With ${cityList(fn).length} cities, each brings a matter about every ${Math.round(2*k)} days, so you hear of two or three a day.`;}

/* the clicks */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||S.view!=='cities')return;const a=el.dataset.act,id=el.dataset.id;
  if(a==='cx-view'){const v=el.dataset.v;S.cxv=v==='up'||v==='city'?v:'all';S.cityOpen=null;S.cxBp=null;S.tierPick=null;S.cityMsg='';cxvSave();render();cxvTop();if(S.cxv==='city')cxRailCenter();return;}
  if(a==='cx-tip'){const k=el.dataset.k;S.cxTips=Object.assign({},S.cxTips,{[k]:!cxTipOn(k)});render();requestAnimationFrame(()=>{const b=document.querySelector(`[data-act="cx-tip"][data-k="${k}"]`);if(b)try{b.focus({preventScroll:true});}catch(x){}});return;}
  if(a==='cx-bp'){const key=id+':'+el.dataset.k;S.cxBp=S.cxBp===key?null:key;S.tierPick=el.dataset.retool&&S.cxBp?key:null;S.cityOpen=null;S.cxMenu=null;S.confirmDemo=null;S.cityMsg='';S.cxRet=`[data-act="cx-bp"][data-id="${CSS.escape(id)}"][data-k="${CSS.escape(el.dataset.k)}"]`;render();cxDrwFocus();return;}
  if(a==='cx-bpgo'){S.cxv='city';S.cxSel=id;S.cxTab='b';S.cityOpen=null;S.cxBp=id+':'+el.dataset.k;S.cxRailC=1;S.cxRet=null;cxvSave();render();cxvTop();cxRailCenter();cxDrwFocus();return;}
  if(a==='cx-drw-x'){cxDrwClose();return;}
  if(a==='cx-best'){startBuild(id,el.dataset.k);return;}
  if(a==='cx-pick'){S.cityOpen=id;S.cxBp=null;S.cxMenu=null;S.cityMsg='';S.confirmDemo=null;S.cxRet=`[data-act="cx-pick"][data-id="${CSS.escape(id)}"]`;render();cxDrwFocus();return;}
  if(a==='cx-ql'){S.bqOpen=!S.bqOpen;cxvSave();render();if(S.bqOpen)requestAnimationFrame(()=>{const b=document.querySelector('.cx-ql-b');if(b)try{b.focus({preventScroll:true});}catch(x){}});return;}
  if(a==='cx-mt'){S.cxInboxOpen=!S.cxInboxOpen;render();if(S.cxInboxOpen)requestAnimationFrame(()=>{const d=document.getElementById('cx-inbox');if(d)d.scrollIntoView({block:'start',behavior:mfxRM()?'auto':'smooth'});});return;}
  if(a==='cx-cf'){const v=el.dataset.v;S.cxCf=S.cxCf===v&&v!=='all'?'all':v;S.cxCards='cards';cxvSave();render();return;}
  if(a==='cx-cards'){S.cxCards=el.dataset.v==='table'?'table':'cards';cxvSave();render();return;}
  if(a==='cx-bv'){S.cxBv=el.dataset.v==='list'?'list':'tiles';S.cxBp=null;cxvSave();render();return;}
  if(a==='cx-council'){S.cxCouncilAsk=true;render();requestAnimationFrame(()=>{const b=document.querySelector('[data-act="cx-council-yes"]');if(b)try{b.focus({preventScroll:true});}catch(x){}});return;}
  if(a==='cx-council-no'){S.cxCouncilAsk=false;render();return;}
  if(a==='cx-council-yes'){cxCouncilAll();return;}
  if(a==='cx-uf'){const f=el.dataset.f,v=el.dataset.v;
    if(f==='st'||f==='k')cxUpSet({[f]:v});
    else if(f==='col'){const L=cxUpFilt().col;cxUpSet({col:L.includes(+v)?L.filter(u=>u!==+v):L.concat(+v).sort()});}
    else if(f==='a')cxUpSet({a:!!el.checked});
    else if(f==='x')cxUpSet(Object.assign({},CXU_F0,{s:cxUpFilt().s}));
    else if(f==='more'){S.cxUpMore=!S.cxUpMore;render();}
    return;}
  if(a==='cx-upsel'){S.cxUpSel=Object.assign({},S.cxUpSel,{[id]:!!el.checked});render();return;}
  /* every one the filters show, or, once all of them are chosen, none */
  if(a==='cx-up-all'){const R=cxUpShown(S.nation,Date.now()).R,L=cxUpCan(R);S.cxUpSel=L.length&&cxUpChosen(R).length===L.length?{}:Object.assign({},S.cxUpSel,Object.fromEntries(L.map(r=>[r.id,true])));render();return;}
  if(a==='cx-up-go'){cxUpBulk(cxUpOrder(cxUpShown(S.nation,Date.now()).R),'ordered');return;}
  if(a==='cx-up-fill'){cxUpFill();return;}
  if(a==='cx-qnext'){cxQNext(id);return;}
});
/* before the page's own handlers: the plans close the building's panel, and the opener is remembered for Esc */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="ct-open"]');if(!el||S.view!=='cities')return;S.cxBp=null;S.cxRet=el.id?'#'+CSS.escape(el.id):`[data-act="ct-open"][data-id="${CSS.escape(el.dataset.id||'')}"]`;if(S.cityOpen!==el.dataset.id)cxDrwFocus();},true);
document.addEventListener('change',e=>{const t=e.target;if(!t||S.view!=='cities'||!t.dataset)return;const a=t.dataset.act;
  if(a==='cx-csort'){S.cxCsort=t.value;cxvSave();render();return;}
  if(a==='cx-ps'){S.cxPs=t.value;render();return;}
  if(a==='cx-sw'){const v=t.value;if(!v)return;S.cxSel=v;S.cityOpen=null;S.cxBp=null;S.cityMsg='';S.confirmDemo=null;S.c3Ren=null;S.c3Ab=null;S.cxRailC=1;cxvSave();render();cxRailCenter();requestAnimationFrame(()=>{const s=document.getElementById('cx-sw-s');if(s)try{s.focus({preventScroll:true});}catch(x){}});return;}
  if(a==='cx-uf'&&t.tagName==='SELECT'){const f=t.dataset.f;cxUpSet({[f]:f==='t'||f==='h'?+t.value:t.value});return;}
});
function cxDrwFocus(){requestAnimationFrame(()=>{const h=document.getElementById('cx-drw-h');if(h)try{h.focus({preventScroll:true});}catch(e){}});}
function cxDrwClose(){
  const ret=S.cxRet;S.cxBp=null;S.cityOpen=null;S.cxMenu=null;S.tierPick=null;S.cityMsg='';S.cxRet=null;render();
  if(ret)requestAnimationFrame(()=>{let b=null;try{b=document.querySelector(ret);}catch(e){}if(b)try{b.focus({preventScroll:true});}catch(e){}});
}
/* the keys (cities only): F find, U upgrades, [ ] the city before and after, B build, 1-4 the tabs, Esc closes */
document.addEventListener('keydown',e=>{
  if(!S.nation||S.view!=='cities')return;
  if(e.key==='Escape'&&(S.cxBp||S.cityOpen)&&!e.defaultPrevented&&!document.querySelector('.bld-mx-p,.qj-modal')){const t=e.target;if(t&&t.closest&&t.closest('#cx-drw input,#cx-drw textarea')&&t.value)return;e.preventDefault();cxDrwClose();return;}
  if(e.key==='Escape'&&S.cxfOpen&&!(S.cxQ||S.cxF)){S.cxfOpen=false;cxfPaint();return;}
  if(!edKeysFree(e)||e.shiftKey&&e.key!=='?')return;
  const k=e.key.length===1?e.key.toLowerCase():e.key,v=S.cxvNow||S.cxv;
  if(k==='f'){const i=document.getElementById('cxf-q');if(i){e.preventDefault();S.cxfOpen=true;try{i.focus();}catch(x){}cxfPaint();}return;}
  if(k==='u'){e.preventDefault();S.cxv=v==='up'?'all':'up';S.cityOpen=null;S.cxBp=null;cxvSave();render();cxvTop();return;}
  if(v!=='city')return;
  if(k==='['||k===']'){e.preventDefault();cxStep(k===']'?1:-1);return;}
  if(k==='b'){const b=document.getElementById('cx-build-b');if(b){e.preventDefault();b.click();}return;}
  if(/^[1-4]$/.test(k)){const t=document.querySelector(`.cx-tabs [data-act="cx-tab"][data-k="${CXV_TABS[+k-1][0]}"]`);if(t){e.preventDefault();t.click();}return;}
});
/* the search opens under the field while it is in use, and closes on a click elsewhere */
document.addEventListener('focusin',e=>{const t=e.target;if(t&&t.id==='cxf-q'&&!S.cxfOpen){S.cxfOpen=true;cxfPaint();}});
document.addEventListener('click',e=>{if(!S.cxfOpen||S.view!=='cities')return;const t=e.target;if(t&&t.closest&&t.closest('#cxf'))return;S.cxfOpen=false;cxfPaint();});
document.addEventListener('input',e=>{const t=e.target;if(t&&t.id==='cxf-q'&&!S.cxfOpen)S.cxfOpen=true;},true);
/* the name bar and the list stay below the game's own bar where that bar sticks at the top (a narrow window) */
function cxTopSet(){const m=document.getElementById('main');if(!m)return;if(S.view!=='cities'){if(m.style.getPropertyValue('--cx-top'))m.style.removeProperty('--cx-top');return;}const sd=document.querySelector('.side'),v=typeof navNarrow==='function'&&navNarrow()&&sd&&getComputedStyle(sd).position==='sticky'?sd.offsetHeight:0;if(m.style.getPropertyValue('--cx-top')!==v+'px')m.style.setProperty('--cx-top',v+'px');}
render=(f=>function(){const r=f.apply(this,arguments);try{cxTopSet();}catch(e){}return r;})(render);
{let t=0;window.addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{try{cxTopSet();}catch(e){}},120);});}
/* the game's search over a drawer: the drawer gives way (it is modal, and the search is drawn beneath it) */
navQjOpen=(f=>function(){if(S.view==='cities'&&(S.cxBp||S.cityOpen)&&document.getElementById('cx-drw')){S.cxBp=null;S.cityOpen=null;S.cxMenu=null;render();}return f.apply(this,arguments);})(navQjOpen);
/* the scenes on the cards are drawn once each, and again only when the card's size, the theme or the city changes */
cxSkyDraw=(f=>function(cv,ct,T){
  const w=cv.parentElement;if(!w)return;const sig=[w.clientWidth,w.clientHeight,getComputedStyle(document.documentElement).getPropertyValue('--sheet').trim(),ct.done.length,ct.prog.length,ct.active?1:0,Math.floor(Date.now()/600000)].join('|');
  const dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.closest('.cx-card')&&cv.dataset.sig===sig&&cv.width===Math.round(w.clientWidth*dpr))return;
  const r=f.apply(this,arguments);cv.dataset.sig=sig;return r;
})(cxSkyDraw);
/* every key in one list: the Cities page's own */
keysHTML=(f=>function(){const h=f.apply(this,arguments),K=s=>`<kbd>${s}</kbd>`,row=(k,t)=>`<tr><th scope="row">${k}</th><td>${t}</td></tr>`;
  return h.replace('<table class="keys-t"><caption>A map',`<table class="keys-t"><caption>The Cities page</caption><tbody>${row(K('F'),'Find a building, a city or a colour')}${row(K('U'),'Upgrades in every city')}${row(K('[')+' '+K(']'),'The city before or after')}${row(K('B'),'Build in the open city')}${row(K('1')+'–'+K('4'),'Buildings, People, Defence, More')}${row(K('Esc'),'Close a building’s panel or the plans')}</tbody></table><table class="keys-t"><caption>A map`);})(keysHTML);


/* Help > Cities and buildings: the page's three views, the keys, and the matters' pace */
helpPage=(f=>function(n,body,secs){
  try{
    if(body&&typeof body.cities==='string'&&!/cx-help-v/.test(body.cities))
      body.cities=body.cities.replace(/<p class="help-go">/,
        `<p class="cx-help-v"><b>The Cities page.</b> With two or more cities it opens on <b>All cities</b>: one line of what needs you (matters, idle builders, empty blocks, cities with no mayor), the stockpile, the construction queue folded to one line, and your cities as cards, to sort and filter or to see as a table. A card opens its city: the list of cities stays beside it, the name bar and its four tabs (Buildings, People, Defence, More) stay at the top, and the buildings are tiles in their upgrade colours. A tile's button starts its next upgrade, or queues it while the city's upgrade crew is busy; the tile itself opens the building's panel with everything else. <b>Build…</b> opens the plans, the best three for the city first. The gold <b>↑</b> block beside the search opens <b>Upgrades</b>: every building in every city that can take its next upgrade or a retool, to start one by one, choose several at once, or fill the queue with the cheapest in each city. <b>Available now</b> hides every one that cannot be ordered at this moment; the other filters keep one city, a building or a group of them, colours, a tier, or a longest work time. <b>Choose all shown</b> ticks every one the filters leave, to order together: free crews start first, the rest fill the queue. Keys: <b>F</b> find, <b>U</b> upgrades, <b>[</b> and <b>]</b> the city before and after, <b>B</b> build, <b>1</b> to <b>4</b> the tabs, <b>Esc</b> closes a panel. The page remembers the city and tab you had open.</p><p class="cx-help-m"><b>Matters with many cities.</b> A city brings a matter every one to three days. Past five cities each city's matters come further apart, in step with how many cities you hold, so a nation hears of about two or three a day however large it grows. <b>Let the councils decide all</b>, on the matters waiting, gives each the answer that costs nothing, as its council would after two days.</p><p class="help-go">`);
  }catch(e){}
  return f.apply(this,arguments);
})(helpPage);
for(const [k,v] of Object.entries({'Needs you':'À faire','Nothing needs you':'Rien à faire','Idle builders':'Bâtisseurs inactifs','Empty blocks':'Blocs vides','No mayor':'Sans maire','Queue full':'File pleine','Found a city':'Fonder une ville','Your cities':'Vos villes','Cards':'Cartes','Table':'Tableau','All':'Toutes','Upgrades':'Améliorations','Tiles':'Tuiles','List':'Liste','Build…':'Construire…','Best here':'Le mieux ici','Sort':'Trier','By kind':'Par type','Quickest':'Le plus rapide','Cheapest':'Le moins cher','More':'Plus','Let the councils decide':'Laisser décider les conseils','Not now':'Pas maintenant','What they give you':'Ce qu’ils vous apportent','Makes a day':'Produit par jour','Matter':'Affaire','None waiting':'Aucune en attente','Upgrade crew':'Équipe des améliorations','Masons':'Maçons','Builders':'Bâtisseurs','Retools':'Rééquipements','City':'Ville','All cities':'Toutes les villes','Cheapest first':'Le moins cher d’abord','Quickest first':'Le plus rapide d’abord','Lowest colour first':'Couleur la plus basse d’abord','By city':'Par ville','Most expensive first':'Le plus cher d’abord','Highest colour first':'Couleur la plus haute d’abord','Available now':'Disponibles maintenant','Can start now':'Peuvent commencer','Can be queued':'À mettre en file','Not available':'Indisponibles','More filters':'Plus de filtres','Clear filters':'Effacer les filtres','Choose all shown':'Choisir tout ce qui est affiché','Choose none':'Ne rien choisir','Building':'Bâtiment','All buildings':'Tous les bâtiments','Tier':'Niveau','Any tier':'Tous les niveaux','Work time':'Durée des travaux','Any length':'Toutes les durées','Up to 4 hours':'Jusqu’à 4 heures','Up to 8 hours':'Jusqu’à 8 heures','Up to 12 hours':'Jusqu’à 12 heures','Up to 24 hours':'Jusqu’à 24 heures','Up to 48 hours':'Jusqu’à 48 heures','Purple':'Violet','Only what I can afford':'Seulement ce que je peux payer','← All cities':'← Toutes les villes'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
for(const [k,v] of Object.entries({'Village':'Village','Small Town':'Petit bourg','Great City':'Grande ville','Megalopolis':'Mégalopole','World City':'Ville-monde','Title':'Titre','Title, biggest first':'Titre, le plus grand d’abord','Title, smallest first':'Titre, le plus petit d’abord'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CXV=()=>({CXV_KEY,CXV_TABS,cxvInit,cxvLand,cxvSave,cxvPrefs,cxUpRows,cxUpFilt,cxUpShown,cxUpState,cxUpTry,cxUpPage,cxUpBulk,cxUpFill,cxQNext,cxTile,cxGlance,cxBestHere,cxCouncilAll,cxNeedsLine,cxQLine,cxStockSlim,cxCostIco,cxGainSum,cxPaceK,cxPaceOf,cxPaceAt,cxPaceClean,cxPaceWords,CX_PACE_N});}catch(e){}
