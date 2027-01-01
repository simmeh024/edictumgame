// Keep static fiction cached across code-only releases. Parse JavaScript rather than rewriting quoted
// source with a regex: escaped text stays identical, and predicates keep their original lexical scope.
//
// Three kinds of text file come out (build.py names them; docs/game-source.md › Story text after the first page):
//   - core (texts.<hash>.js): the regions' and computer nations' long texts, which the front page and the game's set-up
//     read. It loads before the game, as all the text did until 19 December 2026 (start-up idea 1).
//   - main (content.<hash>.js): the edicts' text, loaded once the game is running, so a first visit can play about
//     1.4 MB (brotli) sooner;
//   - one file per story (story-ws/-mc/-xm/-nu.<hash>.js: Willow Street, Mission Control, the Christmas letters, Nobody United), loaded only
//     when one of its texts is about to be shown (start-up idea 2).
// Until a file is in, each of its texts is an invisible placeholder (U+2063, eight zero-width digits, U+2063) that the
// game swaps for the text when the file arrives (game/parts/js/0005-late-texts.js). A file that is in before the
// game runs (a test, or a page that has it already) is used at once, so the game then sees plain text throughout.
//
// In the code, a table's texts are handed out in order (24 December 2026): the table's first text says its number,
// __edictumAt(1615), and the ones after it only __edictumNext(), which is the next number. Written out, 38,000 numbers
// that count up were 79 KB of game.js (brotli). It is right only where the texts are read once and in the order they are
// written, so a text in a condition or a class, or in a table that is not a statement of the game's own function, keeps
// its number, __edictumTexts[1615], which leaves the count alone.
import {parse} from 'acorn';
import {fileURLToPath} from 'node:url';
const CATALOGS=new Set(['ISSUES','GAT_ISSUES','GWY_ISSUES','RNO_ISSUES','MOF_ISSUES','ALN_ISSUES','ECN_ISSUES','PLT_ISSUES','NB_ISSUES','EV_ISSUES','MIX_ISSUES','WND_ISSUES','MUS_ISSUES','WRK_ISSUES','SPT_ISSUES','NS_ISSUES','DEP_ISSUES','SHOW_ISSUES','BRD_ISSUES','CHN_ISSUES','CRS_ISSUES','GMB_ISSUES','PT_ISSUES','PRD_ISSUES','NBR_ISSUES','HX_ISSUES','DRL_ISSUES','ISL_ISSUES','ISD_ISSUES','MN_ISSUES','WAR2_ISSUES','WAR3_ISSUES','CQ_ISSUES','CC_ISSUES','RSV_ISSUES','LND_ISSUES','SK_ISSUES','SK_GEN','WAC_ISSUES','GS_ISSUES','PP_ISSUES','PTY_ISSUES','SK_TX','WS_STORY','XM_STORY','NU_STORY','MC_STORY','REGIONS_EXTRA','NPCS_MER','NPC_VOICE','NPC_CULTURE','NPC_CITY_DEF','TX_CRS','TB_ISSUES','GR_ISSUES','AN_ISSUES','SN_ISSUES','BH_ISSUES','EC_ISSUES','CSG_ISSUES','GRU_ISSUES','MNY_ISSUES','ALY_ISSUES','LNU_ISSUES','JVE_ISSUES','SYS_ISSUES','IFX_ISSUES','GWS_ISSUES','DAM_ISSUES','SX_ISSUES','HAL_ISSUES']);
/* tables that are mostly words, not edicts (start-up ideas round two, 20 December 2026): their texts leave the game as
   the catalogues' do. Kept apart from the CATALOGS line, which tests read */
export const TEXT_TABLES=['GV_BRIEF','RS_DATA','COL_SETS','CX_EVENTS','TUT_LISTS','POLICIES','SCR_GEN','GWS_PH','MOF_PH','RNO_PH','RNO_SPOT','FL_KINDS','RS_LETTERS',
  'DIG_POOL','STA_DRAW','FD_TEXT','CX_NATION_EVENTS','HELP_SUM','TUT_GUIDES'];
/* not these, though they are big: COL_G is the collections' glyphs, SVG that colGlyph() fills with colours and keeps,
   so a placeholder kept there came back with fill="$b"; FKW's lines are "key|text" that code splits and caches
   (fkBankHas), so they must be readable from the first frame */
for(const t of TEXT_TABLES)CATALOGS.add(t);
/* which strings leave: every one of LONG characters or more, as until 20 December 2026; and from SHORT characters, one
   with a space in it, so prose goes and an id, a key, a colour or an address (one word) stays where code can match it */
