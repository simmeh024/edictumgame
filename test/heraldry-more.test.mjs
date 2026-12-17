// More heraldry (2026-12-17): five shields (the Pavise, the Dipylon, the Capsule, the Baroque and the Sweetheart), five
// tinctures (Copper, Sanguine, Indigo, Olive and the shimmering Nacre), three divisions (Bendy, Lozengy and Vairy) and two
// lines (Nebuly and Dovetailed). These checks keep each piece registered and locked where it should be, run the new
// shapes and lines to see they stay inside the shield and the edge they follow, and keep the earned ones on achievements
// that had no reward. The browser check (test/heraldry-more.mjs) draws them all with the game's own renderer.
// Run with: node --test test/heraldry-more.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const cut=(from,to)=>{const i=game.indexOf(from);assert.ok(i>=0,from);const j=game.indexOf(to,i);assert.ok(j>i,to);return game.slice(i,j+to.length);};
const sec=cut('/* ───────── more heraldry: five shields','window.EDICTUM_PROBE.MHP=');
const pairs=d=>[...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m=>[+m[1],+m[2]]);

test('five shields, named, each drawn inside the 100 × 120 box, with a place for the charge',()=>{
  has("Object.assign(CZ_SHIELDS,{pavise:'Pavise',dipylon:'Dipylon',capsule:'Capsule',baroque:'Baroque',heart:'Sweetheart'});");
  const ctx=vm.createContext({});vm.runInContext(cut('const MH_SH={','\n};')+cut('const MH_POS=','\n')+'this.S=MH_SH;this.P=MH_POS;',ctx);
  assert.deepEqual(Object.keys(ctx.S).sort(),['baroque','capsule','dipylon','heart','pavise']);
  for(const [s,d] of Object.entries(ctx.S)){
    assert.match(d,/^M[\d.]+,[\d.]+/,s);assert.ok(d.endsWith('Z'),s+' is closed');
    for(const [x,y] of pairs(d))assert.ok(x>=0&&x<=100&&y>=0&&y<=120,`${s}: ${x},${y} inside the box`);
    const [x,y,k]=ctx.P[s];assert.ok(x===50&&y>40&&y<70&&k>0.4&&k<0.6,s+' charge in the middle');}
  has("czShieldPath=(f=>function(s){return MH_SH[s]||f.apply(this,arguments);})(czShieldPath);");
  assert.ok(!/['"]dipylon['"]\s*:\s*['"]sh-/.test(game)&&!/CZ_SH_(SHOP|GIFT|CITY)\.dipylon/.test(game),'the Dipylon is free');
});

test('the shields’ locks: two earned, the Baroque from the 1,000-nation gift, the Sweetheart from the Valentine’s Pack',()=>{
  has("CZ_SH_SHOP.pavise='sh-pavise';CZ_SH_SHOP.capsule='sh-capsule';");
  has("CZ_SH_SHOP.heart='sh-heart';CZ_SH_GIFT.baroque=1000;");
  has("'sh-pavise':{k:'shield',n:'Pavise shield',src:'ach'},'sh-capsule':{k:'shield',n:'Capsule shield',src:'ach'}");
  has("s==='snowcap'||s==='heart'||(",'the Sweetheart says where it is sold, as the Snowcap does');
});

