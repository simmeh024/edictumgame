/* ───────── provinces: what their leaders are called (11 December 2026) ─────────
   A player's suggestion: having renamed the provinces duchies, call their governors dukes and duchesses.
   All optional on the record, so one without them reads exactly as before (governors, a civil-service council):
     P.lt   the leaders' title: a key of PRV_LT, or 'x' for the player's own (P.lx); absent: Governor
     P.lx   the player's own title [form, other form?], each 2 to 24 letters
     P.cs   the council: 'c' a court (Chamberlain, Marshal, Steward), 'v' the civil service (Treasurer, Constable,
            Planner); absent: a court under a noble title, the civil service otherwise
     P.lto  the noble title an edict abolished (the edict that restores it reads it)
     q.lt   one division's own title, over P.lt (a key of PRV_LT, or 'x')
     q.pg   the last governor to leave office there, so a noble's heir can follow
     g.x    'm' or 'f': which form of a paired title (Duke or Duchess); absent: guessed from the first name
     g.h    the one this governor is heir to (noble titles; shown, no effect)
     g.lf   1: holds the title for life (an edict): cannot be replaced, dismissed or sacked, and aims 10 more loyal
   Words: f the forms [first, other], p their plurals, st the formal style before the name, o the office, n noble. */
const PRV_LT={
  gov:{f:['Governor'],p:['Governors'],st:['The Honourable'],o:'governorship'},
  prefect:{f:['Prefect'],p:['Prefects'],st:['The Honourable'],o:'post'},
  admin:{f:['Administrator'],p:['Administrators'],st:['The Honourable'],o:'post'},
  commissioner:{f:['Commissioner'],p:['Commissioners'],st:['The Honourable'],o:'post'},
  minpres:{f:['Minister-President'],p:['Minister-Presidents'],st:['The Honourable'],o:'post'},
  landammann:{f:['Landammann'],p:['Landammanns'],st:['The Honourable'],o:'post'},
  reeve:{f:['Reeve'],p:['Reeves'],st:['The Worshipful'],o:'post'},
  voivode:{f:['Voivode'],p:['Voivodes'],st:['The Honourable'],o:'post'},
  ban:{f:['Ban'],p:['Bans'],st:['The Honourable'],o:'post'},
  satrap:{f:['Satrap'],p:['Satraps'],st:['The Exalted'],o:'post'},
  emir:{f:['Emir','Emira'],p:['Emirs','Emiras'],st:['His Highness','Her Highness'],o:'title',n:1},
  count:{f:['Count','Countess'],p:['Counts','Countesses'],st:['The Right Honourable'],o:'title',n:1},
  earl:{f:['Earl','Countess'],p:['Earls','Countesses'],st:['The Right Honourable'],o:'title',n:1},
  baron:{f:['Baron','Baroness'],p:['Barons','Baronesses'],st:['The Right Honourable'],o:'title',n:1},
  margrave:{f:['Margrave','Margravine'],p:['Margraves','Margravines'],st:['The Right Honourable'],o:'title',n:1},
  palatine:{f:['Count Palatine','Countess Palatine'],p:['Counts Palatine','Countesses Palatine'],st:['The Right Honourable'],o:'title',n:1},
  duke:{f:['Duke','Duchess'],p:['Dukes','Duchesses'],st:['His Grace','Her Grace'],o:'title',n:1},
  prince:{f:['Prince','Princess'],p:['Princes','Princesses'],st:['His Serene Highness','Her Serene Highness'],o:'title',n:1}
};
/* the title that suits each word for a division, offered when the word changes */
const PRV_TDEF={p:'gov',s:'gov',c:'count',k:'landammann',f:'prefect',d:'prefect',o:'gov',h:'reeve',u:'duke',l:'minpres',e:'earl',m:'margrave',b:'baron',a:'palatine',v:'voivode',i:'emir',t:'satrap',n:'ban',r:'admin'};
const PRV_COURT=[['Chamberlain','Raises the province’s revenue'],['Marshal','Runs the provincial police'],['Steward','Plans roads and building sites']];
/* first names that read as a woman's, and those that could be either (a coin from the name decides); the rest read as a man's */
const PRV_FEM=new Set(('Ada Celeste Esme Greta Ines Mei Odile Rosalind Tamsin Vesna Ximena Zofia Amara Chiara Elif Gwendolyn Imogen Katya Marisol Ottilie Rhiannon Thandiwe Wilhelmina Yara Beatrix Delphine Hester Juniper Philippa '+
  'Dot Edie Gwen Ivy Kath Mabel Olive Queenie Tilly Vera Maisie Astrid Dagny Freya Hilde Ingrid Kari Oddny Ragnhild Sigrid Vigdis Solveig Brita Anja Darya Galina Mila Oksana Raisa Tuuli Yelena Aino Liisa Zoya '+
  'Aisling Ciara Eilidh Grainne Iona Kerra Loveday Morwenna Niamh Siobhan Una Mairi Bryony Anneliese Elke Gerda Ilse Katrin Margit Petra Sabine Ursula Vreni Heidi Brigitte '+
  'Amira Dalia Ghada Jamila Layla Nadia Parisa Rania Yasmin Zahra Leila Soraya Belle Dolly Fern Hattie Josie Mae Nell Pearl Tess Clementine Dana Gulnara Khulan Oyuna Saule Tsetseg Aruzhan Dinara Moldir Sarnai Zhanna '+
  'Alessandra Carla Elena Giulia Marisa Ornella Rosa Teresa Valeria Franca Pia Ana Daniela Fernanda Iara Lucia Paula Sonia Vitoria Jandira Aolani Lani Moana Tiare Losa Mere Leilani Pua Talia Hina '+
  'Amandine Celestine Eloise Gaelle Lucienne Noemie Olympe Rosalie Severine Victorine Zelie Mireille Chalida Dewi Hanh Intan Malai Putri Siti Ayu Kanya Nok Wulan Aiko Emi Naoko Hana Kana Mio Saki Yui Chiyo Noriko '+
  'Dolma Yangchen Despina Eleni Ioanna Maria Ourania Rena Thalia Vasso Xenia Zoe Katerina Dimitra Fotini Anouk Eline Femke Lotte Roos Sanne Joke Fenna Marieke Tjitske').split(' '));
const PRV_AMB=new Set(('Kiri Quinn Noor Clem Nikita Sasha Friedl Hansi Enkhjin Ika Keala Manaia Nalu Sefa Vai Kai Anh Bao Linh Niran Thanh Minh Haru Ren Sora Yuki Jun Asahi '+
  'Ang Dawa Karma Lhakpa Mingma Nima Pasang Pema Sonam Tashi Tenzin Dechen Jamyang Ngawang Phurba Rinzin Chime Kunga Tsering Alexis').split(' '));
function prvSexOf(g){
  if(!g)return 'm';if(g.x==='m'||g.x==='f')return g.x;
  const f=String(g.nm||'').split(' ')[0];return PRV_FEM.has(f)?'f':PRV_AMB.has(f)?(hash('pvx:'+g.nm)%2?'f':'m'):'m';
}
const prvA=w=>(/^[aeiou]/i.test(w)?'an ':'a ')+w;
const prvPl=w=>/(s|x|z|ch|sh)$/i.test(w)?w+'es':/[^aeiou]y$/i.test(w)?w.slice(0,-1)+'ies':w+'s';
function prvLtX(P){const x=P&&P.lx;if(!Array.isArray(x)||!x[0])return null;const f=x[1]?[x[0],x[1]]:[x[0]];return {f,p:f.map(prvPl),st:null,o:'post',own:1};}
const prvLtOk=(P,k)=>k==='x'?!!prvLtX(P):!!(k&&PRV_LT[k]);
/* the key in force for a division (q), or for the nation (no q) */
function prvLtKey(n,q){const P=n&&n.prov;if(!P)return 'gov';if(q&&q.lt&&prvLtOk(P,q.lt))return q.lt;return P.lt&&prvLtOk(P,P.lt)?P.lt:'gov';}
function prvLtDef(n,q){const k=prvLtKey(n,q);return k==='x'?prvLtX(n.prov):PRV_LT[k];}
const prvLtNoble=(n,q)=>!!prvLtDef(n,q).n;
/* the title of a division's governor (Duchess), any holder (Duke or Duchess), all of them (Dukes and Duchesses) */
function prvLtOf(n,q,g){const d=prvLtDef(n,q);g=g===undefined?q&&q.g:g;return d.f.length>1&&g&&prvSexOf(g)==='f'?d.f[1]:d.f[0];}
const prvLtAny=(n,q)=>prvLtDef(n,q).f.join(' or ');
const prvLtAll=(n,q)=>prvLtDef(n,q).p.join(' and ');
/* do the divisions differ in title (one led by a Prince), or does a title come in two forms? Then tables name it */
const prvLtMixed=n=>{const P=n&&n.prov;return !!(P&&Array.isArray(P.l)&&P.l.some(q=>q.lt&&prvLtKey(n,q)!==prvLtKey(n)));};
function prvLtHead(n){return prvLtMixed(n)||prvLtDef(n).f.length>1?'Led by':prvLtDef(n).f[0];}
function prvLtName(n,q,g){if(!g)return 'None';const t=prvLtMixed(n)||prvLtDef(n).f.length>1?prvLtOf(n,q,g)+' ':'';return t+g.nm+(g.ac?' (acting)':'');}
/* her grace, in full: "Her Grace Ada Drummond, Duchess of Westmark" */
function prvLtFull(n,q,g){const d=prvLtDef(n,q),s=d.st?(d.st.length>1&&prvSexOf(g)==='f'?d.st[1]:d.st[0]):'';return (s?s+' ':'')+g.nm+', '+prvLtOf(n,q,g)+' of '+q.nm;}
const prvCourt=n=>{const c=n&&n.prov&&n.prov.cs;return c==='c'?true:c==='v'?false:prvLtNoble(n);};
const prvCouncil=n=>prvCourt(n)?PRV_COURT:PRV_COUNCIL;
/* the division a log line names, to give its leader the title it has now */
const prvByName=(n,nm)=>(n&&n.prov&&Array.isArray(n.prov.l)?n.prov.l.find(q=>q.nm===nm):null)||null;
function prvLtLog(n,pnm,gnm){const q=prvByName(n,pnm),g=q&&q.g&&q.g.nm===gnm?q.g:{nm:gnm||''};return prvLtOf(n,q,g);}

/* the record: keep the new fields, drop what does not fit */
const PRV_LXRE=/^[A-Za-zÀ-ÖØ-öø-ÿ’'. -]{2,24}$/;
const prvLxText=v=>{const s=czText(v,24);return PRV_LXRE.test(s)&&/[A-Za-zÀ-ÿ]{2}/.test(s)?s:'';};
NORM_HOOKS.push((n,d)=>{
  const P=n&&n.prov,D=d&&d.prov;if(!P||!D||typeof D!=='object')return;
  if(Array.isArray(D.lx)){const a=prvLxText(D.lx[0]),b=a?prvLxText(D.lx[1]):'';if(a)P.lx=b&&b.toLowerCase()!==a.toLowerCase()?[a,b]:[a];}
  if(typeof D.lt==='string'&&D.lt!=='gov'&&prvLtOk(P,D.lt))P.lt=D.lt;
  if(D.cs==='c'||D.cs==='v')P.cs=D.cs;
  if(typeof D.lto==='string'&&PRV_LT[D.lto]&&PRV_LT[D.lto].n)P.lto=D.lto;
  const by=new Map((Array.isArray(D.l)?D.l:[]).filter(x=>x&&typeof x==='object').map(x=>[x.id,x]));
  for(const q of P.l){const x=by.get(q.id);if(!x)continue;
    if(typeof x.lt==='string'&&prvLtOk(P,x.lt))q.lt=x.lt;
    const pg=czText(x.pg,40);if(pg)q.pg=pg;
    const g=q.g,xg=x.g;if(g&&xg&&typeof xg==='object'){if(xg.x==='m'||xg.x==='f')g.x=xg.x;const h=czText(xg.h,40);if(h)g.h=h;if(xg.lf===1&&!g.ac)g.lf=1;}}
});

/* a noble's heir: the first of three candidates shares the surname of the one leaving (or the last to leave) */
prvCands=(f=>function(n,q,role){
  const L=f.apply(this,arguments);
  if(role==='g'&&L[0])try{
    const pre=q.g&&!q.g.ac?q.g.nm:q.pg;
    if(pre&&prvLtNoble(n,q)){const w=pre.split(' '),sur=w.slice(1).join(' '),first=L[0].nm.split(' ')[0];
      if(sur){L[0].nm=czText(first+' '+sur+(first===w[0]?' the Younger':''),40);L[0].h=pre;}}
  }catch(e){}
  return L;
})(prvCands);
const prvLife=g=>!!(g&&g.lf&&!g.ac);
prvLoyAim=(f=>function(n,p,N){const v=f.apply(this,arguments);return prvLife(p&&p.q&&p.q.g)?clamp(v+10,5,95):v;})(prvLoyAim);

/* ── choosing them (Customise, and the division's own panel) ── */
PRV.ui.lto=null;PRV.ui.lxo=false;
function prvSetLt(k){
  const n0=S.nation;if(!n0||!n0.prov)return;
  if(k==='x'&&!prvLtX(n0.prov)){PRV.ui.lxo=true;render();const i=document.getElementById('prv-lx-a');if(i)i.focus();return;}
  if(!prvLtOk(n0.prov,k))return;const n=clone(n0);if(k==='gov')delete n.prov.lt;else n.prov.lt=k;delete n.prov.lto;
  PRV.ui.lto=null;PRV.ui.lxo=false;commit(n);render();
  toast(`The leaders of ${prvLow(prvT2(n))} are now ${prvLow(prvLtAll(n))}.`);
}
function prvSetLx(a,b){
  const n0=S.nation;if(!n0||!n0.prov)return;a=prvLxText(a);b=b?prvLxText(b):'';
  if(!a){toast('A title needs 2 to 24 letters (spaces, hyphens and apostrophes are fine).');return;}
  const n=clone(n0);n.prov.lx=b&&b.toLowerCase()!==a.toLowerCase()?[a,b]:[a];n.prov.lt='x';delete n.prov.lto;
  PRV.ui.lxo=false;PRV.ui.lto=null;commit(n);render();toast(`The leaders of ${prvLow(prvT2(n))} are now ${prvLtAll(n)}.`);
}
function prvSetCs(v){const n0=S.nation;if(!n0||!n0.prov||(v!=='c'&&v!=='v'))return;const n=clone(n0);if((v==='c')===prvLtNoble(n))delete n.prov.cs;else n.prov.cs=v;commit(n);render();}
/* a new word offers its own title, once, without forcing it */
prvSetTerm=(f=>function(t){const k0=S.nation&&S.nation.prov?prvLtKey(S.nation):'gov';f.apply(this,arguments);const n=S.nation;
  if(n&&n.prov&&n.prov.term===t&&PRV_TDEF[t]&&PRV_TDEF[t]!==k0&&n.prov.lt!=='x'){PRV.ui.lto=t;render();}else if(PRV.ui.lto){PRV.ui.lto=null;render();}})(prvSetTerm);
function prvSetLtQ(id,k){
  prvEdit((n,P)=>{const q=P.l.find(v=>v.id===id);if(!q)return 'That division no longer exists.';
    if(!k||k===prvLtKey(n))delete q.lt;else if(prvLtOk(P,k))q.lt=k;else return '';return '';},'');
}
function prvSetSex(id,x){if(x!=='m'&&x!=='f')return;prvEdit((n,P)=>{const q=P.l.find(v=>v.id===id);if(!q||!q.g)return '';q.g.x=x;return '';},'');}
/* ending a life title: the governor keeps the seat, but is 20 less loyal and the others 4 */
function prvLifeEnd(id){
  let msg='';
  prvEdit((n,P,T,i)=>{const q=P.l.find(v=>v.id===id);if(!q||!prvLife(q.g))return '';const now=Date.now(),N=prvPops(T,prvNatWith(T,i,P));
    for(const p of N.prov){if(!p.q.g||p.q.g.ac)continue;const v=prvLoy(n,p,N,now),r=P.l.find(v2=>v2.id===p.id);if(!r||!r.g)continue;r.g.lo=clamp(Math.round(v-(p.id===id?20:4)),0,100);r.g.t=now;}
    delete q.g.lf;msg=`${q.g.nm} no longer holds the title for life, and can be replaced like any other ${prvLow(prvLtOf(n,q))}.`;return '';});
  if(msg){PRV.ui.msg=msg;render();}
}

/* the Customise rows: the title, the player's own, and the council */
function prvLtCzRows(n){
  const P=n.prov;if(!P)return '';const k=prvLtKey(n),court=prvCourt(n),t2=prvLow(prvT2(n)),x=prvLtX(P);
  const offer=PRV.ui.lto&&PRV_TDEF[PRV.ui.lto]&&PRV_TDEF[PRV.ui.lto]!==k?PRV_LT[PRV_TDEF[PRV.ui.lto]]:null;
  const lx=PRV.ui.lxo||k==='x'?`<form class="name-row prv-lx" id="prv-lx-form" novalidate><label class="u-sr" for="prv-lx-a">Your own title</label><input class="input" id="prv-lx-a" maxlength="24" placeholder="Lord Protector" value="${esc(x?x.f[0]:'')}" autocomplete="off"><label class="u-sr" for="prv-lx-b">Its other form, if it has one</label><input class="input" id="prv-lx-b" maxlength="24" placeholder="Other form (optional)" value="${esc(x&&x.f[1]?x.f[1]:'')}" autocomplete="off"><button class="btn ghost" type="submit">Use it</button></form>`:'';
  return `<div class="cz-drow"><span class="cz-dl" id="prv-cz-l">Led by</span><div><div class="seg cz-seg prv-terms prv-lts" role="group" aria-labelledby="prv-cz-l">${Object.keys(PRV_LT).map(j=>`<button type="button" id="prv-cz-l-${j}" class="seg-b${k===j?' on':''}" data-act="prv-lt" data-v="${j}" aria-pressed="${k===j}">${esc(PRV_LT[j].f.join(' · '))}</button>`).join('')}<button type="button" id="prv-cz-l-x" class="seg-b${k==='x'?' on':''}" data-act="prv-lt" data-v="x" aria-pressed="${k==='x'}">${x?esc(x.f.join(' · ')):'Your own…'}</button></div>
    ${offer?`<p class="hint prv-lt-offer" role="status">Lead your ${esc(t2)} with ${esc(prvLow(offer.p.join(' and ')))} as well? <button type="button" class="linkish" id="prv-lt-yes" data-act="prv-lt" data-v="${PRV_TDEF[PRV.ui.lto]}">Yes, call them ${esc(offer.p.join(' and '))}</button> · <button type="button" class="linkish" id="prv-lt-no" data-act="prv-lt-keep">Keep ${esc(prvLtAll(n))}</button></p>`:''}
    ${lx}<p class="hint">${PRV_TDEF[P.term]&&PRV_TDEF[P.term]!==k?`The usual title for ${esc(t2)}: ${esc(PRV_LT[PRV_TDEF[P.term]].f.join(' or '))}. `:''}A title with two forms (Duke or Duchess) follows each leader, and you can switch it on their card. One ${esc(prvLow(prvT1(n)))} may have a title of its own, chosen on its panel.</p></div></div>
    <div class="cz-drow"><span class="cz-dl" id="prv-cz-c">Councils</span><div class="seg cz-seg" role="group" aria-labelledby="prv-cz-c"><button type="button" id="prv-cz-c-v" class="seg-b${court?'':' on'}" data-act="prv-cs" data-v="v" aria-pressed="${!court}">Civil service</button><button type="button" id="prv-cz-c-c" class="seg-b${court?' on':''}" data-act="prv-cs" data-v="c" aria-pressed="${court}">Court</button></div></div>`;
}
/* the division's panel: its leader's form, a title of its own, and a life title */
function prvLtSideHTML(n,q){
  const g=q.g,d=prvLtDef(n,q),k=prvLtKey(n,q),own=!!q.lt,P=n.prov,x=prvLtX(P),t1=prvLow(prvT1(n));
  const opts=Object.keys(PRV_LT).map(j=>[j,PRV_LT[j].f.join(' or ')]).concat(x?[['x',x.f.join(' or ')]]:[]);
  const sx=g&&d.f.length>1?`<div class="seg prv-gx" role="group" aria-label="${esc(g.nm)} is styled"><button type="button" class="seg-b${prvSexOf(g)==='m'?' on':''}" id="prv-gx-m" data-act="prv-gx" data-id="${q.id}" data-v="m" aria-pressed="${prvSexOf(g)==='m'}">${esc(d.f[0])}</button><button type="button" class="seg-b${prvSexOf(g)==='f'?' on':''}" id="prv-gx-f" data-act="prv-gx" data-id="${q.id}" data-v="f" aria-pressed="${prvSexOf(g)==='f'}">${esc(d.f[1])}</button></div>`:'';
  const life=prvLife(g)?`<p class="hint prv-life">${esc(g.nm)} holds the ${esc(d.o==='title'?'title':prvLow(d.f[0])+'’s seat')} for life: no one can replace, dismiss or sack them, and they are 10 points more loyal. <button type="button" class="linkish small" id="prv-life-end" data-act="prv-life-end" data-id="${q.id}">End the life title…</button></p>`:'';
  return `${sx}${g&&!g.ac?`<p class="prv-full">${esc(prvLtFull(n,q,g))}</p>`:''}${g&&g.h?`<p class="hint prv-heir">Heir of ${esc(g.h)}.</p>`:''}${life}
    <div class="prv-ltq"><label class="hint" for="prv-ltq">Title in ${esc(q.nm)}</label> <select class="input" id="prv-ltq" data-id="${q.id}"><option value=""${own?'':' selected'}>Same as the other ${esc(prvLow(prvT2(n)))} (${esc(prvLtAny(n))})</option>${opts.filter(([j])=>j!==prvLtKey(n)).map(([j,l])=>`<option value="${j}"${own&&k===j?' selected':''}>${esc(l)}</option>`).join('')}</select></div>`;
}
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='prv-lt'){prvSetLt(el.dataset.v);return;}
  if(a==='prv-lt-keep'){PRV.ui.lto=null;render();return;}
  if(a==='prv-cs'){prvSetCs(el.dataset.v);return;}
  if(a==='prv-gx'){prvSetSex(+el.dataset.id,el.dataset.v);return;}
  if(a==='prv-life-end'){const q=S.nation&&S.nation.prov&&S.nation.prov.l.find(v=>v.id===+el.dataset.id);if(q&&q.g&&confirm(`End ${q.g.nm}’s life title? They will be 20 points less loyal, and the others 4.`))prvLifeEnd(q.id);return;}
});
document.addEventListener('change',e=>{const el=e.target;if(el&&el.id==='prv-ltq')prvSetLtQ(+el.dataset.id,el.value);});
document.addEventListener('submit',e=>{const f=e.target;if(!f||f.id!=='prv-lx-form')return;e.preventDefault();const a=document.getElementById('prv-lx-a'),b=document.getElementById('prv-lx-b');prvSetLx(a?a.value:'',b?b.value:'');});

/* ── edicts about the titles: abolish them, restore them, a title for life ── */
function prvLtEdictOk(n,w){
  try{if(!prvOnRec(n))return false;const P=n.prov;
    if(w==='abolish')return provinces(n)>=2&&prvLtKey(n)!=='x'&&prvLtNoble(n);
    if(w==='restore')return !!P.lto&&prvLtKey(n)==='gov';
    if(w==='life'){if(provinces(n)<2||!prvLtNoble(n))return false;const p=prvIssueP(n,'prv-title-life'),q=p&&P.l.find(v=>v.id===p.id);return !!(q&&q.g&&!q.g.ac&&!q.g.lf&&prvLtNoble(n,q));}
  }catch(e){}
  return false;
}
function prvLtEffect(n,w,iss){
  const P=n&&!n.npc&&n.prov;if(!P)return;const t2=prvT2(n);
  if(w==='abolish'&&prvLtNoble(n)&&prvLtKey(n)!=='x'){const was=prvLtAll(n);P.lto=prvLtKey(n);delete P.lt;delete P.cs;for(const q of P.l){if(q.lt&&PRV_LT[q.lt]&&PRV_LT[q.lt].n)delete q.lt;if(q.g)delete q.g.lf;}PRV.notes.push([prvT1(n),`The ${prvLow(was)} of your ${prvLow(t2)} are governors again.`]);}
  else if(w==='restore'&&P.lto&&PRV_LT[P.lto]){P.lt=P.lto;delete P.lto;PRV.notes.push([prvT1(n),`The leaders of your ${prvLow(t2)} are ${prvLow(prvLtAll(n))} again.`]);}
  else if(w==='life'){const p=prvIssueP(n,iss),q=p&&P.l.find(v=>v.id===p.id);if(q&&q.g&&!q.g.ac){q.g.lf=1;PRV.notes.push([prvT1(n),`${q.g.nm} is ${prvLtOf(n,q)} of ${q.nm} for life.`]);}}
}
applyEffects=(f=>function(n,e){const r=f.apply(this,arguments);if(e&&typeof e.plt==='string'&&n&&!n.npc)try{prvLtEffect(n,e.plt,PRV.iss);}catch(err){}return r;})(applyEffects);

