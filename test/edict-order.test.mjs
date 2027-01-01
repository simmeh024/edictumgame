// Edicts keep their numbers (23 November 2026). A record remembers the edicts it has seen by number (n.iseen), and an
// edict's number is its place in ISSUES, so a new edict may only ever be added after every other. The Great Dam (PR #425,
// 17 November) put four edicts before the museum's and moved 780 numbers by four: answered edicts came back early.
// This runs the game's top-level code, statement by statement, in a stubbed context to read ISSUES as the page builds it,
// and checks that the order pinned in test/edict-order.txt still starts it. Edicts added at the end pass; to pin them too:
//   EDICT_ORDER_WRITE=1 node --test test/edict-order.test.mjs
// It also checks issRenumber, which puts right the records numbered before the Great Dam.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { code, loadGame } from './lib-game-code.mjs';

const FIX = new URL('./edict-order.txt', import.meta.url);

const G = loadGame(), run = G.run, ADDS = /ISSUES\s*=|ISSUES\.push|ISSUES_RANDOM\.push|function issRenumber|const ISS_MOVE|function iss[A-Z]/;
const ids = JSON.parse(run('JSON.stringify(ISSUES.map(x=>x.id))')), pinned = fs.readFileSync(FIX, 'utf8').split('\n').map(s => s.trim()).filter(Boolean);

test('the page builds every edict: no statement that adds one fails here', () => {
  assert.deepEqual(G.failed.filter(f => ADDS.test(f.code)).map(f => f.why + ' :: ' + f.code.slice(0, 80)), []);
  assert.ok(ids.length >= 3000, 'ISSUES has ' + ids.length);
  assert.equal(new Set(ids).size, ids.length, 'every id once');
  assert.equal(run('ISSUES.filter((x,i)=>x.no!==i+1).length'), 0, 'every number is the place in ISSUES');
});

/* The world is invented, so an edict names its countries, never a real one (VIT-Z7LHU: an “Italian” coffee machine, which
   is Lucantine now). Left out because they mostly mean something else here: Chad, Jordan and Georgia (first names),
   Polish, Turkey and China (in a title), and English, Latin, Roman and Olympic, which the game uses on purpose. */