test('five tinctures, the earned ones at the end of the row, each falling back to a free neighbour',()=>{
  has("Object.assign(CZ_TINCT,{copper:['Copper','#B87333'],sanguine:['Sanguine','#8C1C13'],indigo:['Indigo','#3B2F8F'],olive:['Olive','#6B7A2A'],nacre:['Nacre','#E9E4F0']});");
  has('CZ_METAL.copper=1;CZ_METAL.nacre=1;');
  has("Object.assign(CZ_TN_U,{copper:'tn-copper',sanguine:'tn-sanguine',indigo:'tn-indigo',olive:'tn-olive',nacre:'tn-nacre'});");
  has("Object.assign(CZ_TN_FB,{copper:'or',sanguine:'gules',indigo:'azure',olive:'vert',nacre:'argent'});");
  /* the fallbacks are free tinctures, a metal for a metal and a colour for a colour */
  const metals=['or','argent'];for(const [t,fb] of [['copper','or'],['nacre','argent']])assert.ok(metals.includes(fb),t);
  for(const fb of ['gules','azure','vert'])assert.ok(!metals.includes(fb));
  /* Nacre shimmers in the arms and on its swatch, and keeps still for reduced motion */
  has("t==='nacre'?`url(#${id}nc)`");has("uses('nacre')?czNacreDef(id+'nc',!o.label):''");
  has("(t==='nacre'?' nacre':'')",'the swatch’s class');has("t==='gilt'||t==='nacre'?'':",'no flat colour over its shimmer');
  assert.equal((game.match(/t==='pgreen'\?' pgreen':t==='nacre'\?' nacre':''/g)||[]).length,2,'the province and city pickers');
  const ctx=vm.createContext({mfxRM:()=>false});vm.runInContext(cut('function czNacreDef(gid,still){','\n}')+'this.d=czNacreDef;',ctx);
  assert.ok(ctx.d('x',false).includes('<animateTransform')&&!ctx.d('x',true).includes('<animateTransform'),'still where asked');
  ctx.mfxRM=()=>true;assert.ok(!ctx.d('x',false).includes('<animateTransform'),'still for reduced motion');
  const css=readFileSync(new URL('../game/parts/css/2026-12-17-heraldry-more.css',import.meta.url),'utf8');
  assert.ok(css.includes('.cz-tsw.nacre,.sw.nacre{')&&css.includes('@media (prefers-reduced-motion:reduce){.cz-tsw.nacre,.sw.nacre{animation:none}}'));
});