/* the browser tests' window (EDICTUM_PROBE.LT) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.LT={PRV_LT,PRV_TDEF,PRV_COURT,prvLtOf,prvLtAny,prvLtAll,prvLtKey,prvLtFull,prvSexOf,prvCouncil,prvLtEdictOk,prvLife,
  answer:(id,o)=>answer(id,o),fill:(t,x)=>fill(t,S.nation,x),skTarget:id=>skTarget(S.nation,ISSUE_BY_ID[id]),issue:id=>ISSUE_BY_ID[id],
  cands:id=>{const q=S.nation.prov.l.find(v=>v.id===id);return q?prvCands(S.nation,q,'g'):[];}};}catch(e){}
/* the titles’ three edicts: drawn at random once a nation has titles (see prvLtEdictOk), pushed after every other edict at the end of the page so no edict’s number moves */
const PLT_ISSUES=[
{id:'prv-title-abolish',c:'gov',w:2,t:'Titles for Teapots',req:n=>prvLtEdictOk(n,'abolish'),q:'Every {PTERM} of {N} is led by one of its {GTPL}, and some of them have started to act the part. {GT} {GOV} of {PROV} now travels with a herald, a velvet cushion and an assistant whose only job is to open doors. A petition signed by 400,000 citizens asks parliament to abolish the titles and call them all governors again.',o:[
 {t:'“Nobody in {N} is born better than anybody else, whatever their hat says,” says civil rights campaigner Ottoline Ferreira-Nash. “Abolish the titles. A governor is a public servant, not a family heirloom.”',e:{civil:2,equal:2,culture:-2,cons:-2,plt:'abolish',prov:{loy:-6}},fx:'the old titles of {N} have been abolished, and the velvet cushion of {PROV} sold at auction for 3,000 {Cs}'},
 {t:'“The titles are older than parliament and cost nothing,” says Interior Minister {INT}. “Tourists love them, the {GTPL} love them, and the herald has a mortgage. Keep them.”',e:{cons:2,culture:2,tour:1,equal:-1,prov:{loy:4}},fx:'the titles stay, and the herald of {PROV} has been given a louder trumpet'},
 {t:'“Keep the names and lose the fuss,” says constitutional historian Dr. Benedikt Achterberg-Lowe. “Let every {GTL} keep the title, but open their own doors and carry their own cushion.”',e:{equal:1,culture:1,weird:1},fx:'the {GTPL} of {N} keep their titles and open their own doors, and the cushion of {PROV} is now in a museum'}]},
{id:'prv-title-restore',c:'culture',w:2,t:'The Old Titles',req:n=>prvLtEdictOk(n,'restore'),q:'Since {N} abolished its old titles, the souvenir shops of {CAP} have sold out of mugs printed with the arms of the {GTXPL}, coach tours still stop outside their old residences, and Governor {GOV} of {PROV} has been seen practising a bow in a shop window. The Heritage Society wants the titles back.',o:[
 {t:'“A title costs nothing and is worth a fortune in postcards,” says Heritage Society chair Lady Philippa Ormesby-Tran. “Bring back the {GTXPL}, the herald and the cushion.”',e:{culture:3,cons:2,tour:2,equal:-2,plt:'restore',prov:{loy:8}},fx:'the old titles are back, and the mug factory in {CAP} has taken on forty new staff'},
 {t:'“We abolished them for a reason,” says Interior Minister {INT}. “Governors govern. Mugs are a matter for the market.”',e:{civil:1,equal:1,cons:-1},fx:'the titles stay abolished, and the mugs now sell as antiques'},
 {t:'“Why give them away?” says Finance Minister {FIN}. “Sell the old titles to anyone who wants one, and let the governors get on with governing.”',e:{wealth:2,corrupt:2,weird:3},fx:'the old titles are on sale at the Treasury; none has sold, but a dentist in {CAP} has bought “Lord of the Car Park”'}]},
{id:'prv-title-life',c:'gov',w:3,t:'For Life, Please',req:n=>prvLtEdictOk(n,'life'),q:'{GT} {GOV} of {PROV} has asked to hold the {GTO} for life, “as the {GTPL} of old did”. In return {GOV} promises loyalty to {CAP} for ever, a new hospital wing, and to stop sending the cabinet framed portraits. Interior Minister {INT} warns that a {GTL} for life can never be replaced, dismissed or sacked.',o:[
 {t:'“Loyalty for ever, and a hospital wing on top,” says {GT} {GOV}, unveiling a model of the wing. “What could possibly go wrong?”',e:{cons:2,culture:1,civil:-1,health:1,plt:'life',prov:{loy:15}},fx:'{GOV} holds the {GTO} of {PROV} for life, and the new hospital wing has a portrait in the lobby'},
 {t:'“Nobody holds public office for life in {N}, however good the portraits,” says Interior Minister {INT}. “The answer is no, politely.”',e:{civil:1,prov:{loy:-8}},fx:'{GOV} still serves at the pleasure of {CAP}, and has sent the cabinet one more portrait, looking hurt'},
 {t:'“Offer ten years,” says constitutional historian Dr. Benedikt Achterberg-Lowe. “Long enough to finish a hospital, short enough to change our minds.”',e:{civil:1,cons:1,prov:{loy:5}},fx:'{GOV} has been promised ten years in {PROV}, and the hospital wing is to open in the ninth'}]}
];
/* provinces: what their leaders are called: end */

/* ── the economy reads the stored effects; the census gets them at each save ── */
cabFx=(f=>function(n){const z=f.apply(this,arguments);if(bfxOff)return z;const fa=prvFa(n);if(fa&&n.prov.on){if(fa.pr)z.prosper+=fa.pr;if(fa.ar)z.army+=fa.ar;if(fa.bu)z.build=clamp(z.build+fa.bu,0.5,1.4);if(fa.cost)z.cost=clamp(z.cost+fa.cost,0.7,1.06);}return z;})(cabFx);
cityState=(f=>function(T){const v=f.apply(this,arguments);try{for(let i=0;i<T.list.length;i++){const x=T.list[i],a=v.agg[i];if(!a||x.npc)continue;const fa=prvFa(x.n),want=fa&&x.n.prov.on&&fa.fd||0,had=a._pfd||0;if(want!==had){a.add.food+=want-had;a._pfd=want;}}}catch(e){}return v;})(cityState);
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.prov)return;let tgt={};
  if(n.prov.on&&n.prov.l.length){try{const T=territory(),i=T.byId[myId()];if(i!==undefined)tgt=prvTarget(n,prvPops(T,prvNatWith(T,i,n.prov)),now);}catch(e){return;}}
  const fa=n.prov.fa||{},out={};
  for(const k of PRV_FAK){const want=tgt[k]||0,had=fa[k]||0;
    if(STATS[k]&&typeof n.s[k]==='number'){if(Math.abs(want-had)<1e-9){if(had)out[k]=had;continue;}const b=n.s[k];n.s[k]=clamp(b+want-had,0,100);const got=Math.round((had+n.s[k]-b)*1000)/1000;if(got)out[k]=got;}
    else if(want)out[k]=want;}
  if(Object.keys(out).length)n.prov.fa=out;else delete n.prov.fa;
});

/* ── the page, the menu and the search words ── */
VIEWS_EXT.provinces=now=>prvView(now);
EXT_PAGES.push('provinces');
NAV_WORDS.provinces='provinces states counties cantons prefectures departments oblasts shires duchies lands governors divisions earldoms marches baronies palatinates voivodeships emirates satrapies banates territories dukes duchesses counts earls barons margraves princes prefects emirs reeves titles leaders';
const PRV_NAV=Object.defineProperty(['provinces','Provinces'],1,{get(){try{return prvT2(S.nation);}catch(e){return 'Provinces';}},enumerable:true});
navGroups=(f=>function(){const g=f.apply(this,arguments);let on=false;try{on=prvOnRec(S.nation);}catch(e){}if(on)return g;for(const x of g)x.items=x.items.filter(it=>it[0]!=='provinces');return g.filter(x=>x.items.length);})(navGroups);
extView=(f=>function(v){let h=f.apply(this,arguments);if(v==='customise')try{h=prvCzInject(h);}catch(e){}return h;})(extView);
go=(f=>function(v){S.cxSeat=null;if(v!=='provinces')Object.assign(PRV.ui,{edit:false,sheet:0,fill:null,tick:null});PRV.ui.msg='';PRV.ui.pick='';PRV.ui.ask=null;PRV.ui.cur=-1;return f.apply(this,arguments);})(go);
NATION_SECTIONS.push(nvTag('land',(x,now)=>prvNationSec(x,now)));
vsAdd('prv',(x,now)=>prvVisitSec(x,now));
factbook=(f=>function(n){const h=f.apply(this,arguments);let r='';try{r=prvFactRow(n);}catch(e){}return r?h.replace(/(<div><dt>Cities<\/dt><dd>[\s\S]*?<\/dd><\/div>)/,'$1'+r):h;})(factbook);

/* ── the bell: a governor who turns disloyal (rare) ── */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||!prvOnRec(n))return [];const T=territory(),i=T.byId[myId()];if(i===undefined)return [];
  const N=prvPops(T,prvNatWith(T,i,n.prov)),out=[];
  for(const p of N.prov){if(!p.cells.length)continue;const t=prvDisloyalAt(n,p,N,now);if(t==null||now-t>14*DAY)continue;
    out.push({t,k:'prov',kl:prvT2(n),txt:`${p.q.g.nm}, ${prvLtOf(n,p.q)} of ${p.nm}, has turned disloyal (loyalty ${Math.round(prvLoy(n,p,N,now))}). Give ${p.nm} more autonomy, or replace the ${prvLow(prvLtOf(n,p.q))}.`,go:'provinces',dl:'prv:'+p.id});}
  return out.slice(0,3);
});

HELP_EXT.push({k:'provinces',t:'Provinces and states',body:n=>{const T2=n?prvT2(n):'Provinces',t1=prvLow(n?prvT1(n):'Province'),t2=prvLow(T2);
  return `<p>Any player nation may divide itself into provinces, or states, counties, cantons, prefectures, departments, oblasts, shires, duchies, lands, earldoms, marches, baronies, palatinates, voivodeships, emirates, satrapies, banates or territories. It is off until you switch it on in <button type="button" class="linkish" data-act="prv-cz">Customise</button>, where you also choose the word, and what their leaders are called: governors, dukes and duchesses, counts, prefects and more, or a title of your own. Switched on, ${esc(prvLow(n&&n.prov?T2:'they'))} get a page of their own in the menu, under Your nation. Switching off hides them and keeps everything.</p>
  <p><b>Borders.</b> Every hex you hold belongs to the ${esc(t1)} whose seat (or old seat) is nearest through your own land, unless you move it by hand. A capital ${esc(t1)} is made round your capital, and a second round your second city if you have one. You may have one for every ${PRV_PER} hexes you hold (up to ${PRV_MAXL}), each with at least ${PRV_MIN} hexes, and each must stay in one piece: moving a hex that would cut one in two is refused. A new ${esc(t1)} divides the one you found it in: it takes the hexes nearer to its seat than to the other’s, and no other border moves. When you merge two, the one that remains keeps the other’s seat as an old seat, so no border moves; when you move a seat, the place it left stays as an old seat for the same reason. You may remove old seats on its Land tab on the ${esc(T2)} page: its borders are then drawn from its seat again, and you see who gains and who loses land before anything changes. New land joins the nearest; lost land leaves; a seat lost in war moves to the nearest hex still held.</p>
  <p><b>People.</b> Each ${esc(t1)} counts the people of its cities, and a share of the countryside by its hexes and what they yield, so together they add up to the nation exactly.</p>
  <p><b>Governors, councils and autonomy.</b> Each ${esc(t1)} has a governor with two traits (a Builder speeds construction, a Farmer adds food from its land, an Iron Fist cuts crime and costs happiness, and so on), and may have a council of a Treasurer, a Constable and a Planner. Council skill gives the usual effect; new appointees also have a profile with a benefit and a drawback. Their effects reach the nation in proportion to the ${esc(t1)}’s share of the people, and all together never move a census figure by more than 2 points. More autonomy brings local happiness and civil rights but costs economy and building speed. Loyalty drifts with autonomy, traits and how the ${esc(t1)} is doing; a disloyal governor’s traits count half. Some edicts name a ${esc(t1)} and its governor, and can sack them, test their loyalty or change their autonomy. A few edicts are about the titles themselves: abolishing them, restoring them, or granting one for life.</p>
  <p><b>Running many of them.</b> The ${esc(T2)} page starts with what needs you, each with its fix. Tick several in the list to change their autonomy, aim or title together, give each an aim to sort its candidates by, and let Fill them appoint the best fit for every empty seat. Rules for new ${esc(t2)} set how each new one starts. Whatever costs loyalty says so before it happens, and Undo takes your changes back.</p>
  <p><b>Flags and arms.</b> Each ${esc(t1)} flies a variant of your own flag or bears a variant of your arms until you design its own from the same patterns, emblems, shields and charges you hold.</p>
  <p><b>On the map.</b> Fine dashed lines mark the borders from mid zoom, and names appear closer in. The Provinces lens colours every player’s ${esc(t2)} in tints of its colour; the tile inspector and the tips name the ${esc(t1)}, its people and its governor.</p>`;}});

/* ── Flock: a governor appointed or sacked, and the day the nation was divided ── */
Object.assign(FK_LOGW,{provon:5,govnew:3,govsack:4});
Object.assign(FKW,{
  provon:['r|{N} is now divided into {K} {TERMS}, each with a governor. {TAG}','b|{K} {TERMS}, one nation. Proud of every one of them. {TAG}','w|{N} has {TERMS} now. I would like mine to be the one with the good bakery. {TAG}','g|More {TERMS}, more governors, more paperwork. {TAG}','e|Devolution in {N}: {K} {TERMS}. Watch where the money goes. {TAG}'],
  govnew:['r|{GOV} is the new {GT} of {PROV}. {TAG}','b|Welcome, {GT} {GOV}! {PROV} is in good hands. {TAG}','w|New {GTL} in {PROV}. {GOV}, the bins go out on Tuesdays. {TAG}','s|Heard {GOV} was the only one who applied. You did not hear it from me. {TAG}'],
  govsack:['r|{GOV} is out as {GT} of {PROV}. {TAG}','s|Did not see {GOV} going. Actually, everyone in {PROV} did. {TAG}','g|Another {GTL} gone in {PROV}. Who pays for the leaving party? {TAG}','w|{GOV} has left {PROV}. The office plant stays. {TAG}']
});

/* ── controls ── */
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='map-fit'&&el.dataset.k==='prov'){e.stopImmediatePropagation();const cv=document.getElementById('prv-cv'),v=prvFitView(cv);if(v){S.mapViews.prov=v;schedule(cv);}return;}
  if(a==='go'&&el.dataset.v==='customise'&&el.closest('li[data-k="prov"]')){e.stopImmediatePropagation();tutGo('customise','','cz-sec-v');return;}
  if(a.slice(0,4)!=='prv-')return;const id=+el.dataset.id;
  if(a==='prv-on'){prvSwitch(el.dataset.v==='1');return;}
  if(a==='prv-term'){prvSetTerm(el.dataset.v);return;}
  if(a==='prv-cz'){tutGo('customise','','cz-sec-v');return;}
  if(a==='prv-go'){PRV.ui.sel=id;PRV.ui.sheet=2;go('provinces');return;}
  if(a==='prv-city'){prvOpenCity(el.dataset.c);return;}
  if(a==='prv-seat-c'){prvSeat(id,+el.dataset.c);return;}
  if(a==='prv-edit'){PRV.ui.edit=!PRV.ui.edit;PRV.ui.ask=null;if(PRV.ui.edit)Object.assign(PRV.ui,{sg:null,sheet:0,fill:null});PRV.ui.msg=PRV.ui.edit?'Editing borders. Choose a tool, then click the map.':'';PRV.ui.hush=1;render();return;}
  if(a==='prv-tool'){PRV.ui.tool=['add','seat','isle'].includes(el.dataset.v)?el.dataset.v:'move';PRV.ui.msg='';render();return;}
  if(a==='prv-pick'){const r=el.dataset.r;PRV.ui.pick=PRV.ui.pick===r?'':r;PRV.ui.ask=null;render();return;}
  if(a==='prv-person-rename'){PRV.ui.ren=el.dataset.r;PRV.ui.msg='';render();const input=document.getElementById('prv-person-'+PRV.ui.ren);if(input){input.focus();input.select();}return;}
  if(a==='prv-person-cancel'){PRV.ui.ren='';render();return;}
  if(a==='prv-appoint'){prvAppoint(id,el.dataset.r,+el.dataset.j);return;}
  if(a==='prv-dismiss-c'){prvDismissC(id,+el.dataset.r);return;}
  if(a==='prv-flag'){prvFlagEdit(id,el.dataset.f,el.dataset.v);return;}
});
document.addEventListener('change',e=>{const el=e.target;if(el&&el.id==='prv-selp'){prvPick(+el.value);render();}});
document.addEventListener('submit',e=>{const f=e.target;if(!f)return;if(f.dataset.prvPerson!==undefined){e.preventDefault();const role=f.dataset.prvPerson,i=document.getElementById('prv-person-'+role);prvRenamePerson(+f.dataset.id,role,i?i.value:'');return;}if(f.id!=='prv-ren-form')return;e.preventDefault();const i=document.getElementById('prv-ren');prvRename(+f.dataset.id,i?i.value:'');});

/* ───────── provinces: suggested borders (11 December 2026) ─────────
   Suggest borders, on the Provinces page, draws a plan for as many divisions as the player asks (up to one for every
   PRV_PER hexes), shows it on the page's own map and saves nothing until Use these (prvSgUse, through prvEdit, so the
   checks, prvPrune, the land credits by peak and the save apply as to any other edit).
   - Add to my map (mode 'add') keeps every seat, old seat and hand-moved hex and only places new seats. Each goes into
     the largest division (by land, or by people not counting its largest city, which a split cannot share) and takes the part of it nearer to the new seat than to its own seats,
     evened out to about half; balanced by cities it goes on the largest city that is no seat yet. No other border
     moves. Fewer than now merges the smallest into a neighbour as Merge does (old seats kept, governor steps down).
   - Redraw everything ('redraw') places every seat again: the capital, then each island of PRV_SG_ISLE hexes or more,
     largest first, then the largest city of whichever division is largest, then plain land; by land or by people the
     borders are evened out (offsets on the distance, prvSgBalance). Each division you have goes to the new one it
     overlaps most (the capital's to the capital's) and keeps its id, name, governor, council, flag and autonomy; the
     rest are new; one left without a match ends and its governor steps down. Hexes moved by hand and old seats are
     cleared. A count that does not fit is tried with one and two fewer (the panel says how many fit).
   - Borders follow the land: a step into hills or mountains, over a river or across a strait costs more
     (prvSgGraph), so lines bend along ranges, rivers and coasts. The record keeps only seats, so a plan's borders are
     saved as hand-moved hexes (P.x) wherever they differ from the nearest seat. A plan needing more than PRV_SG_X of
     them is drawn plainer: first without the evening out, then by the nearest seat alone (plan.plain says which).
   - Try another draws again with a new seed: other cities, hosts and seats among the near-best.
   Every plan passes prvCheck before it is offered.
   Growing (idea 21): n.prm {s,t} (the private half: src/shim.js NX_KEYS) keeps the most divisions the land has ever had
   room for (s) and when that last grew (t). The bell tells of a new step once, for PRV_SG_AGE, while there is still room;
   the first step a record meets (provinces just switched on, or this build's first save) is kept without a word. */
const PRV_SG_X=400,PRV_SG_ISLE=6,PRV_SG_AGE=14*DAY,PRV_SG_IT=24,PRV_SG_BAL=0.04;
const PRV_SG_BY=[['land','Land'],['people','People'],['cities','Cities']],PRV_SG_MODE=[['add','Add to my map'],['redraw','Redraw everything']];
/* the cost of a step between two adjacent hexes of the nation: hills and mountains, and a river between them, cost more */
function prvSgCost(a,b,R){
  let w=1;const t=MAP.T[b];if(t===3)w+=0.6;else if(t===4)w+=2.2;
  if(R)try{if(R.crossing(a,b)!=null)w+=3;else if(R.stream&&R.stream(a,b)!=null)w+=0.6;}catch(e){}
  return w;
}
/* the nation's land as a graph: cells, their index (ix), and for each a flat list [index, cost, …] of its neighbours,
   edge to edge and across the straits that join two divisions (seaLinks), which cost more again */
function prvSgGraph(T,i,cells){
  const ix=new Map();cells.forEach((c,k)=>ix.set(c,k));let R=null;try{R=typeof RIVERS==='function'?RIVERS():null;}catch(e){R=null;}
  const L=seaLinks(T,i),adj=cells.map(()=>[]);
  cells.forEach((c,k)=>{const A=adj[k];
    for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d],j=v>=0?ix.get(v):undefined;if(j!==undefined)A.push(j,prvSgCost(c,v,R));}
    const ls=L.get(c);if(ls)for(const v of ls){const j=ix.get(v);if(j!==undefined)A.push(j,4+0.5*hexDist(c,v));}});
  return {cells,ix,adj};
}
/* grow regions from their seeds over the graph, cheapest first: seeds[r] the seed cells of region r (never taken by
   another), off[r] what region r starts at (a higher start gives it less land); allow, when given, the cells it may
   use. lab: the region of each cell (-1 unreached), dist: its cost from its seed */
function prvSgGrow(G,seeds,off,allow){
  const n=G.cells.length,lab=new Int32Array(n).fill(-1),dist=new Float64Array(n).fill(Infinity),fix=new Int32Array(n).fill(-1),done=new Uint8Array(n),H=[];
  const less=(a,b)=>a[0]<b[0]||(a[0]===b[0]&&(a[1]<b[1]||(a[1]===b[1]&&a[2]<b[2])));
  const push=e=>{H.push(e);let j=H.length-1;while(j){const p=(j-1)>>1;if(!less(H[j],H[p]))break;const t=H[j];H[j]=H[p];H[p]=t;j=p;}};
  const pop=()=>{const top=H[0],last=H.pop();if(H.length){H[0]=last;let j=0;for(;;){const a=2*j+1,b=a+1;let m=j;if(a<H.length&&less(H[a],H[m]))m=a;if(b<H.length&&less(H[b],H[m]))m=b;if(m===j)break;const t=H[j];H[j]=H[m];H[m]=t;j=m;}}return top;};
  seeds.forEach((s,r)=>{for(const k of s)if(k>=0&&fix[k]<0){fix[k]=r;push([off[r]||0,r,k]);}});
  while(H.length){const [d,r,k]=pop();if(done[k])continue;done[k]=1;lab[k]=r;dist[k]=d;
    const A=G.adj[k];for(let q=0;q<A.length;q+=2){const j=A[q];if(done[j]||fix[j]>=0||(allow&&!allow[j]))continue;const nd=d+A[q+1];if(nd<dist[j]-1e-9||(Math.abs(nd-dist[j])<=1e-9&&r<lab[j])){dist[j]=nd;lab[j]=r;push([nd,r,j]);}}}
  /* what the graph does not reach (an island past every strait) goes by straight distance, as prvSplit does */
  for(let k=0;k<n;k++){if(done[k]||(allow&&!allow[k]))continue;let best=-1,bd=Infinity;
    seeds.forEach((s,r)=>{for(const q of s){if(q<0)continue;const d=hexDist(G.cells[k],G.cells[q])+(off[r]||0);if(d<bd){bd=d;best=r;}}});lab[k]=best;dist[k]=bd;}
  return {lab,dist};
}
/* what each cell weighs: one each by land; by people its share of the countryside (as prvPops shares it) and its city */
function prvSgWeights(T,N,cells,by){
  const w=new Float64Array(cells.length).fill(1);if(by!=='people')return w;
  try{const NP=prvPops(T,N),pop=NP&&isFinite(NP.pop)?NP.pop:0;if(!(pop>0))return w;
    const at=new Map();let cs=0;for(const p of NP.prov)for(const x of p.cities||[]){at.set(x.ct.c,(at.get(x.ct.c)||0)+x.pop);cs+=x.pop;}
    const cw=c=>typeof prvCellW==='function'?prvCellW(c):1;let W=0;for(const c of cells)W+=cw(c);const rural=Math.max(0,pop-cs);
    cells.forEach((c,k)=>{w[k]=(W>0?rural*cw(c)/W:0)+(at.get(c)||0);});
    let s=0;for(const v of w)s+=v;if(!(s>0))w.fill(1);else for(let k=0;k<w.length;k++)w[k]=w[k]/s*cells.length;}catch(e){w.fill(1);}
  return w;
}
/* the nation's cities on its own land, largest first: {k (cell index), c, nm, pop} */
function prvSgCities(T,N,G){
  const out=[];try{const NP=prvPops(T,N);for(const p of NP.prov)for(const x of p.cities||[]){const k=G.ix.get(x.ct.c);if(k!==undefined)out.push({k,c:x.ct.c,nm:x.ct.nm||'',pop:x.pop||0});}}catch(e){}
  return out.sort((a,b)=>b.pop-a.pop||a.c-b.c);
}
/* a random pick among the first few of a sorted list (Try another); the first when there is no seed */
function prvSgPick(a,rand,top){if(!a.length)return null;if(!rand)return a[0];const m=Math.min(a.length,top||3);return a[Math.floor(rand()*m)];}
/* the cell of a region nearest its middle (fewest steps to a sample of its cells) */
function prvSgMid(G,ks){
  if(ks.length<3)return ks[0];const st=Math.max(1,Math.floor(ks.length/48)),smp=ks.filter((_,j)=>j%st===0);let best=ks[0],bd=Infinity;
  for(const k of ks){let d=0;for(const q of smp)d+=hexDist(G.cells[k],G.cells[q]);if(d<bd){bd=d;best=k;}}return best;
}
/* is every region big enough (PRV_MIN hexes, or an island of one) and, with the straits, in one piece? */
function prvSgOk(C,lab,m){
  const by=Array.from({length:m},()=>[]);lab.forEach((r,k)=>{if(r>=0)by[r].push(C.G.cells[k]);});
  for(const cs of by){if(cs.length<PRV_MIN&&!(cs.length===1&&prvIslet(C.T,C.i,cs[0])))return false;if(prvPieces(cs,C.T,C.i)>1)return false;}
  return true;
}
/* even out the regions grown from these seeds: offsets move each region's start until each holds about its share of
   its landmass (regions whose seeds stand on one island share it; one alone on its island is left as it is). Seeds
   not on a city (mv) move to the middle of their region in the first rounds. The best plan that passes prvSgOk. */
