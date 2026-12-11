import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
const part=src.slice(src.indexOf('function rsLetterDue(n){'),src.indexOf('/* answered or vetoed: kept, with its grant once */'));
const G=vm.createContext({rsOn:()=>true,seenIds:n=>new Set([...(n.seen||[]),...(n.answered||[]).map(x=>x.id)]),RS_LETTERS:[{id:'rsl-doors',w:()=>true},{id:'rsl-first',w:()=>true},{id:'rsl-talent',w:()=>true},{id:'rsl-trials',w:()=>true}],islMine:()=>true,deskN:a=>a.length,EDICT_KEEP:10,clone:structuredClone,console,syncInbox:n=>n});
vm.runInContext(part,G);
const base=()=>({inbox:[],answered:[],seen:[],nrx:{lt:{'rsl-doors':1,'rsl-first':0}}});
test('completed letters cannot be delivered again even when the private answer record is missing',()=>{
 const n=base();n.seen=['rsl-talent'];assert.equal(G.rsLetterDue(n).id,'rsl-trials');
 const answered=base();answered.answered=[{id:'rsl-talent',o:2}];assert.equal(G.rsLetterDue(answered).id,'rsl-trials');
 const veto=base();veto.nrx.lt['rsl-talent']=-1;assert.equal(G.rsLetterDue(veto).id,'rsl-trials');
});
test('a repeat already on the desk is removed; an unanswered letter is kept',()=>{
 const n=base();n.seen=['rsl-talent'];n.inbox=[{id:'rsl-talent',at:1},{id:'ordinary',at:2}];const m=G.syncInbox(n,3);
 assert.deepEqual(Array.from(m.inbox,x=>x.id),['ordinary','rsl-trials']);assert.equal(n.inbox[0].id,'rsl-talent');
 const waiting=base();waiting.inbox=[{id:'rsl-talent',at:1}];assert.equal(G.syncInbox(waiting,3),waiting);
});
