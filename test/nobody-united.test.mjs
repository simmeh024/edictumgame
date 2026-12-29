// Nobody United, Act I: every road through the eight letters for the eight kinds of state (no mark left in, no word of one
// sport, the same facts everywhere), then the story played with the game's real edict clock and simple stand-ins for the
// rest. docs/nobody-united.md. Run with: node --test test/nobody-united.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gameSource} from '../game/source.mjs';

const src=gameSource().match(/<script>([\s\S]*)<\/script>\s*$/)[1],part=f=>readFileSync(new URL('../game/parts/js/'+f,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,'section '+a);return src.slice(i,j);};
const fn=name=>{const i=src.indexOf('function '+name+'('),j=src.indexOf('\n}\n',i),l=src.indexOf('\n',i);assert.ok(i>=0&&j>i,name);return src.slice(i,l)+(/\}$/.test(src.slice(i,l))?'\n':src.slice(l,j+2));};
const WILLOW=cut('/* ───────── Letters from Willow Street: one citizen','\n/* ───────── '),LETTERS=part('2026-12-31-nobody-letters.js'),ENGINE=part('2026-12-31-nobody-united.js');
const FAMS=['rep','crn','imp','sul','the','peo','col','bor'],PRE={rep:'Republic',crn:'Kingdom',imp:'Empire',sul:'Sultanate',the:'Theocracy',peo:'People’s Republic',col:'Colony',bor:'Borough'},DAY=864e5,OLD=30;
const literal=name=>src.match(new RegExp('const '+name+'\\s*=\\s*([^;]+);'))[1];

