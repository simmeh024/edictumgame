// Arms Studio tools (2026-12-17). The heraldry check now reads what really lies under each charge, the ordinary and the
// charge in chief (agCheck, drawn into a hidden SVG), where it used to compare the charges with the field's first
// tincture only; a warning offers a tincture that mends it. The charges can be searched and sorted into kinds, the
// shields carry their names, and Only mine hides what is still locked. These checks run the rule of tincture and the
// mending on their own and keep the pieces wired in; the browser check (test/arms-studio-tools.mjs) runs them on the page.
// Run with: node --test test/arms-studio-tools.test.mjs
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const cut=(from,to)=>{const i=game.indexOf(from);assert.ok(i>=0,from);const j=game.indexOf(to,i);assert.ok(j>i,to);return game.slice(i,j+to.length);};
const sec=cut('/* ───────── Arms Studio tools (17 December 2026)','window.EDICTUM_PROBE.AST=');

/* the rule, the shares and the mending, with the game's own tables of tinctures */
function rules(held=null){
  const ctx=vm.createContext({Object,Array,Set,Map,Math,JSON,String,Number,parseInt,czMine:()=>new Set(held||[])});
  vm.runInContext([cut('const czHas=','\n'),cut('const CZ_TINCT={','const CZ_DIVS=').slice(0,-'const CZ_DIVS='.length),
    /* the tinctures earned since (more heraldry): Copper and Nacre are metals */
    cut('Object.assign(CZ_TINCT,{copper:','\n'),cut('CZ_METAL.copper=1;','\n'),cut('Object.assign(CZ_TN_U,{copper:','\n'),
    cut('function agShares(','\n}'),cut('function agRule(','\n}'),cut('function agLum(','\nconst agSep=').slice(0,-'const agSep='.length),cut('const agSep=','\n'),cut('function agMend(','\n}'),
    'this.X={CZ_TINCT,CZ_METAL,CZ_FUR,agShares,agRule,agMend,agLum};'].join('\n'),ctx);
  return ctx.X;
}

test('the rule of tincture, on what lies under the piece',()=>{
  const X=rules(),sh=(...g)=>g.map(([t,w,p='fd'])=>({t,w,p}));
  assert.equal(X.agRule('or',sh(['azure',1])).k,'mc');
  assert.equal(X.agRule('gules',sh(['or',1])).k,'cm');
  /* the eagle of the old screenshot: gold on a gold cross over green is lost, not metal on colour */
  const eagle=X.agRule('or',sh(['vert',.6],['or',.4,'dv']));
  assert.equal(eagle.ok,0);assert.equal(eagle.k,'same');assert.equal(eagle.g.t,'or');
  assert.equal(X.agRule('argent',sh(['or',1])).k,'clash');
  /* over metal and colour both a charge stands out on one of them, which heraldry allows */
  assert.equal(X.agRule('azure',sh(['or',.5],['gules',.5])).k,'mixed');
  /* a sliver under the piece does not count */
  assert.equal(X.agRule('or',sh(['azure',.9],['or',.1])).k,'mc');
  /* the furs sit on anything, and anything on them */
  assert.equal(X.agRule('ermine',sh(['argent',1])).k,'fur');assert.equal(X.agRule('or',sh(['ermine',1])).k,'fur');
});

test('the shares: each tincture once, largest first, with the part that holds most of it',()=>{
  const X=rules(),pts=[[0,0],[1,0],[2,0],[3,0],[9,9]];
  const at=(x)=>x===9?null:x<2?{t:'or',p:'dv'}:x<3?{t:'or',p:'or'}:{t:'vert',p:'fd'};
  const s=JSON.parse(JSON.stringify(X.agShares(pts,at)));
  assert.deepEqual(s,[{t:'or',w:.75,p:'dv'},{t:'vert',w:.25,p:'fd'}]);
});

