// The Delegate's powers (29 Nov 2026): a steady chair, the casting vote, the veto, emergency sessions, the order of the
// day and the cabinet, in the server's Assembly engine (functions/assembly-engine.js, generated from
// game/edictum.html), and the pieces of the game and the server that carry them.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assemblyEngine} from '../functions/assembly-engine.js';
import { gameSource } from '../game/source.mjs';
const now=Date.now(),DAY=86400000;
const GAME=gameSource();
const CIVIC=readFileSync(new URL('../functions/civic.js',import.meta.url),'utf8');
const COUNCIL=readFileSync(new URL('../functions/council.js',import.meta.url),'utf8');
/* members nobody's computer nation backs (values far from theirs), so endorsements are only the players' */
const record=(id,more={})=>({id,n:{name:id,reg:'meridian',founded:now-30*DAY,civicAt:now-29*DAY,lastSave:now-1000,s:{civil:100,econ:0,pol:0},asm:{r:'meridian',e:[],s:[],v:[]},...more}});
const endorse=(from,to)=>{from.n.asm.e.push({i:to.id,t:now-5*DAY});};

test('the sitting Delegate keeps the chair on a tie and a lead of one, and loses it to a lead of two',()=>{
  const [a,b,c,d,e,f]=['a','b','c','d','e','f'].map(id=>record(id));
  endorse(b,a);endorse(d,c);endorse(e,c);
  const recs=[a,b,c,d,e,f];
  assert.ok(assemblyEngine('meridian',recs).state(now).DD.npc.every(x=>!x.r),'no computer nation backs anyone here');
  assert.equal(assemblyEngine('meridian',recs).state(now).D.id,'c','with no sitting Delegate, the most endorsements take the chair');
  const dh=[{u:'a',t:now-10*DAY}];
  const held=assemblyEngine('meridian',recs,[],null,{dh}).state(now).D;
  assert.equal(held.id,'a','c leads by one: the sitting Delegate keeps the chair');assert.equal(held.inc,1);
  endorse(f,c);
  assert.equal(assemblyEngine('meridian',recs,[],null,{dh}).state(now).D.id,'c','a lead of two takes it');
  /* the sitting Delegate is the last on the list by then: before a's term began, c's lead counts as it always did */
  assert.equal(assemblyEngine('meridian',recs,[],null,{dh:[{u:'a',t:now+DAY}]}).state(now).D.id,'c');
  /* an absent sitting Delegate holds nothing */
  const away=record('a',{lastSave:now-20*DAY});away.n.asm=a.n.asm;
  b.n.asm.e=[];endorse(b,c);
  assert.equal(assemblyEngine('meridian',[away,b,c,d,e],[],null,{dh}).state(now).D.id,'c');
});

test('on a tie the Delegate’s vote decides: For carries it, anything else fails',()=>{
  const a=record('a'),b=record('b'),base=assemblyEngine('meridian',[a,b]),c=base.cycle(now),t0=base.t0(c),T=t0+60000;
  const L={c,k:'res-tie',ti:'A tie',cat:'trade',g:0,by:'a',lt:t0};
  a.n.asm.v=[{c,k:L.k,v:1,t:t0+1000}];b.n.asm.v=[{c,k:L.k,v:-1,t:t0+1000}];
  const e=assemblyEngine('meridian',[a,b],[L]);
  const byA=e.tally(L,c,[a,b],T,{id:'a',k:0}),byB=e.tally(L,c,[a,b],T,{id:'b',k:0}),none=e.tally(L,c,[a,b],T,null);
  assert.equal(byA.y,byA.n);assert.equal(byA.ok,true);assert.equal(byA.cv,'a');
  assert.equal(byB.ok,false);assert.equal(byB.cv,undefined);assert.equal(none.ok,false);
  /* a condemnation's tie is never carried */
  const X={...L,k:'res-x',cat:'condemn',tg:'npc-karvesk',tn:'Karvesk'};a.n.asm.v=[{c,k:X.k,v:1,t:t0+1000}];b.n.asm.v=[{c,k:X.k,v:-1,t:t0+1000}];
  assert.equal(assemblyEngine('meridian',[a,b],[X]).tally(X,c,[a,b],T,{id:'a',k:0}).ok,false);
});