function prvSgBalance(C,seeds,mv,bal){
  const G=C.G,m=seeds.length,off=new Float64Array(m),I=seaIsles(C.T,C.i),isl=seeds.map(s=>I.id.get(G.cells[s[0]]));
  const grp=new Map();isl.forEach((v,r)=>{if(!grp.has(v))grp.set(v,[]);grp.get(v).push(r);});
  let best=null;
  for(let it=0;it<(bal?PRV_SG_IT:1);it++){
    const g=prvSgGrow(G,seeds,off,null),W=new Float64Array(m),K=new Int32Array(m);g.lab.forEach((r,k)=>{if(r>=0){W[r]+=C.w[k];K[r]++;}});
    let dev=0;const tg=new Float64Array(m);
    /* how uneven: the mean gap from each region's share, a gap counted at most whole (one city of most of the people
       can never be shared out, and must not hide how even the rest are) */
    let nd=0;for(const rs of grp.values()){if(rs.length<2)continue;let s=0,kk=0;for(const r of rs){s+=W[r];kk+=K[r];}const t=s/rs.length;for(const r of rs){tg[r]=t;dev+=Math.min(1,Math.abs(W[r]/(t||1)-1));nd++;}rs.k=kk;}
    dev=nd?dev/nd:0;
    const ok=prvSgOk(C,g.lab,m);
    if(ok&&(!best||dev<best.dev-1e-9))best={lab:g.lab,dev,seeds:seeds.map(s=>s.slice())};
    if(!bal||(ok&&dev<PRV_SG_BAL))break;
    for(const rs of grp.values()){if(rs.length<2)continue;const rad=Math.sqrt((rs.k||rs.length)/rs.length),gain=0.7*rad,lim=2.5*rad;
      /* a region down to its last hexes is never squeezed further, and one below the least is helped to grow */
      for(const r of rs){let d=gain*Math.log(Math.max(W[r],1e-6)/(tg[r]||1));if(K[r]<=PRV_MIN+1&&d>0)d=0;if(K[r]<PRV_MIN)d=Math.min(d,-0.5*gain);off[r]=clamp(off[r]+d,-lim,lim);}}
    if(it<6)for(let r=0;r<m;r++){if(!mv[r])continue;const ks=[];g.lab.forEach((v,k)=>{if(v===r)ks.push(k);});const c=prvSgMid(G,ks);if(c!=null&&!seeds.some((s,q)=>q!==r&&s[0]===c))seeds[r]=[c];}
  }
  return best;
}
/* the plan's record: give every cell the id it should have, as a hand-moved hex wherever the nearest seat would put it
   elsewhere (keep: the hand-moved hexes kept from before). False when the record would hold more than PRV_SG_X, or, with
   hexes kept, when the plan adds more than that to them or fills the record (PRV_MAXX): the rest is room to move borders
   by hand afterwards */
function prvSgFix(C,P2,want,keep){
  P2.x=Object.assign({},keep||{});const D=prvNatWith(C.T,C.i,P2);
  C.G.cells.forEach((c,k)=>{const w=want[k];if(!(w>0))return;const p=prvOfCell(D,c);if(!p||p.id===w||c===p.seat||p.src.includes(c))return;const q=D.byId.get(w);if(!q||q.dorm)return;P2.x[c]=w;});
  for(const key of Object.keys(P2.x)){const c=+key,k=C.G.ix.get(c);if(k===undefined||want[k]===P2.x[key])continue;if(keep&&keep[key]===P2.x[key])continue;delete P2.x[key];}
  const k=Object.keys(P2.x).length;return k<=PRV_SG_X||!!keep&&k<=PRV_MAXX&&k-Object.keys(keep).length<=PRV_SG_X;
}
/* a name for a new division: from the city at its seat, if any */
function prvSgName(C,P2,c){const ct=C.cities.find(x=>x.c===c);return prvNameIdea(C.n,c,P2,ct?ct.nm:'');}

/* Redraw everything: k seats from scratch */
function prvSgRedraw(C,k,rand){
  const {G,N,T,i}=C,cap=T.list[i].cap,I=seaIsles(T,i),used=new Set(),seeds=[],mv=[],city=new Set(C.cities.map(x=>x.k));
  const add=(kk,move)=>{seeds.push([kk]);mv.push(!!move);used.add(kk);};
  let ck=G.ix.get(cap);if(ck===undefined){const p=N.capP||N.prov.find(p=>!p.dorm);ck=p?G.ix.get(p.seat):0;}if(ck===undefined)ck=0;add(ck,false);
  /* islands of PRV_SG_ISLE hexes or more, largest first */
  const isles=[...I.size.entries()].filter(([v,s])=>v!==I.id.get(cap)&&s>=PRV_SG_ISLE).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  for(const [v] of isles){if(seeds.length>=k)break;const ks=[];G.cells.forEach((c,q)=>{if(I.id.get(c)===v)ks.push(q);});if(!ks.length)continue;
    const ct=C.cities.find(x=>I.id.get(x.c)===v&&!used.has(x.k));if(ct)add(ct.k,false);else add(prvSgMid(G,ks),true);}
  /* then the largest city of the largest region, or the far side of it */
  const tried=new Set();
  while(seeds.length<k){
    const g=prvSgGrow(G,seeds,new Float64Array(seeds.length),null),W=new Float64Array(seeds.length),K=new Int32Array(seeds.length),X=new Float64Array(seeds.length);g.lab.forEach((r,q)=>{if(r>=0){W[r]+=C.w[q];K[r]++;if(C.w[q]>X[r])X[r]=C.w[q];}});
    /* largest by what a split can share out: a big city stays whole on one side, so its weight does not count */
    const order=[...seeds.keys()].filter(r=>!tried.has(r)&&K[r]>=2*PRV_MIN).sort((a,b)=>(W[b]-X[b])-(W[a]-X[a])||a-b);if(!order.length)break;
    const r=rand&&order.length>1&&rand()<0.35?order[1]:order[0];
    const cs=C.cities.filter(x=>g.lab[x.k]===r&&!used.has(x.k)&&g.dist[x.k]>=2);
    const ct=C.by==='cities'||cs.length?prvSgPick(cs,rand,3):null;
    if(ct){add(ct.k,false);continue;}
    /* no city left there (or none far enough from the seat): plain land */
    const far=[];g.lab.forEach((v,q)=>{if(v===r&&!used.has(q)&&g.dist[q]>=2)far.push(q);});far.sort((a,b)=>g.dist[b]-g.dist[a]||a-b);
    const f=prvSgPick(far,rand,5);if(f==null){tried.add(r);continue;}add(f,true);
  }
  return {seeds,mv:mv.map((v,r)=>v&&!city.has(seeds[r][0]))};
}
/* the record for a redraw: existing divisions matched to the new regions by overlap */
function prvSgRedrawRec(C,seeds,lab,plain){
  const {n,P,T,i,N,G}=C,P2=clone(P),m=seeds.length,act=N.prov.filter(p=>!p.dorm),ov=[];
  act.forEach((p,a)=>{const cnt=new Map();for(const c of p.cells){const k=G.ix.get(c);if(k===undefined)continue;const r=lab[k];if(r>=0)cnt.set(r,(cnt.get(r)||0)+1);}for(const [r,v] of cnt)ov.push([v,a,r]);});
  ov.sort((x,y)=>y[0]-x[0]||act[x[1]].id-act[y[1]].id||x[2]-y[2]);
  /* the capital's division stays with the capital, whatever else overlaps it more */
  const toR=new Map(),ofR=new Array(m).fill(null),ck=G.ix.get(T.list[i].cap),ca=act.findIndex(p=>p.cap);
  if(ck!==undefined&&ca>=0&&lab[ck]>=0){toR.set(ca,lab[ck]);ofR[lab[ck]]=act[ca];}
  for(const [,a,r] of ov){if(toR.has(a)||ofR[r])continue;toR.set(a,r);ofR[r]=act[a];}
  const info={kept:[],added:[],ended:[],hand:Object.keys(P.x||{}).length,old:act.reduce((s,p)=>s+prvOld(p),0)},ids=new Array(m).fill(0);
  for(let a=0;a<act.length;a++){const p=act[a],q=P2.l.find(v=>v.id===p.id);if(!q)continue;
    if(!toR.has(a)){P2.l=P2.l.filter(v=>v.id!==p.id);info.ended.push({id:p.id,nm:p.nm,g:q.g&&!q.g.ac?q.g.nm:''});continue;}
    const r=toR.get(a),c=G.cells[seeds[r][0]];info.kept.push({id:p.id,nm:p.nm,moved:q.s!==c});q.s=c;delete q.m;delete q.sm;ids[r]=q.id;}
  const now=Date.now();
  for(let r=0;r<m;r++){if(ids[r])continue;const c=G.cells[seeds[r][0]],q=prvNew(n,P2,c,prvSgName(C,P2,c),now);P2.l.push(q);ids[r]=q.id;info.added.push({id:q.id,nm:q.nm,c,g:q.g?q.g.nm:''});}
  if(P2.l.length>PRV_MAXL)return null;
  const want=Int32Array.from(lab,r=>r>=0?ids[r]:0);
  if(plain)P2.x={};else if(!prvSgFix(C,P2,want,null))return null;
  return {P:P2,info};
}
/* Add to my map: new seats in the largest divisions, or on the largest cities; fewer merges the smallest */
function prvSgAdd(C,k,rand){
  const {n,P,T,i,N,G}=C,P2=clone(P),act=N.prov.filter(p=>!p.dorm),info={kept:act.map(p=>({id:p.id,nm:p.nm})),added:[],ended:[],merged:[],hand:0,old:0};
  if(k<act.length){
    let cur=N;
    for(let t=act.length;t>k;t--){
      const live=cur.prov.filter(p=>!p.dorm),wt=p=>{let s=0;for(const c of p.cells){const q=G.ix.get(c);s+=q===undefined?1:C.w[q];}return s;};
      const order=live.filter(p=>!p.cap).sort((a,b)=>wt(a)-wt(b)||a.id-b.id);if(rand&&order.length>1&&rand()<0.35){const x=order[0];order[0]=order[1];order[1]=x;}
      let done=false;
      for(const b of order){const nbs=live.filter(a=>a!==b&&prvCanJoin(T,i,a,b)).sort((x,y)=>wt(x)-wt(y)||x.id-y.id);
        for(const a of nbs){const A=P2.l.find(v=>v.id===a.id);if(!prvTakeIn(P2,A,a,b))continue;const B=P2.l.find(v=>v.id===b.id);
          P2.l=P2.l.filter(v=>v.id!==b.id);info.merged.push({id:b.id,nm:b.nm,into:a.nm,intoId:a.id,g:B&&B.g&&!B.g.ac?B.g.nm:''});info.kept=info.kept.filter(x=>x.id!==b.id);done=true;break;}
        if(done)break;}
      if(!done)break;cur=prvNatWith(T,i,P2);
    }
    return {P:P2,info};
  }
  const regs=act.map(p=>({id:p.id,src:[...new Set([p.seat,...p.src])].map(c=>G.ix.get(c)).filter(v=>v!==undefined),nm:p.nm})),lab=new Int32Array(G.cells.length).fill(-1);
  G.cells.forEach((c,q)=>{const p=prvOfCell(N,c);lab[q]=p?act.indexOf(p):-1;});
  const srcAll=()=>new Set(regs.flatMap(r=>r.src));
  for(let t=act.length;t<k&&P2.l.length+(regs.length-act.length)<PRV_MAXL;t++){
    const W=new Float64Array(regs.length),K=new Int32Array(regs.length),X=new Float64Array(regs.length);lab.forEach((r,q)=>{if(r>=0){W[r]+=C.w[q];K[r]++;if(C.w[q]>X[r])X[r]=C.w[q];}});
    const src=srcAll(),tries=[];
    if(C.by==='cities'){
      const cs=C.cities.filter(x=>!src.has(x.k)&&lab[x.k]>=0);const g=prvSgGrow(G,regs.map(r=>r.src),new Float64Array(regs.length),null);
      for(const x of cs)if(g.dist[x.k]>=2)tries.push([lab[x.k],x.k,true]);
      if(rand&&tries.length>1){const j=Math.floor(rand()*Math.min(3,tries.length));const x=tries.splice(j,1)[0];tries.unshift(x);}
    }
    const hosts=[...regs.keys()].filter(r=>K[r]>=2*PRV_MIN).sort((a,b)=>(W[b]-X[b])-(W[a]-X[a])||regs[a].id-regs[b].id);
    if(rand&&hosts.length>1&&rand()<0.35){const x=hosts[0];hosts[0]=hosts[1];hosts[1]=x;}
    for(const h of hosts.slice(0,4)){
      const allow=new Uint8Array(G.cells.length);lab.forEach((r,q)=>{if(r===h)allow[q]=1;});
      const g=prvSgGrow(G,[regs[h].src],[0],allow),cs=C.cities.filter(x=>lab[x.k]===h&&!src.has(x.k)&&g.dist[x.k]>=2);
      const far=[];lab.forEach((r,q)=>{if(r===h&&!src.has(q)&&g.dist[q]>=2)far.push(q);});far.sort((a,b)=>g.dist[b]-g.dist[a]||a-b);
      const pick=[];for(let j=0;j<3&&cs.length;j++){const x=prvSgPick(cs,rand,3);cs.splice(cs.indexOf(x),1);pick.push([h,x.k,true]);}
      for(let j=0;j<3&&far.length;j++){const x=prvSgPick(far,rand,5);far.splice(far.indexOf(x),1);pick.push([h,x,false]);}
      tries.push(...(C.by==='cities'?pick.filter(x=>!x[2]):pick));
    }
    let got=null;
    for(const [h,s,isCity] of tries.slice(0,10)){
      const allow=new Uint8Array(G.cells.length),hc=[];let Wh=0;lab.forEach((r,q)=>{if(r===h){allow[q]=1;Wh+=C.w[q];hc.push(G.cells[q]);}});
      const rad=Math.sqrt(K[h]/2),run=o=>prvSgGrow(G,[regs[h].src,[s]],[0,o],allow),p0=prvPieces(hc,T,i);
      const fits=g=>{const a=[],b=[];g.lab.forEach((r,q)=>{if(!allow[q])return;(r===1?b:a).push(G.cells[q]);});
        const ok=x=>x.length>=PRV_MIN||(x.length===1&&prvIslet(T,i,x[0]));
        return ok(a)&&ok(b)&&prvPieces(a,T,i)<=Math.max(1,p0)&&prvPieces(b,T,i)<=1;};
      const share=g=>{let s1=0;g.lab.forEach((r,q)=>{if(allow[q]&&r===1)s1+=C.w[q];});return Wh>0?s1/Wh:0;};
      let best=null;
      if(C.by==='cities'){const g=run(0);if(fits(g))best=g;}
      else{let lo=-2.5*rad,hi=2.5*rad;for(let it=0;it<14;it++){const o=(lo+hi)/2,g=run(o),f=share(g),d=Math.abs(f-0.5);if(fits(g)&&(!best||d<best.d))best={lab:g.lab,d};if(f>0.5)lo=o;else hi=o;}}
      if(!best)continue;got={h,s,isCity,lab:best.lab};break;
    }
    if(!got)break;
    const r=regs.length;regs.push({id:0,src:[got.s],isCity:got.isCity,nm:'',host:regs[got.h].nm});got.lab.forEach((v,q)=>{if(v===1&&lab[q]===got.h)lab[q]=r;});
  }
  const now=Date.now();
  for(const r of regs.slice(act.length)){const c=G.cells[r.src[0]],q=prvNew(n,P2,c,prvSgName(C,P2,c),now);P2.l.push(q);r.id=q.id;r.nm=q.nm;info.added.push({id:q.id,nm:q.nm,c,g:q.g?q.g.nm:'',from:r.host||''});}
  const want=Int32Array.from(lab,r=>r>=0?regs[r].id:0);
  return {P:P2,info,want};
}
/* the whole plan for the record in hand: {P, info, k, got, same, plain, err} */
function prvSgMake(n,P,T,i,o){
  const N=prvNatWith(T,i,P),t1=prvLow(prvT1(n)),t2=prvLow(prvT2(n));if(!N||!N.cells.length)return {err:`Settle your nation on the map first.`};
  const act=N.prov.filter(p=>!p.dorm).length,k=clamp(Math.round(o.k)||1,1,N.max),G=prvSgGraph(T,i,N.cells),rand=o.seed?rng(hash(String(n.seed||'')+':prv-sg:'+o.seed+':'+k+':'+o.mode+':'+o.by)):null;
  const C={n,P,T,i,N,G,by:o.by,w:prvSgWeights(T,N,N.cells,o.by)};C.cities=prvSgCities(T,N,G);
  const base={k,mode:o.mode,by:o.by,act};
  if(o.mode!=='redraw'){
    if(k===act)return Object.assign(base,{same:1,got:act,P:clone(P),info:{kept:[],added:[],ended:[],merged:[]}});
    const R=prvSgAdd(C,k,rand);if(!R)return Object.assign(base,{err:`No plan for ${k} ${k===1?t1:t2} fits your land.`});
    const keep=P.x||{};let plain=0;
    if(R.want){if(!prvSgFix(C,R.P,R.want,keep)){R.P.x=Object.assign({},keep);plain=2;}}
    let why=prvCheck(T,i,R.P,P);if(why&&R.want&&!plain){R.P.x=Object.assign({},keep);plain=2;why=prvCheck(T,i,R.P,P);}
    if(why)return Object.assign(base,{err:why});
    const got=R.P.l.length-N.prov.filter(p=>p.dorm).length;
    return Object.assign(base,{P:R.P,info:R.info,got,plain});
  }
  let out=null;
  for(let kk=k;kk>=Math.max(1,k-2)&&!out;kk--){const S0=prvSgRedraw(C,kk,rand),onC=C.by==='cities'&&!S0.mv.some(Boolean);
  /* by cities, with a seat on every city, the borders are not evened out; seats beyond the cities are, as by land */
  for(const v of onC?[1,2]:[0,1,2]){
    const sd=S0.seeds.map(s=>s.slice());let lab=null;
    if(v<2){const B=prvSgBalance(C,sd,v===0?S0.mv:S0.mv.map(()=>false),v===0);if(!B)continue;lab=B.lab;sd.splice(0,sd.length,...B.seeds);}
    else lab=prvSgGrow(C.G,sd,new Float64Array(sd.length),null).lab;
    const R=prvSgRedrawRec(C,sd,lab,v===2);if(!R)continue;
    if(prvCheck(T,i,R.P,P))continue;
    out=Object.assign(base,{P:R.P,info:R.info,got:sd.length,plain:onC?Math.max(0,v-1)*2:v});break;
  }}
  return out||Object.assign(base,{err:`No plan for ${k} ${k===1?t1:t2} fits your land: each needs at least ${PRV_MIN} hexes in one piece. Try fewer.`});
}