test('the mending: a tincture the nation holds, that passes on every set, standing out most',()=>{
  const X=rules(),sh=(...g)=>g.map(([t,w])=>({t,w,p:'fd'})),a={t:['vert','or'],d:'cross',c:'c-eagle',ct:'or'};
  /* gold on the gold cross over green: silver passes (over metal and colour both) and stands out more than red or black */
  assert.equal(X.agMend(a,'or',[sh(['vert',.6],['or',.4])]),'argent');
  /* silver on gold: a colour; black stands out most */
  assert.equal(X.agMend({t:['or','azure'],d:'plain',c:'c-lion',ct:'argent'},'argent',[sh(['or',1])]),'sable');
  /* two pieces, one on gold and one on red, the same tincture for both: nothing passes on both */
  assert.equal(X.agMend({t:['or','gules'],d:'pale',c:'c-lion',ct:'or',cn:2},'or',[sh(['or',1]),sh(['gules',1])]),null);
  /* only what the nation holds: an earned tincture is offered once held */
  const earned=Object.keys(X.CZ_TINCT).filter(t=>/^(copper|sanguine|indigo|olive)$/.test(t));
  assert.ok(earned.length===4);
  for(const t of earned)assert.notEqual(X.agMend({t:['vert','or'],d:'plain',c:'c-lion',ct:'vert'},'vert',[sh(['vert',1])]),t);
});

test('the check is wired in: the drawing first, the old rules only where the page cannot draw',()=>{
  has("let ag=null;if(typeof agCheck==='function')try{ag=agCheck(a);}catch(e){ag=null;}");
  has("if(ag)out.push(...ag);else{");
  /* the parts read as czArmsSVG draws them: the division and the ordinary with their lines, the shield's own path */
  assert.match(sec,/const body=\(d,l\)=>ln\(l,d\)\?czDivLn\(d,'#000',l\):czDivBody\(d,'#000',sp\);/);
  assert.match(sec,/sh:agLayer\('sh\|'\+a\.s,`<path d="\$\{sp\}"\/>`\)/);
  /* a broad stroke counts (the bordure is one), a thin outline does not */
  assert.match(sec,/stroke:cs\.stroke!=='none'&&sw>=1\.5/);
  /* the mend is a button in the check's line, setting the field as any tile does */
  has('${p.fix?` <button type="button" class="as-fix" data-ars="set" data-f="${esc(p.fix.f)}" data-v="${esc(p.fix.v)}" title="${esc(p.fix.lab)}">Use ${esc(p.fix.lab.toLowerCase())}</button>`:\'\'}');
});

test('the charges in kinds; a search reads the name, the blazon and the kind',()=>{
  const ctx=vm.createContext({Object,String});vm.runInContext('const semKind=k=>AS_KIND[k]||"th";'+cut('const AS_KD=','\nconst asNorm=').slice(0,-'const asNorm='.length)+cut('const asNorm=','\n')+';this.K=AS_KIND;this.D=AS_KD;this.kd=asKd;this.asNorm=asNorm;',ctx);
  const K=ctx.K,n=Object.keys(K).length,by={};for(const [k,v] of Object.entries(K)){assert.match(k,/^c-[a-z0-9]+$/,k);by[v]=(by[v]||0)+1;}
  assert.deepEqual(Object.keys(ctx.D),['bi','cr','my','pl','sk','se','tr','bu','to','ho','sh','th']);
  assert.ok(n>=75,'most charges have a kind: '+n);
  for(const k of ['bi','cr','my','pl','sk','se','bu','to','ho'])assert.ok(by[k]>=6,k+' holds '+by[k]);
  /* Travel and Shapes are filled by the shared emblems (shared-emblems.test.mjs) */
  assert.ok(by.tr>=3&&by.sh>=3);
  /* a charge not listed is among the Things */
  assert.equal(ctx.kd('c-somethingnew'),'th');assert.equal(ctx.kd('c-lion'),'cr');assert.equal(ctx.kd('c-anchor'),'se');
  assert.equal(ctx.asNorm('Ship’s wheel Tenné'),'ships wheel tenne');
  has("const w=typeof CZ_CHB==='object'&&CZ_CHB[k.slice(2)]||'';");
});