export const LONG=80,SHORT=30;
export const movable=v=>v.length>=LONG||v.length>=SHORT&&/\s/.test(v);
/* read while the game sets itself up and by the front page: loaded before the game (texts.<hash>.js) */
export const CORE=new Set(['REGIONS_EXTRA','NPCS_MER','NPC_VOICE','NPC_CULTURE','NPC_CITY_DEF']);
/* a story's letters: a file each, loaded when one of its texts is first shown */
export const STORIES={WS_STORY:'ws',MC_STORY:'mc',XM_STORY:'xm',NU_STORY:'nu'};
/* the groups in id order: a text in two groups goes to the earlier (core before main before a story) */
export const GROUPS=['core','main','ws','mc','xm','nu'];
const RESERVED=new Set(['__edictumTexts','__edictumCore','__edictumLate','__edictumRoots','__edictumRootNames','__edictumPos','__edictumAt','__edictumNext']);
const FUNCTIONS=new Set(['FunctionExpression','FunctionDeclaration','ArrowFunctionExpression']);
/* what may skip a text beside it, or read it later or more than once: a text in one of these keeps its own number */
const UNSURE=new Set(['ConditionalExpression','LogicalExpression','ChainExpression','AssignmentPattern','ClassExpression','YieldExpression','AwaitExpression']);
const unsure=n=>UNSURE.has(n.type)||n.type==='AssignmentExpression'&&/^(\|\||&&|\?\?)=$/.test(n.operator);
/* the placeholder for text id i: U+2063, i in eight base-4 digits of zero-width characters, U+2063. Nothing shows on the
   page while it waits, and the game finds it again wherever it was copied (game/parts/js/0005-late-texts.js). */
export const DIGITS='\u200B\u200C\u200D\u2060';
export const mark=i=>{let s='';for(let k=0;k<8;k++){s=DIGITS[i&3]+s;i>>=2;}return '\u2063'+s+'\u2063';};
const MARK_SRC='i=>{let s="";for(let k=0;k<8;k++){s="\\u200B\\u200C\\u200D\\u2060"[i&3]+s;i>>=2;}return "\\u2063"+s+"\\u2063"}';
/* opts.audit: the game is told every top-level binding (with names) as a place a placeholder may have been copied to,
   so a test can find copies the usual list (rootNames) misses */