/* ── the page: the panel, the preview on the map, and Use these ── */
function prvSgDefault(N){const act=N.prov.filter(p=>!p.dorm).length;return {k:Math.min(N.max,act+1),mode:'add',by:'land',seed:0};}
function prvSgOpen(){const M=prvMine();if(!M||!M.N)return;PRV.ui.sg=prvSgDefault(M.N);PRV.ui.edit=false;PRV.ui.msg='';}
/* the plan for the panel as it stands, worked out once for each record, land and choice */
function prvSgCur(){
  const sg=PRV.ui.sg,n=S.nation;if(!sg||!n||!prvOnRec(n))return null;const M=prvMine();if(!M||!M.N)return null;
  const {T,i,N}=M;let h=N.cells.length;for(const c of N.cells)h=(Math.imul(h,31)+c)|0;
  const key=prvSigOf(n.prov)+'|'+n.prov.l.map(q=>q.nm).join(',')+'|'+h+'|'+sg.k+'|'+sg.mode+'|'+sg.by+'|'+sg.seed;
  if(PRV.sgMemo&&PRV.sgMemo.key===key)return PRV.sgMemo.v;
  let v;try{v=prvSgMake(n,n.prov,T,i,sg);}catch(e){v={err:'No plan could be drawn. Try again, or edit the borders by hand.'};}
  if(v&&v.P&&!v.err)try{v.N=prvPops(T,prvBuild(T,i,v.P,N.cells.slice(),new Int16Array(MAP.N).fill(-1),0));v.i=i;}catch(e){v.N=null;}
  PRV.sgMemo={key,v};return v;
}
/* the plan the page's map draws in place of the borders you have */
function prvSgDraw(T){if(!PRV.ui.sg||S.view!=='provinces')return null;const v=prvSgCur();return v&&v.N&&!v.err&&!v.same&&v.i===T.byId[myId()]?v:null;}
const PRV_SG_ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
function prvSgNth(k){const w=PRV_SG_ORD[k]||ordinal(k);return (/^[aeiou]/.test(w)||/^(8|11|18)/.test(w)?'an ':'a ')+w;}
/* the first few of a long list, and how many more (a plan for a dozen new divisions named every one of them) */
const prvSgFew=(a,k)=>a.length>(k||3)+1?a.slice(0,k||3).join(', ')+' and '+(a.length-(k||3))+' more':list(a);
function prvSgHTML(n,N){
  const sg=PRV.ui.sg;if(sg.k>N.max)sg.k=N.max;if(sg.k<1)sg.k=1;const v=prvSgCur(),t1=prvLow(prvT1(n)),t2=prvLow(prvT2(n)),T1=prvT1(n),act=N.prov.filter(p=>!p.dorm).length,word=k=>k===1?t1:t2;
  const seg=(lab,id,act0,list,cur)=>`<div class="prv-pr"><span class="prv-pl" id="${id}">${lab}</span><div class="seg" role="group" aria-labelledby="${id}">${list.map(([k,l])=>`<button type="button" class="seg-b${cur===k?' on':''}" id="prv-sg-${act0}-${k}" data-act="prv-sg-${act0}" data-v="${k}" aria-pressed="${cur===k}">${esc(l)}</button>`).join('')}</div></div>`;
  const lines=[];let ok=false;
  if(!v)lines.push('No plan yet.');
  else if(v.err)lines.push(v.err);
  else if(v.same)lines.push(`You have ${act===1?'one '+esc(t1):act+' '+esc(t2)} already. Choose more to add one, or Redraw everything to place every seat again.`);
  else{
    ok=true;const I=v.info,nm=x=>`<b>${esc(x.nm)}</b>`;
    if(v.got<v.k)lines.push(`Only ${v.got} fit: each ${esc(t1)} needs at least ${PRV_MIN} hexes in one piece.`);
    if(I.added.length)lines.push(`New: ${prvSgFew(I.added.map(x=>{const b=[x.from?'from '+esc(x.from):'',x.g?esc(prvLtOf(n,null,{nm:x.g})+' '+x.g):''].filter(Boolean);return nm(x)+(b.length?` (${b.join(', ')})`:'');}))}.`);
    if(v.mode==='redraw'&&I.kept.length)lines.push(`Kept, with their names, leaders and flags: ${prvSgFew(I.kept.map(nm))}. Their borders move${I.kept.some(x=>x.moved)?' and some seats move':''}.`);
    if(v.mode==='add'&&I.added.length)lines.push('No other border moves.');
    if((I.merged||[]).length>4)lines.push(`${prvSgFew(I.merged.map(nm))} merge into their neighbours, and their ${esc(prvLow(prvLtAll(n)))} step down.`);
    else for(const x of I.merged||[])lines.push(`${nm(x)} merges into ${esc(x.into)}${x.g?`; its ${esc(prvLow(prvLtOf(n,(n.prov.l||[]).find(v=>v.id===x.id))))}, ${esc(x.g)}, steps down`:''}.`);
    if(I.ended.length)lines.push(`${prvSgFew(I.ended.map(nm))} ${I.ended.length===1?'ends':'end'}${I.ended.some(x=>x.g)?`; ${prvSgFew(I.ended.filter(x=>x.g).map(x=>esc(x.g)))} ${I.ended.filter(x=>x.g).length===1?'steps':'step'} down`:''}.`);
    if(v.mode==='redraw'&&(I.hand||I.old))lines.push(`This clears ${[I.hand?(I.hand===1?'one hex':I.hand+' hexes')+' placed by hand or by an earlier plan':'',I.old?(I.old===1?'one old seat':I.old+' old seats'):''].filter(Boolean).join(' and ')}.`);
    if(v.plain)lines.push(v.plain>=2?`Here the borders follow the nearest seat: following hills and rivers would need more than ${PRV_SG_X} hexes moved by hand.`:`The sizes are left uneven here: evening them out would need more than ${PRV_SG_X} hexes moved by hand.`);
    const rl=I.added.length&&typeof prvpRuleWords==='function'?prvpRuleWords(n):[];if(rl.length)lines.push(`By your rules for new ${esc(t2)}: ${esc(rl.join(', '))}.`);
    try{const pk=Math.max(n.prpk||0,n.prov.l.length),gain=prvCredits({prpk:Math.max(pk,v.P.l.length),prov:{on:1,l:[]}})-prvCredits({prpk:pk,prov:{on:1,l:[]}});if(gain>0)lines.push(`${gain} land credits come with ${I.added.length===1?'it':'them'}.`);}catch(e){}
  }
  const rows=ok&&v.N?v.N.prov.filter(p=>!p.dorm).sort((a,b)=>b.pop-a.pop):[];
  return `<section class="prv-plan" id="prv-plan" aria-labelledby="prv-plan-h"><h3 class="prv-h3" id="prv-plan-h">Suggest borders</h3>
    <div class="prv-pr"><span class="prv-pl" id="prv-sg-kl">How many</span><div class="prv-step" role="group" aria-labelledby="prv-sg-kl"><button type="button" class="btn ghost small-btn" id="prv-sg-less" data-act="prv-sg-k" data-v="-1" aria-label="One fewer"${sg.k<=1?' disabled':''}>−</button><output class="prv-sgk" id="prv-sg-k" aria-live="polite">${sg.k}</output><button type="button" class="btn ghost small-btn" id="prv-sg-more" data-act="prv-sg-k" data-v="1" aria-label="One more"${sg.k>=N.max?' disabled':''}>+</button></div><span class="hint">${esc(word(sg.k))}, of ${N.max} your land has room for</span></div>
    ${seg('Way','prv-sg-ml','mode',PRV_SG_MODE,sg.mode)}${seg('Balance by','prv-sg-bl','by',PRV_SG_BY,sg.by)}
    <p class="hint prv-sgh">${sg.mode==='redraw'?`Places every seat again. Each ${esc(t1)} you have keeps its name, leader, council, flag and autonomy, on the new ${esc(t1)} it overlaps most.`:`Keeps every seat and border you have, and places only new seats.`} ${sg.by==='people'?'Evens out how many people each holds.':sg.by==='cities'?'Seats go on your cities, largest first.':'Evens out how much land each holds.'} Borders follow hills, mountains, rivers and coasts.</p>
    <div class="prv-sgv" id="prv-sg-v" role="status" aria-live="polite">${lines.map(l=>`<p>${l}</p>`).join('')}
      ${rows.length?`<ul class="prv-sgl">${rows.map(p=>`<li style="--pc:${esc(prvTintOf(territory(),p))}"><span class="prv-sgn">${esc(p.nm)}</span><span class="muted">${prvHexes(p.cells.length)}, ${prvPct(p.share)} of the people</span></li>`).join('')}</ul>`:''}</div>
    <div class="row prv-crb"><button type="button" class="btn small-btn" id="prv-sg-use" data-act="prv-sg-use"${ok?'':' disabled'}>Use these</button><button type="button" class="btn ghost small-btn" id="prv-sg-again" data-act="prv-sg-again"${v&&!v.same?'':' disabled'}>Try another</button><button type="button" class="linkish small" id="prv-sg-cancel" data-act="prv-sg-cancel">Cancel</button></div>
    <p class="hint">Nothing changes until you press Use these. The dashed lines on the map show the plan.</p></section>`;
}
function prvSgUse(){
  const sg=PRV.ui.sg;if(!sg)return false;const pk0=prvPeak(S.nation),cr0=prvCredits(S.nation);let R=null;
  const ok=prvEdit((n,P,T,i)=>{
    R=prvSgMake(n,P,T,i,sg);if(!R||R.err)return R?R.err:'No plan could be drawn.';if(R.same)return 'That is how many you have already.';
    P.l=R.P.l;P.x=R.P.x;P.q=R.P.q;const now=Date.now();
    for(const x of R.info.merged||[])n.log.unshift({t:now,k:'provmrg',a:x.into,b:x.nm});
    n.log.unshift({t:now,k:'provdraw',a:String(R.got),b:prvLow(R.got===1?prvT1(n):prvT2(n))});n.log=n.log.slice(0,60);
    return prvCheck(T,i,P,S.nation.prov);
  },'');
  if(!ok)return false;
  const n=S.nation,t1=prvLow(prvT1(n)),t2=prvLow(prvT2(n)),I=R.info,gain=prvPeak(n)>pk0&&pk0>0?prvCredits(n)-cr0:0;
  PRV.ui.sg=null;PRV.sgMemo=null;if(I.added.length)PRV.ui.sel=I.added[0].id;
  PRV.ui.msg=[`${n.name} now has ${R.got===1?'one '+t1:R.got+' '+t2}.`,I.added.length?`New: ${prvSgFew(I.added.map(x=>x.nm+(x.g&&I.added.length<=4?' ('+prvLtOf(n,null,{nm:x.g})+' '+x.g+')':'')))}.`:'',
    (I.merged||[]).length?`Merged: ${prvSgFew(I.merged.map(x=>x.nm+' into '+x.into))}.`:'',I.ended.length?`Ended: ${prvSgFew(I.ended.map(x=>x.nm))}.`:'',gain>0?`${gain} land credits come with ${I.added.length===1?'it':'them'}.`:''].filter(Boolean).join(' ');
  render();return true;
}
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-act^="prv-sg"]');if(!el||el.disabled)return;const a=el.dataset.act,v=el.dataset.v;
  if(a==='prv-sg'){if(PRV.ui.sg){PRV.ui.sg=null;PRV.ui.msg='';}else prvSgOpen();render();return;}
  const sg=PRV.ui.sg;if(!sg)return;
  if(a==='prv-sg-k'){const M=prvMine(),mx=M&&M.N?M.N.max:1;sg.k=clamp(sg.k+(+v||0),1,mx);sg.seed=0;}
  else if(a==='prv-sg-mode'){if(!PRV_SG_MODE.some(x=>x[0]===v))return;sg.mode=v;sg.seed=0;}
  else if(a==='prv-sg-by'){if(!PRV_SG_BY.some(x=>x[0]===v))return;sg.by=v;sg.seed=0;}
  else if(a==='prv-sg-again')sg.seed++;
  else if(a==='prv-sg-cancel'){PRV.ui.sg=null;PRV.ui.msg='';render();const b=document.getElementById('prv-sg');if(b)b.focus();return;}
  else if(a==='prv-sg-use'){prvSgUse();return;}
  else return;
  render();
});
/* the bell's notice opens the panel (deep link 'prvplan'); a disloyal leader's opens their division with the candidates
   to replace them, under the button that gives it more autonomy ('prv:<id>') */
dlPlan=(f=>function(spec){
  const pm=/^prv:(\d+)$/.exec(spec);
  if(pm){const n=S.nation,id=+pm[1];if(!n||n.npc||!prvOnRec(n)||!n.prov.l.some(q=>q.id===id))return null;
    return {view:'provinces',setup:()=>{prvPick(id);const q=S.nation.prov.l.find(v=>v.id===id);Object.assign(PRV.ui,{tab:'p',pick:q&&!prvLife(q.g)?'g':'',sheet:2,edit:false,sg:null});},target:'#prv-side-h'};}
  if(spec==='prvplan'){const n=S.nation;if(!n||n.npc||!prvOnRec(n))return null;return {view:'provinces',setup:()=>{prvSgOpen();},target:'#prv-plan'};}
  return f.apply(this,arguments);})(dlPlan);

/* ── growing: room for one more ── */
function prvSgRoom(n){
  if(!n||n.npc||!prvOnRec(n))return null;
  try{const T=territory(),i=T.byId[myId()];if(i===undefined)return null;const N=prvNatWith(T,i,n.prov);if(!N)return null;return {max:N.max,act:N.prov.filter(p=>!p.dorm).length};}catch(e){return null;}
}
/* the step the land has reached, kept at each save: a new one is told once */
function prvSgStep(n,now,R){
  if(!n||n.npc||!prvOnRec(n)||!R)return;const m=n.prm,s=m&&m.s>0?m.s:0;if(R.max<=s)return;
  n.prm={s:R.max,t:s>0&&R.max>R.act?now:(m&&m.t>0?m.t:0)};
}
COMMIT_HOOKS.push((n,old,now)=>{if(n&&!n.npc&&old===S.nation)prvSgStep(n,now,prvSgRoom(n));});
NORM_HOOKS.push((n,d)=>{const m=d&&d.prm;if(m&&typeof m==='object'&&!Array.isArray(m)&&Number.isInteger(m.s)&&m.s>0&&m.s<=PRV_MAXL)n.prm={s:m.s,t:typeof m.t==='number'&&isFinite(m.t)&&m.t>0?Math.round(m.t):0};});
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||n!==S.nation)return [];const m=n.prm;if(!m||!(m.t>0)||m.t>now||now-m.t>=PRV_SG_AGE)return [];
  const R=prvSgRoom(n);if(!R||R.max<=R.act)return [];
  return [{t:m.t,k:'provroom',kl:'Home Office',txt:`${n.name} has room for ${prvSgNth(R.act+1)} ${prvLow(prvT1(n))}. Suggest borders?`,go:'provinces',dl:'prvplan'}];
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.PSG={prvSgMake,prvSgCur,prvSgUse,prvSgOpen,prvSgStep,prvSgRoom,prvSgNth,PRV};}catch(e){}
/* ── suggested borders: end */

/* ───────── Round 12 (F): more variety in the flag designer ───────── */
/* New patterns and emblems join PATTERNS and EMBLEMS, so every picker sees them (province flags too).
   A flag record {p,c:[3],e,ec} gains optional fields, normalised and left out at their defaults:
   c4 a fourth colour (fimbriation, and the emblem's outline, ring or disc), es emblem size ('s','l'),
   ep position ('c' centre, 'k' canton, 'h' hoist, 'f' fly), en count (3 a row, 5 an arc, 7 to 12 a ring of
   star-like emblems), eo framing (1 outline, 2 ring, 3 disc). A flag without them renders exactly as before.
   For other pages: flagDesignerHTML(f,scope,o) draws the designer for any flag object; FLAG_SCOPES[scope]
   = {get:()=>flag, done(f), live(f)} says which object it edits and what to redraw; flagEdit(scope,k,v)
   makes one change (with undo); fgPatKeys()/fgEmbKeys() list what the player may use. */
const FG_C4D='#FFFFFF',FG_RING=new Set(['star','disc','diamond','heart','flower','snowflake','compass']);
const FG_PR=['r12','r35','r11','swt','pen'],FG_CA=['ring','rows','one'],FG_BD=['edge','frame','saw','fringe'],FG_EA=['row','cons','scat'];
const FG_SIZE={s:.7,l:1.3},FG_EP=['c','k','h','f'],FG_POS={c:[150,100,1],k:[72,50,.62],h:[52,100,.78],f:[228,100,.86]};
/* where a pattern's own anchor already is a canton, a hoist or a fly, choosing that position keeps it */
const FG_OWN={chev3:'f',peaks:'k',canton:'k','bord-canton':'k','str-canton':'k','quart-cross':'k',chevron:'h',hoist:'h','hoist-s':'h',pall:'h',serrated:'f'};
const fgF=v=>v.toFixed(1);
/* geometry worked out once */
const FG_G=(()=>{
  const q=v=>+v.toFixed(1);let sun='';
  for(let i=0;i<24;i+=2){const a0=(i*15-90)*Math.PI/180,a1=((i+1)*15-90)*Math.PI/180;sun+=`M150,100L${q(150+420*Math.cos(a0))},${q(100+420*Math.sin(a0))}L${q(150+420*Math.cos(a1))},${q(100+420*Math.sin(a1))}Z`;}
  let chk='';for(let j=0;j<4;j++)for(let i=0;i<6;i++)if((i+j)%2)chk+=`M${i*50},${j*50}h50v50h-50Z`;
  const st=()=>{let s='';for(let k=1;k<7;k+=2)s+=`M0,${q(k*200/7)}H300V${q((k+1)*200/7)}H0Z`;return s;};
  return {sun,chk,str7:st(),wave:'M0,84Q25,72 50,84T100,84T150,84T200,84T250,84T300,84V120Q275,132 250,120T200,120T150,120T100,120T50,120T0,120Z',
    saw:'0,0 80,0 106,20 80,40 106,60 80,80 106,100 80,120 106,140 80,160 106,180 80,200 0,200',
    gyr:'M150,100L150,0H300ZM150,100L300,100V200ZM150,100L150,200H0ZM150,100L0,100V0Z',
    wave2:'M0,58Q25,46 50,58T100,58T150,58T200,58T250,58T300,58V82Q275,94 250,82T200,82T150,82T100,82T50,82T0,82Z M0,118Q25,106 50,118T100,118T150,118T200,118T250,118T300,118V142Q275,154 250,142T200,142T150,142T100,142T50,142T0,142Z',
    /* a wall of six merlons and five crenels, and the snow on three peaks (Embattled, Three peaks) */
    batt:(()=>{let d='M0,200V78';for(let i=0;i<11;i++)d+=`H${q((i+1)*300/11)}`+(i<10?`V${i%2?78:104}`:'');return d+'V200Z';})(),
    peaks:'0,160 52,112 88,140 172,40 226,110 258,86 300,124 300,200 0,200',
    snow:'M52,112L67.4,124L61,130L55,123L47,130L39,124ZM172,40L196.7,72L184,82L171,72L158,82L145.1,72ZM258,86L271.3,98L264,104L257,97L249,104L242,98Z',
    /* thirteen rays from the dawn's centre (150,156), wide enough to read on a map */
    dawn:(()=>{let d='';for(let i=0;i<13;i++){const t=Math.PI+(i+.5)*Math.PI/13,w=.045,P=(r,u)=>q(150+r*Math.cos(u))+','+q(156+r*Math.sin(u));d+=`M${P(70,t-w*1.6)}L${P(330,t-w)}L${P(330,t+w)}L${P(70,t+w*1.6)}Z`;}return d;})()};
})();
/* Camouflage: two layers of rounded patches, big ones in the second colour and smaller ones over them in the third,
   from a fixed seed so every device and every flag has the same patches; each is kept inside the 300 × 200 flag */
let fgCamoP=null;
function fgCamo(){
  if(fgCamoP)return fgCamoP;const r=rng(hash('camouflage')),q=v=>Math.round(v*10)/10;
  const blob=(cx,cy,rad)=>{const n=10,pts=[];for(let i=0;i<n;i++){const a=(i+(r()-.5)*.6)/n*Math.PI*2,k=rad*(.5+.7*r());pts.push([clamp(cx+Math.cos(a)*k*1.45,0,300),clamp(cy+Math.sin(a)*k,0,200)]);}
    const mid=i=>{const p=pts[i%n],o=pts[(i+1)%n];return q((p[0]+o[0])/2)+','+q((p[1]+o[1])/2);};
    let d='M'+mid(0);for(let i=1;i<=n;i++){const p=pts[i%n];d+='Q'+q(p[0])+','+q(p[1])+' '+mid(i);}return d+'Z';};
  const layer=(cols,rows,rad,off)=>{let d='';for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const w=300/cols,h=200/rows;
    d+=blob((i+off+(r()-.5)*.7)*w,(j+off+(r()-.5)*.7)*h,rad*(.8+.4*r()));}return d;};
  fgCamoP=[layer(5,3,27,.5),layer(6,4,16,.3)];return fgCamoP;
}
/* the new patterns: (a,b,c,fourth colour,rect) => [body, emblem x, y, scale] */
/* the five patterns of 27 November 2026 (Flag Studio round four), worked out once: bendy's four bands as lines along
   the flag's diagonal (so Separate into layers reads them as turned stripes), the dancetty band's zigzag, the hoist
   sun's nine spikes, and the compony bordure's squares of the third colour */
const FG_G5=(()=>{
  const f=v=>Math.round(v*10)/10,t=Math.atan2(200,300),d=[Math.cos(t),Math.sin(t)],nv=[-Math.sin(t),Math.cos(t)];
  /* each line's middle slid along it into the flag: a layer's centre must lie on the flag (fglNorm keeps 0-100%) */
  const bendy=[-156,-52,52,156].map(o=>{const sl=o<-100?60:o>100?-60:0,cx=150+nv[0]*o+d[0]*sl,cy=100+nv[1]*o+d[1]*sl;return `M${f(cx-d[0]*250)},${f(cy-d[1]*250)}L${f(cx+d[0]*250)},${f(cy+d[1]*250)}`;}).join('');
  const top=[],bot=[];for(let i=0;i<=12;i++){top.push(`${i*25},${i%2?88:62}`);bot.unshift(`${i*25},${i%2?112:138}`);}
  /* short spikes round the half-sun, a sun of its own (rays to the edges would echo one nation's flag) */
  let rays='';for(let a=-80;a<=80;a+=20){const r=k=>(a+k)*Math.PI/180;rays+=`M${f(Math.cos(r(-7))*58)},${f(100+Math.sin(r(-7))*58)}L${f(Math.cos(r(0))*100)},${f(100+Math.sin(r(0))*100)}L${f(Math.cos(r(7))*58)},${f(100+Math.sin(r(7))*58)}Z`;}
  let cmp='';for(let col=0;col<15;col++)for(let row=0;row<10;row++)if((row===0||row===9||col===0||col===14)&&(col+row)%2)cmp+=`M${col*20},${row*20}h20v20h-20Z`;
  return {bendy,dance:top.concat(bot).join(' '),rays,cmp};
})();
/* the five free patterns of 19 December 2026, worked out once: the meander's running key (one 32-wide turn, over and
   over), ermine spots in staggered rows with the middle left clear for the emblem, the portico's two columns and their
   fluting, and the constellation's seven stars with six faint ones round them */