function game(){
  const ctx=vm.createContext({console,regMs:ms=>ms});
  vm.runInContext(`
    const CAP_BASE=5,CAP_VIP=10,EDICT_KEEP=CAP_VIP,DAY=864e5,STAT_KEYS=['happy','econ'];const MONARCH_PRE=${literal('MONARCH_PRE')};const MONARCH_LEADER=${literal('MONARCH_LEADER')};const PRETITLES=${literal('PRETITLES')};${src.slice(src.indexOf('const STATE_BASES='),src.indexOf('/* a revolution moves the chosen base'))}
    const LVL=v=>v<36?0:v>64?2:1,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),clone=o=>JSON.parse(JSON.stringify(o));
    let VIP_RUNS=[],OBS=null;${src.match(/function edictCapAt\(t\) \{[^\n]*\}/)[0]}${fn('hash')}${fn('rng')}${fn('safeColor')}
    const ISSUES=Array.from({length:${OLD}},(x,i)=>({id:'old'+i,c:'econ',t:'Old '+i,q:'q',o:[{t:'a',e:{econ:1},fx:'one'},{t:'b',e:{econ:-1},fx:'two'},{t:'c',e:{happy:1},fx:'three'}]}));
    ISSUES.forEach((x,i)=>{x.no=i+1;});const ISSUE_BY_ID=Object.fromEntries(ISSUES.map(x=>[x.id,x]));
    const NORM_HOOKS=[],COMMIT_HOOKS=[],UNLOCK_SOURCES=[],MAP_LAYERS=[],CZ_FR={},EMBLEMS={},CZ_EMBS=[],FG_EU=new Set(),OFC={},OFE={},toasts=[],said=[];let czSeq=0;
    const UNLOCKS={};const S={nation:null,mode:'local',world:null,result:null};
    const window={scrollTo(){}},document={addEventListener(){},querySelector(){return null;}};
    function render(){}function toast(m){toasts.push(m);}
    let HUE=null;const edcMade=()=>!!HUE,edcHue=()=>HUE;/* the shirt as the player left it in the letter (edict-colours.md) */
    function tallyOf(n,k){return (n&&n.tly&&n.tly[k])||0;}
    function markSeen(n,id){n.iseen=[...new Set((n.iseen||[]).concat(ISSUE_BY_ID[id].no))];}
    function pickIssue(n){const l=ISSUES.filter(i=>!i.fo&&!n.inbox.some(x=>x.id===i.id));return l[hash(n.seed+':'+n.issueSeq)%l.length].id;}
    function incomingShared(){return [];}function sharedInto(){}function b1Draw(m){return nextEntry(m);}
    function edictPriorNorm(p){return p&&p.id?p:null;}function findNation(){return null;}function pickNb(){return null;}function regionIssueOk(){return true;}
    function cellOf(l){return typeof l==='number'?l:-1;}function ppFlagCols(n){return n.flag.c;}
    function commit(n){const now=Date.now();for(const h of COMMIT_HOOKS)said.push(...h(n,S.nation,now)||[]);S.nation=n;}
    function fill(t,n,x){return String(t).replace(/\\{N\\}’s/g,()=>n.name+'’s').replace(/\\b([Aa])n? (?=\\{(A|SPORT)\\})/g,(m,a,k)=>a+(/^[aeiou]/i.test(k==='A'?n.animal:n.sport||'football')?'n ':' '))
      .replace(/\\{(N|CAP|L|D|A|C|Cs|SPORT)\\}/g,(m,k)=>({N:n.name,CAP:n.capital,L:n.leader,D:n.demonym,A:n.animal,C:n.currency,Cs:n.currency+'s',SPORT:n.sport||'football'})[k]);}
    function geoAfter(){return [];}
    function answer(id,o){const now=Date.now(),n=clone(syncInbox(S.nation,now)),ent=n.inbox.find(x=>x.id===id);if(!ent)return;
      const opt=ISSUE_BY_ID[id].o[o],fx=fill(opt.fx,n,ent),geo=geoAfter(n,opt,ent,now);
      n.answered.push({id,o,t:now,fx});n.answered=n.answered.slice(-80);n.inbox=n.inbox.filter(x=>x.id!==id);if(o>=0)n.dec=(n.dec||0)+1;markSeen(n,id);commit(n);S.result={id,o,fx,t:now,geo,ctx:null};}
    ${fn('dismiss')}
    function landEarned(n){return 0;}function earnedAt(n,p){return 0;}function uxUnlockInfo(){return null;}function achUnlockWords(u){return UNLOCKS[u]?UNLOCKS[u].n:'';}
    function issuesView(){return '';}function issueView(){return '';}function resultView(){return '';}function ofcPic(){return '<span></span>';}function ofcPicSig(){return '';}function ofcPaint(){}
    function czStampArt(){return '';}function czEmblemSVG(){return '';}function czPatSVG(){return '';}function czFrameArt(){return ['',''];}function pnSVG(){return '';}function czSil(){return '';}function czCirc(){return '';}
    const estRow=o=>Object.assign({done:[]},o),estDot=t=>t&&!/[.!?…]$/.test(t)?t+'.':t;
    ${fn('roman')}const fmt0=v=>String(v);function list(a){return a.join(' and ');}const cap1=s=>s?s[0].toUpperCase()+s.slice(1):s;const esc=s=>String(s);
    ${cut('const AWAY_MIN=10*60000;','function foundStats(')}
    ${cut('function safeReq(is,n)','/* issues other players sent')}
    ${fn('fdFam')}
    ${WILLOW}
    ${LETTERS}
    ${ENGINE}
    this.G={S,ISSUES,ISSUE_BY_ID,NORM_HOOKS,UNLOCK_SOURCES,UNLOCKS,WS_AT,CZ_FR,toasts,said,syncInbox,answer:(id,o)=>answer(id,o),dismiss:id=>dismiss(id),commit,fill:(t,n,x)=>fill(t,n,x),landEarned:n=>landEarned(n),earnedAt:n=>earnedAt(n),fdFam,
      NU_STORY,NU_AT,NU_STEPS,NU_IDS,NU_KEEP,NU_OFC,NU_PAT,nuFacts,nuText,nuParas,nuSaid,nuCame,nuNeed,nuTown,nuShirt,nuDye,nuNext,estNobody,hue:h=>{HUE=h;},ofcPic:(...a)=>ofcPic(...a)};`,ctx);
  return ctx.G;
}
const G0=game();
const nation=(G,over={})=>load(G,Object.assign({name:'Testoria',pretitle:'Republic',leader:'President',capital:'Port Test',demonym:'Testorian',currency:'crown',animal:'elephant',sport:'bell ringing',flag:{c:['#112233','#445566','#112233']},
  loc:7,cities:[{id:'cap',c:7,nm:'',t:0,b:[]},{id:'c1',c:9,nm:'Old Town',t:5,b:[{k:'x'}]},{id:'c2',c:11,nm:'Little Harrow',t:9,b:[]},{id:'c3',c:12,nm:'Taken',t:20,b:[],cq:1}],
  founded:Date.now()-30*DAY,seed:'42',s:{happy:50,econ:50},policies:{},answered:[],inbox:[],issueClock:Date.now(),issueSeq:0,freq:60,log:[],dec:0},over));