const REAL = new RegExp('(?<![\\p{L}-])(?:' + [
  'Afghan(?:s|istan)?|Albanian?s?|Algerian?s?|Americans?|America|Arabian?|Argentin(?:a|e|ian)s?|Armenian?s?|Australian?s?|Austrian?s?|Bangladeshi?|Bavarian?s?',
  'Belarus(?:ian)?|Belgi(?:um|ans?)|Bolivian?s?|Bosnian?s?|Brazil(?:ians?)?|Brit(?:ain|ish|ons?)|Bulgarian?s?|Cambodian?s?|Canad(?:a|ians?)|Chilean?s?|Chinese',
  'Colombian?s?|Croat(?:ia|ians?|s)?|Cuban?s?|Cypriots?|Cyprus|Czechs?|Dan(?:es?|ish)|Denmark|Dutch(?:man|men)?|Netherlands|Holland|Egypt(?:ians?)?|England|English(?:man|men)',
  'Estonian?s?|Ethiopian?s?|Finland|Finnish|Finns?|France|French(?:man|men)?|German(?:s|y)?|Ghana(?:ians?)?|Greece|Greeks?|Greenland|Hungar(?:y|ians?)|Iceland(?:ic|ers?)?',
  'Indian?s?|Indonesian?s?|Iran(?:ians?)?|Iraqi?s?|Ireland|Irish|Israelis?|Ital(?:y|ians?)|Jamaican?s?|Japan(?:ese)?|Kenyan?s?|Korean?s?|Latvian?s?|Leban(?:on|ese)|Libyan?s?',
  'Lithuanian?s?|Luxembourg|Malaysian?s?|Malta|Maltese|Mexic(?:o|ans?)|Mongolian?s?|Morocc(?:o|ans?)|Nepal(?:ese)?|New Zealand(?:ers?)?|Nigerian?s?|Norw(?:ay|egians?)',
  'Pakistanis?|Pakistan|Persian?s?|Peru(?:vians?)?|Philippines|Poland|Portug(?:al|uese)|Prussian?s?|Romanian?s?|Russian?s?|Saudis?|Scandinavian?s?|Scotland|Scottish|Serbian?s?',
  'Siberian?s?|Sicil(?:y|ians?)|Singapore|Slovak(?:ia|ians?|s)?|Slovenian?s?|Spain|Spanish|Spaniards?|Swed(?:en|ish|es?)|Swiss|Switzerland|Syrian?s?|Taiwan(?:ese)?|Thai(?:land)?',
  'Tibetan?s?|Tunisian?s?|Turk(?:s|ish)|Ukrain(?:e|ians?)|Uruguay(?:ans?)?|Venezuelan?s?|Vietnam(?:ese)?|Wales|Welsh|Africa(?:ns?)?|Asian?s?|Europe(?:ans?)?|United (?:States|Kingdom)',
].join('|') + ')(?![\\p{L}-])', 'gu');
test('no edict names a real country, people or continent', () => {
  for (const s of ['the Italian one', 'made in Italy.', '“French', 'A Siberian swamp']) assert.match(s, new RegExp(REAL.source, 'u'), s);
  for (const s of ['the Lucantine one', 'Dr. Parisa', 'Chad Wexley', 'Mrs Anne-France Holt', 'the Germane point']) assert.doesNotMatch(s, new RegExp(REAL.source, 'u'), s);
  const texts = JSON.parse(run(`JSON.stringify(ISSUES.map(x=>[x.id,(function all(v){return typeof v==='string'?[v]:v&&typeof v==='object'?Object.values(v).flatMap(all):[];})([x.t,x.q,x.o])]))`));
  const found = texts.flatMap(([id, list]) => list.flatMap(s => [...s.matchAll(REAL)].map(m => `${id}: ${s.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30)}`)));
  assert.deepEqual(found, [], 'name a country of the game instead: Lucanto (Lucantine), Karvesk (Karveskan), Marrowmere (Marrowmerian), New Tarrow, or the neighbour {NB}');
});

test('the pinned order still starts ISSUES: new edicts go after every other', () => {
  let k = 0; while (k < pinned.length && pinned[k] === ids[k]) k++;
  assert.ok(k === pinned.length, k < pinned.length
    ? `edict number ${k + 1} was ${pinned[k]} and is now ${ids[k]}. Records keep the numbers of the edicts they have seen, so every edict after it would come back early or be held back. Add new edicts after the last ISSUES.push in game/edictum.html, never before an existing one.`
    : '');
  if (process.env.EDICT_ORDER_WRITE && ids.length > pinned.length) fs.writeFileSync(FIX, ids.join('\n') + '\n');
});

test('the Great Dam moved 2052–2831 by four, which ISS_MOVE describes', () => {
  assert.deepEqual(ids.slice(2051, 2056), ['dam-valley', 'dam-cracks', 'dam-water', 'dam-floodgates', 'mus-naming']);
  assert.equal(ids[2830 + 4], 'fun-ouch-letter', 'the last number moved: 2831 then, 2835 now');
  assert.deepEqual(JSON.parse(run('JSON.stringify([ISS_MOVE.a,ISS_MOVE.b,ISS_MOVE.by,ISS_MOVE.day,ISS_MOVE.live])')),
    [2052, 2831, 4, Math.floor(Date.UTC(2026, 10, 17) / 864e5), Date.UTC(2026, 10, 17, 15, 26)]);
});

