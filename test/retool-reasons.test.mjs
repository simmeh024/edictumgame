import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src=gameSource();
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i);return src.slice(i,j);};
function game(problem,stock,open=true){
  const n={},ct={id:'c1',nm:'Ashford'},b={k:'factory'},S={nation:n,tierPick:open?'c1:factory':null,cityMsg:''};let renders=0;
  const ctx=vm.createContext({S,CX_UG_MAX:5,TIER_ROMAN:['','I','II'],BUILDINGS:{factory:{n:'Factory'}},
    bTierNext:()=>2,bTierFrom:()=>5,cxTier:()=>({t:1}),cxUps:()=>5,bTier:()=>({n:'Industrial Works',lines:{steel:{n:'Steelworks',d:'Makes steel.'}}}),
    tierQuote:()=>({cost:{iron:10,goods:5},hours:24}),stockNow:()=>stock,tierProblem:()=>problem,lacking:(cost,st)=>Object.keys(cost).filter(k=>cost[k]>(st[k]||0)).map(k=>(cost[k]-(st[k]||0))+' '+k),list:a=>a.join(' and '),
    tierUgWords:()=> 'each twice as much',tierA:s=>'a '+s,costText:()=> '10 iron and 5 goods',esc:String,
    cxHeld:()=>ct,render:()=>{renders++;},Date});
  vm.runInContext(cut('function tierStart(cid,k,ln){','\nfunction tierStop(')+'\n'+cut('function tierBits(ct,k,b,e,now){',"\n/* What's next suggests"),ctx);
  return {ctx,S,html:ctx.tierBits(ct,'factory',b,{},100),renders:()=>renders};
}

test('missing materials are shown before and after expanding the retool choices',()=>{
  for(const open of [false,true]){const {html}=game('You need 3 iron more.',{iron:7,goods:5},open);assert.match(html,/class="tier-why"[^>]*>You need 3 iron more/);
    if(open){assert.match(html,/aria-disabled="true" aria-describedby="tier-why-c1-factory"/);assert.doesNotMatch(html,/data-act="tier-go"[^>]*\sdisabled/);}}
});

test('a busy crew and missing materials are both explained and still block the action',()=>{
  const g=game('The builders are upgrading the Farm first.',{iron:7,goods:0});
  assert.match(g.html,/The builders are upgrading the Farm first\. You need 3 iron and 5 goods more\./);
  g.ctx.tierStart('c1','factory','steel');assert.match(g.S.cityMsg,/builders are upgrading/);assert.equal(g.renders(),1);
});

test('an available retool has no disabled state or blocking explanation',()=>{
  const {html}=game(null,{iron:10,goods:5});assert.doesNotMatch(html,/tier-why|aria-disabled/);assert.match(html,/data-act="tier-go"/);
});