test('the tiles: the shields named, the charges findable, Only mine on both tabs, hidden tiles kept hidden',()=>{
  has('function asTiles(f,keys,cur,draw,locked,how,label,named){');
  has('data-f="${f}" data-v="${esc(k)}"${asTileAttr(f,k)} aria-pressed=');
  has('${named?`<span class="as-tl">${esc(label(k))}</span>`:\'\'}</button>');
  /* each kind's name over its first charge; the long lists to choose from grouped the same way */
  has('const lk=locked(k);return asTileHead(f,k,i,keys)+`<button');has('${ch?asOptGroups(keys,opt):keys.map(opt).join(\'\')}</select>');
  has('<span class="cst-lab">Shape${asMineBtn()}</span>');
  has(",k=>CZ_SHIELDS[k],1)}</div>");
  has('<span class="cst-lab">Charge${asMineBtn()}</span>${asFindBar()}${asTiles(\'c\',');
  has('asPaint=(f=>function(){const r=f.apply(this,arguments);try{asFind();}catch(e){}return r;})(asPaint);');
  /* .as-tile sets display:grid, which would beat the hidden attribute */
  const css=cut('/* Arms Studio tools (17 December 2026): the check','.as-nofind{margin:4px 0 0}');
  assert.match(css,/\.as-tile\[hidden\]\{display:none\}/);
});

test('a shop shield says where it is sold, not how many cities to found',()=>{
  has("s==='icicle'?unlockHow('sh-icicle'):CZ_SH_SHOP[s]&&UNLOCKS[CZ_SH_SHOP[s]]&&!CZ_SH_CITY[s]?unlockHow(CZ_SH_SHOP[s]):CZ_SH_GIFT[s]?");
});

/* the arrangements: the cleaner, the spots, the blazon and the drawing, run as written against made-up charges (the
   fit, czArrFit, needs a page to measure the shield on; the browser check runs it) */
function heraldry(){
  const grab=re=>{const m=game.match(re);assert.ok(m,String(re));return m[0];};
  const UNLOCKS={'c-lion':{k:'charge',n:'Lion',src:'free'},'c-star':{k:'charge',n:'Star',src:'free'},'c-fleur':{k:'charge',n:'Fleur-de-lis',src:'free'},'c-escallop':{k:'charge',n:'Escallop',src:'free'}};
  const ctx=vm.createContext({Object,Array,Set,Math,JSON,String,Number,encodeURIComponent,UNLOCKS,czMine:()=>new Set(),mfxRM:()=>true,esc:s=>String(s),czSeq:0,
    czShieldPath:()=>'M0,0H100V120H0Z',czDivBody:(d,b)=>`<rect class="div" fill="${b}"/>`,czCharge:(k,c)=>`<path class="ch ch-${k}" fill="${c}"/>`,
    czChargePos:()=>({x:50,y:56,s:.56}),czText:(v,max)=>String(v||'').slice(0,max),czScroll:()=>'',cap1:s=>s[0].toUpperCase()+s.slice(1)});
  vm.runInContext([grab(/const czHas=.*;/),grab(/const czU=.*;/),grab(/const CZ_SHIELDS=\{.*\};/),grab(/const CZ_SH_SHOP=\{.*\};/),grab(/function plural\(w\)\{.*\}/),
    cut('const CZ_TINCT={','const CZ_DIVS=').slice(0,-'const CZ_DIVS='.length),grab(/const CZ_DIVS=\{.*\};/),grab(/const CZ_ORD=\{.*\};/),grab(/const CZ_CREST=\{.*\};/),grab(/const CZ_SUP=\{.*\};/),grab(/const CZ_SUP_X=\{.*\};/),grab(/const CZ_COMP=\{.*\};/),grab(/const CZ_CHB=\{[\s\S]*?\};/),
    grab(/function czChargeSpots\(a\)\{[\s\S]*?\n\}/),grab(/function czArmsExt\(a,id,F,c1,c2\)\{[\s\S]*?\n\}/),grab(/function czCleanArms\(a,u\)\{[\s\S]*?\n\}/),grab(/function czArmsSVG\(a,o\)\{[\s\S]*?\n\}/),
    grab(/function czGiltDef\(gid,still\)\{[\s\S]*?\n\}/),grab(/function czBlazon\(a\)\{[\s\S]*?\n\}/),grab(/function czSupW\(a\)\{[\s\S]*?\n\}/),cut('function czLnSeg(','function czChargePos(').slice(0,-'function czChargePos('.length),
    'this.X={czChargeSpots,czCleanArms,czArmsSVG,czBlazon};'].join('\n'),ctx);
  return ctx.X;
}
const plain=v=>JSON.parse(JSON.stringify(v));