export function splitContent(source,opts={}){
  const tree=parse(source,{ecmaVersion:'latest'}),occ=[],edits=[];
  const children=(node,visit)=>{for(const value of Object.values(node))if(Array.isArray(value)){for(const x of value)if(x&&typeof x.type==='string')visit(x,node);}else if(value&&typeof value.type==='string')visit(value,node);};
  /* An edict's condition keeps its text as written beside it (reqSrc): the game reads which helpers a condition
     calls (geo, hasNb, leaderAge…), and minifying renames them. */
  const key=p=>p.type==='Property'&&!p.computed&&(p.key.name||p.key.value);
  function keepReqText(node){
    const req=node.properties.find(p=>key(p)==='req'&&FUNCTIONS.has(p.value.type));
    if(req&&!node.properties.some(p=>key(p)==='reqSrc'))edits.push({start:req.end,end:req.end,text:',reqSrc:'+JSON.stringify(source.slice(req.value.start,req.value.end))});
  }
  /* the tables declared by a statement of the game's own function (or of the script itself): those run once, in order */
  const game=gameBody(tree),ordered=new Set();
  for(const st of [...tree.body,...(game?game.body:[])])if(st.type==='VariableDeclaration')for(const d of st.declarations)ordered.add(d);
  let group='main',table=0,sure=false;
  function collect(node,parent){
    if(FUNCTIONS.has(node.type))return; // req() functions and other closures remain in the game.
    if(sure&&unsure(node)){sure=false;collect(node,parent);sure=true;return;}
    if(node.type==='ObjectExpression')keepReqText(node);
    if(node.type==='TemplateLiteral'&&(node.expressions.length||parent?.type==='TaggedTemplateExpression'))return;
    const value=node.type==='Literal'&&typeof node.value==='string'?node.value:
      node.type==='TemplateLiteral'&&node.expressions.length===0?node.quasis[0].value.cooked:null;
    if(typeof value==='string'&&movable(value)&&!(parent?.type==='Property'&&parent.key===node)){
      const e={start:node.start,end:node.end,text:null,value};edits.push(e);occ.push({e,group,table,sure});return;
    }
    children(node,collect);
  }
  function visit(node){
    /* the game may read these (0005-late-texts.js does), but never declare one of its own */
    if((node.type==='VariableDeclarator'||node.type==='FunctionDeclaration'||node.type==='ClassDeclaration')&&node.id&&node.id.type==='Identifier'&&RESERVED.has(node.id.name)||
      FUNCTIONS.has(node.type)&&node.params.some(p=>p.type==='Identifier'&&RESERVED.has(p.name)))
      throw new Error('Reserved content-table identifier is already used: '+(node.id&&node.id.name||'a parameter'));
    if(node.type==='VariableDeclarator'&&CATALOGS.has(node.id.name)&&node.init){
      group=CORE.has(node.id.name)?'core':STORIES[node.id.name]||'main';table++;sure=ordered.has(node);collect(node.init,null);return;}
    children(node,visit);
  }
  visit(tree);
  /* each text once, in the earliest group it is used in; ids run group after group in GROUPS order */
  const best=new Map();
  for(const {e,group:g} of occ){const was=best.get(e.value);if(was===undefined||GROUPS.indexOf(g)<GROUPS.indexOf(was))best.set(e.value,g);}
  const byGroup=Object.fromEntries(GROUPS.map(g=>[g,[]])),seen=new Set(),id=new Map();
  for(const {e} of occ){if(seen.has(e.value))continue;seen.add(e.value);byGroup[best.get(e.value)].push(e.value);}
  const ranges={};let n=0;
  for(const g of GROUPS){ranges[g]=[n,n+byGroup[g].length];byGroup[g].forEach((v,i)=>id.set(v,n+i));n+=byGroup[g].length;}
  let was=0,next=-1;
  for(const {e,table:t,sure:ok} of occ){
    const i=id.get(e.value);if(t!==was){was=t;next=-1;}
    if(!ok){e.text='__edictumTexts['+i+']';continue;}
    e.text=i===next?'__edictumNext()':'__edictumAt('+i+')';next=i+1;
  }
  /* where a placeholder can be once the game has set itself up (rootNames) */
  const roots=rootNames(tree,opts.audit);
  // Join the pieces once: splicing each edit into the whole script copied it 13,000 times (about a minute).
  const parts=[];let at=0;
  for(const edit of edits.sort((a,b)=>a.start-b.start)){parts.push(source.slice(at,edit.start),edit.text);at=edit.end;}
  parts.push(source.slice(at));
  let code=parts.join('');
  if(roots.body){
    /* inside the game's function, so the list reaches its bindings; a function declaration, so it is there even if the
       game stops setting itself up early. Every edit is inside that function, before its closing brace. */
    const end=roots.body.end-1+code.length-source.length;
    code=code.slice(0,end)+'\nfunction __edictumRoots(){return ['+roots.names.join(',')+'];}'+
      (opts.audit?'\nfunction __edictumRootNames(){return '+JSON.stringify(roots.names)+';}':'')+'\n'+code.slice(end);
  }
  const late=GROUPS.slice(1).filter(g=>byGroup[g].length).map(g=>[g,...ranges[g]]);
  code='(()=>{const __edictumCore=window.__edictum&&window.__edictum.texts;'+
    'if(!Array.isArray(__edictumCore)||__edictumCore.length!=='+ranges.core[1]+'){if(window.__edictum&&window.__edictum.bootError)window.__edictum.bootError();return;}\n'+
    'const __edictumLate={g:'+JSON.stringify(late)+',m:'+MARK_SRC+',done:{}},__edictumTexts=__edictumCore.slice();\n'+
    '{const L=window.__edictum.lt||[];for(const [k,a,b] of __edictumLate.g){const x=L.find(y=>y&&y[0]===k&&y[1]===a&&Array.isArray(y[2])&&y[2].length===b-a);'+
    'for(let i=a;i<b;i++)__edictumTexts[i]=x?x[2][i-a]:__edictumLate.m(i);if(x)__edictumLate.done[k]=1;}}\n'+
    'let __edictumPos=0;const __edictumAt=i=>(__edictumPos=i+1,__edictumTexts[i]),__edictumNext=()=>__edictumTexts[__edictumPos++];\n'+
    code+'\n})();';
  const files={};
  for(const [g,a] of late)files[g]='(function(E){(E.lt=E.lt||[]).push('+JSON.stringify([g,a,byGroup[g]])+');if(E.ltIn)E.ltIn();})(window.__edictum=window.__edictum||{});';
  const content='window.__edictum.texts=Object.freeze('+JSON.stringify(byGroup.core)+');';
  return {code,content,late:files,ranges,roots:roots.names,count:n,
    /* every text file in load order: what a test runs before the code to see the game as it is once all have arrived */
    full:[content,...Object.values(files)].join('\n')};
}
/* the body of the function the whole game is in, if the script is one */
function gameBody(tree){
  const top=tree.body.find(s=>s.type==='ExpressionStatement'&&s.expression.type==='CallExpression'&&
    FUNCTIONS.has(s.expression.callee.type)&&s.expression.callee.body.type==='BlockStatement');
  return top?top.expression.callee.body:null;
}
/* Where a placeholder can be once the game has set itself up: every top-level binding of the game's function that an
   initialising statement mentioning a late catalogue also mentions (ISSUE_BY_ID, XM_KEYS…), and every binding those
   mention in turn, plus S, the game's state. With audit, every top-level binding that is not a function. */
