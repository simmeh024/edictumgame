// The gift boxes (2026-12-17): every milestone gift (50 to 1,000 nations, 8.3 billion citizens, the New Year) draws its
// boxes from the same four parts (.m50-body, .m50-lid, .m50-rib, .m50-bow) and colours only their fronts. Since this date
// the box is seen from above and to one side: the top and the side are pseudo-elements that inherit the part's colour,
// and an opened box shows its inside and a glow. These checks keep the drawing whole and every gift's colours working;
// the browser test (test/gift-boxes.mjs) measures every gift's box in the built game.
// Run with: node --test test/gift-boxes.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const rule=sel=>{const i=game.indexOf('\n'+sel+'{');assert.ok(i>=0,sel);return game.slice(i+1,game.indexOf('}',i)+1);};

test('the box: a stacking context of its own, with a shadow below and a glow that shows once opened',()=>{
  assert.match(rule('.m50-box'),/isolation:isolate/);
  assert.match(rule('.m50-box::before'),/z-index:-2/);
  assert.match(rule('.m50-box::after'),/opacity:0;.*z-index:-1;pointer-events:none/);
});

test('the top and the side of each part take its own colour, lighter or darker, at one depth',()=>{
  const side=rule('.m50-body::before,.m50-lid::after'),top=rule('.m50-lid::before,.m50-rib::before'),inside=rule('.m50-body::after');
  for(const r of [side,top,inside])assert.match(r,/background:inherit/);
  assert.match(side,/filter:brightness\(\.6\);transform:skewY\(-33\.69deg\)/,'the side is darker');
  assert.match(top,/filter:brightness\(1\.22\);transform:skewX\(-56\.31deg\)/,'the top is lighter');
  assert.match(inside,/transform:skewX\(-56\.31deg\)/,'the inside lies where the lid was');
  /* 18px across and 12px up: the skews must stay the angles of that depth */
  assert.match(side,/width:18px/);assert.match(top,/height:12px/);
  assert.ok(Math.abs(Math.atan(12/18)*180/Math.PI-33.69)<.01&&Math.abs(Math.atan(18/12)*180/Math.PI-56.31)<.01);
});

/* whole pixels only: Chrome rounds a border down, and a 6.5px border on a 13px knot left a line through it */
test('the bow: a knot and two loops in the gift’s bow colour on every side (no black edge from a missing side)',()=>{
  const bow=rule('.m50-bow');
  assert.match(bow,/border:solid #e2b13c;border-width:7px 8px/);
  assert.doesNotMatch(bow,/border-bottom/);
  assert.match(rule('.m50-bow::before,.m50-bow::after'),/border:5px solid;border-color:inherit/);
  /* a gift may colour the bow, never give it a side of its own */
  assert.equal((game.match(/\.m50-bow\{[^}]*border-(top|right|bottom|left)[:-]/g)||[]).length,0);
});

test('opened, in each of the three gift frames: the glow shows, the ribbon stops at the box and its top part goes',()=>{
  for(const o of ['.m50-bg.open','.m100-gift.open','.ny27-gift.open']){
    has(`${o} .m50-lid,${o} .m50-bow{transform:translateY(-70px) rotate(-28deg);opacity:0}`);
    has(`${o} .m50-box::after{opacity:1}${o} .m50-rib{top:46px}${o} .m50-rib::before,${o} .m50-rib::after{opacity:0}`);
  }
});

test('reduced motion: nothing of the box moves or fades',()=>{
  has('@media (prefers-reduced-motion:reduce){.m50-box,.m50-cf{animation:none}.m50-lid,.m50-bow,.m50-rib,.m50-rib::before,.m50-rib::after,.m50-box::after{transition:none}}');
});

test('the gifts still colour only the fronts: background on the parts, border-color on the bow',()=>{
  const own=game.match(/\.[a-z0-9]+-b[0-9]* \.m50-(body|lid|rib|bow)\{[^}]*\}/g)||[];
  assert.ok(own.length>=60,'every gift’s colours are there: '+own.length);
  for(const r of own){
    const props=r.slice(r.indexOf('{')+1,-1).split(';').map(d=>d.split(':')[0]);
    assert.ok(props.every(p=>['background','border-color','box-shadow'].includes(p)),r);
  }
});
