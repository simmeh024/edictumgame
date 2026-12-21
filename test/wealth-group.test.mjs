// Wealth, the gold building group (21 December 2026): the Treasury moves out of Society into a group of its own, which
// follows Society in the Build tab's filter and lists. Holds the group's place, the Treasury's move (with the 3 mood it
// had as a Society building, for every retooled line too), the load order and the colours.
// Run with: node --test test/wealth-group.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource, partFiles } from '../game/source.mjs';

const source=gameSource();
const PART='js/2026-12-21-wealth.js';
const part=readFileSync('game/parts/'+PART,'utf8');
const css=readFileSync('game/parts/css/2026-12-21-wealth.css','utf8');

test('Wealth follows Society in the building groups', ()=>{
  const ctx={BLD_CATS:[['prod','Production'],['soc','Society'],['def','Defence'],['lead','Leadership'],['won','Wonders']],CX_MOOD_B:{hospital:6}};
  vm.createContext(ctx);vm.runInContext(part,ctx);
  const cats=JSON.parse(JSON.stringify(ctx.BLD_CATS));
  assert.deepEqual(cats.map(c=>c[0]),['prod','soc','wealth','def','lead','won']);
  assert.deepEqual(cats[2],['wealth','Wealth']);
  assert.equal(ctx.CX_MOOD_B.treasury,3,'the Treasury keeps its 3 mood');
  assert.equal(ctx.CX_MOOD_B.hospital,6,'the other buildings keep theirs');
});

test('the Treasury is a Wealth building, and keeps the mood a Society building has', ()=>{
  assert.match(source,/treasury:\{n:'Treasury',c:'wealth',/);
  assert.doesNotMatch(source,/c:'soc'[^\n]{0,40}icon:'treasury'/,'no Society Treasury left');
  assert.match(source,/B\.mood\?\?CX_MOOD_B\[k\]\?\?\(B\.w\?5:B\.c==='soc'\?3:0\)/,'a Society building\'s mood is 3 unless it has its own, so 3 is what the Treasury had');
  assert.doesNotMatch(source,/treasury:\{n:'Treasury'[^\n]*\bmood:/,'the Treasury has no mood of its own to clash with');
  assert.doesNotMatch(source,/CX_MOOD_B=\{[^}]*treasury:/,'nor an entry in the mood list');
});

test('the part loads with the game, after the parts it changes', ()=>{
  assert.equal(part.split('\n')[0].startsWith('/*@eager:'),true,'the Build tab needs the group as it renders');
  const files=partFiles(),at=f=>files.findIndex(p=>p.startsWith('js/'+f));
  for(const f of ['0070','0270','0710','1110'])assert(at(f)>=0&&at(f)<files.indexOf(PART),`after ${f}`);
});

test('gold for the group, readable on both themes', ()=>{
  assert.match(css,/^\.bc-wealth\{--bc:#805c0f\}$/m,'light');
  assert.match(css,/:root:not\(\[data-theme="light"\]\) \.bc-wealth\{--bc:#e1bd62\}/,'dark by the system');
  assert.match(css,/:root\[data-theme="dark"\] \.bc-wealth\{--bc:#e1bd62\}/,'dark by choice');
  const L=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];};
  const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
  assert(cr('#805c0f','#e8eeeb')>=4.5,'light gold on the light --paper');
  assert(cr('#e1bd62','#0c1615')>=4.5,'dark gold on the dark --paper');
});
