// The base type of a state named by its player (Settings › Your nation, n.ptb, 22 Dec 2026): “High Pride” with the base
// Queendom is ruled by royal decree, and not by the Senate and People. Run with: node --test test/state-base.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {gameSource} from '../game/source.mjs';
import {cabinetAffinity} from '../functions/affinity.js';

const src=gameSource();
const cut=(from,to)=>{const a=src.indexOf(from),b=src.indexOf(to,a);assert.ok(a>0&&b>a,'the game still has '+from);return src.slice(a,b);};
const G=vm.createContext({NORM_HOOKS:[],DAY:864e5,poss:s=>s+'’s'});
vm.runInContext([cut('const PRETITLES = [','\n'),cut('const MONARCH_PRE=','/* ───────── budgets keep a shape'),
  cut('const LDR=[','const ldrNames='),cut('const CH_SENATE=','/* Each inbox occurrence owns'),cut('function fdFam(n){','fill=(f=>')].join('\n')+
  '\nObject.assign(this,{stateBase,setMonarchy,ldrOf,chamberOf,fdFam,PRETITLES,STATE_BASES,MONARCH_PRE});',G);
const S={civil:60,econ:50,pol:60,relig:40,equal:50};
const nation=o=>({name:'Servalia',pretitle:'High Pride',leader:'High Queen',ruler:'Lynxian I',s:{...S},...o});
const reads=n=>G.chamberOf(n).decree(n.name);

test('a named state speaks as its base: the player’s own case',()=>{
  assert.equal(reads(nation({ptb:'Queendom'})),'By royal decree of High Queen Lynxian I of Servalia');
  const c=G.chamberOf(nation({ptb:'Queendom'}));assert.equal(c.house,'Privy Council');assert.equal(c.seal,'REGINA');
  assert.equal(reads(nation({ptb:'Republic'})),'By decree of High Queen Lynxian I, with the Senate and People of Servalia');
  assert.equal(reads(nation({ptb:'Empire'})),'By imperial edict of High Queen Lynxian I of Servalia');
  assert.equal(reads(nation({ptb:'Theocracy'})),'By holy decree of High Queen Lynxian I, with the Synod of Servalia');
});

test('every base gives a named state the voice, the family and the group that type has in the list',()=>{
  for(const b of G.STATE_BASES){
    const own=nation({ptb:b}),listed=nation({pretitle:b});
    assert.equal(reads(own),reads(listed),b);assert.equal(G.fdFam(own),G.fdFam(listed),b);
    assert.deepEqual([...G.ldrOf(own)],[...G.ldrOf(listed)],b);
  }
});

test('nothing changes for a nation that has not chosen, and a listed type is its own base',()=>{
  assert.equal(reads(nation()),'By decree of High Queen Lynxian I, with the Senate and People of Servalia');
  assert.equal(G.stateBase(nation()),'High Pride');
  for(const p of G.PRETITLES)assert.equal(G.stateBase(nation({pretitle:p,ptb:'Queendom'})),p,'a base left over from before is not read');
  assert.equal(G.stateBase(nation({ptb:'Nonsense'})),'High Pride');assert.equal(G.stateBase(null),'');
});

test('the words of the name keep the leadership groups they gave, whatever base is chosen',()=>{
  assert.deepEqual([...G.ldrOf(nation({pretitle:'Holy Pride',ptb:'Queendom'}))],['crown','faith']);
  assert.deepEqual([...G.ldrOf(nation({pretitle:'Royal Pride',ptb:'Republic'}))],['crown']);
  const n=nation({ptb:'Republic'});assert.deepEqual([...G.ldrOf(n)],['rep']);
  n.ptb='Queendom';assert.deepEqual([...G.ldrOf(n)],['crown'],'the memo follows a base changed on the same record');
});

test('ending or restoring the monarchy moves the base and leaves the name',()=>{
  const n=nation({ptb:'Queendom'});G.setMonarchy(n,false);
  assert.equal(n.ptb,'Republic');assert.equal(n.pretitle,'High Pride');
  G.setMonarchy(n,true);assert.equal(n.ptb,'Kingdom');
  const q=nation({ptb:'Queendom'});G.setMonarchy(q,true);assert.equal(q.ptb,'Queendom','already a crown');
  const u=nation();G.setMonarchy(u,false);assert.ok(!('ptb' in u),'a nation without a base gets none');
});

test('the server gives a crowned base the Royal Palace, as the game does',()=>{
  const cities=[{b:[{k:'palace',d:1}]}];
  assert.equal(cabinetAffinity(nation({cities})),0);assert.equal(cabinetAffinity(nation({cities,ptb:'Queendom'})),8);
  for(const b of G.STATE_BASES)assert.equal(cabinetAffinity(nation({cities,ptb:b}))===8,G.MONARCH_PRE.includes(b),b);
});

test('the base is kept at load for a named state only, and Settings writes it',()=>{
  assert.match(src,/ptb:!PRETITLES\.includes\(d\.pretitle\)&&STATE_BASES\.includes\(d\.ptb\)\?d\.ptb:undefined/);
  assert.match(src,/STATE_BASES\.includes\(st\.ptb\)\)n\.ptb=st\.ptb;else delete n\.ptb;/);
  assert.match(src,/S\.settings\.ptb=S\.settings\.pretitle;S\.settings\.pretitle='';/,'“Your own…” starts from the type it replaces');
});
