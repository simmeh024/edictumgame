// The faint pictures of the buildings (21 December 2026): behind the Build tab's cards and a city's tiles, one picture
// per building and per theme in src/bld, a retooled building's line where there is one, and a Warehouse's tier. Holds the list in the game
// (BLD_ART) to the files, each file's name to a building or a tier line of the game, the choice of picture, the lazy
// markup, the styles' strengths (27% dark, 37% light) and the build's copying.
// Run with: node --test test/building-art.test.mjs
import {readFileSync,readdirSync,statSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const part=readFileSync('game/parts/js/2026-12-21-building-art.js','utf8');
const css=readFileSync('game/parts/css/2026-12-21-building-art.css','utf8');
const DIR='src/bld';
const files=readdirSync(DIR).filter(f=>!f.startsWith('.'));

function load(conn){
  const ctx={navigator:{connection:conn}};vm.createContext(ctx);
  vm.runInContext(part+'\nthis.BLD_ART=BLD_ART;this.bldArtKey=bldArtKey;this.bldArt=bldArt;this.bldArtLv=bldArtLv;',ctx);
  return ctx;
}
const keys=()=>[...new Set(files.map(f=>f.replace(/-(dark|light)\.webp$/,'')))].sort();

test('every picture is a light WebP for both themes, small enough to load on a phone', ()=>{
  assert(files.length>0,'src/bld holds the pictures');
  for(const f of files){
    assert.match(f,/^[a-z0-9]+(-t[23]-[a-z0-9]+|-tier[2-9])?-(dark|light)\.webp$/,`${f}: <building>[-t<tier>-<line>|-tier<N>]-<dark|light>.webp`);
    const b=readFileSync(`${DIR}/${f}`);
    assert.equal(b.toString('latin1',0,4),'RIFF',`${f} is a RIFF file`);assert.equal(b.toString('latin1',8,12),'WEBP',`${f} is a WebP`);
    assert(statSync(`${DIR}/${f}`).size<=32*1024,`${f} is at most 32 KB (640 px at quality 60 is about 12 KB)`);
  }
  for(const k of keys())for(const t of ['dark','light'])assert(files.includes(`${k}-${t}.webp`),`${k} has a ${t} picture`);
});

test('the game lists exactly the pictures there are', ()=>{
  assert.deepEqual([...load().BLD_ART].sort(),keys());
});

test('every picture is of a building, a tier line or a Warehouse tier the game has', ()=>{
  const wh=/const WH_BONUS=\[([\d,]+)\]/.exec(source);assert(wh,'the game has the Warehouse\'s tiers (WH_BONUS)');
  const res=/DL_RES_LV=\[([\d,]+)\]/.exec(source);assert(res,'the game has the Residence\'s levels (DL_RES_LV)');
  for(const k of keys()){
    const m=/^([a-z0-9]+)(?:-t([23])-([a-z0-9]+)|-tier([2-9]))?$/.exec(k);assert(m,k);
    const [,b,t,ln,tier]=m;
    assert(new RegExp(`[\\s{,.]${b}(:|=)\\{n:'`).test(source),`${k}: the game has a building ${b}`);
    if(tier){
      const most={warehouse:wh[1].split(',').length,residence:res[1].split(',').length}[b];
      assert(most,`${k}: only the Warehouse and the Delegate's Residence have tiers of their own`);assert(+tier<=most,`${k}: ${b} has a tier ${tier}`);continue;}
    if(!t)continue;
    // the building's tier table, then the tier in it: a tier may start on a line of its own and share the table with
    // the other (the Map Room's: maproom:{\n  2:{n:'...},\n  3:{n:'...)
    const at=[...source.matchAll(new RegExp(`(?:${b}:|BTIER\\.${b},|BTIER\\.${b}=)\\{\\s*[23]:\\{n:'`,'g'))].map(m=>{
      const r=new RegExp(`[\\s{,]${t}:\\{n:'`).exec(source.slice(m.index,m.index+8000));return r?m.index+r.index:-1;}).filter(i=>i>=0);
    assert(at.length,`${k}: the game has a tier ${t} for ${b}`);
    // the line in that tier only, up to where the next tier starts
    const tierText=i=>{const s=source.slice(i,i+8000),nx=/[\s{,][23]:\{n:'/.exec(s.slice(5));return nx?s.slice(0,5+nx.index):s;};
    assert(at.some(i=>tierText(i).includes(`${ln}:{n:'`)),`${k}: ${b}'s tier ${t} has a line ${ln}`);
  }
});

test('a building shows its own picture, a retooled one its line\'s where there is one', ()=>{
  const {bldArtKey}=load();
  assert.equal(bldArtKey('farm'),'farm');
  assert.equal(bldArtKey('farm',{t:1,ln:''}),'farm');
  assert.equal(bldArtKey('farm',{t:2,ln:'orchard'}),'farm-t2-orchard');
  assert.equal(bldArtKey('farm',{t:2,ln:'nosuchline'}),'farm','a line without a picture shows the building');
  assert.equal(bldArtKey('harbour',{t:3,ln:'admiralty'}),'harbour-t3-admiralty');
  assert.equal(bldArtKey('harbour',{t:3,ln:'nosuchline'},'fleet'),'harbour-t2-fleet','a tier III line without one shows its tier II line');
  assert.equal(bldArtKey('nosuchbuilding'),'','a building without a picture has none');
  assert.equal(bldArtKey('warehouse',{t:1,ln:''},'',1),'warehouse','a Warehouse at Tier I');
  assert.equal(bldArtKey('warehouse',{t:1,ln:''},'',3),'warehouse-tier3','a Warehouse at Tier III');
  assert.equal(bldArtKey('warehouse',undefined,undefined,5),'warehouse-tier5');
  assert.equal(bldArtKey('farm',undefined,undefined,3),'farm','tiers of its own only where there are pictures of them');
  assert.equal(bldArtKey('residence',undefined,undefined,1),'residence','a Residence at level I');
  assert.equal(bldArtKey('residence',undefined,undefined,2),'residence-tier2','at level II');
  assert.equal(bldArtKey('residence',undefined,undefined,3),'residence-tier3','at level III');
  assert.equal(bldArtKey('residence',undefined,undefined,0),'residence','built as the sitting Delegate, before a term is counted');
});

test('a Warehouse\'s tier comes from its level, 0 to 4', ()=>{
  const c=load();assert.equal(c.bldArtLv('warehouse',{wl:2},0),0,'no whLevel yet: no tier');
  c.whLevel=(b)=>b.wl;
  assert.equal(c.bldArtLv('warehouse',{wl:0},0),1);assert.equal(c.bldArtLv('warehouse',{wl:4},0),5);
  assert.equal(c.bldArtLv('farm',{wl:2},0),0,'other buildings have none');assert.equal(c.bldArtLv('warehouse',null,0),0);
});

test('a Delegate\'s Residence\'s level comes from its nation\'s terms in the chair', ()=>{
  const c=load();assert.equal(c.bldArtLv('residence',{},0),0,'no nation yet: none');
  c.S={nation:{terms:3}};assert.equal(c.bldArtLv('residence',{},0),0,'no dlResLevel yet: none');
  c.dlResLevel=n=>n.terms>=6?3:n.terms>=3?2:n.terms>=1?1:0;
  assert.equal(c.bldArtLv('residence',{},0),2);c.S.nation.terms=6;assert.equal(c.bldArtLv('residence',null,0),3);
  c.S.nation.terms=0;assert.equal(c.bldArtLv('residence',{},0),0);
  assert.match(source,/function dlResLevel\(n\)\{const k=dlTerms\(n\)\.length;return k>=DL_RES_LV\[2\]\?3:k>=DL_RES_LV\[1\]\?2:k>=DL_RES_LV\[0\]\?1:0;\}/,'the game\'s levels are 1 to 3, 0 before a term');
});

test('the picture loads lazily, for one theme, and never with Save-Data', ()=>{
  const h=load().bldArt('sawmill',{t:2,ln:'paper'});
  assert.match(h,/^<span class="bart" aria-hidden="true">/);
  for(const t of ['dark','light'])assert.match(h,new RegExp(`<img class="bart-${t[0]}" src="/bld/sawmill-t2-paper-${t}\\.webp" alt="" loading="lazy" decoding="async"`));
  assert.equal(load({saveData:true}).bldArt('sawmill'),'');
  assert.equal(load().bldArt('nosuchbuilding'),'');
});

test('the styles: 27% dark, 37% light, one theme shown, none at high contrast', ()=>{
  assert.match(css,/\.bart img\{[^}]*opacity:\.37/,'light: 37%');
  assert.match(css,/:root\[data-theme="dark"\] \.bart-d\{display:block;opacity:\.27\}/,'dark: 27%');
  assert.match(css,/:root:not\(\[data-theme="light"\]\) \.bart-d\{display:block;opacity:\.27\}/,'dark by the system too');
  assert.match(css,/\.bart-d\{display:none\}/);
  assert.match(css,/:root\[data-cmax\] \.bart,:root\[data-contrast="high"\] \.bart\{display:none\}/);
  assert.match(css,/\.bart\{[^}]*z-index:-1[^}]*pointer-events:none/,'behind the words, never in the way of a tap');
});

test('the Build tab\'s cards and a city\'s tiles carry the picture, and the build copies the files', ()=>{
  assert.match(source,/art=typeof bldArt==='function'\?bldArt\(k\):'';\n    return `<li class="opt\$\{[^`]*\$\{art\?' has-art':''\}/);
  assert.match(source,/Build now'\}<\/button>\$\{art\}<\/li>`/);
  assert.match(source,/const art=typeof bldArt==='function'\?bldArt\(k,tq,rec&&rec\.l2,bldArtLv\(k,rec,now\)\):'';/);
  assert.match(source,/\$\{act\}\$\{art\}<\/li>`;/);
  assert.match(source,/\$\{art0\}<\/li>`/);
  assert.equal(part.split('\n')[0].startsWith('/*@eager:'),true,'drawn as the cards render, so it stays with the game');
  assert.match(readFileSync('build.py','utf8'),/os\.path\.join\(SRC, 'bld'\)[\s\S]{0,200}write\(os\.path\.join\(out, 'bld', f\)/);
});