const FG_G6=(()=>{
  const f=v=>Math.round(v*10)/10,key=y=>`M-10,${y+32}`+'v-32h24v24h-8v-16h-8v24h24'.repeat(11);
  let erm='',stars='';[17,51,85,119,153,187].forEach((y,i)=>{for(let x=i%2?0:21;x<=300;x+=42)if(Math.abs(x-150)>61||Math.abs(y-100)>39)
    erm+=[[0,-9],[-5,-4],[5,-4]].map(([u,v])=>`M${f(x+u-2.6)},${y+v}a2.6,2.6 0 1,0 5.2,0a2.6,2.6 0 1,0 -5.2,0Z`).join('')+`M${x},${y-2}Q${x+4},${y+6} ${x+7},${y+13}L${f(x+2.5)},${y+10}L${x},${y+15}L${f(x-2.5)},${y+10}L${x-7},${y+13}Q${x-4},${y+6} ${x},${y-2}Z`;});
  for(const [cx,cy,r] of [[172,62,7],[206,42,9],[244,60,7],[266,96,11],[236,124,8],[254,162,7],[200,150,9],[120,28,2],[140,178,2],[286,28,2],[118,142,2],[290,186,2],[184,98,2]])
    for(let i=0;i<10;i++){const t=(i*36-90)*Math.PI/180,k=i%2?r*.42:r;stars+=(i?'L':'M')+f(cx+k*Math.cos(t))+','+f(cy+k*Math.sin(t))+(i>8?'Z':'');}
  return {key:key(6)+key(162),erm,stars,col:[58,242].map(x=>`M${x-22},24h44v12h-44ZM${x-17},36h34l-4,10h-26ZM${x-12},46h24v108h-24ZM${x-16},154h32v8h-32ZM${x-22},162h44v14h-44Z`).join(''),
    flute:[52,58,64,236,242,248].map(x=>`M${x},52V150`).join('')};
})();
const FG_PAT=Object.assign(Object.create(null),{
  'tri-w':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(0,50,300,100.5,b)+R(0,150,300,50,c),150,100,.95],
  'pall':(a,b,c,d,R)=>{const y='M-20,-17L118,100H320M-20,217L118,100';return [R(0,0,300,200,a)+R(0,100,300,100,c)+`<polygon points="0,0 118,100 0,200" fill="${a}"/><path d="${y}" fill="none" stroke="${d}" stroke-width="60"/><path d="${y}" fill="none" stroke="${b}" stroke-width="34"/>`,27,100,.58];},
  'hoist':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<polygon points="0,0 165,100 0,200" fill="${b}"/>`,55,100,1.08],
  'hoist-s':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(0,40,300,40,b)+R(0,120,300,40,b)+`<polygon points="0,0 130,100 0,200" fill="${c}"/>`,47,100,.98],
  'str7':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G.str7}" fill="${b}"/>`,150,100,.9],
  'str5t':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(0,50,300,100,b)+R(0,70,300,60,c),150,100,.62],
  'checky':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G.chk}" fill="${b}"/>`,150,100,.9],
  'sunburst':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G.sun}" fill="${b}"/><circle cx="150" cy="100" r="36" fill="${c}"/>`,150,100,.7],
  'wavy':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(0,100,300,100,c)+`<path d="${FG_G.wave}" fill="${b}"/>`,60,42,.6],
  'serrated':(a,b,c,d,R)=>[R(0,0,300,200,b)+`<polygon points="${FG_G.saw}" fill="${a}"/>`,203,100,.95],
  'bord-canton':(a,b,c,d,R)=>[R(0,0,300,200,b)+R(14,14,272,172,a)+R(14,14,124,88,c),76,58,.62],
  'quart-cross':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(150,0,150,100,c)+R(0,100,150,100,c)+R(0,72,300,56,d)+R(122,0,56,200,d)+R(0,82,300,36,b)+R(132,0,36,200,b),61,36,.66],
  'diag3':(a,b,c,d,R)=>[R(0,0,300,200,b)+`<polygon points="0,0 200,0 0,133.3" fill="${a}"/><polygon points="300,66.7 300,200 100,200" fill="${c}"/>`,150,100,.9],
  'chief':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(0,0,300,64,b),150,132,.95],
  'saltire-b':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="M-10,-7L310,207M310,-7L-10,207" stroke="${b}" stroke-width="34"/><path d="M0,0H300V200H0ZM16,16V184H284V16Z" fill-rule="evenodd" fill="${c}"/>`,150,100,.55],
  'disc-band':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(0,70,300,60,b)+`<circle cx="150" cy="100" r="54" fill="${c}"/>`,150,100,.95],
  'str-canton':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G.str7}" fill="${b}"/>`+R(0,0,130,114.3,c),65,57,.8],
  'per-saltire':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="M0,0L150,100L0,200ZM300,0L150,100L300,200Z" fill="${b}"/>`,150,100,.9],
  'gyronny':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G.gyr}" fill="${b}"/>`,150,100,.7],
  'lozenge':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<polygon points="150,18 282,100 150,182 18,100" fill="${b}"/><circle cx="150" cy="100" r="44" fill="${c}"/>`,150,100,.8],
  'pile':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<polygon points="70,0 230,0 150,170" fill="${b}"/>`,150,62,.7],
  'wave2':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G.wave2}" fill="${b}"/>`+R(0,170,300,30,c),150,100,.45],
  'chev3':(a,b,c,d,R)=>[R(0,0,300,200,a)+[[-40,b],[20,c],[80,b]].map(([x,k])=>`<path d="M${x},-12L${x+165},100L${x},212" fill="none" stroke="${k}" stroke-width="26"/>`).join(''),262,100,.5],
  /* earned with silver achievements: a town wall with its gate, and a range of three snow-capped peaks */
  'embattled':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G.batt}" fill="${b}"/><path d="M128,200V150A22,22 0 0 1 172,150V200Z" fill="${c}"/>`,150,42,.5],
  'peaks':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<polygon points="${FG_G.peaks}" fill="${b}"/><path d="${FG_G.snow}" fill="${c}"/>`,64,48,.55],
  /* the Founder's Package: a dawn rising over the land, and a charter's bordure with rosettes at its corners */
  /* the Bestiary Pack's Serpent: it winds across the field from the hoist, its head at the fly (fgSerpent) */
  'serpent':(a,b,c,d,R)=>{const G=fgSerpent();return [R(0,0,300,200,a)+`<path d="${G.body}" fill="${b}"/><g fill="${b}">${G.head}</g><circle cx="${G.eye[0].toFixed(1)}" cy="${G.eye[1].toFixed(1)}" r="3" fill="${c}"/><path d="${G.tongue}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,62,52,.5];},
  'fdawn':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G.dawn}" fill="${b}"/><circle cx="150" cy="156" r="62" fill="${b}"/>`+R(0,156,300,44,c),150,128,.5],
  'fcharter':(a,b,c,d,R)=>[R(0,0,300,200,b)+R(24,24,252,152,a)+`<rect x="34" y="34" width="232" height="132" fill="none" stroke="${c}" stroke-width="3"/>`+[[12,12],[288,12],[12,188],[288,188]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="8" fill="${c}"/><circle cx="${x}" cy="${y}" r="3.2" fill="${b}"/>`).join(''),150,100,.75],
  /* the edict “Patriotic Pattern”: army camouflage in the nation's own colours (fgCamo, the same patches on every flag) */
  'camo':(a,b,c,d,R)=>{const P=fgCamo();return [R(0,0,300,200,a)+`<path d="${P[0]}" fill="${b}"/><path d="${P[1]}" fill="${c}"/>`,150,100,.8];},
  /* 27 November 2026: bendy (diagonal bands), a dancetty fess (a zigzag band across), an orle (a frame set in from the
     edge); and, earned with silver achievements, a hoist sun (a half-sun at the pole with seven rays) and a bordure
     compony (a chequered edge) */
  'bendy':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G5.bendy}" stroke="${b}" stroke-width="52"/>`,150,100,.6],
  'dancetty':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(0,100,300,100,c)+`<polygon points="${FG_G5.dance}" fill="${b}"/>`,150,100,.45],
  'orle':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<rect x="30" y="30" width="240" height="140" fill="none" stroke="${b}" stroke-width="14"/>`,150,100,.75],
  'hsun':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G5.rays}" fill="${b}"/><path d="M0,46A54,54 0 0 1 0,154Z" fill="${c}"/>`,195,100,.62],
  'compony':(a,b,c,d,R)=>[R(0,0,300,200,b)+R(20,20,260,160,a)+`<path d="${FG_G5.cmp}" fill="${c}"/>`,150,100,.8],
  /* 19 December 2026, free for every nation: meander bands (a Greek key along the top and the bottom), ermine (the
     heraldic fur), a hoist bar (an upright bar at the pole beside two bands, so Separate into layers reads it), a portico
     (two columns under a lintel, the emblem between them) and a constellation (stars joined by fine lines on the fly) */
  'meander':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(0,0,300,44,c)+R(0,156,300,44,c)+`<path d="${FG_G6.key}" fill="none" stroke="${b}" stroke-width="4"/>`,150,100,.6],
  'ermine':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${FG_G6.erm}" fill="${b}"/>`,150,100,.6],
  'hoistbar':(a,b,c,d,R)=>[R(0,0,300,200,b)+R(0,100,300,100,c)+R(0,0,100,200,a),50,100,.55],
  'portico':(a,b,c,d,R)=>[R(0,0,300,200,a)+R(0,0,300,24,c)+R(0,176,300,24,c)+`<path d="${FG_G6.col}" fill="${b}"/><path d="${FG_G6.flute}" stroke="${a}" stroke-width="2"/>`,150,100,.6],
  'constellation':(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="M172,62L206,42L244,60L266,96L236,124L200,150M236,124L254,162" fill="none" stroke="${c}" stroke-width="2"/><path d="${FG_G6.stars}" fill="${b}"/>`,75,100,.55]
});
Object.assign(PATTERNS,{'tri-w':['Wide-centre triband',3],'pall':['Pall',3],'hoist':['Hoist triangle',2],'hoist-s':['Triangle over stripes',3],'str7':['Seven stripes',2],
  'str5t':['Five bands',3],'checky':['Checky',2],'sunburst':['Sunburst',3],'wavy':['Wavy fess',3],'serrated':['Serrated hoist',2],'bord-canton':['Bordure and canton',3],
  'quart-cross':['Quartered cross',3],'diag3':['Diagonal tricolour',3],'chief':['Chief',2],'saltire-b':['Saltire and bordure',3],'disc-band':['Disc on a band',3],
  'str-canton':['Stripes and canton',3],'per-saltire':['Per saltire',2],
  'gyronny':['Gyronny',2],'lozenge':['Lozenge',3],'pile':['Pile',2],'wave2':['Twin waves',3],'chev3':['Triple chevron',3],
  'embattled':['Embattled',3],'peaks':['Three peaks',3],
  'bendy':['Bendy',2],'dancetty':['Dancetty fess',3],'orle':['Orle',2],'hsun':['Hoist sun',3],'compony':['Bordure compony',3],
  'meander':['Meander bands',3],'ermine':['Ermine',2],'hoistbar':['Hoist bar',3],'portico':['Portico',3],'constellation':['Constellation',3],
  'serpent':['Serpent',3],'fdawn':['Founder’s Dawn',3],'fcharter':['Charter Bordure',3],'camo':['Camouflage',3]});
const FG_C4P=new Set(['pall','quart-cross']);
/* the colour under the emblem (index into c, -1 where two meet), for Surprise me */
const FG_UNDER={'tri-h':1,'tri-v':1,'bi-h':-1,'bi-v':-1,cross:2,canton:2,chevron:2,diag:-1,saltire:2,border:0,quarters:-1,stripes:0,pale:1,centre:1,band:1,plain:0,
  'tri-w':1,pall:0,hoist:1,'hoist-s':2,str7:1,str5t:2,checky:-1,sunburst:2,wavy:0,serrated:1,'bord-canton':2,'quart-cross':0,diag3:1,chief:0,'saltire-b':1,'disc-band':2,'str-canton':2,'per-saltire':-1,gyronny:-1,lozenge:2,pile:1,wave2:0,chev3:0,embattled:0,peaks:0,bendy:0,dancetty:1,orle:0,hsun:0,compony:0,meander:0,ermine:0,hoistbar:0,portico:0,constellation:0,serpent:0,fdawn:1,fcharter:0,camo:0};
/* the new emblems, drawn in a 100 × 100 box round the origin */
const FG_EMB=Object.create(null);
(()=>{
  const q=v=>+v.toFixed(1),E=(cx,cy,rx,ry,r)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${r?` transform="rotate(${r} ${cx} ${cy})"`:''}/>`,C=(cx,cy,r)=>`M${cx-r},${cy}a${r},${r} 0 1,0 ${2*r},0a${r},${r} 0 1,0 ${-2*r},0Z`;
  let flw='';for(let i=0;i<5;i++){const a=-90+i*72,t=a*Math.PI/180;flw+=E(q(27*Math.cos(t)),q(27*Math.sin(t)),12.5,17.5,a+90);}
  let sn='';for(let i=0;i<6;i++){const t=(i*60-90)*Math.PI/180,P=(r,da)=>{const u=t+da;return q(r*Math.cos(u))+','+q(r*Math.sin(u));};
    sn+=`M0,0L${P(46,0)}M${P(24,0)}L${q(24*Math.cos(t)+15*Math.cos(t+.8))},${q(24*Math.sin(t)+15*Math.sin(t+.8))}M${P(24,0)}L${q(24*Math.cos(t)+15*Math.cos(t-.8))},${q(24*Math.sin(t)+15*Math.sin(t-.8))}`;}
  let mane='<path d="';for(let i=0;i<32;i++){const t=(i*11.25-90)*Math.PI/180,r=i%2?16:22.5;mane+=(i?'L':'M')+q(-24+r*Math.cos(t))+','+q(-12+r*Math.sin(t));}mane+='Z"/>';
  let cp='';for(let i=0;i<16;i++){const t=(i*22.5-90)*Math.PI/180,r=[48,14,27,14][i%4];cp+=(i?'L':'M')+q(r*Math.cos(t))+','+q(r*Math.sin(t));}
  let wr='';for(const s of [1,-1])for(let i=0;i<7;i++){const th=s>0?115+i*21:65-i*21,t=th*Math.PI/180;wr+=E(q(36*Math.cos(t)),q(2+36*Math.sin(t)),5.5,11.5,th+(s>0?-14:14));}
  Object.assign(FG_EMB,{
    bird:'<path d="M0,-36C5,-36 8,-31 8,-24C20,-22 36,-12 50,6C34,6 20,4 10,2C10,10 12,18 22,42C12,34 6,28 0,26C-6,28 -12,34 -22,42C-12,18 -10,10 -10,2C-20,4 -34,6 -50,6C-36,-12 -20,-22 -8,-24C-8,-31 -5,-36 0,-36Z"/>',
    lion:mane+'<path d="M-34,-23L-47,-20Q-52,-13 -48,-6L-37,-2Z"/><path d="M-10,-14C6,-18 24,-16 34,-11C42,-7 43,7 36,11C28,15 0,15 -10,11Z"/>'+E(27,0,12,13,0)+'<path d="M-19,0H-9V30Q-9,36 -14,36H-24Q-26,32 -19,30Z"/><path d="M-4,4L-15,17L-26,14" fill="none" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M17,4H27V30Q27,36 22,36H12Q10,32 17,30Z"/><path d="M29,2H38V30Q38,36 33,36H24Q22,32 29,30Z"/><path d="M37,-6C49,-8 53,-22 45,-31" fill="none" stroke-width="4.5" stroke-linecap="round"/>'+E(44,-35,5,7.5,-25),
    fish:'<path fill-rule="evenodd" d="M38,0C24,-23 -12,-25 -30,0C-12,25 24,23 38,0Z'+C(24,-6,4)+'"/><path d="M-25,0L-48,-21L-42,0L-48,21Z"/><path d="M-4,-18Q6,-32 18,-16Z"/>',
    sheaf:(()=>{let st='',ea='';for(const a of [-54,-36,-18,0,18,36,54]){const t=a*Math.PI/180,u=Math.sin(t),v=-Math.cos(t),P=(d,w)=>q(u*d-v*w)+','+q(4+v*d+u*w);st+=`M0,4L${P(24,0)}`;ea+=`<path d="M${P(20,0)}C${P(27,6)} ${P(41,5)} ${P(48,0)}C${P(41,-5)} ${P(27,-6)} ${P(20,0)}Z"/>`;}
      return ea+`<path d="${st}M0,8L-21,46M0,8L-10,47M0,8V47M0,8L10,47M0,8L21,46" fill="none" stroke-width="4.2" stroke-linecap="round"/><rect x="-10" y="0" width="20" height="10" rx="2"/>`;})(),
    book:'<path d="M-3,-24C-15,-32 -35,-32 -48,-25V31C-35,24 -15,24 -3,33Z M3,-24C15,-32 35,-32 48,-25V31C35,24 15,24 3,33Z"/>',
    key:'<path fill-rule="evenodd" d="'+C(0,-30,18)+C(0,-30,7.5)+'"/><path d="M-5,-14H5V47H-5Z"/><path d="M5,22H20V30H12V35H20V47H5Z"/><path d="M-10,-15H10V-9H-10Z"/>',
    tower:'<path fill-rule="evenodd" d="M-28,-44H-17V-35H-6V-44H6V-35H17V-44H28V-24H22V30H28V44H-28V30H-22V-24H-28Z M-8,40V24A8,8 0 0 1 8,24V40Z M-4,-4V-14A4,4 0 0 1 4,-14V-4Z"/>',
    ship:'<path d="M-47,10H47L34,33H-34Z"/><path d="M-2.5,-47H2.5V12H-2.5Z"/><path d="M-31,-38Q0,-31 31,-38Q26,-15 31,5Q0,-1 -31,5Q-26,-15 -31,-38Z"/><path d="M2.5,-47L21,-42L2.5,-37Z"/>',
    leaf:'<g transform="rotate(35)"><path fill-rule="evenodd" d="M0,-47C36,-30 36,10 0,37C-36,10 -36,-30 0,-47Z M-1.8,-32H1.8V28H-1.8Z"/><path d="M-2.2,33H2.2V50H-2.2Z"/></g>',
    hand:'<path d="M-15,-4V-30M-5,-4V-40M5,-4V-38M15,-4V-27M-19,14L-35,-3" fill="none" stroke-width="10" stroke-linecap="round"/><path d="M-21,-8H21V18C21,36 12,46 0,46C-12,46 -21,36 -21,18Z"/>',
    flower:flw+'<circle r="7.5"/>',
    snowflake:`<path d="${sn}" fill="none" stroke-width="7" stroke-linecap="round"/>`,
    compass:`<path d="${cp}Z"/>`,
    'e-eye':'<path fill-rule="evenodd" d="M-49,0Q0,-46 49,0Q0,46 -49,0Z'+C(0,0,17)+C(0,0,8)+'"/>',
    'e-bolt':'<path d="M10,-48L-25,6H-4L-13,48L25,-9H4L15,-48Z"/>',
    /* the Founder's Package: the stone that holds the arch, and a founder's rosette */
    'e-keystone':'<path fill-rule="evenodd" d="M-34,-44H34L20,40H-20Z'+C(0,-10,11)+'"/><path d="M-44,44H44V50H-44Z"/>',
    'e-rosette':(()=>{let r='';for(let i=0;i<16;i++){const t=(i*22.5-90)*Math.PI/180,k=i%2?21:48;r+=(i?'L':'M')+q(k*Math.cos(t))+','+q(k*Math.sin(t));}return `<path fill-rule="evenodd" d="${r}Z${C(0,0,13)}${C(0,0,6)}"/>`;})(),
    'e-wreath':wr+'<path d="M-6,44L6,36M6,44L-6,36" fill="none" stroke-width="5" stroke-linecap="round"/>'
  });
})();
Object.assign(EMBLEMS,{bird:'Bird',lion:'Lion',fish:'Fish',sheaf:'Wheat sheaf',book:'Book',key:'Key',tower:'Tower',ship:'Ship',leaf:'Leaf',hand:'Hand',flower:'Flower',snowflake:'Snowflake',compass:'Compass star',
  'e-eye':'Eye','e-bolt':'Lightning bolt','e-wreath':'Laurel wreath','e-keystone':'Keystone','e-rosette':'Founder’s Rosette'});
const FG_PLURAL={Portcullis:'portcullises',Spyglass:'spyglasses',Grapes:'bunches of grapes',Scales:'pairs of scales',Hourglass:'hourglasses','Wheat sheaf':'wheat sheaves',Fish:'fish',Waves:'waves',Lozenge:'lozenges',Oak:'oaks'};
/* unlocks: three patterns and three emblems, each tied to something the nation already does */
Object.assign(UNLOCKS,{'fp-sunburst':{k:'fpat',n:'Sunburst',src:'ach'},'fp-checky':{k:'fpat',n:'Checky',src:'ach'},'fp-wavy':{k:'fpat',n:'Wavy fess',src:'ach'},
  'fp-gyronny':{k:'fpat',n:'Gyronny',src:'ach'},'fp-lozenge':{k:'fpat',n:'Lozenge',src:'ach'},
  'fp-embattled':{k:'fpat',n:'Embattled',src:'ach'},'fp-peaks':{k:'fpat',n:'Three peaks',src:'ach'},
  'fp-hsun':{k:'fpat',n:'Hoist sun',src:'ach'},'fp-compony':{k:'fpat',n:'Bordure compony',src:'ach'},
  'e-eye':{k:'emblem',n:'Eye',src:'set'},'e-bolt':{k:'emblem',n:'Lightning bolt',src:'set'},'e-wreath':{k:'emblem',n:'Laurel wreath',src:'ach'}});
const FG_PU={sunburst:'fp-sunburst',checky:'fp-checky',wavy:'fp-wavy',gyronny:'fp-gyronny',lozenge:'fp-lozenge',embattled:'fp-embattled',peaks:'fp-peaks',hsun:'fp-hsun',compony:'fp-compony',serpent:'fp-serpent',fdawn:'fp-fdawn',fcharter:'fp-fcharter',camo:'fp-camo'},FG_PFB={hsun:'hoist',compony:'border',sunburst:'plain',checky:'quarters',wavy:'tri-h',gyronny:'quarters',lozenge:'centre',embattled:'bi-h',peaks:'bi-h',serpent:'tri-h',fdawn:'chief',fcharter:'border',camo:'tri-h'};
/* emblems only a founder may fly: anyone else's flag shows none (the shop's ids, vouched for by the server's finery/) */
const FG_EU=new Set(['e-keystone','e-rosette','e-nowl','e-aquila','e-kraken','e-tulip','e-sankofa']);
/* the Community Board's achievements: a visit, then visits on five different days (tally cbvisit; cbday is the last day counted) */
achDef('dip','dip-board','b','Town Crier','Visit the Community Board, where every region talks.',1,x=>aT(x,'cbvisit'),{u:'fp-gyronny'});
achDef('dip','dip-board5','s','Regular at the Board','Visit the Community Board on five different days.',5,x=>aT(x,'cbvisit'),{u:'fp-lozenge'});
[['dip-rc1','b','Word of Mouth',1,'Recruit a player: someone founds a nation through your link (Region › Invite).'],['dip-rc3','s','Recruiting Sergeant',3,'Recruit three players through your link.'],['dip-rc10','g','Talent Scout',10,'Recruit ten players through your link.'],['dip-rc25','p','Founder of Founders',25,'Recruit twenty-five players. Half the region owes you a drink.']]
  .forEach(([id,g,t,k,d])=>achDef('dip',id,g,t,d,k,x=>x.npc?0:Array.isArray(x.n.rcp)?x.n.rcp.length:0));
function cbVisited(){
  const n=S.nation;if(!n||n.npc||!n.name||OBS||S.mode==='readonly')return;const day=Math.floor(Date.now()/DAY);
  if(tallyOf(n,'cbday')===day)return;
  const m=clone(n);if(!m.tly||typeof m.tly!=='object')return;m.tlf=m.tlf||{};m.tly.cbday=day;m.tly.cbvisit=(m.tly.cbvisit||0)+1;if(!m.tlf.cbvisit)m.tlf.cbvisit=Date.now();
  commit(m);saveSoon();
}
CZ_EMBS.push('e-eye','e-bolt','e-wreath','e-keystone','e-rosette');
for(const [a,u] of [['dip-board','fp-gyronny'],['dip-board5','fp-lozenge'],['odd-flag','fp-sunburst'],['odd-flag10','fp-checky'],['land-isles','fp-wavy'],['games-g1','e-wreath']]){const A=ACH_BY_ID[a];if(A&&!A.u){A.u=u;ACH_BY_U[u]=A;}}
for(const [s,u] of [['spies','e-eye'],['engines','e-bolt']]){const T=COL_SET_BY_ID[s];if(T&&Array.isArray(T.u)&&!T.u.includes(u))T.u.push(u);}

COMMIT_HOOKS.push(n=>{if(!n||!n.flag||!n.flag.ar||typeof czCleanArms!=='function')return;const a=czCleanArms((n.cz&&n.cz.a)||czDefaultArms(n,1));if(a&&JSON.stringify(n.flag.arm)!==JSON.stringify(a))n.flag.arm=a;});
/* ── drawing ── */
function flagSVG(f,label,opt){
  f=f||{};
  const p=czHas(PATTERNS,f.p)?f.p:'tri-v';
  const c=[0,1,2].map(i=>safeColor(f.c&&f.c[i],DEF_FLAG.c[i]));
  const a=c[0],b=c[1],cc=c[2];
  const e=czHas(EMBLEMS,f.e)?f.e:'none',ec=safeColor(f.ec,'#F2C230');
  let body='',ex=150,ey=100,sc=1;
  const R=(x,y,w,h,fl)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fl}"/>`;
  const np=FG_PAT[p];
  if(np){const v=np(a,b,cc,safeColor(f.c4,FG_C4D),R);body=v[0];ex=v[1];ey=v[2];sc=v[3];}
  else switch(p){
    case 'tri-h':body=R(0,0,300,200,a)+R(0,66.5,300,67,b)+R(0,133.3,300,66.7,cc);break;
    case 'tri-v':body=R(0,0,300,200,a)+R(99.5,0,101,200,b)+R(200,0,100,200,cc);break;
    case 'bi-h':body=R(0,0,300,200,a)+R(0,100,300,100,b);break;
    case 'bi-v':body=R(0,0,300,200,a)+R(150,0,150,200,b);break;
    case 'cross':body=R(0,0,300,200,a)+R(80,0,50,200,b)+R(0,75,300,50,b)+R(93,0,24,200,cc)+R(0,88,300,24,cc);ex=105;sc=.5;break;
    case 'canton':body=R(0,0,300,200,a)+R(0,100,300,100,b)+R(0,0,130,100,cc);ex=65;ey=50;sc=.75;break;
    case 'chevron':body=R(0,0,300,200,a)+R(0,100,300,100,b)+`<polygon points="0,0 130,100 0,200" fill="${cc}"/>`;ex=44;sc=.68;break;
    case 'diag':body=R(0,0,300,200,a)+`<polygon points="300,0 300,200 0,200" fill="${b}"/>`;break;
    case 'saltire':body=R(0,0,300,200,a)+`<path d="M-10,-7L310,207M310,-7L-10,207" stroke="${b}" stroke-width="44"/><path d="M-10,-7L310,207M310,-7L-10,207" stroke="${cc}" stroke-width="14"/>`;sc=.8;break;
    case 'border':body=R(0,0,300,200,b)+R(18,18,264,164,a);break;
    case 'quarters':body=R(0,0,300,200,a)+R(150,0,150,100,b)+R(0,100,150,100,b);break;
    case 'stripes':body=R(0,0,300,200,a)+R(0,40,300,40,b)+R(0,120,300,40,b);sc=.9;break;
    case 'pale':body=R(0,0,300,200,a)+R(75,0,150,200,b);break;
    case 'centre':body=R(0,0,300,200,a)+R(125,40,50,120,b)+R(85,80,130,40,b);sc=.42;break;
    case 'band':body=R(0,0,300,200,a)+`<path d="M-30,230L330,-30" stroke="${cc}" stroke-width="76"/><path d="M-30,230L330,-30" stroke="${b}" stroke-width="52"/>`;ex=58;ey=50;sc=.62;break;
    default:body=R(0,0,300,200,a);
  }
  /* the designer's own stripes or quarters take the place of the pattern */
  if(f.sn>=2)body=fgStripes(f,c);else if(Array.isArray(f.q4)&&f.q4.length===4)body=R(0,0,150,100,f.q4[0])+R(150,0,150,100,f.q4[1])+R(0,100,150,100,f.q4[2])+R(150,100,150,100,f.q4[3]);
  if(opt&&opt.emb)sc=opt.emb;
  /* the Flag Studio's free placement and scale of the emblem */
  const free=!(opt&&opt.emb)&&typeof f.ex==='number'&&typeof f.ey==='number';if(free){ex=f.ex*3;ey=f.ey*2;}if(!(opt&&opt.emb)&&f.esc)sc*=f.esc;
  const ff=free&&f.ep?Object.assign({},f,{ep:undefined}):f;
  if(opt&&opt.geo){let gx=ex,gy=ey,gs=sc;if(!free&&f.ep&&FG_EP.includes(f.ep)&&FG_OWN[p]!==f.ep){const P=FG_POS[f.ep];gx=P[0];gy=P[1];gs=P[2]*(f.esc||1);}Object.assign(opt.geo,{x:gx,y:gy,r:42*gs*(FG_SIZE[f.es]||1),ex,ey,sc,p,e,free,ff});}
  let em=f.ar&&f.arm&&!(opt&&opt.emb)?fgArms(f,ex,ey,sc):e==='none'?'':f.ea&&!(opt&&opt.emb)?fgArrange(f,e,ex,ey,sc,ec):!(opt&&opt.emb)&&(f.es||ff.ep||f.en||f.eo)?fgEmbs(ff,p,e,ex,ey,sc,ec):emblemSVG(e,ex,ey,42*sc,ec);
  if(em&&!(opt&&opt.emb)&&(f.er||f.esh)){const sid='fgs'+(++fid);em=`${f.esh?`<filter id="${sid}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="2.5" dy="3" stdDeviation="2" flood-color="#000" flood-opacity=".45"/></filter>`:''}<g${f.esh?` filter="url(#${sid})"`:''}${f.er?` transform="rotate(${f.er} ${fgF(ex)} ${fgF(ey)})"`:''}>${em}</g>`;}
  const cant=f.cn?fgCanton(f):'',bord=f.bd?fgBorder(f):'',pr=FG_PR.includes(f.pr)?f.pr:'';
  const vb=pr==='r12'?'0 25 300 150':pr==='r35'?'0 10 300 180':pr==='r11'?'50 0 200 200':'0 0 300 200';
  const cid=pr==='swt'||pr==='pen'?'fgc'+(++fid):'',clip=cid?`<clipPath id="${cid}"><path d="${pr==='pen'?'M0 0L300 100L0 200Z':'M0 0H300L228 100L300 200H0Z'}"/></clipPath>`:'';
  const inner=`${body}${cant}${bord}${em}${fglArt(f.layers)}${f.tx?fgWords(f,c):''}${f.fb?fgFabric(f):''}`;
  return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label||'Flag')}"${pr?` data-pr="${pr}"`:''}>${clip}${cid?`<g clip-path="url(#${cid})">${inner}</g>`:inner}</svg>`;
}
/* the Flag Studio's canton: the upper hoist corner in its own colour, with its charges in a ring, in rows or one alone */
function fgCanton(f){
  const [W,H]=fgCantonWH(f);
  if(f.cp==='fly'||f.cp==='both'){const one=fgCanton(Object.assign({},f,{cp:undefined}));return (f.cp==='both'?one:'')+`<g transform="translate(${300-W} 0)">${one}</g>`;}
  const ce=czHas(EMBLEMS,f.ce)&&f.ce!=='none'?f.ce:'star',col=safeColor(f.cec,'#FFFFFF');
  return `<rect width="${W}" height="${H}" fill="${f.cn}"/>`+fgCantonPts(f).map(([x,y,r])=>emblemSVG(ce,x,y,r,col)).join('');
}
/* the canton's size and shape (cs, Flag Studio round four): the usual 130 × 100, the exact quarter, a square, a small
   one, or a panel the full height of the hoist; flag units */