test('the cleaner keeps the new counts and arrangements, each only where it belongs',()=>{
  const X=heraldry(),A=o=>plain(X.czCleanArms({s:'heater',d:'plain',t:['azure','or'],c:'c-lion',ct:'or',...o}));
  for(const cn of [2,3,5,6,8])assert.equal(A({cn}).cn,cn,'keeps '+cn);
  for(const cn of [4,7,9,12,'5'])assert.equal(A({cn}).cn,undefined,'refuses '+cn);
  for(const ca of ['fess','pale','bend','chief','resp','addo'])assert.equal(A({cn:2,ca}).ca,ca,'two '+ca);
  for(const ca of ['fess','pale','bend','chief'])assert.equal(A({cn:3,ca}).ca,ca,'three '+ca);
  for(const ca of ['resp','addo'])assert.equal(A({cn:3,ca}).ca,undefined,'three are never '+ca);
  for(const cn of [5,6,8])assert.equal(A({cn,ca:'bend'}).ca,undefined,cn+' stand in their own arrangement');
  /* in chief only where nothing else holds the chief */
  assert.equal(A({cn:3,ca:'chief',c2:'c-star'}).ca,undefined);assert.equal(A({cn:3,ca:'chief',d:'chief'}).ca,undefined);assert.equal(A({cn:3,ca:'chief',or:'chief'}).ca,undefined);
  /* a tincture of its own for the second and third only */
  assert.deepEqual(A({cn:3,cx:['gules','vert']}).cx,['gules','vert']);assert.equal(A({cn:8,cx:['gules','vert']}).cx,undefined);
  /* the Studio's table is the cleaner's */
  const studio=cut('const AR_OK=','\n'),clean=cut("if(c&&[2,3,5,6,8].includes(a.cn))","\n");
  assert.ok(clean.includes(studio.slice('const AR_OK='.length,-2)),'AR_OK matches czCleanArms');
});

