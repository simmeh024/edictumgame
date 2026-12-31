// The New Year 2027 gift (13 Dec 2026): at 00:01 on 1 January 2027 by the player's clock, or at the first visit after it
// in January, every player nation gets a pop-up over fireworks: "Happy New Year from the Edictum team! May 2027 bring
// your nation growth and prosperity. Here is a special gift." and five boxes, each opened with a click, all things to
// wear: 1 the New Year's Eve Gala office, 2 a card pattern and letter paper, 3 a map colour and a border, 4 a charge,
// an emblem and a flag pattern, 5 a passport stamp, pages, a page print and a UV mark. These checks run the gift's own
// window, bits and drawings and keep its pieces wired where the game asks for them; the browser test
// (test/new-year-gift.mjs) opens the boxes in the game and wears what they hold.
// Run with: node --test test/new-year-gift.test.mjs
import {readFileSync,existsSync} from 'node:fs';
import fs from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { CT_KEYS } from '../functions/certamen-core.js';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const line=re=>{const m=game.match(re);assert.ok(m,String(re));return m[0];};
function fn(name){
  const start=game.indexOf('function '+name+'(');assert.ok(start>=0,name);
  let i=game.indexOf('{',start),depth=0;
  for(;i<game.length;i++){if(game[i]==='{')depth++;else if(game[i]==='}'&&--depth===0)break;}
  return game.slice(start,i+1);
}
const PART=game.slice(game.indexOf('/* ───────── the New Year 2027 gift ─────────'),game.indexOf("window.EDICTUM_PROBE.NY27P="));
const dir=new URL('../src/office/',import.meta.url);
const decor=JSON.parse(readFileSync(new URL('decor.json',dir),'utf8'));
const pic=f=>existsSync(new URL(f,dir));
const GALA={floor:'ballroom',paper:'confetti',paint:'champagne',carpet:'c_midnight',sofa:'s_gala',desk:'d_gala',lamp:'l_star',sig:'m_champtower'};