test('a vetoed resolution passes only with two votes for every one against',()=>{
  const ps=['a','b','c','d','e'].map(id=>record(id)),base=assemblyEngine('meridian',ps),c=base.cycle(now),t0=base.t0(c),T=t0+60000;
  const L={c,k:'res-veto',ti:'Vetoed',cat:'trade',g:0,by:'b',lt:t0};
  ps.forEach((p,i)=>{p.n.asm.v=[{c,k:L.k,v:i<3?1:-1,t:t0+1000}];});
  assert.equal(assemblyEngine('meridian',ps,[L]).tally(L,c,ps,T,null).ok,true,'three to two passes');
  ps[0].n.asm.vt={c,k:L.k,t:t0+500};
  const V=assemblyEngine('meridian',ps,[L]).tally(L,c,ps,T,null);
  assert.equal(V.ok,false,'vetoed, three to two falls short');assert.equal(V.vt,'a');
  ps[4].n.asm.v=[{c,k:L.k,v:1,t:t0+1000}];
  assert.equal(assemblyEngine('meridian',ps,[L]).tally(L,c,ps,T,null).ok,true,'four to one is enough');
  /* a veto of another vote, or another cycle's, does nothing here */
  ps[0].n.asm.vt={c:c-1,k:L.k,t:t0-DAY};ps[4].n.asm.v=[{c,k:L.k,v:-1,t:t0+1000}];
  assert.equal(assemblyEngine('meridian',ps,[L]).veto(L,c),null);
});

test('an emergency session: its own day, its own count, the proposal never picked again, its result in the book first',()=>{
  const d=record('d'),b=record('b'),base=assemblyEngine('meridian',[d,b]),c=base.cycle(now),t0=base.t0(c);
  b.n.asm.p={t:t0-5000,ti:'Clean Air',tx:'Chimneys behave.',c:'env',g:0};
  const k=base.key('b',b.n.asm.p),et0=t0+1000;
  d.n.asm.em={c,k,t0:et0,t1:et0+DAY,ti:'Clean Air',tx:'Chimneys behave.',cat:'env',g:0,by:'b',bn:'b'};
  d.n.asm.v=[{c,k,v:1,t:et0+500}];
  const e=assemblyEngine('meridian',[d,b]),E=e.emergency(c);
  assert.equal(E.k,k);assert.equal(E.w,'e');assert.equal(E.et1,et0+DAY);assert.equal(E.cd,'d');
  const V=e.emTally(E,c,[d,b],et0+DAY+10*DAY,null);
  assert.equal(V.y>=1,true,'the vote cast in the session counts');
  assert.ok(V.rows.filter(r=>r.npc).every(r=>r.t>=et0&&r.t<et0+DAY),'computer nations vote within the session’s day');
  assert.ok(e.emKeys().has(k));
  const next=e.pick(c+1,new Set());assert.notEqual(next&&next.k,k,'the cycle’s own pick passes it over');
  const step=e.bookStep([],{c,k:'main',ti:'Main',cat:'trade',g:0,by:'x',f:1,ok:1,em:[{k,ti:'Clean Air',cat:'env',g:0,by:'b',ok:1}]});
  assert.deepEqual(step.bk.map(x=>x.k),[k,'main']);assert.ok(step.bk.every(x=>x.c===c));
  const failed=e.bookStep([],{c,k:'main',ti:'Main',cat:'trade',g:0,by:'x',f:1,ok:0,em:[{k,ti:'Clean Air',cat:'env',g:0,by:'b',ok:1}]});
  assert.deepEqual(failed.bk.map(x=>x.k),[k],'a passed session stands when the cycle’s own resolution fails');
});

test('the order of the day: the earliest of the cycle stands, and a past cycle’s is over',()=>{
  const a=record('a'),b=record('b'),base=assemblyEngine('meridian',[a,b]),c=base.cycle(now),t0=base.t0(c);
  a.n.asm.od={c,o:'markets',t:t0+2000};b.n.asm.od={c,o:'muster',t:t0+1000};
  const e=assemblyEngine('meridian',[a,b]);assert.equal(e.order(now).o,'muster');assert.equal(e.order(now).by,'b');
  b.n.asm.od={c:c-1,o:'muster',t:t0-1000};assert.equal(assemblyEngine('meridian',[a,b]).order(now).o,'markets');
  assert.deepEqual(Object.keys(e.orders).sort(),['envoys','festival','harvest','markets','muster']);
});

test('the cabinet: the Delegate’s posts, each held by a member present, one post each',()=>{
  const d=record('d'),v=record('v'),x=record('x',{lastSave:now-20*DAY});
  d.n.asm.cb={v:'v',e:'x',h:'v'};
  const e=assemblyEngine('meridian',[d,v,x]),D={id:'d',r:d,k:1};
  assert.deepEqual(e.cabinet(now,D),{v:'v',e:'',h:''},'an absent member holds no post, and nobody holds two');
  assert.deepEqual(e.cabinet(now,null),{v:'',e:'',h:''});
  assert.equal(e.away(D,now),false);assert.equal(e.away({...D,r:{n:{lastSave:now-4*DAY}}},now),true,'unseen for three days: away');
});