const FG_CS={'':[130,100],q:[150,100],sq:[100,100],sm:[90,60],h:[100,200]};
const fgCantonWH=f=>FG_CS[f&&f.cs]||FG_CS[''];
/* where the canton's charges stand, [x, y, r] in flag units */
function fgCantonPts(f){
  const [W,H]=fgCantonWH(f),M=Math.min(W,H),k=f.ck||(f.ca==='one'?1:12),out=[];
  if(f.ca==='one'||k===1)out.push([W/2,H/2,30*M/100]);
  else if(f.ca==='rows'){const cols=Math.max(1,Math.round(Math.ceil(Math.sqrt(k*1.4))*Math.sqrt(W/H*.77))),rows=Math.ceil(k/cols),r=Math.min(W/cols,H/rows)*.34;let i=0;for(let y=0;y<rows;y++)for(let x=0;x<cols&&i<k;x++,i++)out.push([(x+.5+(y%2?.25:0))*W/cols,(y+.5)*H/rows,r]);}
  else{const RX=M*.32*(W/H>1.4?1.25:1),RY=M*.32*(H/W>1.4?1.6:1),r=Math.min(M*.09,Math.min(RX,RY)*Math.sin(Math.PI/k)*1.1);for(let i=0;i<k;i++){const t=-Math.PI/2+i*2*Math.PI/k;out.push([W/2+Math.cos(t)*RX,H/2+Math.sin(t)*RY,r]);}}
  return out;
}
/* Separate into layers: the field's stripes and shapes, the canton and its charges, the border and the emblem each
   become a layer of their own over a plain field, so they move, turn, recolour and reorder apart. A part that cannot
   be drawn as layers (wavy stripes, a sawtooth, arms, an arranged emblem…) stays as it was. */
const fgLay=(k,x,y,w,h,col,r)=>({k,x:Math.round(x/3*10)/10,y:Math.round(y/2*10)/10,w:Math.round(clamp(w/3,2,150)*10)/10,h:Math.round(clamp(h/2,2,150)*10)/10,r:r||0,c:safeColor(col,'#888888')});
function fgFieldParts(f){
  if(f.sn>=2&&f.sv)return null;
  const c=[0,1,2].map(i=>safeColor(f.c&&f.c[i],DEF_FLAG.c[i])),out=[];let field=null;
  if(f.sn>=2){const n=f.sn,V=f.so==='v',ws=Array.isArray(f.sw)&&f.sw.length===n?f.sw:Array(n).fill(1),tot=ws.reduce((a,b)=>a+b,0),cs=Array.isArray(f.scs)&&f.scs.length===n?f.scs:Array.from({length:n},(_,i)=>i%2?c[1]:c[0]);
    let acc=ws[0];for(let i=1;i<n;i++){const a=acc/tot,b=(acc+ws[i])/tot;acc+=ws[i];out.push(V?fgLay('stripe',(a+b)/2*300,100,(b-a)*300,200,cs[i]):fgLay('stripe',150,(a+b)/2*200,300,(b-a)*200,cs[i]));}
    return {field:cs[0],parts:out};}
  const g={p:f.p,c:f.c,c4:f.c4,e:'none'};if(f.q4)g.q4=f.q4;
  const inner=flagSVG(g,'').replace(/^<svg[^>]*>|<\/svg>$/g,''),tags=inner.match(/<[a-zA-Z]+\b[^>]*>/g)||[];
  const at=(t,a)=>{const m=t.match(new RegExp('\\s'+a+'="([^"]*)"'));return m?m[1]:null;};
  for(const t of tags){const nm=t.match(/^<([a-zA-Z]+)/)[1];
    if(nm==='rect'){const x=+(at(t,'x')||0),y=+(at(t,'y')||0),w=+at(t,'width'),h=+at(t,'height'),fl=at(t,'fill');if(!fl||!(w>0&&h>0))return null;
      if(fl==='none'){const st=at(t,'stroke'),sw=+at(t,'stroke-width');if(!st||!(sw>0&&sw<=20)||field===null)return null;out.push(Object.assign(fgLay('border',x+w/2,y+h/2,w,h,st),{b:sw}));continue;}
      if(field===null&&x<=0&&y<=0&&w>=300&&h>=200){field=fl;continue;}if(field===null)return null;out.push(fgLay('stripe',x+w/2,y+h/2,w,h,fl));}
    else if(nm==='polygon'){const pts=(at(t,'points')||'').trim().split(/[\s,]+/).map(Number),fl=at(t,'fill');if(pts.length!==6||!fl||field===null)return null;
      const P=[[pts[0],pts[1]],[pts[2],pts[3]],[pts[4],pts[5]]],xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),W=x1-x0,H=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2;
      const near=(a,b)=>Math.abs(a-b)<.6,has=(x,y)=>P.some(q=>near(q[0],x)&&near(q[1],y)),box=[[x0,y0],[x1,y0],[x0,y1],[x1,y1]],on=box.filter(q=>has(q[0],q[1]));
      if(on.length===3){const miss=box.find(q=>!has(q[0],q[1])),o=fgLay('corner',cx,cy,W,H,fl);if(miss[0]===x1)o.fx=1;if(miss[1]===y1)o.fy=1;out.push(o);}
      else if(on.length===2){const ap=P.find(q=>!on.some(k=>near(k[0],q[0])&&near(k[1],q[1])));
        if(near(ap[0],x1)&&near(ap[1],cy))out.push(fgLay('tri',cx,cy,W,H,fl));
        else if(near(ap[0],x0)&&near(ap[1],cy))out.push(Object.assign(fgLay('tri',cx,cy,W,H,fl),{fx:1}));
        else if(near(ap[0],cx)&&(near(ap[1],y1)||near(ap[1],y0)))out.push(fgLay('tri',cx,cy,H,W,fl,near(ap[1],y1)?90:-90));
        else return null;}
      else return null;}
    else if(nm==='path'){const d=at(t,'d')||'',st=at(t,'stroke'),sw=+at(t,'stroke-width'),fl=at(t,'fill');if(!st||!(sw>0)||(fl&&fl!=='none')||field===null)return null;
      const re=/M\s*(-?[\d.]+)[ ,](-?[\d.]+)\s*L\s*(-?[\d.]+)[ ,](-?[\d.]+)/g,segs=[...d.matchAll(re)];if(!segs.length||d.replace(re,'').trim())return null;
      for(const m of segs){const [a,b,e,h]=m.slice(1,5).map(Number);out.push(fgLay('stripe',(a+e)/2,(b+h)/2,Math.hypot(e-a,h-b),sw,st,Math.round(Math.atan2(h-b,e-a)*1800/Math.PI)/10));}}
    else if(nm!=='svg'&&nm!=='g')return null;}
  return field===null?null:{field,parts:out};
}
const fgFieldOn=f=>f.p!=='plain'||f.sn>=2||!!f.q4;
const fgEmbSplit=f=>f.e!=='none'&&!f.ea&&!(f.en>1)&&!f.eo&&!f.ar;
/* the parts still fused into the base, by name */
function fgFused(f){const o=[];if(!f)return o;if(fgFieldOn(f)){const fp=fgFieldParts(f);if(fp&&fp.parts.length)o.push('field');}if(f.cn&&!f.cp)o.push('canton');if(f.bd==='edge'||f.bd==='frame')o.push('border');if(fgEmbSplit(f))o.push('emblem');return o;}
function fgSplit(f){
  const L=Array.isArray(f.layers)?f.layers:[],add=[],moved=[],room=()=>FGL_MAX-L.length-add.length;
  const fp=fgFieldOn(f)?fgFieldParts(f):null;
  if(fp&&fp.parts.length&&fp.parts.length<=room()){add.push(...fp.parts);f.p='plain';f.c=[safeColor(fp.field,'#888888'),f.c[1],f.c[2]];for(const q of ['sn','so','sw','scs','sv','q4'])delete f[q];moved.push('field');}
  if(f.cn&&!f.cp){const pts=fgCantonPts(f),[CW,CH]=fgCantonWH(f);if(1+pts.length<=room()){const ce=czHas(EMBLEMS,f.ce)&&f.ce!=='none'?f.ce:'star',col=safeColor(f.cec,'#FFFFFF');
    add.push(fgLay('stripe',CW/2,CH/2,CW,CH,f.cn),...pts.map(([x,y,r])=>Object.assign(fgLay('emblem',x,y,r*2,r*2,col),{e:ce})));
    for(const q of ['cn','ce','ck','ca','cec','cp','cs'])delete f[q];moved.push('canton');}}
  if((f.bd==='edge'||f.bd==='frame')&&room()>=1){const col=safeColor(f.bdc,safeColor(f.c4,'#C9961A'));
    add.push(f.bd==='frame'?Object.assign(fgLay('border',150,100,284,184,col),{b:16}):Object.assign(fgLay('border',150,100,292,192,col),{b:6}));delete f.bd;delete f.bdc;moved.push('border');}
  if(fgEmbSplit(f)&&room()>=1){const G={};flagSVG(f,'',{geo:G});if(G.r){
    add.push(Object.assign(fgLay('emblem',G.x,G.y,G.r*2,G.r*2,safeColor(f.ec,'#F2C230'),f.er||0),{e:f.e}));
    f.e='none';for(const q of ['ex','ey','esc','ep','er','esh','es','en'])delete f[q];moved.push('emblem');}}
  if(add.length)f.layers=add.concat(L);
  return moved;
}
/* the designer's own stripes: how many, upright or across, each its width and colour, their edges straight, wavy,
   zigzag or curved. Each stripe is drawn from its edge to the far side, so the next one lies over it */
function fgStripes(f,c){
  const n=f.sn,V=f.so==='v',ws=Array.isArray(f.sw)&&f.sw.length===n?f.sw:Array(n).fill(1),tot=ws.reduce((a,b)=>a+b,0),L=V?300:200,cs=Array.isArray(f.scs)&&f.scs.length===n?f.scs:Array.from({length:n},(_,i)=>i%2?c[1]:c[0]);
  const edge=(at,i)=>{const A=6,k=f.sv;if(!k||i===0)return V?`L${fgF(at)} 200`:`L300 ${fgF(at)}`;let d='';
    if(k==='curve')return V?`Q${fgF(at-14)} 100 ${fgF(at)} 200`:`Q150 ${fgF(at-14)} 300 ${fgF(at)}`;
    const span=V?200:300,step=k==='zig'?span/10:span/5;for(let s=step;s<=span+.01;s+=step){const mid=s-step/2,o=(Math.round(s/step)%2?1:-1)*A;d+=k==='zig'?(V?`L${fgF(at+o)} ${fgF(mid)}L${fgF(at)} ${fgF(s)}`:`L${fgF(mid)} ${fgF(at+o)}L${fgF(s)} ${fgF(at)}`):(V?`Q${fgF(at+o*1.6)} ${fgF(mid)} ${fgF(at)} ${fgF(s)}`:`Q${fgF(mid)} ${fgF(at+o*1.6)} ${fgF(s)} ${fgF(at)}`);}return d;};
  let out='',acc=0;for(let i=0;i<n;i++){const at=acc/tot*L;acc+=ws[i];
    out+=V?`<path d="M300 0H${fgF(at)}${i?`${edge(at,i).replace(/^L/,'L')}`:'V200'}H300Z" fill="${cs[i]}"/>`:`<path d="M0 200V${fgF(at)}${edge(at,i)}V200Z" fill="${cs[i]}"/>`;}
  return out;
}
/* the coat of arms on the flag (its copy f.arm, kept in step with the arms), where the emblem would stand */
function fgArms(f,x,y,sc){const svg=typeof czArmsSVG==='function'?czArmsSVG(f.arm,f.ar==='full'?{full:1}:{shield:1}):'';if(!svg)return '';const h=(f.ar==='full'?112:96)*sc,w=h*(f.ar==='full'?1.1:.84);
  return svg.replace(/^<svg\b([^>]*)>/,(m,a)=>`<svg x="${fgF(x-w/2)}" y="${fgF(y-h/2)}" width="${fgF(w)}" height="${fgF(h)}"${a.replace(/\s(class|role|aria-label|aria-hidden)="[^"]*"/g,'')} aria-hidden="true">`);}
/* words on the flag: along the top or bottom, in the middle, or on a band of their own */
function fgWords(f,c){const t=String(f.tx).toUpperCase(),col=safeColor(f.tc,'#FFFFFF'),scr=f.tf==='scr'&&f.ts,fam=f.tf==='sans'?'Inter,Arial,sans-serif':f.tf==='script'?"'Great Vibes',cursive":f.tf==='mono'?"'IBM Plex Mono',monospace":'Cinzel,Georgia,serif',fs=Math.max(10,Math.min(26,520/(t.length+4)));
  const T=(y,extra)=>scr?fgScr(f.ts,f.tx,+y,fs*.86,f.tp==='band'?280:270,col):`<text x="150" y="${y}" text-anchor="middle" font-family="${fam}" font-weight="700" font-size="${fgF(fs)}" letter-spacing="${f.tf==='script'?0:2}" fill="${col}"${extra||''}>${esc(f.tf==='script'?String(f.tx):t)}</text>`;
  if(f.tp==='top')return T(10+fs);if(f.tp==='centre')return T(100+fs*.35);
  if(f.tp==='band')return `<rect x="0" y="${fgF(160-fs)}" width="300" height="${fgF(fs+18)}" fill="${c[2]}" opacity=".92"/>`+T(fgF(160+fs*.35));
  return T(192);}
/* the cloth: woven threads, sewn seams, or a silk sheen, still */
function fgFabric(f){const id='fgb'+(++fid);
  if(f.fb==='woven')return `<pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 1.5H3M1.5 0V3" stroke="#000" stroke-width=".35" opacity=".18"/></pattern><rect width="300" height="200" fill="url(#${id})"/>`;
  if(f.fb==='seams'){const n=f.sn>=2?f.sn:3,ws=Array.isArray(f.sw)&&f.sw.length===n?f.sw:Array(n).fill(1),tot=ws.reduce((a,b)=>a+b,0),V=f.so==='v';let d='',acc=0;for(let i=1;i<n;i++){acc+=ws[i-1];const at=fgF(acc/tot*(V?300:200));d+=V?`M${at} 0V200`:`M0 ${at}H300`;}
    return `<path d="${d}" stroke="#000" stroke-width="1.2" opacity=".22"/><path d="${d}" stroke="#fff" stroke-width=".6" stroke-dasharray="3 3" opacity=".55" transform="translate(${V?'2 0':'0 2'})"/><rect x="1.5" y="1.5" width="297" height="197" fill="none" stroke="#000" stroke-width="1" stroke-dasharray="3 3" opacity=".25"/>`;}
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient><rect width="300" height="200" fill="url(#${id})"/>`;}
/* its border: edging, a wide frame, a sawtooth hoist or a fringe on the fly */
function fgBorder(f){const c=safeColor(f.bdc,safeColor(f.c4,'#C9961A'));
  if(f.bd==='frame')return `<path d="M0 0H300V200H0ZM16 16V184H284V16Z" fill="${c}" fill-rule="evenodd"/>`;
  if(f.bd==='saw'){let d='';for(let y=0;y<200;y+=20)d+=`M0 ${y}L24 ${y+10}L0 ${y+20}Z`;return `<rect width="10" height="200" fill="${c}"/><path d="${d}" fill="${c}"/>`;}
  if(f.bd==='fringe'){let d='';for(let y=2;y<200;y+=4)d+=`M292 ${y}h8`;return `<path d="${d}" stroke="${c}" stroke-width="2.2"/><rect x="290" width="3" height="200" fill="${c}"/>`;}
  return `<rect x="4" y="4" width="292" height="192" fill="none" stroke="${c}" stroke-width="6"/>`;}
/* charges in a row, a constellation (seeded, the same every time) or scattered over the whole flag */
function fgArrange(f,e,x,y,sc,ec){return fgArrangePts(f,x,y,sc).map(([px,py,rr])=>emblemSVG(e,px,py,rr,ec)).join('');}
function fgArrangePts(f,x,y,sc){
  const k=f.ek||6,r=42*sc*.4,out=[];
  if(f.ea==='row'){const span=Math.min(260,k*r*2.6),st=k>1?span/(k-1):0;for(let i=0;i<k;i++)out.push([x-span/2+i*st,y,r]);}
  else{const g=rng(hash('fga:'+k+':'+f.ea+':'+(f.c||[]).join('')));const W=f.ea==='scat'?280:150,H=f.ea==='scat'?180:110,cx=f.ea==='scat'?150:x,cy=f.ea==='scat'?100:y;
    for(let i=0;i<k;i++){let px,py,t=0;do{px=cx-W/2+g()*W;py=cy-H/2+g()*H;t++;}while(t<30&&out.some(q=>Math.hypot(q[0]-px,q[1]-py)<r*2.2));out.push([px,py,r*(f.ea==='cons'?.7+g()*.6:1)]);}}
  return out;
}
function emblemSVG(e,x,y,r,col){
  const d=FG_EMB[e];if(d===undefined)return emblemSVG0(e,x,y,r,col);
  return `<g transform="translate(${fgF(x)} ${fgF(y)}) scale(${(r/50).toFixed(3)})" fill="${col}" stroke="${col}" stroke-width="0">${d}</g>`;
}
const fgCount=(n,e)=>n===3||n===5?n:Number.isInteger(n)&&n>=7&&n<=12&&FG_RING.has(e)?n:1;
/* the emblem with its options: where, how big, how many, and what frames it */
function fgEmbs(f,p,e,x,y,sc,ec){
  const {pts,fr,r}=fgEmbsPts(f,p,e,x,y,sc),d=safeColor(f.c4,FG_C4D);
  let s='';for(const [px,py,k] of pts)s+=emblemSVG(e,px,py,k,ec);
  const eo=f.eo;
  if(eo===1){const id='fgo'+(++fid),w=Math.max(1.2,pts[0][2]*.09);s=`<filter id="${id}" x="-.3" y="-.3" width="1.6" height="1.6"><feMorphology in="SourceAlpha" operator="dilate" radius="${fgF(w)}" result="d"/><feFlood flood-color="${d}"/><feComposite in2="d" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter><g filter="url(#${id})">${s}</g>`;}
  if(eo===2||eo===3){
    const sw=Math.max(1.4,r*.07),shape=fr[0]==='p'?`<rect x="${fgF(fr[1]-fr[3])}" y="${fgF(fr[2]-fr[4])}" width="${fgF(fr[3]*2)}" height="${fgF(fr[4]*2)}" rx="${fgF(fr[4])}"`:`<circle cx="${fgF(fr[1])}" cy="${fgF(fr[2])}" r="${fgF(fr[3])}"`;
    s=eo===3?`${shape} fill="${d}"/>${s}`:`${s}${shape} fill="none" stroke="${d}" stroke-width="${fgF(sw)}"/>`;
  }
  return s;
}
/* where fgEmbs draws: its charges [x, y, r] and its frame, ['p', x, y, half width, half height] or ['c', x, y, r] */
function fgEmbsPts(f,p,e,x,y,sc){
  if(f.ep&&FG_EP.includes(f.ep)&&FG_OWN[p]!==f.ep){const P=FG_POS[f.ep];x=P[0];y=P[1];sc=P[2];}
  const r=42*sc*(FG_SIZE[f.es]||1),n=fgCount(f.en,e),pts=[];let fr;
  if(n===3){const s=r*1.22,k=r*.5;pts.push([x-s,y,k],[x,y,k],[x+s,y,k]);fr=['p',x,y,s+k*1.35,k*1.35];}
  else if(n===5){const fd=f.eo>1,R=r*(fd?.95:1.25),k=r*.3;for(let i=0;i<5;i++){const t=(-160+i*35)*Math.PI/180;pts.push([x+R*Math.cos(t),y+(fd?0:R*.55)+R*Math.sin(t),k]);}if(fd)fr=['c',x,y,R+k*1.4];}
  else if(n>1){const R=r*.95,k=Math.min(r*.3,R*Math.sin(Math.PI/n)*.95);for(let i=0;i<n;i++){const t=-Math.PI/2+i*2*Math.PI/n;pts.push([x+R*Math.cos(t),y+R*Math.sin(t),k]);}}
  else pts.push([x,y,r]);
  if(!fr){let m=0;for(const [px,py,k] of pts)m=Math.max(m,Math.hypot(px-x,py-y)+k*(n>1?1.3:1.12));fr=['c',x,y,m];}
  return {pts,fr,r,x,y};
}

/* ── the record ── */
function fgOpt(fl){
  const o={};if(!fl||typeof fl!=='object')return o;
  const c4=safeColor(fl.c4,'');if(c4&&c4!==FG_C4D)o.c4=c4;
  if(fl.es==='s'||fl.es==='l')o.es=fl.es;
  if(FG_EP.includes(fl.ep))o.ep=fl.ep;
  if(fl.en===3||fl.en===5||(Number.isInteger(fl.en)&&fl.en>=7&&fl.en<=12))o.en=fl.en;
  if(fl.eo===1||fl.eo===2||fl.eo===3)o.eo=fl.eo;
  /* Flag Studio: proportion (pr), a canton (cn its colour; ce, ck, ca, cec its charges), a border (bd, bdc), charges in
     a row, constellation or scatter (ea, ek), the emblem placed freely (ex, ey in %, esc its scale), a remix credit (rx) */
  const PR=['r12','r35','r11','swt','pen'],CA=['ring','rows','one'],BD=['edge','frame','saw','fringe'],EA=['row','cons','scat'];
  if(PR.includes(fl.pr))o.pr=fl.pr;
  const cn=safeColor(fl.cn,'');if(cn){o.cn=cn;if(czHas(EMBLEMS,fl.ce)&&fl.ce!=='none')o.ce=fl.ce;if(Number.isInteger(fl.ck)&&fl.ck>=1&&fl.ck<=24)o.ck=fl.ck;if(CA.includes(fl.ca))o.ca=fl.ca;const cc=safeColor(fl.cec,'');if(cc)o.cec=cc;}
  if(BD.includes(fl.bd)){o.bd=fl.bd;const bc=safeColor(fl.bdc,'');if(bc)o.bdc=bc;}
  if(EA.includes(fl.ea)){o.ea=fl.ea;o.ek=Number.isInteger(fl.ek)?clamp(fl.ek,2,24):6;}
  if(typeof fl.ex==='number'&&typeof fl.ey==='number'&&Number.isFinite(fl.ex)&&Number.isFinite(fl.ey)){o.ex=Math.round(clamp(fl.ex,0,100)*10)/10;o.ey=Math.round(clamp(fl.ey,0,100)*10)/10;}
  if(typeof fl.esc==='number'&&Number.isFinite(fl.esc)&&fl.esc!==1)o.esc=Math.round(clamp(fl.esc,.4,2.5)*100)/100;
  /* Flag Studio, round two: the coat of arms on the flag (ar, with arm its copy, kept in step with the arms), stripes of
     the designer's own (sn count, so 'v' upright, sw widths, scs a colour each, sv their edges), four quarters (q4),
     the canton on the fly or both upper corners (cp), the emblem turned (er) or shadowed (esh), words (tx, tp, tc,
     tf) and the cloth (fb) */
  if(fl.ar==='shield'||fl.ar==='full'){o.ar=fl.ar;if(typeof czCleanArms==='function'){const a=czCleanArms(fl.arm);if(a)o.arm=a;}}
  if(Number.isInteger(fl.sn)&&fl.sn>=2&&fl.sn<=13){const n=fl.sn;o.sn=n;if(fl.so==='v')o.so='v';
    if(Array.isArray(fl.sw)&&fl.sw.length===n&&fl.sw.every(w=>Number.isInteger(w)&&w>=1&&w<=6)&&fl.sw.some(w=>w!==1))o.sw=fl.sw.slice();
    if(Array.isArray(fl.scs)&&fl.scs.length===n){const cs=fl.scs.map(c=>safeColor(c,''));if(cs.every(Boolean))o.scs=cs;}
    if(['wave','zig','curve'].includes(fl.sv))o.sv=fl.sv;}
  if(Array.isArray(fl.q4)&&fl.q4.length===4){const q=fl.q4.map(c=>safeColor(c,''));if(q.every(Boolean))o.q4=q;}
  if(o.cn&&(fl.cp==='fly'||fl.cp==='both'))o.cp=fl.cp;
  if(o.cn&&Object.hasOwn(FG_CS,fl.cs)&&fl.cs)o.cs=fl.cs;
  if(typeof fl.er==='number'&&Number.isFinite(fl.er)&&Math.round(fl.er)%360!==0)o.er=Math.round(clamp(fl.er,-180,180));if(fl.esh===1)o.esh=1;
  if(typeof fl.tx==='string'){const t=fl.tx.replace(/[<>"`\\{}]/g,'').replace(/\s+/g,' ').trim().slice(0,30);if(t){o.tx=t;if(['top','bottom','centre','band'].includes(fl.tp))o.tp=fl.tp;const tc=safeColor(fl.tc,'');if(tc)o.tc=tc;if(['sans','script','mono'].includes(fl.tf))o.tf=fl.tf;else if(fl.tf==='scr'){const q=scrClean(fl.ts);if(q&&JSON.stringify(q).length<=SCR_FTS+100){o.tf='scr';o.ts=q;}}}}
  if(['woven','seams','silk'].includes(fl.fb))o.fb=fl.fb;
  if(typeof fl.rx==='string'){const rx=fl.rx.replace(/[<>"`\\{}]/g,'').trim().slice(0,40);if(rx)o.rx=rx;}
  /* Flag Studio, round five: what the flag means (mn), a line of words for each part, keyed by its colour (#RRGGBB), an
     emblem's id, or _ for the flag as a whole; at most twelve lines of 80 characters (FG_MN_MAX, FG_MN_LEN) */
  if(fl.mn&&typeof fl.mn==='object'&&!Array.isArray(fl.mn)){const m={};let k=0;for(const [p,v] of Object.entries(fl.mn)){if(k>=12)break;if(typeof v!=='string')continue;
    const key=/^#[0-9a-f]{6}$/i.test(p)?p.toUpperCase():p==='_'||(p!=='none'&&czHas(EMBLEMS,p))?p:'',t=v.replace(/[<>"`\\{}]/g,'').replace(/\s+/g,' ').trim().slice(0,80);
    if(key&&t&&!m[key]){m[key]=t;k++;}}if(k)o.mn=m;}
  const layers=fglNorm(fl.layers);if(layers.length)o.layers=layers;
  return o;
}
/* in place, in a fixed key order, defaults left out: two equal flags stringify the same (a k key, as
   province flags carry, is kept in front) */
function fgCanon(f){
  const o={...(f.k!==undefined?{k:f.k}:{}),p:czHas(PATTERNS,f.p)?f.p:DEF_FLAG.p,c:[0,1,2].map(i=>safeColor(f.c&&f.c[i],DEF_FLAG.c[i])),e:czHas(EMBLEMS,f.e)?f.e:'none',ec:safeColor(f.ec,'#F2C230'),...fgOpt(f)};
  for(const k of Object.keys(f))delete f[k];return Object.assign(f,o);
}
/* any flag, normalised with the new fields kept; with a nation, an earned pattern it doesn't hold falls back */
function flagNorm(f,n){
  const o=fgCanon(Object.assign({},f&&typeof f==='object'&&!Array.isArray(f)?f:{}));
  if(n&&FG_PU[o.p]&&!czHolds(n,FG_PU[o.p],n.cz))o.p=FG_PFB[o.p];
  if(n&&FG_EU.has(o.e)&&!czHolds(n,o.e,n.cz))o.e='none';
  if(n&&o.ce&&(FG_EU.has(o.ce)||czU(o.ce))&&!czHolds(n,o.ce,n.cz))delete o.ce;
  if(o.layers){o.layers=fglNorm(o.layers,n);if(!o.layers.length)delete o.layers;}
  return o;
}
NORM_HOOKS.push((n,d)=>{
  const f=n.flag;if(!f||typeof f!=='object')return;
  if(!czHas(PATTERNS,f.p))f.p=DEF_FLAG.p;if(!czHas(EMBLEMS,f.e))f.e='none';
  Object.assign(f,fgOpt(d&&d.flag));
  /* an emblem layer earned or bought stays when the record says the nation holds it (n.cz.u, written at every save), as
     the main emblem does above (czClean). Not czHolds: the nation being read is not on the page yet, so for a Shop
     emblem it found no owner and dropped the layer, and the next save kept the loss (Svoboda's dragons, 18 Dec 2026).
     Drawing another player's flag still asks the Shop's list (flagNorm). */
  if(f.layers){const held=n.cz&&Array.isArray(n.cz.u)?n.cz.u:[];f.layers=fglNorm(f.layers).filter(l=>l.k!=='emblem'||!czU(l.e)||UNLOCKS[l.e].src==='free'||held.includes(l.e));if(!f.layers.length)delete f.layers;}
  const u=FG_PU[f.p];if(u&&!(n.cz&&Array.isArray(n.cz.u)&&n.cz.u.includes(u)))f.p=FG_PFB[f.p];
});
/* a flag flying an earned pattern records what its owner holds, as emblems do */
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||!n.flag||(!FG_PU[n.flag.p]&&!fglNorm(n.flag.layers).some(l=>l.k==='emblem'&&czU(l.e))))return;
  if(!n.cz||typeof n.cz!=='object')n.cz={};
  n.cz.u=[...unlocksOf(n)].filter(id=>czU(id)&&UNLOCKS[id].src!=='free').sort();
});
const fgHeld=id=>!id||!czLocked(id);
/* what the player may choose (the current choice always stays listed) */
function fgPatKeys(f){return Object.keys(PATTERNS).filter(p=>fgHeld(FG_PU[p])||(f&&f.p===p));}
function fgEmbKeys(f){const all=Object.keys(EMBLEMS).filter(e=>!czU(e)||fgHeld(e)||(f&&f.e===e));return all.filter(e=>!czU(e)).concat(all.filter(e=>czU(e)));}