/* the gift's clock and bits, run as the game has them */
function clock(){
  const ctx=vm.createContext({window:{},NORM_HOOKS:[]});
  vm.runInContext([line(/const NY27_MC='#[0-9A-F]{6}',NY27_MCN='[^']+';/),line(/const ny27Bits=[^\n]*/),line(/const ny27Has=[^\n]*/),
    line(/const NY27_ALL=31,NY27_KS=\[1,2,4,8,16\];/),line(/const NY27_FROM=[^\n]*/),line(/const ny27Now=[^\n]*/),line(/const ny27Open=[^\n]*/),
    line(/NORM_HOOKS\.push\(\(n,d\)=>\{const v=d&&Number\.isInteger\(d\.ny27\)[^\n]*/),line(/const ny27Due=[^\n]*/),
    'this.T={ny27Bits,ny27Has,ny27Open,ny27Due,NY27_FROM,NY27_UNTIL,norm:NORM_HOOKS[0]};'].join('\n'),ctx);
  return ctx;
}
const nat=x=>Object.assign({name:'Selenia',founded:Date.UTC(2026,10,2),cities:[{}]},x);

test('the window: from 00:01 on 1 January 2027 by the player’s own clock to the end of January, then only to finish what was begun',()=>{
  const ctx=clock(),T=ctx.T,at=t=>{ctx.window.EDICTUM_NY27=t;};
  assert.equal(T.NY27_FROM,new Date(2027,0,1,0,1).getTime(),'00:01 local');assert.equal(T.NY27_UNTIL,new Date(2027,1,1).getTime(),'until February');
  at(new Date(2027,0,1,0,0,59).getTime());assert.equal(T.ny27Due(nat()),false,'not a second before 00:01');
  at(new Date(2027,0,1,0,1).getTime());assert.equal(T.ny27Due(nat()),true,'at 00:01');
  at(new Date(2027,0,14,9).getTime());assert.equal(T.ny27Due(nat()),true,'at the first visit after it');
  at(new Date(2027,0,14,9).getTime());assert.equal(T.ny27Due(nat({founded:new Date(2027,0,10).getTime()})),true,'a nation founded in January too');
  at(new Date(2027,0,31,23,59).getTime());assert.equal(T.ny27Due(nat()),true,'the last minute of January');
  at(new Date(2027,1,1).getTime());assert.equal(T.ny27Due(nat()),false,'not after January');
  assert.equal(T.ny27Due(nat({ny27:5})),true,'unless a box is open: the rest wait for it');
  assert.equal(T.ny27Due(nat({ny27:31})),false,'all five open');
  at(new Date(2027,0,2).getTime());
  for(const x of [{npc:true},{name:''},{founded:0},{ny27:31},{ny27:63}])assert.equal(T.ny27Due(nat(x)),false,JSON.stringify(x));
  assert.equal(T.ny27Due(null),false);
  delete ctx.window.EDICTUM_NY27;assert.ok(Math.abs(vm.runInContext('ny27Now()',ctx)-Date.now())<5000,'the clock when no test sets it');
  has("navigator.webdriver&&typeof window.EDICTUM_NY27!=='number'",'and never under the other browser tests');
});

test('five boxes: bits 1, 2, 4, 8 and 16 of n.ny27, kept by the record, public, each given once',()=>{
  const T=clock().T;
  for(const [v,b] of [[undefined,0],[0,0],[1,1],[31,31],[63,31],['3',0],[2.5,0],[-1,31]])assert.equal(T.ny27Bits({ny27:v}),b,String(v));
  assert.equal(T.ny27Has({ny27:4},4),true);assert.equal(T.ny27Has({ny27:3},4),false);assert.equal(T.ny27Has({ny27:31,npc:true},4),false,'never an NPC');
  const n={ny27:9};T.norm(n,{ny27:9});assert.equal(n.ny27,9);T.norm(n,{ny27:'x'});assert.ok(!('ny27' in n),'dropped when not a number');T.norm(n,{ny27:95});assert.equal(n.ny27,31);
  has("const n=S.nation,b=ny27Bits(n);if(!ny27Due(n)||!NY27_KS.includes(k)||(b&k))return;\n  const m=clone(n);m.ny27=b|k;commit(m);",'a box gives once');
  for(const k of [1,2,4,8,16])has(`#ny27-box${k}`,`box ${k} has its click`);
  has('id="ny27-box${k}"');
  assert.ok(!/['"]ny27['"]/.test(readFileSync(new URL('../src/shim.js',import.meta.url),'utf8')),'ny27 stays in the public half: others see the office, the arms and the map colour');
});

test('the boxes hold ten things for Customise, each from the gift alone, each the kind its box says',()=>{
  const want={'p-midnight':'pattern','lp-ny-gala':'paper','tb-sparkler':'boundary','c-toast':'charge','e-toast':'emblem','fp-fireworks':'fpat',
    'ps-midnight':'ppshape','pt-champagne':'pptint','pg-streamers':'pppat','pu-fireworks':'ppuv'};
  const ctx=vm.createContext({UNLOCKS:{},UNLOCK_SOURCES:[]});
  vm.runInContext([line(/const ny27Bits=[^\n]*/),line(/const NY27_ALL=31,NY27_KS=\[1,2,4,8,16\];/),line(/const NY27_U=\{[^\n]*/),line(/const NY27_UALL=[^\n]*/),
    line(/Object\.assign\(UNLOCKS,\{'p-midnight'[\s\S]*?\}\}\);/),line(/UNLOCK_SOURCES\.push\(\{earned:n=>\{if\(!n\|\|n\.npc\)return \[\];const b=ny27Bits\(n\)[\s\S]*?:null\}\);/)].join('\n'),ctx);
  const U=ctx.UNLOCKS,src=ctx.UNLOCK_SOURCES[0];
  assert.deepEqual(Object.keys(U).sort(),Object.keys(want).sort());
  for(const [id,k] of Object.entries(want)){assert.equal(U[id].k,k,id);assert.equal(U[id].src,'ny27',id);assert.ok(U[id].n,id);}
  assert.equal((game.match(/src:'ny27'/g)||[]).length,10,'from the gift alone');
  const got=b=>[...src.earned({ny27:b})].sort();
  assert.deepEqual(got(0),[]);assert.deepEqual(got(1),[],'the office is not an unlock');
  assert.deepEqual(got(2),['lp-ny-gala','p-midnight']);assert.deepEqual(got(4),['tb-sparkler'],'the map colour is ctgMcOk’s');
  assert.deepEqual(got(8),['c-toast','e-toast','fp-fireworks']);assert.deepEqual(got(16),['pg-streamers','ps-midnight','pt-champagne','pu-fireworks']);
  assert.deepEqual(got(31),Object.keys(want).sort());assert.deepEqual([...src.earned({ny27:31,npc:true})],[]);
  assert.equal(src.how('c-toast'),'A New Year gift from the Edictum team, for 2027.');assert.equal(src.how('p-quingenti'),null);
  /* where the game draws or lists each kind */
  has("if(p!=='p-midnight')return f.apply(this,arguments);",'czPatSVG draws the pattern');
  has("LP_X['lp-ny-gala']={n:'New Year Gala',");has("el.id='lp-papers-ny27'");
  has("CTG_TB.push('tb-sparkler');");has("if(tb!=='tb-sparkler')return f.apply(this,arguments);",'the map draws the border');
  has("else if(tb==='tb-sparkler')b+=",'and so does its picture in Customise');
  has("if(k!=='toast')return f.apply(this,arguments);",'the charge');has("CZ_CHB.toast='two flutes of champagne in saltire';");
  has("EMBLEMS['e-toast']='Toasting flutes';if(!CZ_EMBS.includes('e-toast'))CZ_EMBS.push('e-toast');");has("if(e!=='e-toast')return f.apply(this,arguments);",'the emblem');
  has("PATTERNS.fireworks=['Fireworks',3];FG_UNDER.fireworks=0;FG_PU.fireworks='fp-fireworks';FG_PFB.fireworks='plain';");
  has("case 'ps-midnight':outline=");has("PP_TINT['pt-champagne']=['#f7eed6','#c6a65a'];");has("if(g!=='pg-streamers')return f.apply(this,arguments);");has("PP_UVART['pu-fireworks']=(n,i,r)=>{");
});

test('the passport’s UV mark is a kind of its own: the Rosette for everyone, kept, picked and shown in the designer',()=>{
  has("const PP_KIND={col:'ppcol',tex:'pptex',foil:'ppfoil',orn:'pporn',tint:'pptint',pat:'pppat',uv:'ppuv',");
  has("UNLOCKS['pu-rosette']={k:'ppuv',n:'Rosette',src:'free'};");
  has("uv:K(g.uv,'ppuv')}",'the record keeps it');has("num:'roman',uv:'pu-rosette'}",'everyone starts with the Rosette');
  has("uv:pick(rg,'uv','ppuv')||D.g.uv}",'only one the nation holds');
  has("art=PP_UVART[n?ppDesign(n).g.uv:''];",'the UV page draws the nation’s');
  {const lazy=fs.readFileSync(new URL('../game/lazy/ppstudio.js',import.meta.url),'utf8');assert.ok(lazy.includes("{ f: 'uv', k: 'ppuv', t: 'Under the UV lamp' }")&&lazy.includes("if (f === 'uv') return mini(ppUvTile(n, id), 'tall');"),'chosen in the Passport Studio');}
  has("ppuv:'g'",'its tab');has("ppuv:`the ${U.n} UV mark for the passport`",'what an unlock says');has("ppuv:'passport UV mark'");
});

/* every map colour a nation may wear: as test/friend-gift.test.mjs reads them, and the New Year's */
function mapColours(){
  const out=new Map(),add=(c,nm)=>{c=c.toUpperCase();if(!out.has(c))out.set(c,nm);};
  const free=line(/const MAP_COLORS = \{[^}]*\}/);for(const m of free.matchAll(/'(#[0-9A-Fa-f]{6})':'([^']+)'/g))add(m[1],m[2]);
  const ctg=line(/const CTG_MC=\{[^\n]*?\};/);for(const m of ctg.matchAll(/'(#[0-9A-Fa-f]{6})':\['[^']+','([^']+)'\]/g))add(m[1],m[2]);
  for(const m of game.matchAll(/CTG_MC\['(#[0-9A-Fa-f]{6})'\]=\['[^']+','([^']+)'\]/g))add(m[1],m[2]);
  for(const m of game.matchAll(/(?:M\d+|NY27)_MC\d?='(#[0-9A-Fa-f]{6})',(?:M\d+|NY27)_MC\d?N='([^']+)'/g))add(m[1],m[2]);
  for(const m of game.matchAll(/mapc:'(#[0-9A-Fa-f]{6})',mapcN:'([^']+)'/g))add(m[1],m[2]);
  return out;
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const lin=v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;
function lab(c){const [r,g,b]=c.map(lin),f=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116;
  const X=(0.4124*r+0.3576*g+0.1805*b)/0.95047,Y=0.2126*r+0.7152*g+0.0722*b,Z=(0.0193*r+0.1192*g+0.9505*b)/1.08883;
  return [116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))];}
test('Firework Pink is a map colour of its own: at least 12.5 ΔE from every other as the map draws it, light and dark, and only the gift’s',()=>{
  const all=mapColours(),FP='#FF3FA4';assert.equal(all.get(FP),'Firework Pink');assert.ok(all.size>=28,String(all.size));
  const themes=[...game.matchAll(/--land:(#[0-9a-f]{6});[^\n]*?--terr-a:([.\d]+);/g)].map(m=>[rgb(m[1]),+m[2]]);assert.ok(themes.length>=2,'both themes');
  const comp=(h,[bg,a])=>lab(rgb(h).map((v,i)=>bg[i]*(1-a)+v*a));
  for(const [c,nm] of all){if(c===FP)continue;
    for(const t of themes){const d=Math.hypot(...comp(FP,t).map((v,i)=>v-comp(c,t)[i]));assert.ok(d>=12.5,`${nm} ${c}: ΔE ${d.toFixed(1)}`);}}
  has('if(c===M300_MC)return m300Got(n);if(c===NY27_MC)return ny27Has(n,4);','only a nation that opened the third box may wear it');
  has("c===NY27_MC?NY27_MCN:",'its name');
  has("if(ctgMcOk(n,NY27_MC))sws+=sw(NY27_MC,NY27_MCN,'a New Year gift');",'the map’s colour picker');
  has("if(ctgMcOk(n,NY27_MC))s+=sw(NY27_MC,NY27_MCN,'a New Year gift');",'Customise');
  has('${m300McSw(n,st)}${m750McSw(n,st)}${ny27McSw(n,st)}','Settings');
});

test('the drawings: clean numbers, the same for the same seed',()=>{
  const ctx=vm.createContext({});
  vm.runInContext([fn('rng'),fn('hash'),line(/const NY27_Q=[^\n]*/),fn('ny27Burst'),line(/const ny27Spark=[^\n]*/),line(/const NY27_ROMAN=[^\n]*/),fn('ny27PatBody'),
    line(/const NY27_FG=\(\(\)=>\{[\s\S]*?\}\)\(\);/),line(/const NY27_STREAM=\(\(\)=>\{[\s\S]*?\}\)\(\);/),fn('ny27PaperURI'),
    'this.D={pat:ny27PatBody,FG:NY27_FG,ST:NY27_STREAM,paper:ny27PaperURI,burst:ny27Burst};'].join('\n'),ctx);
  const D=ctx.D,clean=(s,w)=>assert.ok(s.length>200&&!/NaN|undefined|Infinity/.test(s),w);
  const a=D.pat(7);clean(a,'the card pattern');assert.equal(D.pat(7),a,'the seed fixes it');assert.notEqual(D.pat(8),a,'another nation’s fireworks go off elsewhere');
  assert.equal((a.match(/<text /g)||[]).length,12,'twelve hours on the clock');assert.ok(a.includes('>XII<')&&a.includes('>IIII<'),'a clockmaker’s four');
  clean(D.FG.b+D.FG.c,'the flag pattern');clean(D.ST.d+D.ST.cf+D.ST.st,'the page print');
  clean(decodeURIComponent(D.paper('xMaxYMin',1)),'the letter paper');clean(decodeURIComponent(D.paper('xMinYMax',0)),'its foot');
  const b=D.burst(50,50,20,12,3);assert.equal((b.d.match(/M/g)||[]).length,12,'a ray for each');assert.equal((b.s.match(/M/g)||[]).length,12,'a spark at each end');
  /* the flutes, the stamp's rim: drawn through the game's own helpers in the browser test; here, the numbers in their source */
  assert.ok(!/NaN/.test(fn('ppMidnightRim')));
});

test('the New Year’s Eve Gala in the catalogue: every part with its pictures, its set, locked to the first box',()=>{
  const s=decor.sets.find(x=>x.id==='newyear');
  assert.ok(s,'the set');assert.equal(s.name,'New Year’s Eve Gala');assert.equal(s.gift,'ny27');assert.equal(s.tier,'g');assert.equal(s.ach,undefined,'not an achievement’s');
  for(const k of ['floor','paper','paint','carpet','sofa','desk','lamp'])assert.equal(s[k],GALA[k],k);
  assert.equal(s.sig[0],GALA.sig);
  const fl=decor.floors.find(f=>f.id===GALA.floor),pp=decor.papers.find(p=>p.id===GALA.paper),pt=decor.paints.find(p=>p.id===GALA.paint);
  assert.ok(fl&&fl.lock==='newyear'&&pic(`floor_${fl.id}.webp`)&&pic(`th_floor_${fl.id}.webp`),'the floor and its pictures');
  assert.ok(pp&&pp.lock==='newyear'&&/^#[0-9a-f]{6}$/i.test(pp.bg)&&pp.tiles.length>=2,'the wallpaper');
  assert.ok(pt&&pt.lock==='newyear'&&/^#[0-9a-f]{6}$/i.test(pt.c),'the paint');
  for(const role of ['carpet','sofa','desk','lamp']){const id=s[role],c=decor.cat[id];assert.ok(c&&c.role===role&&c.lock==='newyear',`${role}: ${id}`);}
  for(const id of [s.carpet,s.sofa,s.desk,s.lamp,s.sig[0]]){
    const c=decor.cat[id];
    assert.equal(c.set,'New Year’s Eve Gala',`${id}: its set`);
    assert.ok(pic(`p_${id}.webp`)&&pic(`th_p_${id}.webp`),`${id}: its pictures`);
    assert.ok(c.hull&&c.hull.length>=3&&c.hull.length<=16&&c.w>0&&c.h>0&&c.kb>0,`${id}: its outline and size`);
    for(const [x,y] of c.hull)assert.ok(x>=c.ox&&x<=c.ox+c.w&&y>=c.oy&&y<=c.oy+c.h,`${id}: ${x},${y} inside its picture`);
  }
  assert.ok(decor.cat.d_gala.lead,'the leader sits at the desk');
  assert.ok(decor.cat.l_star.glow&&decor.cat.l_star.glow.length,'the star lamp lights the room at night');
  assert.equal(decor.cat.m_champtower.role,'item');
  has("newyear:{has:n=>!!n&&!n.npc&&Number.isInteger(n.ny27)&&(n.ny27&1)===1,how:'A New Year gift for 2027',",'locked until the first box is open');
  assert.ok(+(game.match(/const OFC_DV='(\d+)',/)||[])[1]>=6,'the new pictures are fetched afresh');
});

/* the office editor's own code, cut from the game as test/milestone-500.test.mjs does */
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
const nation=(r,ny27)=>Object.assign({name:'Selenia',ach:{},ofc:{r,t:1}},ny27===undefined?{}:{ny27});

test('the Gala is locked until the first box is open, as others see it too, and furnishes every room',()=>{
  const {K,J}=editor();
  for(const b of [undefined,0,2,30,'1',1.5])assert.equal(K('ofcHasSet')(nation('oval',b),'newyear'),false,`ny27 ${b}`);
  for(const b of [1,3,17,31])assert.equal(K('ofcHasSet')(nation('oval',b),'newyear'),true,`ny27 ${b}`);
  assert.equal(K('ofcHasSet')(Object.assign(nation('oval',31),{npc:true}),'newyear'),false);
  assert.equal(K('ofcLk')(nation('oval'),J.cat.d_gala),true,'locked');assert.equal(K('ofcLk')(nation('oval',1),J.cat.d_gala),false,'opened with the box');
  assert.equal(K('ofeEarn')(J.cat.d_gala),'A New Year gift for 2027','what the locked swatch says');
  const d={r:'oval',f:'ballroom',wc:'champagne',wp:'confetti',p:[['ov_desk',640,300,0],['m_champtower',900,560,0]]};
  const v0=K('ofcView')(nation('oval'),J,d),v1=K('ofcView')(nation('oval',1),J,d);
  assert.deepEqual(JSON.parse(JSON.stringify(v0)),{r:'oval',f:'',wc:'',wp:'',p:[['ov_desk',640,300,0]]},'others do not see it before');
  assert.equal(v1.f,'ballroom');assert.equal(v1.wp,'confetti');assert.equal(v1.wc,'champagne');assert.ok(v1.p.some(q=>q[0]==='m_champtower'),'and see it after');
  for(const r of Object.keys(J.rooms)){
    const {ctx,K:K2,J:J2}=editor();
    const edit=n=>{ctx.S.nation=n;const O=K2('OFE');Object.assign(O,{on:true,d:K2('ofeFrom')(K2('ofcDecOf')(n)||K2('ofcDefault')(J2,n.ofc.r)),sel:-1,hist:[],fut:[]});O.saved=JSON.stringify(K2('ofeOut')(n).d||null);return O;};
    const m=nation(r,1),O=edit(m);K2('ofeSet')('newyear');
    assert.equal(O.d.f,'ballroom',r);
    for(const k of ['c_midnight','s_gala','d_gala','l_star','m_champtower'])assert.ok(O.d.p.some(q=>q.k===k),`${r}: ${k}`);
    /* the round room's floor takes no set's great carpet (the Banking Hall's and the Winter Lodge's neither) */
    for(const q of O.d.p.filter(q=>J2.cat[q.k]&&!(r==='circle'&&q.k==='c_midnight')))assert.ok(K2('ofeFits')(J2.rooms[r],J2.cat[q.k],q.x,q.y,q.a),`${r}: ${q.k} inside the walls`);
    assert.equal(K2('ofeOut')(m).dropped,0,`${r}: it all stays`);
    const n=nation(r);edit(n);K2('ofeSet')('newyear');const out=K2('ofeOut')(n);
    assert.ok(!(out.d&&out.d.p.some(q=>J2.cat[q[0]]&&J2.cat[q[0]].lock==='newyear')),`${r}: tried on, not saved`);
  }
  const tab=n=>{const {ctx,K:K3}=editor();ctx.S.nation=n;const O=K3('OFE');Object.assign(O,{on:true,tab:'sets',d:K3('ofeFrom')(K3('ofcDefault')(K3('OFC_DEC').j,n.ofc.r)),sel:-1,hist:[],fut:[]});return K3('ofeTabBody')(n);};
  const a=tab(nation('oval')),b=tab(nation('oval',1));
  assert.match(a,/^<p class="hint ofe-hint">Nine complete offices: six the reward of an achievement, two gifts, one the reward of a story\./);
  assert.match(a,/Gift · A New Year gift for 2027/);
  assert.ok(b.indexOf('New Year’s Eve Gala')<b.indexOf('Tea Pavilion'),'first once it is the nation’s');
});

test('the pop-up: the owner’s words, five boxes and what they hold, fireworks behind, one pop-up at a time',()=>{
  has('<h2 class="h2" id="ny27-h">Happy New Year from the Edictum team!</h2><p id="ny27-d">May 2027 bring your nation growth and prosperity. Here is a special gift.</p>');
  has('<canvas class="ny27-fw" aria-hidden="true"></canvas>','the fireworks');
  has("let still=(typeof axNoFlash==='function'&&axNoFlash());try{still=still||matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}",'still for those who ask for less motion, or for no flashing');
  has("if(!cv.isConnected){window.removeEventListener('resize',onR);NY27_FW.boom=null;return;}",'and stopped when it closes');
  has("const NY27_BOX={1:['the New Year’s Eve Gala office','Office'],2:['a card pattern and letter paper','Card & letters'],4:['a map colour and a border','Map'],");
  has("8:['a charge, an emblem and a flag pattern','Flag & arms'],16:['passport stamps, pages and a UV mark','Passport']};");
  has("if(!ny27Due(n)||document.getElementById('ny27')||document.querySelector('.m50-bg')||document.getElementById('fgf')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m400Due(n)&&!M400.later||m500Due(n)&&!M500.later||m100Busy())return;",
    'never over another gift, after the milestone gifts that are due');
  has("document.getElementById('m500')||document.getElementById('m750')||document.getElementById('ny27')||!fgfOpen()",'the founders’ gift waits for it');
  has("if(t.id==='ny27-later')NY27.later=true;",'Later: next visit');
  has("else if(t.id==='ny27-of'){OFE.tab='sets';ofeOpen('newyear');}",'straight to the Gala in Redecorate');
  assert.ok(PART.length>8000,'the part is in the game');
  assert.ok(game.indexOf('/* ───────── the New Year 2027 gift')>game.indexOf('const M500={'),'after the 500-nation gift, whose M500 it reads');
});

test('a Certamen entry keeps the boxes, so its office keeps the Gala',()=>{
  assert.ok(CT_KEYS.sedes.includes('ny27'),'the server keeps ny27');
  has("const CT_KEYS={sedes:['ofc','flag','cz','rpt','ruler','seed','name','founded','la','ach','ofu','m400','m500','ny27'],",'and the page’s preview');
});