test('the server: who may do what, and the emergency kept on the lock',()=>{
  for(const op of ['veto','emergency','order','cabinet','quitpost'])assert.match(CIVIC,new RegExp(`'${op}'`),op);
  assert.match(CIVIC,/const standIn = !isD && !!st\.D && cab\.v === who\.uid && away, herald = !isD && !!st\.D && cab\.h === who\.uid;/);
  assert.match(CIVIC,/L\.em = \[\{ \.\.\.E, y: EV\.y, n: EV\.n, ok: EV\.ok \? 1 : 0, f: now/);
  assert.match(CIVIC,/refuse\('veto_cooldown'/);assert.match(CIVIC,/refuse\('em_cooldown'/);assert.match(CIVIC,/refuse\('em_late'/);assert.match(CIVIC,/refuse\('order_given'/);
  assert.match(CIVIC,/assemblyEngine\(reg, records, locks, haalesh, opts\)/,'every count knows the sitting Delegate');
  /* the Envoy speaks at the Council, never votes */
  assert.match(COUNCIL,/async function seatOf\(db, who, eligibility, delegateOf, envoyOk = false\)/);
  for(const f of ['wacPost','wacReply','wacReact','wacStatement'])assert.match(COUNCIL,new RegExp(`async function ${f}[\\s\\S]{0,300}?seatOf\\(db, who, ctx\\.eligibility, ctx\\.delegateOf, true\\)`),f);
  for(const f of ['wacVote','wacMotion','wacMotionVote','wacWithdraw','wacAddress','wacPin'])assert.doesNotMatch(COUNCIL,new RegExp(`async function ${f}\\([^)]*\\) \\{[^}]{0,400}?delegateOf, true\\)`),f);
});

test('the game: the chair tab, the letter, the stipend, the Residence, the Watch and the Hall',()=>{
  assert.match(GAME,/\['chair','The chair'\]/);assert.match(GAME,/\.asmx\[data-tab="chair"\]>#asmx-p-chair/,'the chair tab shows its pane');
  assert.match(GAME,/function asmLetter\(force\)/);assert.match(GAME,/Letter of appointment/);
  assert.match(GAME,/const DL_PAY_MAX=150/);assert.match(GAME,/residence:\{n:'Delegate’s Residence'/);
  assert.match(GAME,/UNLOCKS\['t-emeritus'\]=\{k:'title',n:'Delegate Emeritus'/);
  assert.match(GAME,/\['dw','Delegate',box\('dw','Delegate Watch'/);
  assert.match(GAME,/function dlHallHTML\(\)/);
  assert.match(GAME,/asmDh=\(\)=>S\.civic&&S\.civic\.reg===REG\.id&&Array\.isArray\(S\.civic\.dh\)\?S\.civic\.dh:\[\];/);
  /* the nation keeps its terms and its paid days through a save */
  assert.match(GAME,/if\(d&&Array\.isArray\(d\.dlh\)\)/);assert.match(GAME,/if\(d&&Array\.isArray\(d\.dlp\)\)/);
  assert.match(readFileSync(new URL('../src/shim.js',import.meta.url),'utf8'),/'dlp', 'gwl', 'mc'\]/);
});

test('the letter of appointment waits while the player is in a dialog, a drawn one too (a Supply Cache being filled in)',async()=>{
  const vm=await import('node:vm');
  const a=GAME.indexOf('function asmLetterWait(){'),b=GAME.indexOf('\n}\n',a)+2;
  assert.ok(a>0,'asmLetterWait is in the game');
  assert.match(GAME,/clearTimeout\(asmLetterT\);[\s\S]{0,400}?if\(asmLetterWait\(\)\|\|admHere\(\)\)\{asmLetterT=setTimeout\(\(\)=>asmLetter\(force\),1500\);return false;\}/,'it asks again later');
  /* elements: a <dialog>, a drawn dialog shown or hidden (getClientRects empty, as a closed studio's [hidden]), the letter itself */
  const el=(localName,id,shown=true,inLetter=false)=>({localName,id,getClientRects:()=>shown?[{}]:[],closest:s=>s==='#dl-appt'&&inLetter?{}:null});
  const wait=list=>{const ctx={document:{querySelectorAll:q=>{assert.equal(q,'dialog[open],[aria-modal="true"]');return list;}}};
    vm.createContext(ctx);vm.runInContext(GAME.slice(a,b),ctx);return ctx.asmLetterWait();};
  assert.equal(wait([]),false,'nothing open: the letter opens');
  assert.equal(wait([el('div','sc-dlg')]),true,'a Supply Cache open: it waits');
  assert.equal(wait([el('dialog','acct')]),true,'a dialog open: it waits');
  assert.equal(wait([el('div','cu-st',false)]),false,'a closed studio, kept on the page hidden, holds nothing back');
  assert.equal(wait([el('dialog','dl-appt'),el('div','',true,true)]),false,'the letter itself is no reason to wait');
});