/* ── words ── */
const FG_CN=Object.keys(COLORS).map(k=>[k,COLORS[k].toLowerCase(),parseInt(k.slice(1,3),16),parseInt(k.slice(3,5),16),parseInt(k.slice(5,7),16)]);
function fgColName(c){const v=safeColor(c,'#888888'),r=parseInt(v.slice(1,3),16),g=parseInt(v.slice(3,5),16),b=parseInt(v.slice(5,7),16);let best=FG_CN[0],bd=1e9;
  for(const q of FG_CN){const dd=(q[2]-r)**2*2+(q[3]-g)**2*4+(q[4]-b)**2*3;if(dd<bd){bd=dd;best=q;}}return best[1];}
const FG_NUM=['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
function fgEmbWords(f){
  const e=f.e,nm=EMBLEMS[e];if(!nm||e==='none')return '';
  const n=fgCount(f.en,e),col=fgColName(f.ec),one=nm.toLowerCase(),many=FG_PLURAL[nm]||plural(one);
  const lot=n===1?`${/^[aeiou]/.test(col)?'an':'a'} ${col} ${one}`:n===3?`a row of three ${col} ${many}`:n===5?`an arc of five ${col} ${many}`:`a ring of ${FG_NUM[n]} ${col} ${many}`;
  return lot+(f.eo===3?` on a ${fgColName(f.c4||FG_C4D)} disc`:f.eo===2?` in a ${fgColName(f.c4||FG_C4D)} ring`:f.eo===1?` outlined in ${fgColName(f.c4||FG_C4D)}`:'');
}
/* a pattern as a noun, where its name alone would read oddly after “a” */
const FG_PNOUN={stripes:'striped flag',quarters:'quartered flag',plain:'plain flag',canton:'flag with a canton',border:'flag with a bordure',diag:'diagonal bicolour',
  str7:'flag of seven stripes',str5t:'flag of five bands',checky:'checky flag','str-canton':'striped flag with a canton','per-saltire':'flag per saltire','bord-canton':'flag with a bordure and canton',
  'saltire-b':'saltire with a bordure','hoist-s':'striped flag with a hoist triangle','disc-band':'band with a disc',serrated:'flag with a serrated hoist',wavy:'flag with a wavy fess',chief:'flag with a chief'};
function fgDescribe(f){
  const P=PATTERNS[f.p]||PATTERNS['tri-v'],cols=[...new Set(f.c.slice(0,P[1]).map(fgColName))],nm=FG_PNOUN[f.p]||P[0].toLowerCase(),em=fgEmbWords(f);
  const layers=fglNorm(f.layers);return `${/^[aeiou]/.test(nm)?'An':'A'} ${nm} in ${list(cols)}${em?', bearing '+em:''}${layers.length?', with '+layers.length+' additional design '+(layers.length===1?'layer':'layers'):''}.`;
}

/* ── editing ── */
const FG={open:{},k:{},hist:new WeakMap(),drag:''};
const FLAG_SCOPES={
  d:{get:()=>S.draft&&S.draft.flag,live:()=>{const pv=document.getElementById('found-preview');if(pv)pv.innerHTML=previewCard(S.draft);foundBarPaint();}},
  c:{get:()=>S.czFlag,live:f=>{const pv=document.getElementById('c-flag-prev');if(pv)pv.innerHTML=flagSVG(f,'Flag preview');czFlagMark();}}
};
function fgTarget(scope){const s=czHas(FLAG_SCOPES,scope)?FLAG_SCOPES[scope]:null;try{const f=s&&s.get();return f&&typeof f==='object'?f:null;}catch(e){return null;}}
function fgPush(f,before){let h=FG.hist.get(f);if(!h)FG.hist.set(f,h=[]);h.push(before||JSON.stringify(f));if(h.length>30)h.shift();}
const fgSet=(f,o)=>{for(const k of Object.keys(f))delete f[k];Object.assign(f,clone(o));return fgCanon(f);};
/* one change to the flag a scope edits; false if nothing changed */
function flagEdit(scope,k,v){
  const f=fgTarget(scope);if(!f)return false;
  if(k==='undo'){const h=FG.hist.get(f);if(!h||!h.length)return false;fgSet(f,JSON.parse(h.pop()));fgSay('Undone. '+fgDescribe(f));return true;}
  fgCanon(f);const before=JSON.stringify(f);
  if(k==='p'){if(!czHas(PATTERNS,v))return false;if(!fgHeld(FG_PU[v])){toast('Locked. '+unlockHow(FG_PU[v]));return false;}f.p=v;}
  else if(k==='e'){if(!czHas(EMBLEMS,v))return false;if(czU(v)&&!fgHeld(v)){toast('Locked. '+unlockHow(v));return false;}f.e=v;}
  else if(k==='ec'||k==='c4'||/^c[012]$/.test(k)){const c=safeColor(v,'');if(!c)return false;if(k==='ec'||k==='c4')f[k]=c;else f.c[+k[1]]=c;}
  else if(k==='es'){if(v==='m')delete f.es;else f.es=v;}
  else if(k==='ep'){if(!v)delete f.ep;else f.ep=v;}
  else if(k==='en'||k==='eo'){f[k]=+v;}
  else if(k==='surprise'){const n=FG.k[scope]=(FG.k[scope]||0)+1;fgSet(f,fgSurprise(scope,n));}
  else if(k==='preset'){const P=FG_PRESETS[+v];if(!P)return false;fgSet(f,P[1]);}
  else return false;
  fgCanon(f);if(JSON.stringify(f)===before)return false;
  fgPush(f,before);
  if(k==='surprise'||k==='preset')fgSay(fgDescribe(f));
  return true;
}
function fgDone(scope){const s=FLAG_SCOPES[scope],f=fgTarget(scope);if(s&&s.done)s.done(f);else render();}
function fgClick(el){const sc=el.dataset.scope;if(el.getAttribute('aria-disabled')==='true')return;if(flagEdit(sc,el.dataset.f,el.dataset.val))fgDone(sc);}
/* a polite announcement that survives the redraw */
function fgSay(t){let el=document.getElementById('fg-live');if(!el){el=document.createElement('p');el.id='fg-live';el.className='cz-sr';el.setAttribute('aria-live','polite');document.body.appendChild(el);}el.textContent='';setTimeout(()=>{el.textContent=t;},30);}
/* Surprise me: chosen from the scope's own click count and the nation's name, so it never uses chance */
const FG_PALS=[['#1C4D9E','#FFFFFF','#C8102E','#F2C230'],['#152450','#F2C230','#FFFFFF','#C8102E'],['#1E7B3C','#FFFFFF','#C8102E','#F2C230'],['#0F6E67','#F4EEDC','#152450','#E5722A'],
  ['#5A2D82','#F2C230','#FFFFFF','#1A1A1A'],['#8E1B2F','#F4EEDC','#1A1A1A','#D4AF37'],['#1A1A1A','#C8102E','#F2C230','#FFFFFF'],['#57A6DE','#FFFFFF','#152450','#F2C230'],
  ['#E5722A','#FFFFFF','#1E7B3C','#152450'],['#2E5E8C','#E8D8B0','#7A1F2B','#F2F2F2'],['#3A5A40','#DAD7CD','#A3B18A','#1A1A1A'],['#0B2545','#EEF4ED','#8DA9C4','#C9A227'],
  ['#B9532C','#F4E6C8','#2C3E50','#FFFFFF'],['#6B4423','#D9A441','#2E2E2E','#F2E3B3'],['#C8102E','#FFFFFF','#1A1A1A','#F2C230'],['#0F6E67','#F2C230','#8E1B2F','#FFFFFF']];
const fgLum=c=>{const v=safeColor(c,'#888888');return (0.2126*parseInt(v.slice(1,3),16)+0.7152*parseInt(v.slice(3,5),16)+0.0722*parseInt(v.slice(5,7),16))/255;};
function fgSurprise(scope,k,seed){
  /* seed: a number of the caller's own (a new nation's random flag, hmAutoFlag), in place of the name and the count */
  const r=rng(seed>0?seed>>>0:hash('flag:'+scope+':'+k+':'+((S.nation&&S.nation.name)||(S.draft&&S.draft.name)||''))),pk=a=>a[Math.floor(r()*a.length)];
  const p=pk(fgPatKeys().filter(x=>x!=='plain')),pal=pk(FG_PALS).slice(),uses=PATTERNS[p][1];
  if(r()<.5){const t=pal[0];pal[0]=pal[2];pal[2]=t;}
  const c=[pal[0],pal[1],uses>2?pal[2]:pal[0]],o={p,c,e:'none',ec:pal[3],c4:FG_C4P.has(p)?pk([pal[3],'#FFFFFF']):'#FFFFFF'};
  if(r()<.75){
    o.e=pk(fgEmbKeys().filter(x=>x!=='none'));
    const u=FG_UNDER[p],bg=u>=0?[c[u]]:[c[0],c[1]],cand=[...new Set([...pal,'#FFFFFF','#F2C230','#1A1A1A'])];
    o.ec=cand.map(x=>[x,Math.min(...bg.map(y=>Math.abs(fgLum(x)-fgLum(y))))]).sort((a,b)=>b[1]-a[1])[Math.floor(r()*2)][0];
    const z=r();o.en=FG_RING.has(o.e)&&z<.28?pk([7,8,9,10,12]):z>.9?3:1;
    const w=r();if(w<.12)o.es='l';else if(w>.9)o.es='s';
    const fz=r();if(fz<.12){o.eo=3;o.c4=pk(cand.filter(x=>Math.abs(fgLum(x)-fgLum(o.ec))>.35))||'#FFFFFF';}else if(fz>.92){o.eo=2;o.c4=o.ec;}
  }
  return o;
}
/* a handful of tasteful starting points, all free */
const FG_PRESETS=[
  ['Meadow union',{p:'str-canton',c:['#1E7B3C','#F4EEDC','#152450'],e:'star',ec:'#F2C230',en:9}],
  ['Harbour league',{p:'pall',c:['#152450','#F2C230','#1C4D9E'],e:'anchor',ec:'#F2C230',c4:'#FFFFFF'}],
  ['Old kingdom',{p:'bord-canton',c:['#8E1B2F','#D4AF37','#152450'],e:'crown',ec:'#D4AF37'}],
  ['Sunrise republic',{p:'disc-band',c:['#0F6E67','#F4EEDC','#E5722A'],e:'sun',ec:'#F2C230'}],
  ['Forest commonwealth',{p:'tri-w',c:['#1E7B3C','#F4EEDC','#1E7B3C'],e:'leaf',ec:'#1E7B3C'}],
  ['Scholars’ free state',{p:'chief',c:['#152450','#F2C230','#152450'],e:'book',ec:'#F2C230',eo:2,c4:'#F2C230'}],
  ['Free cantons',{p:'quart-cross',c:['#C8102E','#FFFFFF','#152450'],e:'tower',ec:'#FFFFFF',c4:'#F2C230'}],
  ['Snow march',{p:'serrated',c:['#FFFFFF','#57A6DE','#152450'],e:'snowflake',ec:'#FFFFFF'}]
];

/* ── the designer ── */
function fgSw(scope,key,cur,label,attr){
  const hex=c=>c.slice(1);
  return Object.keys(COLORS).map(c=>`<button type="button" id="${scope}-${key}-${hex(c)}" class="sw${cur===c?' on':''}" style="--sw:${c}" data-act="flag" data-scope="${scope}" data-f="${key}" data-val="${c}" aria-pressed="${cur===c}" aria-label="${label}: ${COLORS[c]}" title="${COLORS[c]}"${attr||''}></button>`).join('')+customSwatch(scope,key,cur,label);
}
function fgSeg(scope,key,lab,opts,cur,dis,idk){
  const id=`${scope}-fg-${idk||key}`;
  return `<div class="fgd-row"><span class="fgd-l" id="${id}-lab">${lab}</span><div class="seg fgd-seg" role="group" aria-labelledby="${id}-lab">${opts.map(([v,l,off,tip])=>{const x=dis||off;return `<button type="button" id="${id}-${v||'x'}" class="seg-b${String(cur)===String(v)?' on':''}" data-act="flag" data-scope="${scope}" data-f="${key}" data-val="${v}" aria-pressed="${String(cur)===String(v)}"${x?' aria-disabled="true"':''}${tip?` title="${esc(tip)}"`:''}>${l}</button>`;}).join('')}</div></div>`;
}
function fgGroup(scope,g,title,cur,body){
  const k=scope+':'+g,narrow=typeof window!=='undefined'&&window.innerWidth<=620,open=k in FG.open?FG.open[k]:g==='pat'||(!narrow&&g!=='pre');
  return `<details class="fgd-g" data-fgg="${k}"${open?' open':''}><summary><span class="fgd-gt">${title}</span><span class="fgd-cur">${esc(cur)}</span></summary><div class="fgd-body">${body}</div></details>`;
}
function flagDesignerHTML(f0,scope,o){
  o=o||{};const f=fgCanon(clone(f0||DEF_FLAG)),P=PATTERNS[f.p],uses=P[1],c4on=FG_C4P.has(f.p)||!!f.eo,noE=f.e==='none';
  const nat=!!S.nation&&scope!=='d',h=FG.hist.get(f0),pats=fgPatKeys(f),embs=fgEmbKeys(f);
  const lockP=nat?Object.keys(FG_PU).filter(p=>!pats.includes(p)):[],lockE=nat?CZ_EMBS.filter(e=>!embs.includes(e)):[];
  const lk=(id,inner,nm)=>`<span data-ux-unlock="${esc(id)}" class="tile cz-tl" role="img" aria-label="${esc(nm)}, locked. ${esc(unlockHow(id))}" title="${esc(nm)}: ${esc(unlockHow(id))}">${inner}${CZ_LOCK}</span>`;
  const patT=pats.map(p=>`<button type="button" id="${scope}-p-${p}" class="tile${f.p===p?' on':''}" data-act="flag" data-scope="${scope}" data-f="p" data-val="${p}" aria-pressed="${f.p===p}" aria-label="${PATTERNS[p][0]}" title="${PATTERNS[p][0]}">${flagSVG({p,c:f.c,e:'none',c4:f.c4},'')}</button>`).join('')
    +lockP.map(p=>lk(FG_PU[p],flagSVG({p,c:f.c,e:'none'},''),PATTERNS[p][0])).join('');
  const embT=embs.map(e=>`<button type="button" id="${scope}-e-${e}" class="tile${f.e===e?' on':''}" data-act="flag" data-scope="${scope}" data-f="e" data-val="${e}" aria-pressed="${f.e===e}" aria-label="${EMBLEMS[e]}" title="${EMBLEMS[e]}">${flagSVG({p:'plain',c:[f.c[0]],e,ec:f.ec},'',{emb:1.75})}</button>`).join('')
    +lockE.map(e=>lk(e,flagSVG({p:'plain',c:[f.c[0]],e,ec:f.ec},'',{emb:1.75}),EMBLEMS[e])).join('');
  const colRow=(i)=>`<div class="sw-row${i>=uses?' off':''}"><span class="sw-l">Colour ${i+1}${i>=uses?' (not used by this pattern)':''}</span>${fgSw(scope,'c'+i,f.c[i],'Colour '+(i+1))}</div>`;
  const c4=f.c4||FG_C4D,ring=FG_RING.has(f.e),n=fgCount(f.en,f.e),pos=f.ep&&FG_OWN[f.p]!==f.ep?f.ep:'';
  const own=FG_OWN[f.p],posO=[['','Pattern’s own'],['c','Centre'],['k','Canton'],['h','Hoist'],['f','Fly']].filter(([v])=>!v||v!==own);
  const arr=`${noE?'<p class="hint">Choose an emblem to size, place and repeat it.</p>':''}
    ${fgSeg(scope,'es','Size',[['s','Small'],['m','Medium'],['l','Large']],f.es||'m',noE)}
    ${fgSeg(scope,'ep','Position',posO,pos,noE)}
    ${fgSeg(scope,'en','How many',[[1,'One'],[3,'Row of 3'],[5,'Arc of 5'],[ring&&n>=7?n:9,'Ring',!ring,ring?'':'Only for stars, discs, lozenges, hearts, flowers, snowflakes and compass stars']],n>=7?(ring?n:9):n,noE)}
    ${ring&&n>=7&&!noE?fgSeg(scope,'en','In the ring',[7,8,9,10,11,12].map(k=>[k,String(k)]),n,false,'enr'):''}
    ${fgSeg(scope,'eo','Frame',[[0,'None'],[1,'Outline'],[2,'Ring'],[3,'Disc']],f.eo||0,noE)}`;
  const pre=FG_PRESETS.map(([nm,pf],i)=>`<button type="button" id="${scope}-pre-${i}" class="fgd-pre" data-act="flag" data-scope="${scope}" data-f="preset" data-val="${i}" title="${esc(nm)}"><span class="fgd-pf" aria-hidden="true">${flagSVG(pf,'')}</span><span class="fgd-pn">${esc(nm)}</span></button>`).join('');
  const nmE=noE?'None':(n>1?`${EMBLEMS[f.e]} × ${n}`:EMBLEMS[f.e]);
  return `<div class="designer fgd${scope==='d'?' fgd-d':''}" id="${scope}-fgd">
    <div class="fgd-top"><div class="flag-frame fgd-pv" id="${scope}-fgd-pv" aria-hidden="true">${flagSVG(f,'')}</div>
      <div class="fgd-bar"><button type="button" id="${scope}-fg-surprise" class="btn ghost" data-act="flag" data-scope="${scope}" data-f="surprise">Surprise me</button><button type="button" id="${scope}-fg-undo" class="btn ghost" data-act="flag" data-scope="${scope}" data-f="undo"${h&&h.length?'':' aria-disabled="true" disabled'}>Undo</button><p class="fgd-say">${esc(fgDescribe(f))}</p></div></div>
    ${fgGroup(scope,'pre','Presets','',`<div class="fgd-pres">${pre}</div><p class="hint">A preset replaces the whole design. Undo brings yours back.</p>`)}
    ${fgGroup(scope,'pat','Pattern',P[0],`<div class="tiles">${patT}</div>`)}
    ${fgGroup(scope,'col','Colours',list([...new Set(f.c.slice(0,uses).map(fgColName))]),`${[0,1,2].map(colRow).join('')}<div class="sw-row${c4on?'':' off'}"><span class="sw-l">Colour 4: fimbriation, and the emblem’s outline, ring or disc${c4on?'':' (not used by this design)'}</span>${fgSw(scope,'c4',c4,'Colour 4')}</div>`)}
    ${fgGroup(scope,'emb','Emblem',nmE,`<div class="tiles">${embT}</div><div class="sw-row${noE?' off':''}"><span class="sw-l">Emblem colour</span>${fgSw(scope,'ec',f.ec,'Emblem colour')}</div>`)}
    ${fgGroup(scope,'arr','Arrangement',noE?'':[{s:'Small',l:'Large'}[f.es]||'',pos?{c:'Centre',k:'Canton',h:'Hoist',f:'Fly'}[pos]:'',f.eo?['','Outline','Ring','Disc'][f.eo]:''].filter(Boolean).join(', ')||'As drawn',arr)}
    ${pgAvailable(S.nation,'charter')?fgGroup(scope,'layers','Layers',`${(f.layers||[]).length} / ${FGL_MAX}`,fglEditor(f,scope)):''}
  </div>`;
}
function flagDesigner(f,scope){return flagDesignerHTML(f,scope);}
/* custom colours: live while the picker is open, one undo step per pick */
document.addEventListener('input',e=>{
  const el=e.target;if(!el.dataset||!el.dataset.flagc)return;
  const sc=el.dataset.scope,tgt=fgTarget(sc);if(!tgt)return;
  const v=safeColor(el.value,'');if(!v)return;const k=el.dataset.flagc;
  if(FG.drag!==el.id){FG.drag=el.id;fgPush(tgt);}
  if(k==='ec'||k==='c4')tgt[k]=v;else tgt.c[+k.slice(1)]=v;
  const sw=el.parentNode;if(sw){sw.style.setProperty('--sw',v);sw.classList.add('on');}
  const pv=document.getElementById(sc+'-fgd-pv');if(pv)pv.innerHTML=flagSVG(tgt,'');
  const s=FLAG_SCOPES[sc];if(s&&s.live)s.live(tgt);
});
function fgChange(el){const sc=el.dataset.scope,tgt=fgTarget(sc);FG.drag='';if(tgt)fgCanon(tgt);fgDone(sc);}
/* open groups stay open across redraws */
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.fgg)FG.open[d.dataset.fgg]=d.open;},true);
/* the toggle event comes a moment after the click: a redraw in between (a save from another device) replaces the section
   before it fires, and every redraw ignores toggles for a tick (UXP.ignoreDetails, for the ones it makes itself). A click is
   always the player's, so it records the new state at once. */
