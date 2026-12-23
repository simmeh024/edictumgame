// The 500-nation gift (2026-12-12): once Edictum has 500 nations, each of the first five hundred gets a pop-up with three
// boxes: 250 of every material; the Quingenary regalia, four things for Customise (the Quingenti card pattern, the
// Malachite frame, the Malachite seal, the epithet "of the Five Hundred"); and the Winter Lodge, a complete office for
// Redecorate, locked like an achievement's set until its box is open. These checks keep the pieces wired where the game
// asks for them and run the office editor's own code on the Winter Lodge; the browser test (test/milestone-gifts.mjs)
// opens the boxes, wears the regalia and furnishes the office.
// Run with: node --test test/milestone-500.test.mjs
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { CT_KEYS } from '../functions/certamen-core.js';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const at=s=>{const i=game.indexOf(s);assert.ok(i>=0,s);return i;};
const dir=new URL('../src/office/',import.meta.url);
const decor=JSON.parse(readFileSync(new URL('decor.json',dir),'utf8'));
const pic=f=>existsSync(new URL(f,dir));
const LODGE={floor:'frozenpond',paper:'snowflakes',paint:'glacier',carpet:'c_snowflake',sofa:'s_sleigh',desk:'d_icedesk',lamp:'l_icelamp',sig:'m_winterfir'};

test('the first five hundred: all nations less those founded after this one, 500 or fewer, and only once 500 are there',()=>{
  has('const M500_AT=500,M500_N=250,M500_EVERY=10*60e3,M500_ALL=7;');
  has('M500.tot>=M500_AT&&M500.after!=null&&M500.tot-M500.after<=M500_AT');
  has("const now=Date.now();if(M500.f===f&&(M500.after!=null||now-M500.at<M500_EVERY))return;");
  has("if(!(tot>=M500_AT)){M500.tot=tot;M500.after=null;M500.f=f;return;}");
  has("navigator.webdriver&&!window.EDICTUM_M500");
  has('function m500In(n){\n  if(m500Bits(n))return true;');
  /* declared, so the earlier parts that ask for it (xsMax, the office) can */
  has('function m500Bits(n){return n&&Number.isInteger(n.m500)?n.m500&7:0;}');
});