test('where the charges stand: the old arrangements as they were, the new ones in place, a pair turned to face',()=>{
  const X=heraldry(),S=o=>plain(X.czChargeSpots({s:'heater',d:'plain',c:'c-lion',...o})),r=v=>v.map(p=>p.map(n=>Math.round(n*1000)/1000));
  /* the old ones, to the unit */
  assert.deepEqual(r(S({cn:2})),[[33,56,.336],[67,56,.336]]);assert.deepEqual(r(S({cn:3})),[[33,44,.269],[67,44,.269],[50,71,.269]]);
  assert.deepEqual(r(S({cn:3,ca:'pale'})),[[50,32,.269],[50,56,.269],[50,80,.269]]);assert.deepEqual(r(S({cn:2,ca:'fess'})),[[33,56,.336],[67,56,.336]]);
  for(const [cn,ca,n] of [[2,'bend',2],[3,'bend',3],[2,'chief',2],[3,'chief',3],[5,'',5],[6,'',6],[8,'',8],[2,'resp',2],[2,'addo',2]])assert.equal(S({cn,ca}).length,n,`${cn} ${ca}`);
  /* in bend from the top left down; in chief above the middle; the cross round the middle; the orle round the edge */
  const b=S({cn:3,ca:'bend'});assert.ok(b[0][0]<b[1][0]&&b[0][1]<b[1][1]&&b[1][0]<b[2][0]&&b[1][1]<b[2][1]);
  assert.ok(S({cn:3,ca:'chief'}).every(([,y])=>y<30));
  const c=S({cn:5});assert.deepEqual(c[2].slice(0,2),[50,56]);assert.ok(c.every(([x,y])=>x===50||y===56));
  const o=S({cn:8});assert.ok(o.every(([x,y])=>Math.hypot((x-50)/33,(y-56)/40)>.95),'the orle keeps to its ring');
  /* facing each other: the dexter one turned; back to back: the sinister one */
  assert.deepEqual(S({cn:2,ca:'resp'}).map(p=>p[3]||0),[1,0]);assert.deepEqual(S({cn:2,ca:'addo'}).map(p=>p[3]||0),[0,1]);
  /* the new ones grow with the Studio's size, round their own middle */
  const big=S({cn:8,ps:1.5,px:50,py:56});assert.ok(Math.abs((big[2][0]-50)/(o[2][0]-50)-1.5)<1e-9);
});

test('the blazon reads the count and the arrangement',()=>{
  const X=heraldry(),B=o=>X.czBlazon(X.czCleanArms({s:'heater',d:'plain',t:['azure','or'],c:'c-lion',ct:'or',...o}));
  assert.match(B({cn:2,ca:'bend'}),/two lions in bend or$/);assert.match(B({cn:2,ca:'resp'}),/two lions respectant or$/);assert.match(B({cn:2,ca:'addo'}),/two lions addorsed or$/);
  assert.match(B({cn:3,ca:'chief',c:'c-star'}),/three stars in chief or$/);assert.match(B({cn:5,c:'c-fleur'}),/five fleur-de-lis in cross or$/);
  assert.match(B({cn:6,c:'c-escallop'}),/six escallops in orle or$/);assert.match(B({cn:8,c:'c-star'}),/eight stars in orle or$/);
  assert.match(B({cn:3,ca:'pale'}),/three lions in pale or$/);
});

test('the drawing turns a charge where its spot says, over any turn of its own',()=>{
  const X=heraldry(),D=o=>X.czArmsSVG(X.czCleanArms({s:'heater',d:'plain',t:['azure','or'],c:'c-lion',ct:'or',...o}),{});
  const M='<g transform="matrix(-1 0 0 1 100 0)">',n=(s,x)=>s.split(x).length-1;
  assert.equal(n(D({cn:2}),M),0);assert.equal(n(D({cn:2,ca:'resp'}),M),1);assert.equal(n(D({cn:2,ca:'addo'}),M),1);
  /* turned (contourné) as well: the turned one turned back, the other turned */
  assert.equal(n(D({cn:2,ca:'resp',cp:'cont'}),M),3);
  assert.equal(n(D({cn:8,c:'c-star'}),'class="ch ch-star"'),8);
});

test('the Studio offers them, and keeps the arms whole as the count changes',()=>{
  assert.equal((game.match(/\$\{asArrSegs\(a\)\}|\$\{a\.c\?asArrSegs\(a\):''\}/g)||[]).length,2,'How many and Arranged on the Charges tab and in the charge panel');
  has("return asSeg('How many','cn',[[1,'One'],[2,'Two'],[3,'Three'],[5,'Five'],[6,'Six'],[8,'Eight']],n)+(ok.length?asSeg('Arranged','ca',ok,cur):'');");
  has("    if(typeof czArrFix==='function')czArrFix(a);\n  });");
  has("const many=a.c&&(a.cn||1)>1&&(a.cn||1)<=3,cx=");
  /* czChargeSpots stays whole for the sandboxed tests: the fit is looked up, never required */
  has("const fit=sp=>typeof czArrFit==='function'?czArrFit(a,sp,x,y,a.ps||1):sp;");
});