document.addEventListener('click',e=>{const sm=e.target.closest&&e.target.closest('summary');const d=sm&&sm.parentElement;if(!d||d.tagName!=='DETAILS'||sm!==d.querySelector(':scope>summary'))return;if(d.dataset.fgg)FG.open[d.dataset.fgg]=!d.open;if(d.closest('#main')&&S.nation){UXP.data.folds[uxDetailKey(d)]=d.open;uxPersist();}},true);

/* ── independent flag layers: bounded vector shapes, shared by all flag scopes ── */
const FGL_MAX=24,FGL_KINDS={emblem:'Emblem',stripe:'Stripe',border:'Border',disc:'Disc',tri:'Triangle',corner:'Corner',cross:'Cross',saltire:'Saltire',ring:'Ring',chevron:'Chevron',crescent:'Crescent',star:'Star',rays:'Rays',img:'Picture'};
/* Flag Studio uploads (6 December 2026): a picture the player uploaded is a layer of its own, kind img, with u the
   upload's id and sl 1 to fill its box (cropped at the edges), else fitted inside it. Only uploading adds one: the add
   buttons offer FGL_ADDS. The picture is served at /fu/<id> (functions/flagup.js, docs/flag-uploads.md). */
const FU_ID=/^[A-Za-z0-9]{20}$/,FGL_ADDS=Object.keys(FGL_KINDS).filter(k=>k!=='img'),fuSrc=id=>'/fu/'+id;
/* Flag Studio round four (2026-11-27): the classic building blocks as shapes of their own. Lines (b, flag units) are
   the border's and the cross's, saltire's, ring's and chevron's, each with its own default and limit; points (n) are a
   star's or the rays'. A layer may belong to a group (g), which selects and moves as one. New layers start at their
   kind's size (FGL_DEF: width, height, line, points). */
const FGL_LINE={border:[3,20],cross:[30,60],saltire:[24,60],ring:[12,60],chevron:[26,60]},FGL_PTS={star:[5,4,12],rays:[16,6,32]};
const FGL_DEF={stripe:[100,15],border:[92,88],cross:[100,100],saltire:[100,100],ring:[30,45],chevron:[40,100],crescent:[24,36],star:[24,36],rays:[150,150]};
function fglNew(k,c){const d=FGL_DEF[k]||[24,36];return {k,...(k==='emblem'?{e:'star'}:{}),x:k==='chevron'?20:50,y:50,w:d[0],h:d[1],r:0,c,...(FGL_LINE[k]?{b:FGL_LINE[k][0]}:{}),...(FGL_PTS[k]?{n:FGL_PTS[k][0]}:{})};}
const FGL={sel:Object.create(null),snap:Object.create(null),input:null,drag:null};
const fglNum=(v,min,max,def)=>typeof v==='number'&&Number.isFinite(v)?Math.round(clamp(v,min,max)*10)/10:def;
function fglNorm(raw,n){
  if(!Array.isArray(raw))return [];const out=[];
  for(const l of raw.slice(0,FGL_MAX)){
    if(!l||typeof l!=='object'||!Object.hasOwn(FGL_KINDS,l.k))continue;
    if(l.k==='emblem'&&(!czHas(EMBLEMS,l.e)||l.e==='none'||(n&&czU(l.e)&&!czHolds(n,l.e,n.cz))))continue;
    if(l.k==='img'&&!(typeof l.u==='string'&&FU_ID.test(l.u)))continue;
    const LN=FGL_LINE[l.k],PT=FGL_PTS[l.k];
    out.push({k:l.k,...(l.k==='emblem'?{e:l.e}:{}),...(l.k==='img'?{u:l.u}:{}),x:fglNum(l.x,0,100,50),y:fglNum(l.y,0,100,50),w:fglNum(l.w,2,150,30),h:fglNum(l.h,2,150,30),r:fglNum(l.r,-180,180,0),c:safeColor(l.c,'#F2C230'),...(LN?{b:fglNum(l.b,1,LN[1],LN[0])}:{}),...(PT?{n:typeof l.n==='number'&&Number.isFinite(l.n)?clamp(Math.round(l.n),PT[1],PT[2]):PT[0]}:{}),...(typeof l.o==='number'&&l.o<1?{o:fglNum(l.o,.1,1,1)}:{}),...(l.fx===1?{fx:1}:{}),...(l.fy===1?{fy:1}:{}),...(l.hd===1?{hd:1}:{}),...(l.k==='img'&&l.sl===1?{sl:1}:{}),...(Number.isInteger(l.g)&&l.g>=1&&l.g<=99?{g:l.g}:{})});
  }return out;
}
const fglTransform=l=>`translate(${l.x*3} ${l.y*2}) rotate(${l.r})`;
function fglArt(raw){
  const layers=fglNorm(raw);if(!layers.length)return '';
  return `<svg x="0" y="0" width="300" height="200" viewBox="0 0 300 200" overflow="hidden" aria-hidden="true">${layers.map((l,i)=>{
    if(l.hd)return '';
    const w=l.w*3,h=l.h*2,fl=l.fx||l.fy?` transform="scale(${l.fx?-1:1} ${l.fy?-1:1})"`:'',shape=FGL_ART[l.k]?FGL_ART[l.k](l,w,h,fl):l.k==='img'?`<image href="${fuSrc(l.u)}" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid ${l.sl?'slice':'meet'}"${fl}/>`:l.k==='emblem'?`<g transform="scale(${(l.fx?-1:1)*w/100} ${(l.fy?-1:1)*h/100})">${emblemSVG(l.e,0,0,50,l.c)}</g>`:l.k==='disc'?`<ellipse rx="${w/2}" ry="${h/2}" fill="${l.c}"/>`:l.k==='tri'?`<polygon points="${fgF(-w/2)},${fgF(-h/2)} ${fgF(w/2)},0 ${fgF(-w/2)},${fgF(h/2)}" fill="${l.c}"${fl}/>`:l.k==='corner'?`<polygon points="${fgF(w/2)},${fgF(-h/2)} ${fgF(w/2)},${fgF(h/2)} ${fgF(-w/2)},${fgF(h/2)}" fill="${l.c}"${fl}/>`:`<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" fill="${l.k==='border'?'none':l.c}"${l.k==='border'?` stroke="${l.c}" stroke-width="${l.b}"`:''}/>`;
    return `<g data-fgl-layer="${i}" transform="${fglTransform(l)}"${l.o?` opacity="${l.o}"`:''}>${shape}</g>`;
  }).join('')}</svg>`;
}
const fglName=l=>l.k==='emblem'?(EMBLEMS[l.e]||'Emblem'):FGL_KINDS[l.k];
/* the new shapes, drawn round the layer's centre in its w × h box */
const FGL_ART={
  cross:(l,w,h)=>`<path d="M${fgF(-w/2)} 0H${fgF(w/2)}M0 ${fgF(-h/2)}V${fgF(h/2)}" fill="none" stroke="${l.c}" stroke-width="${l.b}"/>`,
  saltire:(l,w,h)=>`<path d="M${fgF(-w/2)} ${fgF(-h/2)}L${fgF(w/2)} ${fgF(h/2)}M${fgF(w/2)} ${fgF(-h/2)}L${fgF(-w/2)} ${fgF(h/2)}" fill="none" stroke="${l.c}" stroke-width="${l.b}"/>`,
  ring:(l,w,h)=>`<ellipse rx="${fgF(Math.max(.5,w/2-l.b/2))}" ry="${fgF(Math.max(.5,h/2-l.b/2))}" fill="none" stroke="${l.c}" stroke-width="${l.b}"/>`,
  chevron:(l,w,h,fl)=>`<path d="M${fgF(-w/2)} ${fgF(-h/2)}L${fgF(w/2)} 0L${fgF(-w/2)} ${fgF(h/2)}" fill="none" stroke="${l.c}" stroke-width="${l.b}" stroke-linejoin="miter" stroke-miterlimit="8"${fl}/>`,
  /* the crescent's two arcs meet where an outer circle (r 50) and an inner one (r 40, 17.5 to the fly) cross */
  crescent:(l,w,h)=>`<g transform="scale(${(l.fx?-1:1)*w/100} ${(l.fy?-1:1)*h/100})"><path d="M34.46 -36.23A50 50 0 1 0 34.46 36.23A40 40 0 1 1 34.46 -36.23Z" fill="${l.c}"/></g>`,
  star:(l,w,h)=>{const n=l.n||5,P=[];for(let i=0;i<n*2;i++){const t=-Math.PI/2+i*Math.PI/n,r=i%2?19:50;P.push(fgF(Math.cos(t)*r)+','+fgF(Math.sin(t)*r));}return `<g transform="scale(${w/100} ${h/100})"><polygon points="${P.join(' ')}" fill="${l.c}"/></g>`;},
  rays:(l,w,h)=>{const n=l.n||16,a=Math.PI/n;let d='';for(let i=0;i<n;i++){const t=-Math.PI/2+i*2*a;d+=`M0 0L${fgF(Math.cos(t-a/2)*50)} ${fgF(Math.sin(t-a/2)*50)}L${fgF(Math.cos(t+a/2)*50)} ${fgF(Math.sin(t+a/2)*50)}Z`;}return `<g transform="scale(${w/100} ${h/100})"><path d="${d}" fill="${l.c}"/></g>`;}
};
function fglSelected(f,sc){const a=f.layers||[];FGL.sel[sc]=clamp(Number.isInteger(FGL.sel[sc])?FGL.sel[sc]:a.length-1,0,Math.max(0,a.length-1));return FGL.sel[sc];}
function fglCanvas(f,sc){
  const i=fglSelected(f,sc),l=f.layers?.[i];let guides='';
  if(l){const path='M150 0V200M0 100H300';guides=`<g pointer-events="none"><path d="${path}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.5"/><path d="${path}" fill="none" stroke="#182d30" stroke-dasharray="4 4" stroke-width=".6"/><g transform="${fglTransform(l)}"><rect x="${-l.w*1.5}" y="${-l.h}" width="${l.w*3}" height="${l.h*2}" fill="none" stroke="#fff" stroke-width="2"/><rect x="${-l.w*1.5}" y="${-l.h}" width="${l.w*3}" height="${l.h*2}" fill="none" stroke="#182d30" stroke-width=".8" stroke-dasharray="4 3"/><circle r="2.5" fill="#fff" stroke="#182d30" stroke-width="1"/></g></g>`;}
  return flagSVG(f,'').replace(/^<svg[^>]*>|<\/svg>$/g,'')+guides;
}
function fglEditor(f,sc){
  const a=f.layers||[],i=fglSelected(f,sc),l=a[i],button=(act,label,disabled=false)=>`<button type="button" class="btn ghost" id="${sc}-fgl-${act}" data-act="fgl-${act}" data-scope="${sc}"${disabled?' disabled':''}>${label}</button>`;
  const field=(key,label,min,max,step=1)=>`<label class="fgl-field" for="${sc}-fgl-${key}"><span>${label}</span><input class="input" id="${sc}-fgl-${key}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${l[key]}" data-fgl-field="${key}" data-scope="${sc}"></label>`;
  return `<div class="fgl-editor" data-fgl-editor="${sc}"><p class="hint">Add up to ${FGL_MAX} layers over your existing flag. The list runs from front to back. Select a layer, then drag it or use the precise controls. Undo restores your last edit.</p><div class="fgl-stage"><svg class="fgl-canvas" id="${sc}-fgl-canvas" data-fgl-canvas="${sc}" viewBox="0 0 300 200" tabindex="0" role="group" aria-label="Flag layer canvas. Arrow keys move the selected layer; hold Shift for larger steps.">${fglCanvas(f,sc)}</svg><p class="hint">Dashed frame: selected layer · Crosshair: flag centre</p></div><div class="row fgl-add">${FGL_ADDS.map(k=>[k,FGL_KINDS[k]]).map(([k,v])=>`<button type="button" class="btn ghost" id="${sc}-fgl-add-${k}" data-act="fgl-add" data-scope="${sc}" data-kind="${k}"${a.length>=FGL_MAX?' disabled':''}>Add ${v.toLowerCase()}</button>`).join('')}</div>${a.length?`<div class="fgl-list" role="group" aria-label="Flag layers, front to back">${a.map((v,j)=>`<button type="button" id="${sc}-fgl-layer-${j}" class="fgl-row${j===i?' on':''}" data-act="fgl-select" data-scope="${sc}" data-index="${j}" aria-pressed="${j===i}"><span class="fgl-chip" style="--layer-col:${v.c}"></span><span>${esc(fglName(v))} <small>Layer ${j+1}${j===a.length-1?' · front':j===0?' · back':''}</small></span></button>`).reverse().join('')}</div>`:'<p class="hint">Your pattern and original emblem stay beneath these layers.</p>'}${l?`<div class="fgl-controls"><h3 class="sub-h">${esc(fglName(l))} · Layer ${i+1}</h3><div class="row">${button('forward','Bring forward',i===a.length-1)}${button('back','Send backward',i===0)}${button('duplicate','Duplicate',a.length>=FGL_MAX)}${button('remove','Remove')}</div>${l.k==='emblem'?`<label class="fgl-field" for="${sc}-fgl-e"><span>Symbol</span><select class="input" id="${sc}-fgl-e" data-fgl-field="e" data-scope="${sc}">${fgEmbKeys({e:l.e}).filter(e=>e!=='none').map(e=>`<option value="${e}"${e===l.e?' selected':''}>${esc(EMBLEMS[e])}</option>`).join('')}</select></label>`:''}<div class="fgl-fields">${field('x','Horizontal (%)',0,100,.1)}${field('y','Vertical (%)',0,100,.1)}${field('w','Width (%)',2,150,.1)}${field('h','Height (%)',2,150,.1)}${field('r','Rotation (°)',-180,180)}${FGL_LINE[l.k]?field('b',l.k==='border'?'Border thickness':'Line',1,FGL_LINE[l.k][1],.1):''}${FGL_PTS[l.k]?field('n',l.k==='rays'?'Rays':'Points',FGL_PTS[l.k][1],FGL_PTS[l.k][2]):''}<label class="fgl-field" for="${sc}-fgl-c"><span>Layer colour</span><input id="${sc}-fgl-c" type="color" value="${l.c}" data-fgl-field="c" data-scope="${sc}"></label></div><div class="fgl-align" role="group" aria-label="Align selected layer">${['left','centre-x','right','top','centre-y','bottom'].map(k=>`<button type="button" class="btn ghost" id="${sc}-fgl-align-${k}" data-act="fgl-align" data-scope="${sc}" data-align="${k}">${{'centre-x':'Centre X','centre-y':'Centre Y'}[k]||cap1(k)}</button>`).join('')}</div><div class="row fgl-nudge" role="group" aria-label="Move selected layer one percent">${[['left','←'],['up','↑'],['down','↓'],['right','→']].map(([dir,icon])=>`<button type="button" class="btn ghost" id="${sc}-fgl-nudge-${dir}" aria-label="Move layer ${dir}" data-act="fgl-nudge" data-scope="${sc}" data-dir="${dir}">${icon}</button>`).join('')}<span class="hint">1% per step</span></div><label class="hint fgl-snap"><input type="checkbox" data-fgl-snap="${sc}"${FGL.snap[sc]!==false?' checked':''}> Snap dragging to a 5% grid</label></div>`:''}</div>`;
}
function fglPaint(sc){const f=fgTarget(sc);if(!f)return;const cv=document.querySelector(`[data-fgl-canvas="${sc}"]`);if(cv)cv.innerHTML=fglCanvas(f,sc);const pv=document.getElementById(sc+'-fgd-pv');if(pv)pv.innerHTML=flagSVG(f,'');const undo=document.getElementById(sc+'-fg-undo');if(undo&&FG.hist.get(f)?.length){undo.disabled=false;undo.removeAttribute('aria-disabled');}const chip=document.querySelector(`#${sc}-fgl-layer-${fglSelected(f,sc)} .fgl-chip`);if(chip&&f.layers?.length)chip.style.setProperty('--layer-col',f.layers[FGL.sel[sc]].c);FLAG_SCOPES[sc]?.live?.(f);}
function fglDone(sc,focus,write=true){FGL.input=null;FG.open[sc+':layers']=true;if(write)fgDone(sc);else render();if(focus){const el=document.getElementById(focus);(el&&!el.disabled?el:document.getElementById(sc+'-fgl-canvas'))?.focus({preventScroll:true});}}
function fglEdit(sc,act,value){
  if(!pgAvailable(S.nation,'charter'))return;
  const f=fgTarget(sc);if(!f)return false;fgCanon(f);const before=JSON.stringify(f),a=f.layers||[];let i=fglSelected(f,sc),l=a[i];
  if(act==='add'){
    if(a.length>=FGL_MAX||!Object.hasOwn(FGL_KINDS,value)||value==='img')return false;
    l=fglNew(value,safeColor(f.ec,'#F2C230'));a.push(l);FGL.sel[sc]=a.length-1;
  }else if(!l)return false;
  else if(act==='set'){
    const {key,v}=value;if(key==='e'){if(!czHas(EMBLEMS,v)||v==='none'||(czU(v)&&!fgHeld(v)))return false;l.e=v;}
    else if(['x','y','w','h','r','b','c','n'].includes(key))l[key]=key==='n'?Math.round(v):v;else return false;
  }else if(act==='duplicate'){if(a.length>=FGL_MAX)return false;a.splice(i+1,0,clone(l));FGL.sel[sc]=i+1;}
  else if(act==='remove'){a.splice(i,1);FGL.sel[sc]=Math.max(0,i-1);}
  else if(act==='forward'||act==='back'){const j=i+(act==='forward'?1:-1);if(j<0||j>=a.length)return false;[a[i],a[j]]=[a[j],a[i]];FGL.sel[sc]=j;}
  else if(act==='nudge'){const [x,y]=value;l.x=clamp(l.x+x,0,100);l.y=clamp(l.y+y,0,100);}
  else if(act==='align'){
    const t=l.r*Math.PI/180,pad=l.k==='border'?l.b:0,w=Math.abs(Math.cos(t))*(l.w*3+pad)+Math.abs(Math.sin(t))*(l.h*2+pad),h=Math.abs(Math.sin(t))*(l.w*3+pad)+Math.abs(Math.cos(t))*(l.h*2+pad);
    if(value==='left')l.x=w/6;if(value==='right')l.x=100-w/6;if(value==='centre-x')l.x=50;
    if(value==='top')l.y=h/4;if(value==='bottom')l.y=100-h/4;if(value==='centre-y')l.y=50;
  }else return false;
  f.layers=a;fgCanon(f);if(JSON.stringify(f)===before)return false;fgPush(f,before);return true;
}
const fglDir=(dir,n=1)=>({left:[-n,0],right:[n,0],up:[0,-n],down:[0,n]})[dir];
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act^="fgl-"]');if(!el||el.disabled)return;const sc=el.dataset.scope,act=el.dataset.act.slice(4),f=fgTarget(sc);if(!f)return;
  if(act==='select'){FGL.sel[sc]=+el.dataset.index;fglDone(sc,el.id,false);return;}
  const value=act==='add'?el.dataset.kind:act==='align'?el.dataset.align:act==='nudge'?fglDir(el.dataset.dir):null;
  if(fglEdit(sc,act,value))fglDone(sc,el.id);
});
document.addEventListener('input',e=>{
  const el=e.target,key=el.dataset?.fglField;if(!key||key==='e')return;const sc=el.dataset.scope,f=fgTarget(sc),l=f?.layers?.[fglSelected(f,sc)];if(!l)return;
  const v=key==='c'?safeColor(el.value,''):el.value===''?NaN:el.valueAsNumber;if(key==='c'?!v:!Number.isFinite(v))return;
  if(FGL.input!==el){fgPush(f);FGL.input=el;}l[key]=v;fgCanon(f);fglPaint(sc);
});
document.addEventListener('change',e=>{
  const el=e.target;if(el.dataset?.fglSnap){FGL.snap[el.dataset.fglSnap]=el.checked;return;}
  if(!el.dataset?.fglField)return;const sc=el.dataset.scope,key=el.dataset.fglField;
  if(key==='e'){if(fglEdit(sc,'set',{key:'e',v:el.value}))fglDone(sc,el.id);return;}
  const f=fgTarget(sc),l=f?.layers?.[fglSelected(f,sc)],changed=FGL.input===el;FGL.input=null;if(l)el.value=l[key];
  if(changed&&FLAG_SCOPES[sc]?.done)fglDone(sc);else fglPaint(sc);
});
document.addEventListener('keydown',e=>{
  const cv=e.target.closest?.('[data-fgl-canvas]');if(!cv)return;const dir={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key];if(!dir)return;
  e.preventDefault();if(fglEdit(cv.dataset.fglCanvas,'nudge',fglDir(dir,e.shiftKey?5:1)))fglDone(cv.dataset.fglCanvas,cv.dataset.fglCanvas+'-fgl-canvas');
});
function fglPoint(cv,e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(cv.getScreenCTM().inverse());return [p.x/3,p.y/2];}
document.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;const cv=e.target.closest?.('[data-fgl-canvas]'),hit=e.target.closest?.('[data-fgl-layer]');if(!cv||!hit)return;
  const sc=cv.dataset.fglCanvas,f=fgTarget(sc),i=+hit.dataset.fglLayer;if(!f?.layers?.[i])return;e.preventDefault();FGL.sel[sc]=i;
  FGL.drag={cv,sc,f,i,p:fglPoint(cv,e),x:f.layers[i].x,y:f.layers[i].y,before:JSON.stringify(f),id:e.pointerId};cv.setPointerCapture(e.pointerId);fglPaint(sc);
});
document.addEventListener('pointermove',e=>{
  const d=FGL.drag;if(!d||d.id!==e.pointerId)return;e.preventDefault();const p=fglPoint(d.cv,e),l=d.f.layers[d.i],snap=v=>FGL.snap[d.sc]===false?v:Math.round(v/5)*5;
  l.x=fglNum(snap(d.x+p[0]-d.p[0]),0,100,d.x);l.y=fglNum(snap(d.y+p[1]-d.p[1]),0,100,d.y);fglPaint(d.sc);
});
function fglEnd(e,cancel=false){const d=FGL.drag;if(!d||d.id!==e.pointerId)return;FGL.drag=null;if(cancel)fgSet(d.f,JSON.parse(d.before));else if(JSON.stringify(d.f)!==d.before)fgPush(d.f,d.before);fglDone(d.sc,d.sc+'-fgl-canvas',!cancel&&JSON.stringify(d.f)!==d.before);}
document.addEventListener('pointerup',e=>fglEnd(e));document.addEventListener('pointercancel',e=>fglEnd(e,true));



