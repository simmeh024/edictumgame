import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {parse} from 'acorn';
import {splitContent,mark,CORE,STORIES,TEXT_TABLES,movable} from '../scripts/split-content.mjs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import { gameSource } from '../game/source.mjs';
const LONG='A long story with accents: naïve, forêt, € and 🦁. '.repeat(4);
const run=(source,content)=>{
  const ctx=vm.createContext({});ctx.window=ctx;ctx.__edictum={bootError:()=>{ctx.failed=true;}};
  if(content)vm.runInContext(content,ctx);vm.runInContext(source,ctx);return ctx;
};
test('catalog text preserves escapes, Unicode, templates and private predicate closures',()=>{
  const src=`(()=>{const helper=n=>n+1;const ISSUES=[{q:${JSON.stringify(LONG+'\n"quoted" \\')},t:\`${LONG}\`,req:n=>helper(n),key:${JSON.stringify(LONG)}}];const later=n=>n*2;window.result={q:ISSUES[0].q,t:ISSUES[0].t,key:ISSUES[0].key,answer:ISSUES[0].req(later(3))};})();`;
  const split=splitContent(src),a=run(src),b=run(split.code,split.full);
  assert.deepEqual(JSON.parse(JSON.stringify(a.result)),JSON.parse(JSON.stringify(b.result)));
  assert.equal(split.count,2);assert.ok(Object.isFrozen(b.__edictum.texts));
});
test('code-only updates retain the exact cached content file; story-only updates can retain code',()=>{
  const src=`(()=>{const ISSUES=[{q:${JSON.stringify(LONG)}}];window.result=1;})();`;
  const a=splitContent(src),b=splitContent(src.replace('result=1','result=2')),c=splitContent(src.replace('naïve','clever'));
  assert.equal(a.late.main,b.late.main);assert.equal(a.content,b.content);assert.notEqual(a.code,b.code);
  assert.notEqual(a.late.main,c.late.main);assert.equal(a.code,c.code);
});

test('the build CLI preserves Unicode when a multibyte character crosses input buffers',async()=>{
  const story=LONG.repeat(4),source=`const ISSUES=[{q:${JSON.stringify(story)}}];`,input=Buffer.from(source),cut=input.indexOf(Buffer.from('ï'))+1;
  assert.ok(cut>0);
  const child=spawn(process.execPath,[fileURLToPath(new URL('../scripts/split-content.mjs',import.meta.url))],{stdio:['pipe','pipe','pipe']});
  const output=[],stderr=[];child.stdout.on('data',b=>output.push(b));child.stderr.on('data',b=>stderr.push(b));
  const exited=new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',resolve);});
  await delay(250);child.stdin.write(input.subarray(0,cut));await delay(100);child.stdin.end(input.subarray(cut));
  assert.equal(await exited,0,Buffer.concat(stderr).toString());
  const result=JSON.parse(Buffer.concat(output).toString());
  assert.equal(result.content,splitContent(source).content);assert.deepEqual(result.late,splitContent(source).late);
});
test('text in predicates, computed templates and ordinary UI code is left in its original scope',()=>{
  const src=`(()=>{const helper=()=>${JSON.stringify(LONG)};const ISSUES=[{req:n=>helper()+${JSON.stringify(LONG)},q:\`value \${helper()}\`,raw:String.raw\`${LONG}\\n\`}];window.result=ISSUES[0].req(1)+ISSUES[0].q+ISSUES[0].raw;})();`;
  const a=splitContent(src);assert.equal(a.count,0);
  assert.equal(run(src).result,run(a.code,a.full).result);
});
test('missing content stops safely before the game runs',()=>{
  const split=splitContent(`const ISSUES=[{q:${JSON.stringify(LONG)}}];window.result='started';`),ctx=run(split.code);
  assert.equal(ctx.failed,true);assert.equal(ctx.result,undefined);
});
test('all production predicates remain byte-for-byte unchanged by content extraction',()=>{
  const html=gameSource(),source=html.match(/<script>([\s\S]*)<\/script>\s*$/)[1],split=splitContent(source);
  const functions=src=>{const out=[],walk=n=>{if(['FunctionExpression','ArrowFunctionExpression','FunctionDeclaration'].includes(n.type))out.push(src.slice(n.start,n.end));for(const v of Object.values(n))if(Array.isArray(v)){for(const x of v)if(x&&typeof x.type==='string')walk(x);}else if(v&&typeof v.type==='string')walk(v);};walk(parse(src,{ecmaVersion:'latest'}));return out;};
  // The outer game function contains the edited catalogs; compare its leaf functions instead.
  /* the wrapper split-content adds (its placeholders and the files already in) and the list of where placeholders can be
     copied to (__edictumRoots) are its own */
  const own=s=>s.startsWith('()=>{const __edictumCore=')||s.startsWith('i=>{let s="";')||s.startsWith('y=>y&&y[0]===k')||/^function __edictumRoot/.test(s);
  const leaves=xs=>xs.filter(s=>!s.includes('const ISSUES = [')&&!own(s));
  assert.deepEqual(leaves(functions(source)),leaves(functions(split.code)));
  assert.ok(split.count>2000,'a substantial story catalog is cached separately');
});

/* Story text after the first page (19 December 2026, start-up ideas 1 and 2): the regions' and computer nations' texts
   load before the game; the edicts' and each story's after it, as invisible placeholders until they arrive
   (game/parts/js/0005-late-texts.js). */