function rootNames(tree,audit){
  const body=gameBody(tree),data=new Set();
  if(!body)return {names:[],body:null};
  const FN=new Set(['FunctionExpression','ArrowFunctionExpression','ClassExpression']);
  const names=(p,out)=>{if(!p)return;if(p.type==='Identifier')out.push(p.name);else if(p.type==='ObjectPattern')p.properties.forEach(x=>names(x.value||x.argument,out));
    else if(p.type==='ArrayPattern')p.elements.forEach(x=>names(x,out));else if(p.type==='RestElement')names(p.argument,out);else if(p.type==='AssignmentPattern')names(p.left,out);};
  for(const st of body.body)if(st.type==='VariableDeclaration')for(const d of st.declarations){
    if(d.init&&FN.has(d.init.type))continue;const out=[];names(d.id,out);out.forEach(x=>data.add(x));}
  if(audit)return {names:[...data],body};
  /* for each initialising statement, the identifiers it mentions (its callbacks included: XM_STORY.ch.map(c=>c.k) runs
     now) and the ones it can put a value into: a declared name, the root of an assignment's left side, or the object of
     a push, unshift, splice, set, add or Object.assign */
  const stmts=[],PUT=new Set(['push','unshift','splice','set','add','concat']);
  const root=n=>{while(n&&(n.type==='MemberExpression'||n.type==='ChainExpression'))n=n.type==='ChainExpression'?n.expression:n.object;return n&&n.type==='Identifier'?n.name:null;};
  for(const st of body.body){
    if(st.type==='FunctionDeclaration'||st.type==='ClassDeclaration')continue;
    if(st.type==='VariableDeclaration'&&st.declarations.every(d=>d.init&&FN.has(d.init.type)))continue;
    const ids=new Set(),puts=new Set();
    const walk=n=>{if(n.type==='Identifier')ids.add(n.name);
      if(n.type==='VariableDeclarator'){const out=[];names(n.id,out);out.forEach(x=>puts.add(x));}
      if(n.type==='AssignmentExpression'){const r=root(n.left);if(r)puts.add(r);}
      if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'){const m=n.callee.property&&(n.callee.property.name||n.callee.property.value);
        if(PUT.has(m)){const r=root(n.callee.object);if(r)puts.add(r);}
        if(m==='assign'&&root(n.callee.object)==='Object'&&n.arguments[0]){const r=root(n.arguments[0]);if(r)puts.add(r);}}
      for(const v of Object.values(n))if(Array.isArray(v)){for(const x of v)if(x&&typeof x.type==='string')walk(x);}else if(v&&typeof v.type==='string')walk(v);};
    walk(st);stmts.push({ids,puts});
  }
  const hot=new Set([...CATALOGS].filter(x=>data.has(x)&&!CORE.has(x)));
  for(let grew=true;grew;){grew=false;
    for(const {ids,puts} of stmts){let touches=false;for(const x of ids)if(hot.has(x)){touches=true;break;}
      if(!touches)continue;for(const x of puts)if(data.has(x)&&!hot.has(x)&&!CORE.has(x)){hot.add(x);grew=true;}}}
  if(data.has('S'))hot.add('S');
  return {names:[...hot].sort(),body};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  process.stdin.setEncoding('utf8'); // Keep Unicode characters intact across input-buffer boundaries.
  let source='';for await(const chunk of process.stdin)source+=chunk;
  process.stdout.write(JSON.stringify(splitContent(source,{audit:process.argv.includes('--audit')})));
}