test('the earned pieces reward achievements that had no reward, and those who earned them already get them',()=>{
  const want={'war-wall3':'sh-pavise','sp-moon':'sh-capsule','land-ore5':'tn-copper','war-fronts3':'tn-sanguine','fun-silk':'tn-indigo','dip-return':'tn-olive'};
  has("const MH_ACH=[['war-wall3','sh-pavise'],['sp-moon','sh-capsule'],['land-ore5','tn-copper'],['war-fronts3','tn-sanguine'],['fun-silk','tn-indigo'],['dip-return','tn-olive']];");
  has('for(const [a,u] of MH_ACH){const A=ACH_BY_ID[a];if(A&&!A.u){A.u=u;ACH_BY_U[u]=A;}}');
  for(const a of Object.keys(want)){
    const def=game.match(new RegExp(`achDef\\('[a-z]+','${a}',[^\\n]*`));assert.ok(def,a+' exists');assert.ok(!/\bu:'/.test(def[0]),a+' had no reward of its own');
    assert.equal(game.split(`'${a}'`).length-1,2,a+' is named only by its definition and here');}
  for(const u of Object.values(want))assert.equal(game.split(`'${u}'`).length-1,3,u+' is registered, locked and rewarded, once each');
});

test('Bendy of six: three bands in the second tincture, a quarter turn apart, covering the shield; the blazon counts them',()=>{
  has("Object.assign(CZ_DIVS,{bendy:'Bendy',lozengy:'Lozengy',vairy:'Vairy'});");
  has('CZ_LN_NO.lozengy=1;CZ_LN_NO.vairy=1;','bendy takes a line, the other two do not');
  const ctx=vm.createContext({});vm.runInContext(cut('const MH_BENDY_W=','return out;}')+'this.b=mhBendy();',ctx);
  assert.equal(ctx.b.length,3);
  for(const band of ctx.b){assert.equal(band.length,4);
    const k=band.map(([x,y])=>Math.round((x-y)*1e6)/1e6);assert.equal(k[0],k[1]);assert.equal(k[2],k[3]);assert.ok(k[2]>k[0],'each band between two lines x − y = k');
    assert.ok(Math.abs((k[2]-k[0])/Math.SQRT2-26)<1e-6,'26 wide across the bend');}
  /* six pieces across the shield's diagonal: the first band’s start and the last band’s end lie inside the box’s corners */
  const ks=ctx.b.flatMap(b=>[b[0][0]-b[0][1],b[2][0]-b[2][1]]);
  assert.ok(Math.abs(Math.min(...ks)-26*Math.SQRT2+120)<1&&Math.abs(Math.max(...ks)-100)<1,'a field piece from the corner at the base, the last band out to the corner in chief');
  has("return s.toLowerCase().startsWith(head)?s.slice(0,head.length)+'of six '+s.slice(head.length):s;");
  const bz=vm.createContext({czHas:(o,k)=>Object.prototype.hasOwnProperty.call(o,k),CZ_LN:{wavy:'Wavy'},czBlazon:a=>(a.d==='bendy'?'Bendy'+(a.ln?' wavy':'')+' azure and argent':'Paly of six azure and argent')});
  vm.runInContext(cut('czBlazon=(f=>function(a){','})(czBlazon);')+'this.f=czBlazon;',bz);
  assert.equal(bz.f({d:'bendy',ln:''}),'Bendy of six azure and argent');assert.equal(bz.f({d:'bendy',ln:'wavy'}),'Bendy wavy of six azure and argent');
  assert.equal(bz.f({d:'paly'}),'Paly of six azure and argent');
});

test('Lozengy and Vairy: lattices that tile past the shield’s edges, drawn clean',()=>{
  const ctx=vm.createContext({});vm.runInContext(cut('const MH_LOZ=','})();')+cut('const MH_VAIRY=','return d;})();')+'this.l=MH_LOZ;this.v=MH_VAIRY;',ctx);
  for(const [nm,d,n] of [['lozengy',ctx.l,49],['vairy',ctx.v,null]]){assert.ok(!/NaN|undefined/.test(d),nm);
    const p=pairs(d);assert.ok(Math.min(...p.map(q=>q[0]))<=0&&Math.max(...p.map(q=>q[0]))>=100,nm+' across');assert.ok(Math.min(...p.map(q=>q[1]))<=0&&Math.max(...p.map(q=>q[1]))>=120,nm+' and down');
    if(n)assert.equal((d.match(/Z/g)||[]).length,n,nm+': seven rows of seven');}
});

test('Nebuly and Dovetailed: corners that double back, along the edge in both directions, easing to nothing at an inside corner',()=>{
  has("Object.assign(CZ_LN,{nebuly:'Nebuly',dovetailed:'Dovetailed'});");has("Object.assign(CZ_LNP,{nebuly:[12,7.25,20],dovetailed:[14,3.2,4]});");
  const ctx=vm.createContext({CZ_LNP:{nebuly:[12,7.25,20],dovetailed:[14,3.2,4]},czLnSeg:()=>'base'});
  vm.runInContext(cut('const MH_LNV={','\n};')+cut('czLnSeg=(f=>function(A,B,ln,inw){','})(czLnSeg);')+'this.V=MH_LNV;this.seg=czLnSeg;',ctx);
  const V=JSON.parse(JSON.stringify(ctx.V));assert.equal(V.nebuly.length,20,'twenty corners a period, as CZ_LNP says');assert.equal(V.dovetailed.length,4);
  const back=v=>v.some(([t],i)=>i&&t<v[i-1][0]);assert.ok(back(V.nebuly)&&back(V.dovetailed),'each steps back along the edge somewhere: the overhang');
  for(const [t,y] of V.nebuly)assert.ok(t>-0.2&&t<1.2&&Math.abs(y)<=1.0001);
  assert.equal(ctx.seg([0,50],[100,50],'wavy'),'base','the other lines pass through');
  for(const ln of ['nebuly','dovetailed']){
    const J=v=>JSON.parse(JSON.stringify(v)),a=J(ctx.seg([0,60],[100,60],ln)),b=J(ctx.seg([100,60],[0,60],ln));
    assert.deepEqual(a[0],[0,60]);assert.deepEqual(a.at(-1),[100,60],'from one end to the other');
    assert.deepEqual(a.slice(1,-1).map(p=>p.map(v=>Math.round(v*1e6))),b.slice(1,-1).reverse().map(p=>p.map(v=>Math.round(v*1e6))),ln+': the same edge whichever way it is drawn');
    const dep=ctx.CZ_LNP[ln][1];assert.ok(a.every(([,y])=>Math.abs(y-60)<=dep+1e-6),ln+' no deeper than its depth');
    assert.ok(a.some(([,y])=>y<59)&&a.some(([,y])=>y>61),ln+' both sides of the edge');
    const c=J(ctx.seg([50,60],[99.5,60],ln));assert.ok(Math.abs(c[1][1]-60)<0.6*dep,ln+' eases in at a corner inside the shield');
    assert.ok(!a.flat().some(Number.isNaN));}
});

test('the shapes for the browser and the record: the probe, and nothing else of the arms knows the new ids',()=>{
  has('window.EDICTUM_PROBE.MHP=()=>({MH_SH,MH_POS,MH_ACH,MH_LNV,');
  assert.ok(sec.length>6000,'the part is all here');
  assert.ok(game.indexOf('/* ───────── more heraldry')<game.indexOf('/* ───────── 1,000-nation gift')&&game.indexOf('/* ───────── 1,000-nation gift')<game.indexOf('/* ───────── the Valentine'),'the heraldry first, then the gift and the pack that use it');
});