const STORY=`(()=>{const REGIONS_EXTRA=[{d:${JSON.stringify('Region: '+LONG)}}];const ISSUES=[{q:${JSON.stringify('Edict: '+LONG)}}];
  const WS_STORY={a:${JSON.stringify('Willow: '+LONG)}};const XM_STORY={a:${JSON.stringify('Christmas: '+LONG)},b:${JSON.stringify('Edict: '+LONG)}};
  const COPY=[ISSUES[0].q];window.result={r:REGIONS_EXTRA[0].d,q:ISSUES[0].q,ws:WS_STORY.a,xm:XM_STORY.a,both:XM_STORY.b,copy:COPY[0],roots:typeof __edictumRoots==='function'?__edictumRoots().length:-1};})();`;
test('core text loads before the game, the edicts’ after it, and each story’s in a file of its own',()=>{
  const split=splitContent(STORY);
  assert.deepEqual(Object.keys(split.late).sort(),['main','ws','xm']);
  assert.deepEqual(split.ranges,{core:[0,1],main:[1,2],ws:[2,3],mc:[3,3],xm:[3,4]});
  assert.ok(split.content.includes('Region: '),'the region text is in the file loaded before the game');
  assert.ok(split.late.main.includes('Edict: ')&&!split.late.xm.includes('Edict: '),'a text also used by a story goes with the edicts, once');
  assert.ok(split.late.ws.includes('Willow: ')&&split.late.xm.includes('Christmas: '));
  for(const [k,v] of Object.entries(STORIES))assert.ok(split.late[v]||k==='MC_STORY');
  assert.ok(CORE.has('REGIONS_EXTRA')&&CORE.has('NPCS_MER'));
});
test('until its file is in, a late text is an invisible placeholder; a file in before the game is used at once',()=>{
  const split=splitContent(STORY),late=run(split.code,split.content).result,all=run(split.code,split.full).result,plain=run(STORY).result;
  assert.equal(late.r,plain.r,'the region text is there from the start');
  assert.equal(late.q,mark(1));assert.equal(late.ws,mark(2));assert.equal(late.xm,mark(3));assert.equal(late.copy,mark(1));
  assert.match(late.q,/^\u2063[\u200B\u200C\u200D\u2060]{8}\u2063$/,'nothing a reader would see');
  assert.deepEqual({...all,roots:0},{...plain,roots:0});
  assert.equal(all.roots,4,'ISSUES, WS_STORY, XM_STORY and COPY, which their start-up fills (not REGIONS_EXTRA, a core catalogue)');
  const only=run(split.code,split.content+'\n'+split.late.ws).result;assert.equal(only.ws,plain.ws);assert.equal(only.q,mark(1));
});
test('a file from another build is not taken: its texts would not match the numbers in the code',()=>{
  const split=splitContent(STORY),other=splitContent(STORY.replace('Region: ','Region, ')+'\n;');
  const wrong=split.late.main.replace('["main",1,','["main",2,');
  assert.equal(run(split.code,split.content+'\n'+wrong).result.q,mark(1));
  assert.equal(other.ranges.main[0],1);
});
test('the real game: about 2,000 core texts, the edicts’ and every story’s late, and the places placeholders are copied to listed',()=>{
  const html=gameSource(),source=html.match(/<script>([\s\S]*)<\/script>\s*$/)[1],split=splitContent(source);
  const {core,main,ws,mc,xm}=split.ranges;
  /* since 20 December 2026 prose of 30 characters or more goes too (movable), which took the core from about 400 to 2,000 */
  assert.ok(core[1]>1000&&core[1]<3000,'core texts: '+core[1]);
  assert.ok(main[1]-main[0]>15000&&ws[1]-ws[0]>1000&&mc[1]-mc[0]>500&&xm[1]-xm[0]>100,JSON.stringify(split.ranges));
  assert.ok(split.content.length<200e3,'what loads before play stays small: '+split.content.length);
  /* where the game's start-up copies late text: found with an audit build (LATE_AUDIT=1), 19 December 2026 */
  for(const n of ['S','ISSUES','ISSUE_BY_ID','ISSUES_RANDOM','NPC_NATIONS','FKW','SK_TX','SK_GEN_BY','XM_KEYS'])assert.ok(split.roots.includes(n),n);
  for(const n of CORE)assert.ok(!split.roots.includes(n),n+' holds no placeholder');
  assert.match(split.code,/\nfunction __edictumRoots\(\)\{return \[/);
});

test('prose of 30 characters or more leaves the game, a one-word value of any length stays, and the word tables join',()=>{
  assert.equal(movable('The Assembly sits again at dawn.'),true);           // 32 characters, words
  assert.equal(movable('Short words only here'),false);                    // under 30
  assert.equal(movable('rgc-assembly-notice-board-second-row'),false);     // one word: code may match it
  assert.equal(movable('x'.repeat(80)),true);                              // 80 and over goes as before 20 December
  for(const t of ['POLICIES','GV_BRIEF','RS_DATA','COL_SETS','CX_EVENTS','TUT_LISTS','HELP_SUM'])assert.ok(TEXT_TABLES.includes(t),t);
  /* COL_G's glyphs are filled and kept in a memo, FKW's "key|text" lines are split and cached: both stay in the game */
  for(const t of ['COL_G','FKW'])assert.ok(!TEXT_TABLES.includes(t),t);
  const r=splitContent("const POLICIES={tax:['Flat tax','A single rate for every citizen, rich or poor.','fin']};const k='policy-flat-tax-for-every-citizen-rich';");
  assert.match(r.code,/'Flat tax'/);
  assert.match(r.code,/'fin'/);
  assert.doesNotMatch(r.code,/A single rate/);
  assert.match(r.code,/policy-flat-tax-for-every-citizen-rich/);
});
