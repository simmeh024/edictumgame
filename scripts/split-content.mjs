// Keep static fiction cached across code-only releases. Parse JavaScript rather than rewriting quoted
// source with a regex: escaped text stays identical, and predicates keep their original lexical scope.
import {parse} from 'acorn';
import {fileURLToPath} from 'node:url';
const CATALOGS=new Set(['ISSUES','PLT_ISSUES','NB_ISSUES','EV_ISSUES','MIX_ISSUES','WND_ISSUES','MUS_ISSUES','WRK_ISSUES','SPT_ISSUES','NS_ISSUES','DEP_ISSUES','SHOW_ISSUES','BRD_ISSUES','CHN_ISSUES','CRS_ISSUES','GMB_ISSUES','PT_ISSUES','PRD_ISSUES','NBR_ISSUES','HX_ISSUES','DRL_ISSUES','ISL_ISSUES','ISD_ISSUES','MN_ISSUES','WAR2_ISSUES','WAR3_ISSUES','CQ_ISSUES','CC_ISSUES','RSV_ISSUES','LND_ISSUES','SK_ISSUES','SK_GEN','WAC_ISSUES','GS_ISSUES','PP_ISSUES','PTY_ISSUES','SK_TX','WS_STORY','XM_STORY','MC_STORY','REGIONS_EXTRA','NPCS_MER','NPC_VOICE','NPC_CULTURE','NPC_CITY_DEF','TX_CRS','TB_ISSUES','GR_ISSUES','AN_ISSUES','SN_ISSUES','BH_ISSUES','EC_ISSUES','CSG_ISSUES','GRU_ISSUES','MNY_ISSUES','ALY_ISSUES','LNU_ISSUES','JVE_ISSUES','SYS_ISSUES']);
const FUNCTIONS=new Set(['FunctionExpression','FunctionDeclaration','ArrowFunctionExpression']);
export function splitContent(source){
  const tree=parse(source,{ecmaVersion:'latest'}),texts=[],index=new Map(),edits=[];
  const children=(node,visit)=>{for(const value of Object.values(node))if(Array.isArray(value)){for(const x of value)if(x&&typeof x.type==='string')visit(x,node);}else if(value&&typeof value.type==='string')visit(value,node);};
  /* An edict's condition keeps its text as written beside it (reqSrc): the game reads which helpers a condition
     calls (geo, hasNb, leaderAge…), and minifying renames them. */
  const key=p=>p.type==='Property'&&!p.computed&&(p.key.name||p.key.value);
  function keepReqText(node){
    const req=node.properties.find(p=>key(p)==='req'&&FUNCTIONS.has(p.value.type));
    if(req&&!node.properties.some(p=>key(p)==='reqSrc'))edits.push({start:req.end,end:req.end,text:',reqSrc:'+JSON.stringify(source.slice(req.value.start,req.value.end))});
  }
  function collect(node,parent){
    if(FUNCTIONS.has(node.type))return; // req() functions and other closures remain in the game.
    if(node.type==='ObjectExpression')keepReqText(node);
    if(node.type==='TemplateLiteral'&&(node.expressions.length||parent?.type==='TaggedTemplateExpression'))return;
    const value=node.type==='Literal'&&typeof node.value==='string'?node.value:
      node.type==='TemplateLiteral'&&node.expressions.length===0?node.quasis[0].value.cooked:null;
    if(typeof value==='string'&&value.length>=80&&!(parent?.type==='Property'&&parent.key===node)){
      let id=index.get(value);if(id===undefined){id=texts.length;index.set(value,id);texts.push(value);}
      edits.push({start:node.start,end:node.end,text:'__edictumTexts['+id+']'});return;
    }
    children(node,collect);
  }
  function visit(node){
    if(node.type==='Identifier'&&node.name==='__edictumTexts')throw new Error('Reserved content-table identifier is already used');
    if(node.type==='VariableDeclarator'&&CATALOGS.has(node.id.name)&&node.init){collect(node.init,null);return;}
    children(node,visit);
  }
  visit(tree);
  // Join the pieces once: splicing each edit into the whole script copied it 13,000 times (about a minute).
  const parts=[];let at=0;
  for(const edit of edits.sort((a,b)=>a.start-b.start)){parts.push(source.slice(at,edit.start),edit.text);at=edit.end;}
  parts.push(source.slice(at));
  let code=parts.join('');
  code='(()=>{const __edictumTexts=window.__edictum&&window.__edictum.texts;'+
    'if(!Array.isArray(__edictumTexts)){if(window.__edictum&&window.__edictum.bootError)window.__edictum.bootError();return;}\n'+code+'\n})();';
  return {code,content:'window.__edictum.texts=Object.freeze('+JSON.stringify(texts)+');',count:texts.length};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  process.stdin.setEncoding('utf8'); // Keep Unicode characters intact across input-buffer boundaries.
  let source='';for await(const chunk of process.stdin)source+=chunk;
  process.stdout.write(JSON.stringify(splitContent(source)));
}