function load(G,d){const n=JSON.parse(JSON.stringify(d));n.inbox=(d.inbox||[]).filter(x=>x&&G.ISSUE_BY_ID[x.id]).map(x=>({id:x.id,at:x.at}));for(const h of G.NORM_HOOKS)h(n,JSON.parse(JSON.stringify(d)));return n;}
/* the desk after `slots` arrival times */
function later(G,slots=1){const m=JSON.parse(JSON.stringify(G.S.nation));m.issueClock=Date.now()-slots*m.freq*6e4-1000;return G.S.nation=G.syncInbox(m,Date.now());}
/* e enacted edicts, with Willow Street finished, so that only this story writes */
function at(G,e,over){const n=nation(G,over);n.ws={v:1,e,c:Array.from({length:24},()=>({o:0,f:'rep',b:'111',t:1,x:'',n:''})),x:{},d:1,n2:1,n3:1};n.dec=e;return G.S.nation=load(G,n);}
const nu=n=>[...n.inbox].filter(x=>/^nu-/.test(x.id)).map(x=>x.id);

/* ── the text ── */
const SPORT=/\b(goals?|goalkeeper|goalless|balls?|pitch|kick(s|ed|ing|off)?|half-time|penalt(y|ies)|tackled?|nets?|bats?|racket|striker|innings|strokes?|referee|puck|wicket)\b/i;
const V={name:'Avenmoor',leader:'President',capital:'Carrow',demonym:'Avenmoorian',animal:'elephant',currency:'crown',sport:'bell ringing'};
/* every road through the letters before letter k, as what the letter can read of it: only the facts its own words name
   (a letter that does not name the tin reads the same with it and without), and whether the last one was answered */