test('three boxes: bits 1, 2 and 4 of n.m500, kept by the record, the supplies allowed over the storage limit, no gold',()=>{
  has("NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m500)?d.m500&M500_ALL:0;if(v)n.m500=v;else delete n.m500;});");
  has("(typeof m500Bits==='function'&&m500Bits(n)&1?M500_N:0)",'xsMax allows the supplies above the limit');
  has("if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M500_N;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}");
  has("const n=S.nation,b=m500Bits(n);if(!m500Due(n)||![1,2,4].includes(k)||(b&k))return;",'a box gives once');
  has('m.m500=b|k;');
  has('id="m500-box${k}"','each box has its own id');
  has("closest('#m500-box1,#m500-box2,#m500-box4,",'and its own click');
  assert.ok(!/['"]m500['"]/.test(readFileSync(new URL('../src/shim.js',import.meta.url),'utf8')),'m500 stays in the public half, for other players to see the regalia and the office');
  assert.equal((game.match(/achDef\('[a-z]+','odd-here500'/g)||[]).length,0,'no achievement this time');
});

test('four pieces of regalia, each an unlock from the gift alone, each drawn',()=>{
  has("const M500_U=['p-quingenti','f-malachite','s-malachite','t-quingenti'];");
  for(const id of ['p-quingenti','f-malachite','s-malachite','t-quingenti'])has(`'${id}':{k:`);
  assert.equal((game.match(/src:'m500'/g)||[]).length,4,'they come from the gift alone');
  has("UNLOCK_SOURCES.push({earned:n=>m500Got(n)?M500_U.slice():[],");
  has("how:id=>M500_U.includes(id)?'A gift to the nations that were here when Edictum reached 500 nations.':null});");
  has("if(p!=='p-quingenti')return f.apply(this,arguments);",'czPatSVG draws the pattern');
  has("CZ_FR['f-malachite']=[18,18,264,34];");
  has("if(fr!=='f-malachite')return f.apply(this,arguments);",'czFrameArt draws the frame');
  has("if(s!=='s-malachite')return f.apply(this,arguments);",'czStampArt draws the seal');
  has("for(let i=0;i<20;i++)for(let j=0;j<25;j++)",'five hundred dots on the pattern');
  has("function m500Got(n){return !!n&&!n.npc&&(m500Bits(n)&2)===2;}",'the regalia come with the second box');
});

test('the Winter Lodge in the catalogue: every part with its pictures, its set, locked to the gift',()=>{
  const s=decor.sets.find(x=>x.id==='winter');
  assert.ok(s,'the set');
  assert.equal(s.gift,'m500');assert.equal(s.ach,undefined,'not an achievement’s');
  for(const k of ['floor','paper','paint','carpet','sofa','desk','lamp'])assert.equal(s[k],LODGE[k],k);
  assert.equal(s.sig[0],LODGE.sig);
  const fl=decor.floors.find(f=>f.id===LODGE.floor),pp=decor.papers.find(p=>p.id===LODGE.paper),pt=decor.paints.find(p=>p.id===LODGE.paint);
  assert.ok(fl&&fl.lock==='winter'&&pic(`floor_${fl.id}.webp`)&&pic(`th_floor_${fl.id}.webp`),'the floor and its pictures');
  assert.ok(pp&&pp.lock==='winter'&&/^#[0-9a-f]{6}$/i.test(pp.bg)&&pp.tiles.length===2,'the wallpaper');
  assert.ok(pt&&pt.lock==='winter'&&/^#[0-9a-f]{6}$/i.test(pt.c),'the paint');
  for(const role of ['carpet','sofa','desk','lamp']){const id=s[role],c=decor.cat[id];assert.ok(c&&c.role===role&&c.lock==='winter',`${role}: ${id}`);}
  for(const id of [s.carpet,s.sofa,s.desk,s.lamp,s.sig[0]]){
    const c=decor.cat[id];
    assert.equal(c.set,'Winter Lodge',`${id}: its set`);
    assert.ok(pic(`p_${id}.webp`)&&pic(`th_p_${id}.webp`),`${id}: its pictures`);
    assert.ok(c.hull&&c.hull.length>=3&&c.w>0&&c.h>0&&c.kb>0,`${id}: its outline and size`);
    /* the outline lies inside the picture */
    for(const [x,y] of c.hull)assert.ok(x>=c.ox&&x<=c.ox+c.w&&y>=c.oy&&y<=c.oy+c.h,`${id}: ${x},${y} inside its picture`);
  }
  assert.ok(decor.cat.d_icedesk.lead,'the leader sits at the desk');
  assert.ok(decor.cat.l_icelamp.glow&&decor.cat.l_icelamp.glow.length,'the lantern lights the room at night');
  assert.equal(decor.cat.m_winterfir.role,'item');
});

/* the office editor's own code, cut from the game as test/office-decor.test.mjs does */
const cut=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i);assert.ok(i>=0&&j>i,`source has ${a} … ${b}`);return game.slice(i,j);};
function editor(){
  const ctx=vm.createContext({DAY:864e5,console,S:{nation:null},toasts:[],saved:[],
    clone:o=>JSON.parse(JSON.stringify(o)),myId:()=>'me',esc:s=>String(s),safeColor:(c,d)=>/^#[0-9a-f]{6}$/i.test(c)?c:d,
    toast(t){ctx.toasts.push(t);},commit(m){ctx.saved.push(m);ctx.S.nation=m;},ofcPaint(){},ofcOpen(){},ofcRefresh(){},OFC:{on:false,id:null}});
  vm.runInContext([
    cut('const OFC_ROOMS={','\nconst OFC_RANGE=').replace(/^const /gm,'var '),
    'var ofcGo=r=>OFC_ROOMS[r][1];',
    cut('const OFC_DV=',"\n/* ── the nation's own pieces").replace(/^const /gm,'var '),
    cut('const ofcR1=','\n').replace(/^const /gm,'var '),
    cut('/* ── the editor: Redecorate',"\n/* ── the editor's page ──").replace(/^const /gm,'var '),
    cut('/* ── the editor\'s page ──','\nfunction ofeSelBox(').replace(/^const /gm,'var '),
  ].join('\n'),ctx);
  const K=k=>vm.runInContext(k,ctx);
  K('OFC_DEC').j=K('ofcDecPrep')(JSON.parse(JSON.stringify(decor)));
  return {ctx,K,J:K('OFC_DEC').j};
}
const nation=(r,m500)=>Object.assign({name:'Selenia',ach:{},ofc:{r,t:1}},m500===undefined?{}:{m500});

test('the Winter Lodge is locked until the third box is open, as others see it too',()=>{
  const {K,J}=editor(),G=K('OFC_GIFT_SETS');
  assert.ok(G.winter,'a gift’s set');
  for(const b of [undefined,1,2,3,'4',4.5])assert.equal(K('ofcHasSet')(nation('oval',b),'winter'),false,`m500 ${b}`);
  for(const b of [4,5,6,7])assert.equal(K('ofcHasSet')(nation('oval',b),'winter'),true,`m500 ${b}`);
  assert.equal(K('ofcHasSet')(null,'winter'),false);
  /* an achievement's set is still opened by its achievement, not by the gift */
  assert.equal(K('ofcHasSet')(nation('oval',7),'tea'),false);
  assert.equal(K('ofcHasSet')(Object.assign(nation('oval'),{ach:{'dip-pax':1}}),'tea'),true);
  const piece=J.cat.d_icedesk;
  assert.equal(K('ofcLk')(nation('oval'),piece),true,'locked');
  assert.equal(K('ofcLk')(nation('oval',4),piece),false,'opened with the box');
  const d={r:'oval',f:'frozenpond',wc:'glacier',wp:'snowflakes',p:[['ov_desk',640,300,0],['m_winterfir',900,560,0]]};
  const v0=K('ofcView')(nation('oval'),J,d),v1=K('ofcView')(nation('oval',4),J,d);
  assert.deepEqual(JSON.parse(JSON.stringify(v0)),{r:'oval',f:'',wc:'',wp:'',p:[['ov_desk',640,300,0]]},'others do not see it before');
  assert.equal(v1.f,'frozenpond');assert.equal(v1.wp,'snowflakes');assert.equal(v1.wc,'glacier');assert.ok(v1.p.some(q=>q[0]==='m_winterfir'),'and see it after');
  assert.equal(K('ofeEarn')(piece),'A gift to the first 500 nations','what the locked swatch says');
});

test('the Winter Lodge tried on, saved without it, and furnished once it is the nation’s',()=>{
  for(const r of ['oval','bunker','sanctum']){
    const {ctx,K,J}=editor();
    const edit=n=>{ctx.S.nation=n;const O=K('OFE');Object.assign(O,{on:true,d:K('ofeFrom')(K('ofcDecOf')(n)||K('ofcDefault')(J,n.ofc.r)),sel:-1,hist:[],fut:[]});O.saved=JSON.stringify(K('ofeOut')(n).d||null);return O;};
    const n=nation(r),O=edit(n);
    K('ofeSet')('winter');
    assert.equal(O.hist.length,1,`${r}: the whole set is one step`);
    assert.equal(O.d.f,'frozenpond');assert.equal(O.d.wp,'snowflakes');assert.equal(O.d.wc,'glacier');
    for(const k of ['c_snowflake','s_sleigh','d_icedesk','l_icelamp','m_winterfir'])assert.ok(O.d.p.some(q=>q.k===k),`${r}: ${k}`);
    for(const q of O.d.p.filter(q=>J.cat[q.k]))assert.ok(K('ofeFits')(J.rooms[r],J.cat[q.k],q.x,q.y,q.a),`${r}: ${q.k} inside the walls`);
    const out=K('ofeOut')(n);
    assert.ok(out.dropped>=8,`${r}: the locked pieces counted`);
    assert.ok(!(out.d&&out.d.p.some(q=>J.cat[q[0]]&&J.cat[q[0]].lock==='winter')),`${r}: nothing of it saved`);
    const m=nation(r,4);edit(m);K('ofeSet')('winter');
    const o2=K('ofeOut')(m);
    assert.equal(o2.dropped,0,`${r}: the gift opened, it all stays`);
    assert.equal(o2.d.f,'frozenpond');assert.ok(o2.d.p.some(q=>q[0]==='d_icedesk'));
  }
});

test('the Sets tab: the gift’s set marked as one, first once it is the nation’s',()=>{
  const {ctx,K}=editor();
  const tab=n=>{ctx.S.nation=n;const O=K('OFE');Object.assign(O,{on:true,tab:'sets',d:K('ofeFrom')(K('ofcDefault')(K('OFC_DEC').j,n.ofc.r)),sel:-1,hist:[],fut:[]});return K('ofeTabBody')(n);};
  const a=tab(nation('oval')),b=tab(nation('oval',4));
  assert.match(a,/^<p class="hint ofe-hint">Nine complete offices: six the reward of an achievement, two gifts, one the reward of a story\./);
  assert.ok(a.indexOf('Winter Lodge')>a.indexOf('Banking Hall'),'after the achievements’ sets while not yet the nation’s');
  assert.match(a,/<b>Winter Lodge<\/b><span class="ofe-tier ofe-tg">Gift<\/span>/);
  assert.match(a,/Gift · A gift to the first 500 nations/);
  assert.match(a,/Not yours<\/span><button type="button" class="btn small ghost" data-ofe="set" data-v="winter">Try it on/);
  assert.ok(b.indexOf('Winter Lodge')<b.indexOf('Tea Pavilion'),'first once it is');
  assert.match(b,/Yours<\/span><button type="button" class="btn small" data-ofe="set" data-v="winter">Furnish with it/);
});

test('a Certamen entry keeps the gifts’ boxes, so its office keeps the Winter Lodge and the 400 pack',()=>{
  for(const k of ['m400','m500'])assert.ok(CT_KEYS.sedes.includes(k),`the server keeps ${k}`);
  has("const CT_KEYS={sedes:['ofc','flag','cz','rpt','ruler','seed','name','founded','la','ach','ofu','m400','m500','ny27'],",'and the page’s preview');
});

test('one pop-up at a time: after the gifts before it, never over the founders’ gift, which waits for it',()=>{
  has("if(!m500Due(n)||document.getElementById('m500')||document.getElementById('fgf')||document.getElementById('m400')||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m400Due(n)&&!M400.later||m100Busy())return;");
  has("document.getElementById('m400')||document.getElementById('m500')||document.getElementById('m750')||document.getElementById('ny27')||!fgfOpen()",'the founders’ gift waits for it');
  assert.ok(at('const M500_AT=')>at('const M400_EVERY='),'after the 400-nation gift, whose M400 it reads');
  assert.ok(+(game.match(/const OFC_DV='(\d+)',/)||[])[1]>=5,'the pictures beside decor.json are fetched afresh');
});