/* a record as normalize leaves it before the hooks: seen numbers with their days */
const DAY = 864e5, CUT = Math.floor(Date.UTC(2026, 10, 17) / DAY), FOUNDED = Date.UTC(2026, 10, 1, 9);
function rec(seen, extra = {}) {
  const n = { founded: FOUNDED, answered: [], iseen: seen.map(x => x[0]), ...extra };
  run('(n,days)=>{n.isd=issPack(days);}')(n, seen.map(x => x[1]));
  return n;
}
const renumber = (n, d) => run('issRenumber')(n, d || { iseen: n.iseen });
const seen = n => { const days = run('issDays')(n); return n.iseen.map((no, k) => [no, days[k]]); };

test('issRenumber: entries before the day move four on; earlier numbers and later days stay', () => {
  const n = rec([[100, CUT - 9], [2051, CUT - 8], [2052, CUT - 6], [2060, CUT - 5], [2831, CUT - 3], [2100, CUT + 1], [2900, CUT + 2]]);
  assert.equal(renumber(n), true);
  assert.deepEqual(seen(n), [[100, CUT - 9], [2051, CUT - 8], [2056, CUT - 6], [2064, CUT - 5], [2835, CUT - 3], [2100, CUT + 1], [2900, CUT + 2]]);
  assert.equal(n.isv, 1);
  /* the edict the player saw is the one the number names now */
  assert.equal(run('ISSUES')[2056 - 1].id, 'mus-naming');
});

test('issRenumber: on the day itself an entry moves unless the answers show it under the new number', () => {
  const nowNo = 2100, newId = ids[nowNo - 1], t = Date.UTC(2026, 10, 17, 18);
  const a = rec([[2090, CUT], [nowNo, CUT]], { answered: [{ id: newId, o: 0, t }] });
  renumber(a);
  assert.deepEqual(seen(a), [[2094, CUT], [nowNo, CUT]]);
});

test('issRenumber: a number listed twice keeps its later place', () => {
  const n = rec([[2100, CUT - 4], [500, CUT - 1], [2104, CUT + 3]]);
  renumber(n);
  assert.deepEqual(seen(n), [[500, CUT - 1], [2104, CUT + 3]]);
});

test('issRenumber: once only, and never for a nation founded after the build', () => {
  const done = rec([[2100, CUT - 4]]);
  assert.equal(renumber(done, { iseen: done.iseen, isv: 1 }), false);
  assert.deepEqual(seen(done), [[2100, CUT - 4]]);
  assert.equal(done.isv, 1);
  const late = rec([[2100, CUT]], { founded: Date.UTC(2026, 10, 17, 16) });
  assert.equal(renumber(late), false);
  assert.deepEqual(late.iseen, [2100]);
  assert.equal(late.isv, 1);
  const none = rec([]);
  assert.equal(renumber(none, {}), false);
  assert.equal(none.isv, 1);
});

