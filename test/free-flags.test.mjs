// The five flag patterns of 2026-12-19, free for every nation from the start: Meander bands (a Greek key along the top
// and the bottom), Ermine (the heraldic fur), Hoist bar (an upright bar at the pole beside two bands), Portico (two
// columns under a lintel) and Constellation (stars joined by fine lines on the fly). These checks keep them free and
// grouped in the Flag Studio, draw each one, and keep its art on the flag and off the emblem; the browser test
// (test/flag-studio.mjs) picks them in the Flag Studio and separates the Hoist bar into layers.
// Run with: node --test test/free-flags.test.mjs
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const cut=(from,to)=>{const i=game.indexOf(from);assert.ok(i>=0,from);const j=game.indexOf(to,i);assert.ok(j>i,to);return game.slice(i,j+to.length);};
const FIVE={meander:['Meander bands',3],ermine:['Ermine',2],hoistbar:['Hoist bar',3],portico:['Portico',3],constellation:['Constellation',3]};
const C=['#152450','#F2C230','#C8102E'],D='#FFFFFF';

/* the geometry and the five pattern functions, run as the game runs them */
function pats(){
  const ctx=vm.createContext({});
  vm.runInContext(cut('const FG_G6=(()=>{','})();')+'\nthis.G=FG_G6;this.P={'+Object.keys(FIVE).map(k=>cut(`  '${k}':(a,b,c,d,R)=>`,'\n').trim().replace(/,$/,'')).join(',')+'};',ctx);
  return ctx;
}
const R=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const draw=k=>pats().P[k](C[0],C[1],C[2],D,R);
/* every absolute point a path names (M, L and Q, the shapes these patterns use; the ermine's dots are relative arcs) */
const points=d=>[...d.matchAll(/[MLQ]\s*(-?[\d.]+)[ ,](-?[\d.]+)(?:\s+(-?[\d.]+)[ ,](-?[\d.]+))?/g)].flatMap(m=>m[3]!=null?[[+m[1],+m[2]],[+m[3],+m[4]]]:[[+m[1],+m[2]]]);

test('the five are free: named, counted, under the emblem, and with no unlock of their own',()=>{
  for(const [k,[nm,n]] of Object.entries(FIVE)){
    has(`'${k}':['${nm}',${n}]`,`${k} is in PATTERNS as ${nm}, ${n} colours`);
    assert.match(game,new RegExp(`const FG_UNDER=\\{[^}]*[,{]${k}:0[,}]`),`${k}: the emblem sits on the first colour`);
    assert.ok(!game.includes(`'fp-${k}'`),`${k} has no unlock id: everyone holds it`);
    assert.ok(!new RegExp(`FG_PU\\.${k}\\b|FG_PU\\[['"]${k}['"]\\]|[{,]${k}:'fp-`).test(game),`${k} is not in FG_PU`);
  }
});

test('the Flag Studio lists them in its groups: the bands with Stripes and bands, the rest with Borders and more',()=>{
  const g=cut('const FS_PGRP=[',']]];');
  assert.match(g,/\['Stripes and bands',\[[^\]]*'meander','hoistbar'\]\]/);
  assert.match(g,/\['Borders and more',\[[^\]]*'ermine','portico','constellation'\]\]/);
});

test('each draws over a full field in its own colours, with the emblem on the flag and every number a number',()=>{
  for(const k of Object.keys(FIVE)){
    const [body,x,y,s]=draw(k);
    assert.ok(body.startsWith(R(0,0,300,200,k==='hoistbar'?C[1]:C[0])),`${k} starts with a full field`);
    assert.ok(!/NaN|undefined|Infinity/.test(body),`${k}: no broken numbers`);
    for(let i=0;i<FIVE[k][1];i++)assert.ok(body.includes(C[i]),`${k} uses colour ${i+1}`);
    assert.ok(!body.includes(D),`${k} leaves the fourth colour alone`);
    assert.ok(x-50*s>=0&&x+50*s<=300&&y-50*s>=0&&y+50*s<=200&&s>=.4&&s<=1,`${k}: the emblem (${x},${y} ×${s}) fits the flag`);
  }
});

test('Meander bands: one running key across each band, from edge to edge, inside its band',()=>{
  const {G}=pats(),[body]=draw('meander');
  assert.equal(G.key,'M-10,38'+'v-32h24v24h-8v-16h-8v24h24'.repeat(11)+'M-10,194'+'v-32h24v24h-8v-16h-8v24h24'.repeat(11));
  assert.ok(-10+11*32>=300,'the key runs off the fly');
  assert.ok(body.includes(R(0,0,300,44,C[2]))&&body.includes(R(0,156,300,44,C[2])),'the two bands, top and bottom, in the third colour');
  assert.ok(body.includes(`fill="none" stroke="${C[1]}" stroke-width="4"`),'the key is a line in the second colour');
});

