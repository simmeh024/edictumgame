// Banking for everyone (13 December 2026): a player who is an economist asked why a law giving every citizen a bank
// account cost jobs and output. The banking answers now raise Prosperity, the People's Bank law takes a little off
// unemployment and less off monetary credibility, and the result page says what moved unemployment.
// Run with: node --test test/bank-inclusion.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const START='/* ───────── Why unemployment moved';
const sec=(()=>{const a=source.indexOf(START);assert(a>0,'the section exists');const b=source.indexOf('\n/* ───────── ',a+START.length);return source.slice(a,b<0?undefined:b);})();
const block=(start,end)=>{const a=source.indexOf(start);assert(a>=0,start);return source.slice(a,source.indexOf(end,a)+end.length);};
function gameFn(name){
  const a=source.indexOf('function '+name+'(');assert(a>=0,'the game has function '+name);
  let i=source.indexOf('{',a),depth=0;for(;i<source.length;i++){const c=source[i];if(c==='{')depth++;else if(c==='}'&&--depth===0)break;}
  return source.slice(a,i+1);
}
/* one edict as the game writes it, read as a plain object */
const issue=id=>{const a=source.indexOf(`{id:'${id}'`);assert(a>=0,id);const b=source.indexOf(']},\n',a);return vm.runInNewContext('('+source.slice(a,b+2)+')',{});};

test('an account for everyone costs no Prosperity, and leaving people unbanked gains none',()=>{
  for(const [id,o] of [['peoples-bank',0],['peoples-bank',2],['trd-cash-refused',2],['m1-remittances',1]]){
    const e=issue(id).o[o].e;assert((e.wealth||0)>=1,`${id}:${o} raises Prosperity`);assert((e.econ||0)>=-2,`${id}:${o} costs at most 2 Economic Freedom`);}
  const right=issue('debanked').o[0].e;assert(!(right.wealth<0)&&right.econ>=-1,'an account as a right costs at most 1 Economic Freedom');
  assert(!(issue('peoples-bank').o[1].e.wealth>0),'“the unbanked can use cash” gains no Prosperity');
});

test('the People’s Bank law gives a little work and costs the currency 3, in the game and the currency job alike',()=>{
  assert(/const EDW_LAW_JOBS=\{[^}]*\bpeoplesBank:-0\.2\b/.test(source),'it takes 0.2 points off unemployment');
  assert(source.includes("-(p.peoplesBank?3:0)")&&source.includes("['peoplesBank','Subtracts 3 from monetary credibility.']"),'the game');
  assert(readFileSync(new URL('../jobs/fx/engine.mjs',import.meta.url),'utf8').includes('- (I.pbank ? 3 : 0)'),'the currency job');
  assert(/the People’s Bank helps a little/.test(source),'Help › Works says so');
});

function sandbox(forecast){
  const code=[block('const STATS = {','\n};'),block('const POLICIES = {','\n};'),block('const EDW_JOBS={','};'),block('const EDW_LAW_JOBS=','};'),
    gameFn('list'),'let edwForecast=function(R,n){return FC.h;};',sec,'this.X={bkWhy,bkWhyParts,edwForecast};'].join('\n');
  const ctx=vm.createContext({FC:{h:forecast||''},esc:s=>String(s),cap1:s=>s[0].toUpperCase()+s.slice(1)});
  vm.runInContext(code,ctx);return ctx.X;
}
const unemp=new Function('clamp',gameFn('unempOf')+';return unempOf;')((v,a,b)=>Math.max(a,Math.min(b,v)));

test('the result page names what moved unemployment, and only when the parts add up',()=>{
  const X=sandbox();
  /* the People’s Bank at the post office: Economic Freedom −2, Prosperity +1, the law */
  const before={econ:50,wealth:50,tax:30},after={econ:48,wealth:51,tax:31.2};
  const R={id:'peoples-bank',o:0,before,after,enacted:['peoplesBank'],repealed:[],jobs:{a:unemp(before,{}),b:unemp(after,{peoplesBank:true})-0.2}};
  assert.equal(X.bkWhy(R),'Why: Economic Freedom −2.0 added 0.12 points, Prosperity +1.0 took off 0.05, and the People’s Bank took off 0.2. Unemployment follows Prosperity and Economic Freedom, and some laws, works and edicts add jobs (Help › Works, jobs and unemployment).');
  /* an answer that hires, with no figure moved */
  const H={id:'job-guarantee',o:0,before,after:before,enacted:[],repealed:[],jobs:{a:7.5,b:6.3}};
  assert.match(X.bkWhy(H),/^Why: the hiring this answer brings took off 1\.2 points\./);
  /* a law ended, and conscription keeps no article */
  const C={id:'x',o:0,before,after:before,enacted:[],repealed:['conscription'],jobs:{a:7.2,b:7.5}};
  assert.match(X.bkWhy(C),/^Why: the end of Conscription added 0\.3 points\./);
  /* a clamp at the bottom: the parts say −0.6, the figure moved 0.2, so no line */
  const L={id:'x',o:0,before:{econ:90,wealth:95,tax:30},after:{econ:100,wealth:95,tax:30},enacted:[],repealed:[],jobs:{a:1.2,b:1}};
  assert.equal(X.bkWhy(L),'');
  /* too small to show, or nothing to go on */
  assert.equal(X.bkWhy({...R,jobs:{a:7.5,b:7.49}}),'');assert.equal(X.bkWhy({before,after}),'');assert.equal(X.bkWhy(null),'');
});

test('the line goes straight after the adviser’s unemployment line, and nowhere when there is none',()=>{
  const fc='<section class="edw-fc"><ul><li>Output a year rises 2.6% now.</li><li>Unemployment 7.5% → 7.4% now.</li><li>At that level, unemployment lowers Happiness by about 0.4 a month.</li></ul></section>';
  const X=sandbox(fc),before={econ:50,wealth:50,tax:30},after={econ:48,wealth:51,tax:31.2};
  const R={id:'peoples-bank',o:0,before,after,enacted:['peoplesBank'],repealed:[],jobs:{a:7.5,b:7.37}};
  const h=X.edwForecast(R,{});
  assert.match(h,/<li>Unemployment 7\.5% → 7\.4% now\.<\/li><li class="bk-why">Why: Economic Freedom −2\.0 added 0\.12 points, .*?<\/li><li>At that level/);
  assert.equal(sandbox('<section><ul><li>Output a year rises 2.6% now.</li></ul></section>').edwForecast(R,{}),'<section><ul><li>Output a year rises 2.6% now.</li></ul></section>');
  assert.equal(sandbox('').edwForecast(R,{}),'');
});
