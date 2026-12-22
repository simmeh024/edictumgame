// The pictures of the technologies (22 December 2026): behind the words of the research tree's cards, one picture per
// technology and per theme in src/rsart. Holds the list in the game (RS_ART) to the files and to the technologies of
// the tree, the size of each file, the lazy markup, the styles and the build's copying.
// Run with: node --test test/research-art.test.mjs
import {readFileSync,readdirSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const part=readFileSync('game/parts/js/2026-12-22-research-art.js','utf8');
const css=readFileSync('game/parts/css/2026-12-22-research-art.css','utf8');
const survey=readFileSync('game/parts/js/1010-player-survey.js','utf8');
const lab=readFileSync('game/parts/js/1020-laboratory.js','utf8');
const DIR='src/rsart',files=readdirSync(DIR).filter(f=>!f.startsWith('.'));
const keys=[...new Set(files.map(f=>f.replace(/-(dark|light)\.webp$/,'')))].sort();

function load(saveData=false,add=[]){
  const ctx={bldArtOff:()=>saveData};vm.createContext(ctx);
  vm.runInContext(part+'\nthis.RS_ART=RS_ART;this.rsArt=rsArt;',ctx);
  for(const id of add)ctx.RS_ART.add(id);
  return ctx;
}
function techs(){
  const a=survey.indexOf('const RS_DATA='),b=survey.indexOf('/* the rules the server holds',a);assert(a>=0&&b>a,'the tree\'s data (RS_DATA)');
  const ctx={};vm.createContext(ctx);vm.runInContext(survey.slice(a,b)+'\nthis.D=RS_DATA;',ctx);
  return new Set(Object.values(ctx.D).flat(2).map(e=>e[0]));
}

test('every picture is a light WebP for both themes', ()=>{
  for(const f of files){
    assert.match(f,/^[tgwxcs]-[a-z0-9-]+-(dark|light)\.webp$/,`${f}: <technology's id>-<dark|light>.webp`);
    const b=readFileSync(`${DIR}/${f}`);
    assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWEBP',`${f} is a WebP`);
    assert(b.length<=24*1024,`${f} is at most 24 KB (640 px at quality 60 is about 6 KB)`);
  }
  for(const k of keys)for(const t of ['dark','light'])assert(files.includes(`${k}-${t}.webp`),`${k} has a ${t} picture`);
});

test('the game lists exactly the pictures there are, each of a technology of the tree', ()=>{
  assert.deepEqual([...load().RS_ART].sort(),keys);
  const T=techs();assert.equal(T.size,720,'the tree has 720 technologies');
  for(const k of keys)assert(T.has(k),`${k} is a technology`);
});

test('the picture loads lazily, for one theme, and never with Save-Data', ()=>{
  const id='t-market-economics',h=load(false,[id]).rsArt(id);
  assert.match(h,/^<span class="rs-art" aria-hidden="true">/);
  for(const t of ['dark','light'])assert(h.includes(`<img class="rsa-${t[0]}" src="/rsart/${id}-${t}.webp" alt="" loading="lazy" decoding="async">`));
  assert.equal(load(true,[id]).rsArt(id),'','none with Save-Data');
  assert.equal(load().rsArt('t-no-such-technology'),'','none without a picture');
});

test('the styles: one theme shown, behind the words, none at high contrast', ()=>{
  assert.match(css,/\.rs-art\{[^}]*z-index:-1[^}]*pointer-events:none/,'behind the words, never in the way of a tap');
  /* the blend is the layer's: its fade would keep a picture's own blend from reaching the card */
  assert.match(css,/\.rs-art\{[^}]*mix-blend-mode:multiply\}/);assert.doesNotMatch(css,/\.rs-art img\{[^}]*mix-blend-mode/);
  assert.match(css,/\n\.rsa-d\{display:none;filter:brightness\([\d.]+\)\}/);
  for(const r of [':root[data-theme="dark"]',':root:not([data-theme="light"])']){
    assert(css.includes(`${r} .rs-art .rsa-d{display:block}`),`${r}: the dark picture`);
    assert(css.includes(`${r} .rs-art{--rsa-o:1;mix-blend-mode:screen}`),`${r}: blended into the card, which keeps its own colour`);assert(css.includes(`${r} .rs-art .rsa-l{display:none}`),`${r}: not the light one`);}
  /* strong pictures (the owner, 22 December): what keeps the words and the state mark readable on them */
  assert.match(css,/\.has-rsart \.rs-cb\{text-shadow:[^}]*var\(--rsa-bg\)/);assert.match(css,/\.has-rsart \.rs-st\{[^}]*background:var\(--rsa-bg\)/);
  assert(css.includes(':root[data-cmax] .rs-art,:root[data-contrast="high"] .rs-art{display:none}'));
});

test('the tree\'s cards and the preview\'s carry the picture, and the build copies the files', ()=>{
  assert(survey.includes("art=typeof rsArt==='function'?rsArt(r.id):''"));
  assert(survey.includes("${art?' has-rsart':''}\" data-act=\"rs-sel\""));assert(survey.includes('${rsTileState(st)}${art}</button></li>`'));
  assert(lab.includes('class="rs-card rs-locked${art?\' has-rsart\':\'\'}"'));assert(lab.includes(' RC</span></span>${art}</span></li>`'));
  assert.match(readFileSync('build.py','utf8'),/os\.path\.join\(SRC, 'rsart'\)[\s\S]{0,200}write\(os\.path\.join\(out, 'rsart', f\)/);
});