test('issRenumber runs at load, after the hook that dates the seen numbers', () => {
  const at = s => { const i = code.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('NORM_HOOKS.push((n,d)=>{issRenumber(n,d);});') > at('n.isd=issPack(days);\n});'));
  assert.ok(/NX_KEYS\.isv = 1;/.test(fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8')), 'the mark is saved with the private half, beside iseen');
});

/* ───────── an answer taken back (game/parts/js/2026-12-27-edict-hooks.js; docs/server-pages.md, Hooks) ─────────
   It is tried here because this is where the whole game is in: what an answer changes is spread over forty places. */
run(`(function(){
  const now=Date.now(),{s,b}=foundStats([1,1,1,1,1,1,1,1]);for(const k in s)s[k]=50;
  S.mode='local';render=function(){};toast=function(m){globalThis.said=m;};saveSoon=function(){};
  const n=normalize({v:1,name:'Farland',pretitle:'Republic',motto:'x',capital:'Port Alder',leader:'President',currency:'crown',animal:'otter',demonym:'Farlander',flag:clone(DEF_FLAG),founded:now-90*DAY,reg:REG.id,s,budget:b,policies:{freePress:true},pop:50,popAt:now,answered:[],inbox:[],issueClock:now,issueSeq:5,freq:FREQ_DEF,log:[],seed:'x1',updatedAt:now,bv:SAVE_BV,claims:[],mileAck:1,mbg:20});
  n.sx={f:{back:24}};S.nation=n;for(let i=0;i<3;i++)commit(clone(S.nation));Object.assign(S.nation,{inbox:[],chain:[],answered:[],issueClock:Date.now()});
  const first=clone(S.nation);
  globalThis.desk=(...ids)=>{const n=clone(first);n.inbox=ids.map(id=>({id,at:Date.now()-1e6}));S.nation=n;S.result=null;globalThis.said='';return n;};
  /* the same nation at the same moment, had it decided nothing */
  globalThis.idle=v=>{const r=clone(v),t=Date.now();r.pop=popNow(r,t);r.popAt=t;driftTick(r,t);gcAdvance(r,t);return r;};
  globalThis.view=n=>({s:n.s,b:n.budget,p:Object.keys(n.policies).sort(),w:n.wb||0,q:n.pd||0,l:EDK_LEAD.map(k=>n[k]===undefined?null:n[k]),c:PF_KEYS.map(k=>{const m=cabOf(n)[k];return m?m.nm+m.lo:'';}),ch:(n.chain||[]).map(x=>x.id),d:decisions(n),h:n.hx||[]});
  globalThis.near=(x,y)=>typeof x==='number'&&typeof y==='number'?Math.abs(x-y)<2e-3:x&&typeof x==='object'&&y&&typeof y==='object'?[...new Set([...Object.keys(x),...Object.keys(y)])].every(k=>near(x[k],y[k])):x===y;
  globalThis.undo=()=>{const m=clone(S.nation);return edkUndo(m,edkUndoIn(JSON.parse(JSON.stringify(edkOf(m).u))),Date.now())?m:null;};
})()`);
const ask = s => JSON.parse(run(`JSON.stringify((function(){${s}})())`));

test('an answer taken back leaves the nation as if it had never been given: one edict in fifty', () => {
  const r = ask(`const why={},bad=[];let ok=0,all=0;
    for(let i=0;i<ISSUES.length;i+=50){const is=ISSUES[i];for(let o=-1;o<(is.o||[]).length;o++){
      const n=desk(is.id),was=idle(n);o<0?dismiss(is.id):answer(is.id,o);if(S.nation===n)continue;all++;
      const u=edkOf(S.nation).u;if(!u){bad.push(is.id+' '+o+' was not noted');continue;}if(u.n){why[u.n]=(why[u.n]||0)+1;continue;}
      const m=undo();if(!m){bad.push(is.id+' '+o+' was not taken back');continue;}
      const x=view(was),y=view(m),d=Object.keys(x).filter(k=>!near(x[k],y[k]));
      /* something that happens once in a while may have come with the save: that is no part of the answer */
      if(d.length&&!(d.length===1&&d[0]==='s'&&o<0))bad.push(is.id+' '+o+' '+d.map(k=>k+' '+JSON.stringify(x[k])+' '+JSON.stringify(y[k])).join('; '));else if(m.inbox[0].id!==is.id||m.inbox[0].no!==o||m.answered.length)bad.push(is.id+' '+o+' desk');else ok++;}}
    return {ok,all,why,bad};`);
  assert.deepEqual(r.bad, []); assert.ok(r.all > 180, r.all + ' answers'); assert.ok(r.ok / r.all > 2 / 3, `${r.ok} of ${r.all}: ${JSON.stringify(r.why)}`);
  for (const k of Object.keys(r.why)) assert.ok(['crisis', 'nation', 'letter', 'chance', 'stores', 'land', 'gone', 'more'].includes(k), k);
});

/* the first edict that stands by itself and of which an answer does this */
const find = (what, o = 0) => run(`(ISSUES.find(is=>edkPlain(is)&&!is.nbx&&!is.w&&safeReq(is,desk())&&is.o[${o}]&&Object.keys(is.o[${o}]).every(k=>['t','fx','e'].includes(k))&&(${what})(is.o[${o}].e||{},is))||{}).id`);
test('what the nation did since stays; its own part is taken off', () => {
  const id = find('e=>e.happy>0&&e.p&&Object.values(e.p).some(v=>v===1||v===true)');
  const r = ask(`desk('${id}');const p0=Object.keys(S.nation.policies);answer('${id}',0);const n=S.nation,p1=Object.keys(n.policies).filter(k=>!p0.includes(k)),h=n.s.happy,u=edkOf(n).u;
    n.s.happy+=3;n.budget.edu+=2;n.pop+=5;n.policies.weekend4=true;const m=undo();return {u,p1,gone:p1.every(k=>!m.policies[k]),kept:!!m.policies.weekend4,happy:m.s.happy-(h-u.s.happy),pop:m.pop-n.pop,dec:decisions(n)-decisions(m)};`);
  assert.ok(r.p1.length && r.gone, 'the law it made is gone: ' + JSON.stringify(r)); assert.ok(r.kept); assert.ok(Math.abs(r.happy - 3) < 1e-3, 'three points of later stay'); assert.equal(r.pop, 0); assert.equal(r.dec, 1);
});

test('taken back once, on the word of the server, and then answered differently', () => {
  const id = find('e=>Object.keys(e).length>1'), other = run(`ISSUES.find(is=>is.id!=='${id}'&&edkPlain(is)&&!is.nbx&&is.o.length>1).id`);
  const r = ask(`const out={};desk('${id}');out.none=edkLast();answer('${id}',0);out.last=edkLast();out.early=edkBackDue();
    const t=Date.now()+5;S.nation.sx={f:{back:24},c:{back:{k:'ed',id:'${id}',t}}};out.back=edkBackDue();out.desk=S.nation.inbox;out.edk=edkOf(S.nation);out.again=edkBackDue();out.answered=S.nation.answered.length;out.after=edkLast();
    answer('${id}',0);out.same=S.nation.answered.length;out.said=said;const n=normalize(JSON.parse(JSON.stringify(S.nation)));out.kept=(n.inbox.find(x=>x.id==='${id}')||{}).no;
    S.openIssue='${id}';S.result=null;const h=issueView(S.nation);out.btn=[0,1].map(o=>h.includes('data-act="answer" data-id="${id}" data-o="'+o+'"'));out.word=h.includes('edk-no');
    answer('${id}',1);out.differently=S.nation.answered.map(a=>a.o);return out;`);
  assert.equal(r.none, null); assert.equal(r.last.id, id); assert.equal(r.last.n, ''); assert.ok(r.last.h && r.last.q); assert.equal(r.early, false, 'nothing without the server’s word'); assert.equal(r.back, true); assert.equal(r.desk[0].id, id); assert.equal(r.desk[0].no, 0); assert.ok(r.edk.b > 0 && !r.edk.u);
  assert.equal(r.again, false); assert.equal(r.answered, 0); assert.equal(r.after, null); assert.equal(r.same, 0, 'the same answer is closed'); assert.match(r.said, /decide differently/); assert.equal(r.kept, 0, 'and stays closed after the page is opened again'); assert.deepEqual(r.btn, [false, true]); assert.ok(r.word); assert.deepEqual(r.differently, [1]);
  /* only the last, only a day, only with the hook */
  const s = ask(`const out={};desk('${id}','${other}');answer('${id}',0);answer('${other}',0);S.nation.sx={f:{back:24},c:{back:{k:'ed',id:'${id}',t:Date.now()+5}}};out.older=edkBackDue();out.n=S.nation.answered.length;
    desk('${id}');answer('${id}',0);S.nation.answered[0].t-=25*36e5;S.nation.edk.u.t-=25*36e5;out.late=edkLast().n;S.nation.sx.c={back:{k:'ed',id:'${id}',t:Date.now()+5}};out.tooLate=edkBackDue();
    const n=desk('${id}');n.sx={f:{}};answer('${id}',0);out.noHook=S.nation.edk||null;out.noLast=edkLast();S.nation.sx={f:{back:24}};out.before=edkLast().n;return out;`);
  assert.deepEqual(s, { older: false, n: 2, late: 'late', tooLate: false, noHook: null, noLast: null, before: 'before' });
});

test('a keepsake goes back with its answer, and two answers given together bring both', () => {
  const r = ask(`const bad=[],more=[];let ok=0;for(const [id,ids] of Object.entries(KS_OF)){const is=ISSUE_BY_ID[id];if(!safeReq(is,desk(id))){bad.push(id+' req');continue;}
    for(let o=0;o<3;o++){const n=desk(id);n.ppx=['t-k1a'].filter(u=>!ids.includes(u));const was=JSON.stringify(n.ppx||[]);answer(id,o);const got=(S.nation.ppx||[]).includes(ids[o]),u=edkOf(S.nation).u,m=u&&!u.n?undo():null;
      /* an answer that does more than that (a piece for the leader's office) could not be taken back before either */
      if(got&&u&&u.n){const e=is.o[o].e,k=e.ul;delete e.ul;desk(id);answer(id,o);e.ul=k;const v=edkOf(S.nation).u;if(v&&v.n===u.n){more.push(id+' '+o);continue;}}
      if(!got||!m||JSON.stringify(m.ppx||[])!==was||JSON.stringify(normalize(JSON.parse(JSON.stringify(m))).ppx||[])!==was)bad.push(id+' '+o+' '+got+' '+(u?u.n||JSON.stringify(u.d):'no note'));else ok++;}}
    return {ok,bad,more};`);
  assert.deepEqual(r.bad, []); assert.equal(r.ok + r.more.length, 300); assert.ok(r.more.length < 12, r.more.join());
  /* one the nation had already stays when the answer is taken back */
  const s = ask(`const n=desk('pizza');n.ppx=[KS_OF.pizza[0]];answer('pizza',0);const m=undo();
    const h=Object.keys(KS_OF).filter(id=>edkHalves({id,at:1}).length>1).length,x=desk('pizza');x.sx={f:{both:1},c:{both:{k:'ed',id:'pizza|0|2',t:Date.now()+5}}};const did=edkBothDue();return {kept:m&&m.ppx,h,did,both:S.nation.ppx,two:[KS_OF.pizza[0],KS_OF.pizza[2]]};`);
  assert.deepEqual(s.kept, [s.two[0]]); assert.ok(s.h > 50, s.h + ' of the hundred can be given together'); assert.equal(s.did, true); assert.deepEqual(s.both, s.two);
});

test('two devices: the note never stands in the way of an answer, and one lost in a clash is taken back again', () => {
  const id = find('e=>Object.keys(e).length>1'), r = ask(`const out={};const a=desk('${id}');a.edk={p:5};const b=clone(a);b.edk={p:9,u:{i:'x',o:0,t:1,n:'more'}};b.s.econ=61;
    const ops=[];answer('${id}',0);actDiff(a,S.nation,[],ops,0);out.edk=ops.filter(o=>o.p[0]==='edk').map(o=>o.p.join('.'));
    const e=ops.find(o=>o.add&&o.p[0]==='answered').add,m=edictReplay(b,{ops},e);out.in=!!m&&m.answered.length;out.u=m&&edkOf(m).u.i;out.p=m&&edkOf(m).p;out.econ=m&&m.s.econ-(S.nation.s.econ-a.s.econ);
    S.nation=m;S.nation.sx={f:{back:24},c:{back:{k:'ed',id:'${id}',t:Date.now()+5}}};out.back=edkBackDue();out.left=S.nation.s.econ;return out;`);
  assert.deepEqual(r.edk, ['edk.u']); assert.equal(r.in, 1, 'the answer is in'); assert.equal(r.u, id); assert.equal(r.p, 9, 'of a moment the later one'); assert.ok(Math.abs(r.econ - 61) < 1e-3); assert.equal(r.back, true); assert.ok(Math.abs(r.left - 61) < 2e-3);
});

test('both: no law, one decision, both lines', () => {
  const id = run(`(ISSUES.find(is=>{const x=desk(is.id).inbox[0],l=edkHalves(x);return l.length>1&&l.includes(0)&&l.includes(1)&&safeReq(is,desk())&&!is.nbx&&Object.values(is.o[0].e.p||{}).length&&is.o[0].e.b&&Object.keys(is.o[1].e||{}).length>1;})||{}).id`);
  const r = ask(`const n=desk('${id}');n.sx={f:{both:1,back:24},c:{},w:{both:{x:'and just then'}}};const was=idle(n),is=ISSUE_BY_ID['${id}'],keep=is.o,o=JSON.stringify(is.o),out={};out.none=edkBothDue();
    S.nation.sx.c.both={k:'ed',id:'${id}|0|1',t:Date.now()+5};out.did=edkBothDue();out.again=edkBothDue();const m=S.nation,a=m.answered[m.answered.length-1];
    const half=idle(desk());for(const k in half.s)half.s[k]=was.s[k];applyEffects(half,edkOne({t:'',fx:'',e:keep[0].e},{t:'',fx:'',e:keep[1].e},'').e);
    Object.assign(out,{same:JSON.stringify(is.o)===o&&is.o===keep,one:m.answered.length,o:a.o,o2:a.o2,fx:a.fx===fill(keep[0].fx,m,null)+' and just then '+fill(keep[1].fx,m,null),laws:JSON.stringify(m.policies)===JSON.stringify(was.policies),dec:decisions(m)-decisions(was),s:near(m.s,half.s),b:near(m.budget,half.budget),w:edkOf(m).w>0,desk:m.inbox.length,cab:near(view(m).c.map(x=>x.replace(/\\d+$/,'')),view(was).c.map(x=>x.replace(/\\d+$/,'')))});
    const k=normalize(JSON.parse(JSON.stringify(m))).answered[0];out.kept=[k.o2,k.fx===a.fx];out.u=edkOf(m).u.n||'';S.nation=m;const v=undo();out.back=!!v&&near(view(was),view(v));return out;`);
  assert.deepEqual(r, { none: false, did: true, again: false, same: true, one: 1, o: 0, o2: 1, fx: true, laws: true, dec: 1, s: true, b: true, w: true, desk: 0, cab: true, kept: [1, true], u: '', back: true });
  const s = ask(`const sum=edkOne({t:'x',fx:'a',e:{wealth:4,env:-4,p:{freePress:1},b:{edu:3}}},{t:'y',fx:'b',e:{env:2,happy:2}},'and'),out={sum,closed:edkHalves({id:'${id}',no:0}).includes(0)};
    out.not=ISSUES.filter(is=>edkHalves({id:is.id,at:1}).some(i=>Object.keys(is.o[i]).some(k=>!['t','fx','e'].includes(k))||Object.keys(is.o[i].e||{}).some(k=>k!=='p'&&k!=='b'&&!(k==='ul'&&ksAll(is.o[i].e.ul))&&!STATS[k]))).length;out.can=ISSUES.filter(is=>edkHalves({id:is.id,at:1}).length>1).length/ISSUES.length;
    desk('${id}');S.nation.sx={f:{both:1},c:{both:{k:'ed',id:'${id}|0|0',t:9}}};out.twice=edkBothDue();out.left=S.nation.inbox.length;out.w=edkOf(S.nation).w;return out;`);
  assert.deepEqual(s.sum, { t: 'x', e: { wealth: 2, env: -1, happy: 1, b: { edu: 1.5 } }, fx: 'a and b' }); assert.equal(s.closed, false); assert.equal(s.not, 0); assert.ok(s.can > 0.5, 'more than half of all edicts have two such answers: ' + s.can);
  assert.deepEqual([s.twice, s.left, s.w], [false, 1, 9], 'one that cannot be given is let go, and the edict stays');
});