test('Ermine: staggered rows of spots, the middle clear for the emblem',()=>{
  const {G}=pats(),pts=points(G.erm);
  assert.equal((G.erm.match(/a2\.6,2\.6 0 1,0 5\.2,0/g)||[]).length/3,(G.erm.match(/Q/g)||[]).length/2,'three dots over every tail');
  const spots=(G.erm.match(/Q/g)||[]).length/2;
  assert.ok(spots>=35&&spots<=45,`about forty spots (${spots})`);
  assert.ok(pts.every(([x,y])=>x<118||x>182||y<68||y>132),'no spot in the emblem’s square (30 round 150,100, and a little more)');
  assert.ok(pts.some(([x,y])=>x<=0)&&pts.some(([x,y])=>x>=294),'the spots run edge to edge');
});

test('Hoist bar: rectangles only, so Separate into layers reads it as two stripes over the field',()=>{
  const [body,x,y,s]=draw('hoistbar');
  assert.equal(body,R(0,0,300,200,C[1])+R(0,100,300,100,C[2])+R(0,0,100,200,C[0]));
  assert.deepEqual([x,y,s],[50,100,.55],'the emblem stands in the bar');
  const ctx=vm.createContext({safeColor:(c,d)=>/^#[0-9A-F]{6}$/i.test(c||'')?c:d,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),DEF_FLAG:{c:C},
    flagSVG:f=>`<svg viewBox="0 0 300 200">${draw(f.p)[0]}</svg>`});
  vm.runInContext(cut('const fgLay=','\n')+cut('function fgFieldParts(f){','\n  return field===null?null:{field,parts:out};\n}')+'\nthis.parts=fgFieldParts;',ctx);
  const fp=ctx.parts({p:'hoistbar',c:C});
  assert.equal(fp.field,C[1]);
  assert.deepEqual(JSON.parse(JSON.stringify(fp.parts)).map(l=>[l.k,l.x,l.y,l.w,l.h,l.c]),[['stripe',50,75,100,50,C[2]],['stripe',16.7,50,33.3,100,C[0]]]);
  for(const k of ['meander','ermine','portico','constellation'])assert.equal(ctx.parts({p:k,c:C}),null,`${k} stays whole rather than half separated`);
});

test('Portico: two columns, a mirror of each other, clear of the emblem between them',()=>{
  const {G}=pats(),[body]=draw('portico'),pts=points(G.col),spans=[...G.col.matchAll(/M(-?[\d.]+),(-?[\d.]+)h(\d+)/g)].map(m=>[+m[1],+m[1]+ +m[3]]);
  assert.ok(body.includes(R(0,0,300,24,C[2]))&&body.includes(R(0,176,300,24,C[2])),'the lintel and the step in the third colour');
  assert.ok(body.includes(`<path d="${G.flute}" stroke="${C[0]}" stroke-width="2"/>`),'the fluting cut in the field’s colour');
  assert.equal(spans.length,10,'capital, echinus, shaft, base and plinth, twice');
  for(const [a,b] of spans)assert.ok(spans.some(([c,d])=>c===300-b&&d===300-a),`the part ${a}-${b} has its mirror at ${300-b}-${300-a}`);
  assert.deepEqual([Math.min(...spans.map(s=>s[0])),Math.max(...spans.map(s=>s[1]))],[36,264]);
  assert.ok(spans.every(([a,b])=>b<=80||a>=220),'nothing in the middle, where the emblem stands');
  assert.ok(pts.every(([x,y])=>y>=24&&y<=176),'the columns stand between the lintel and the step');
});

test('Constellation: seven stars joined by six lines on the fly, six faint ones round them, the hoist left to the emblem',()=>{
  const {G}=pats(),[body,x,y]=draw('constellation'),pts=points(G.stars);
  assert.equal((G.stars.match(/Z/g)||[]).length,13,'thirteen stars');
  assert.equal(pts.length,130,'ten points to a star');
  assert.ok(pts.every(([px,py])=>px>=0&&px<=300&&py>=0&&py<=200),'every star on the flag');
  assert.ok(pts.every(([px,py])=>Math.hypot(px-x,py-y)>40),'no star on the emblem at the hoist');
  assert.ok(body.includes(`fill="none" stroke="${C[2]}" stroke-width="2"/><path d="${G.stars}" fill="${C[1]}"/>`),'lines in the third colour, under the stars in the second');
});