const ALL=(()=>{const out=Array.from({length:8},()=>new Map());(function walk(h){const k=h.length,x=G0.nuFacts(h),un=h[k-1]===-1;out[k].set(JSON.stringify(x)+un,{k,x,un});if(k<7)for(const o of [0,1,2,-1])walk(h.concat(o));})([]);return out.map(m=>[...m.values()]);})();
function roads(f,k){
  let t=JSON.stringify([G0.NU_STORY.fam[f].L[k],G0.NU_STORY.fx[k]]);for(let i=0;i<3;i++)t=t.replace(/\{~(\w+)\}/g,(m,q)=>G0.NU_STORY.sh[q]||m);
  const names=new Set([...t.matchAll(/\[\[([^|\]]+)\|/g)].flatMap(m=>m[1].split('&').map(a=>a.replace(/^!/,'').replace(/:.*$/,''))));if(k===7)for(const q of ['lf','w1','sk3'])names.add(q);
  const seen=new Map();for(const r of ALL[k]){const key=[...names].map(q=>q==='sk3'?r.x.sk>=3:r.x[q]).join()+r.un;if(!seen.has(key))seen.set(key,r);}return [...seen.values()];
}
const LETTERS_OF=f=>Array.from({length:8},(_,k)=>roads(f,k)).flat(),ctxOf=(f,r,more)=>({k:r.k,f,x:r.x,town:'Little Harrow',last:r.k?{o:r.un?-1:0,f}:null,...more});

test('the letters are edicts of their own: after every other edict, three answers with one effect each, never drawn at random',()=>{
  G0.NU_IDS.forEach((id,k)=>{const is=G0.ISSUE_BY_ID[id];assert.equal(id,'nu-'+(k+1));assert.equal(is.no,OLD+24+k+1-(24-G0.ISSUES.filter(x=>x.ws!==undefined).length));assert.equal(is.fo,1);assert.equal(is.o.length,3);
    for(const o of is.o)assert.ok(Object.keys(o.e).length===3&&Object.values(o.e).every(v=>Number.isInteger(v)&&Math.abs(v)<=2),id);});
  assert.deepEqual([...G0.NU_AT],[1100,1175,1225,1275,1325,1375,1425,1475]);
  assert.ok(src.indexOf('for(const is of NU_ISSUES)')>src.lastIndexOf('ISSUES.push(',src.indexOf('for(const is of NU_ISSUES)')-1),'numbered last');
  const keys=[...src.match(/const STAT_KEYS\s*=\s*\[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map(m=>m[1]);
  for(const [,o] of G0.NU_STEPS)for(const [e] of o)for(const k of Object.keys(e))assert.ok(keys.includes(k),'a figure of the nation: '+k);
});

test('every road through the letters reads well, in each of the eight kinds of state',()=>{
  const bad=new Set(),len=[],used=new Set(),parts=new Set();
  for(const f of FAMS){
    const L=G0.NU_STORY.fam[f];assert.equal(L.L.length,8,f);
    for(const m of JSON.stringify(L).matchAll(/\{~(\w+)\}/g))parts.add(m[1]);
    for(const r of LETTERS_OF(f))for(const one of r.k?[0]:[0,1]){
      const c=ctxOf(f,r,{one,town:one?'Tramway End':'Little Harrow'}),q=G0.nuParas(c),all=[...q,...[0,1,2].flatMap(i=>[G0.nuSaid(c,i),G0.nuCame(c,i),G0.nuText(G0.NU_STORY.fx[r.k][i],c)])].map(t=>[t,G0.fill(t,V)]);
      len.push(q.join(' ').split(/\s+/).length);
      for(const [raw,t] of all){
        if(used.has(t))continue;used.add(t);const say=m=>bad.add(`${f} ${r.k+1}: ${m} … ${t.slice(0,70)}`);
        if(/[{}|~]|\[\[|\]\]|undefined/.test(t))say('a mark left in');if(/ {2}|\n| [.,;:!?]|^\s|\s$/.test(t))say('spacing');
        if(SPORT.test(raw))say('a word of one sport: '+SPORT.exec(raw)[0]);if(/["']/.test(t))say('a straight quote');
        if((t.match(/“/g)||[]).length!==(t.match(/”/g)||[]).length)say('quotation marks');if(/\ba (?!one\b|un|eu|us)[aeio]/i.test(t))say('a or an');if(/\ban [^aeiouh\W]/i.test(t))say('an or a');
        if(/[a-z]\.[A-Z]|\.\.|,,/.test(t))say('punctuation');
      }
      if(r.k===7){const l=q.join('\n'),won=l.includes('We won. I shall'),lost=l.includes('We lost, by');
        assert.ok(won!==lost&&won===(r.x.sk>=3),f+': one result, by the team’s skill');
        assert.equal((l.match(/fortieth last place/g)||[]).length,lost?1:0,f+': the fortieth last place');
        const lf=r.x.lf||'last';assert.equal(l.includes('counted on her fingers'),lost&&(lf==='last'||lf==='one'&&r.x.w1!=='yes'),f+': who came to lock the gate goes home again exactly when the club was to be struck off');}
    }
    for(const r of LETTERS_OF(f))for(const i of [0,1,2])assert.match(G0.nuSaid(ctxOf(f,r),i),/^“.+”|^“/,f+': somebody speaks');
  }
  assert.deepEqual([...bad],[]);
  assert.ok(Math.max(...len)<470&&Math.min(...len)>90,'a letter is a letter: '+Math.min(...len)+' to '+Math.max(...len)+' words');
  assert.deepEqual(Object.keys(G0.NU_STORY.sh).filter(k=>!parts.has(k)),[],'every shared passage is used');for(const k of parts)assert.ok(G0.NU_STORY.sh[k],'a shared passage that is not there: '+k);
});

test('what the story holds on to is in every version: the clues of the later acts, and every state’s own words',()=>{
  const flat=f=>LETTERS_OF(f).map(r=>[...G0.nuParas(ctxOf(f,r)),...[0,1,2].map(i=>G0.nuCame(ctxOf(f,r),i))].join(' ')).join(' ');
  const S={};for(const f of FAMS){const t=S[f]=flat(f);
    for(const w of ['beautiful hand','underlined twice','sandwiches','I put the roller there myself','Thursday','Saturday','something in the oven','“Slower.”','I still have the receipt','Not to be issued','It was a perfectly good sandwich','With you to the end','Nobody, united','four hundred and six','I was at that match','shed'])
      assert.ok(t.includes(w),f+' keeps: '+w);
    assert.ok(G0.NU_STORY.trans[f]&&G0.NU_STORY.fam[f].com,f);}
  /* no speech is given in two kinds of state, but for what everybody says of the last question */
  const by=new Map();for(const f of FAMS)G0.NU_STORY.fam[f].L.forEach((L,k)=>L.o.forEach(([t],i)=>{const w=t.replace(/,” .*? “/,' ');if(by.has(w))assert.ok(k===7,`${f} ${k+1} says what ${by.get(w)} says`);by.set(w,f);}));
  assert.equal(new Set(G0.NU_STORY.fx.flat()).size,24);
});

/* ── the story played ── */
test('the first letter comes by itself after 1,100 enacted edicts, one letter at a time and Willow Street’s first',()=>{
  const G=game();
  at(G,1099);later(G,3);assert.deepEqual(nu(G.S.nation),[]);
  at(G,1100);later(G,3);assert.deepEqual(nu(G.S.nation),['nu-1'],'one, however many slots');
  const x=G.S.nation.inbox.find(x=>x.id==='nu-1');assert.equal(x.nu.tn,'Little Harrow','the newest and least built of its own cities, not one that was taken');assert.equal(x.nu.ci,'c2');
  assert.equal(G.fill('{NUT}',G.S.nation,x),'Struck Off');assert.match(G.fill('{NUQ}',G.S.nation,x),/bell ringing club of Little Harrow\./);
  assert.equal(G.fill('{NUT}',G.S.nation),'A letter from Nobody United','where the letter is not at hand');
  /* a Willow Street letter that is due goes first, and this one waits until it is answered */
  const n=nation(G);n.ws={v:1,e:1100,c:Array.from({length:18},()=>({o:0,f:'rep',b:'111',t:1,x:'',n:''})),x:{},n2:1,n3:1};G.S.nation=load(G,n);later(G,3);
  assert.deepEqual([...G.S.nation.inbox].map(x=>x.id).filter(x=>/^(ws|nu)-/.test(x)).slice(0,1),['ws-19']);assert.deepEqual(nu(G.S.nation),[]);
  at(G,1100,{cities:[]});later(G);assert.equal(G.S.nation.inbox[0].nu.tn,'Tramway End','a nation with one city');assert.equal(G.S.nation.inbox[0].nu.one,1);
  assert.match(G.fill('{NUQ}',G.S.nation,G.S.nation.inbox[0]),/Tramway End is the last stop on the tram line in Port Test\./);
});

test('answering all eight: three land credits each, once; a reward with letters 2, 5 and 8; a letter is no enacted edict',()=>{
  const G=game();at(G,2000);let k=0;
  for(;k<8;k++){
    later(G);assert.deepEqual(nu(G.S.nation),['nu-'+(k+1)]);const e=G.S.nation.ws.e;G.answer('nu-'+(k+1),k%3);
    assert.equal(G.S.nation.ws.e,e,'not counted');assert.equal(G.S.nation.nul,3*(k+1));assert.equal(G.landEarned(G.S.nation),3*(k+1)+(G.S.nation.wsl||0));assert.equal(G.earnedAt(G.S.nation),3*(k+1)+(G.S.nation.wsl||0));
    assert.match(G.S.result.geo[0][1],[1,4,7].includes(k)?/^3 land credits .* new in Customise: /:/^3 land credits to spend on the map\.$/);assert.ok(G.S.result.ctx.nu);
    if(k<7){assert.equal(G.nuNeed(G.S.nation),e+10,'ten edicts between two letters');later(G);assert.deepEqual(nu(G.S.nation),[]);G.S.nation.ws.e+=10;G.S.nation.inbox=[];}
  }
  const got=[...G.UNLOCK_SOURCES].flatMap(s=>[...s.earned(G.S.nation)]).filter(x=>G.UNLOCKS[x]&&G.UNLOCKS[x].src==='nu');assert.deepEqual(got,['e-whistle','f-scarf','t-goodloser']);
  assert.ok(G.said.some(t=>/^Nobody United: Act I is complete, with 8 of eight letters answered/.test(t)));
  G.commit(JSON.parse(JSON.stringify(G.S.nation)));assert.equal(G.S.nation.nul,24,'saving again pays nothing more');
  G.S.nation.ws.e+=500;later(G,3);assert.deepEqual(nu(G.S.nation),[],'Act I is over');assert.equal(G.nuNeed(G.S.nation),Infinity);
  const q=G.estNobody(G.S.nation,{inbox:[]},Date.now());assert.equal(q.st,'fin');assert.equal(q.done.length,8);assert.match(q.done[0].fx,/^the rule that strikes off a club/);
  /* the shirt: letter 5 let the player choose; every visitor sees it in the office */
  assert.ok(G.NU_PAT[G.S.nation.nus.p]&&/^#[0-9A-F]{6}$/.test(G.S.nation.nus.a));assert.match(G.ofcPic(G.S.nation,'me','oval'),/class="nu-case"/);
  const pub=JSON.parse(JSON.stringify(G.S.nation));delete pub.nu;delete pub.inbox;delete pub.answered;const v=load(G,{...pub,inbox:undefined});assert.equal(v.nul,24);assert.deepEqual({...v.nus},{...G.S.nation.nus});assert.equal(v.nu,undefined);
  for(const bad of [1,4,27,-3,'3',2.5])assert.equal(load(G,{...pub,nul:bad}).nul,undefined,'an impossible amount is dropped: '+bad);
  assert.equal(load(G,{...pub,nus:{a:'red',b:'#112233',p:'plain'}}).nus,undefined);
});

test('a veto files a letter unanswered: no land, no reward, and the next letter says so',()=>{
  const G=game();at(G,1100);later(G);G.dismiss('nu-1');assert.equal(G.S.nation.nu.c[0].o,-1);assert.equal(G.S.nation.nul,undefined);assert.match(G.toasts.pop(),/^Filed unanswered\. Ignatius Birdwood/);
  G.S.nation.ws.e=1175;later(G);const x=G.S.nation.inbox.find(x=>x.id==='nu-2');assert.match(G.fill('{NUQ}',G.S.nation,x),/^You did not answer the last letter\./);
  for(let k=1;k<8;k++){G.S.nation.ws.e=1475+k*10;later(G);assert.deepEqual(nu(G.S.nation),['nu-'+(k+1)]);G.dismiss('nu-'+(k+1));}
  assert.deepEqual({...G.S.nation.nus},{p:'old'},'they never had new shirts');assert.match(G.ofcPic(G.S.nation,'me','throne'),/nu-case/);assert.equal(G.S.nation.nul,undefined);
});

test('a change of government, a lost town and a stored story',()=>{
  const G=game();at(G,1475);later(G);G.answer('nu-1',0);const go=()=>{G.S.nation.ws.e+=80;later(G);return G.S.nation.inbox.find(x=>/^nu-/.test(x.id));};
  G.S.nation.pretitle='Kingdom';assert.equal(G.fdFam(G.S.nation),'crn');let x=go();assert.match(G.fill('{NUQ}',G.S.nation,x),/^I see from the stamps that we have a Crown now\./);assert.match(G.fill('{NU1}',G.S.nation,x),/Griselda Thorne/);
  /* the letter stays as it arrived, through a save and a load, whatever changes meanwhile */
  G.S.nation=load(G,G.S.nation);G.S.nation.pretitle='Republic';x=G.S.nation.inbox.find(x=>x.id==='nu-2');assert.equal(x.nu.f,'crn');G.answer('nu-2',1);
  G.S.nation.cities=G.S.nation.cities.filter(c=>c.id!=='c2');G.S.nation.animal='hedgehog';x=go();assert.equal(x.nu.ex,1);const q=G.fill('{NUQ}',G.S.nation,x);assert.match(q,/Little Harrow is not ours at present/);
  G.answer(x.id,2);x=go();assert.doesNotMatch(G.fill('{NUQ}',G.S.nation,x),/not ours at present/,'said once');
  const back=load(G,G.S.nation);assert.deepEqual(JSON.parse(JSON.stringify(back.nu)),JSON.parse(JSON.stringify(G.S.nation.nu)));assert.deepEqual(back.inbox.map(x=>x.id),G.S.nation.inbox.map(x=>x.id));
  /* one that is not the letter the story waits for leaves the desk; a broken record is not believed */
  const odd=JSON.parse(JSON.stringify(G.S.nation));odd.inbox=[{id:'nu-8',at:5,nu:{v:1,k:7,f:'rep'}},{id:'nu-4',at:6,nu:{v:1,k:3,f:'nowhere'}}];assert.deepEqual(load(G,odd).inbox,[]);
  odd.nu={v:1,c:[{o:0,f:'rep',t:1,e:1100,x:'<b>'},{o:9}],tn:'A{B}|C',ci:'c2'};assert.equal(load(G,odd).nu.c.length,1);assert.equal(load(G,odd).nu.tn,'ABC');
  /* a mascot changed since keeps its old name in the letters */
  for(const f of FAMS)assert.equal(G.fdFam({pretitle:PRE[f],policies:{}}),f,PRE[f]);
});

test('a planted edict (a covert mission) takes the place of an ordinary one, never of a letter',()=>{assert.match(src,/findIndex\(x=>!x\.ch&&!x\.sh&&!x\.ws&&!x\.nu&&!x\.mc&&/);});

test('the shirt is the player’s own once it is chosen, and each room of the office has a place for it',()=>{
  const G=game();at(G,3000);for(let k=0;k<5;k++){later(G);G.answer('nu-'+(k+1),1);G.S.nation.ws.e+=10;}
  assert.deepEqual({...G.nuShirt(G.S.nation)},{a:'#112233',b:'#445566',p:'halves'},'close to the flag');
  G.S.nation.nu.sh={a:'#ABCDEF',b:'#012345',p:'sash'};assert.equal(load(G,G.S.nation).nu.sh.a,'#ABCDEF');G.S.nation.nu.sh.p='tartan';assert.equal(load(G,G.S.nation).nu.sh,undefined);
  assert.doesNotMatch(G.ofcPic({nus:{a:'"><b>',b:'#112233',p:'plain'}},'x','oval'),/nu-case|<b>/,'a shirt that is no shirt is not drawn');
  const rooms=[...src.match(/const OFC_ART=\{([\s\S]*?)\};/)[1].matchAll(/(\w+):\{f:/g)].map(m=>m[1]);assert.deepEqual(Object.keys(G.NU_OFC).sort(),rooms.sort());
  for(const [r,[x,y,z]] of Object.entries(G.NU_OFC))assert.ok(x>60&&x<1220&&y>60&&y<740&&z>.6&&z<=1,r);
});

test('letter 5 asks for the shirt before the vote: what the player made of it is kept, and an untouched one follows the answer',()=>{
  const to5=()=>{const G=game();at(G,3000);for(let k=0;k<4;k++){later(G);G.answer('nu-'+(k+1),1);G.S.nation.ws.e+=10;}later(G);return G;};
  let G=to5();for(const [i,o] of G.ISSUE_BY_ID['nu-5'].o.entries()){assert.equal(o.hue.q.length,2);const d=o.hue.d(G.S.nation);assert.deepEqual({...d},{...G.nuDye(G.S.nation,i)});assert.equal(o.hue.pt,1);}
  const was={...G.nuDye(G.S.nation,2)};G.answer('nu-5',2);assert.equal(G.S.nation.nu.sh,undefined);assert.deepEqual({...G.nuShirt(G.S.nation)},was);
  G=to5();G.hue({c:['#ABCDEF','#012345'],p:'hoops'});G.answer('nu-5',0);G.hue(null);assert.deepEqual({...G.nuShirt(load(G,G.S.nation))},{a:'#ABCDEF',b:'#012345',p:'hoops'});
  G=to5();G.hue({c:['#ABCDEF','url(x)'],p:'hoops'});G.answer('nu-5',0);assert.equal(G.S.nation.nu.sh,undefined,'what is no colour is no shirt');
});
test('it is kept apart: private answers, shared land and shirt, and text that loads when a letter is read',async()=>{
  const shim=readFileSync(new URL('../src/shim.js',import.meta.url),'utf8'),keys=shim.slice(shim.indexOf("['asmLocal'"),shim.indexOf('].forEach',shim.indexOf("['asmLocal'")));
  assert.match(keys,/'nu'/);assert.doesNotMatch(keys,/'nul'|'nus'/);
  const {splitContent,STORIES,GROUPS}=await import('../scripts/split-content.mjs');assert.equal(STORIES.NU_STORY,'nu');assert.ok(GROUPS.includes('nu'));
  const s=splitContent(`(function(){'use strict';\n${LETTERS}\n})();`);assert.ok(Object.keys(s.late).includes('nu'));assert.doesNotMatch(s.code,/Hettie Radley pins your drawing/);
});
