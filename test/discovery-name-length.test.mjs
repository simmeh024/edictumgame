import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
const section=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const code=section('const SITE_NAME_MAX=', 'function siteTerr(')+
  section('function cleanName(', '/* ───────── the Expeditions page')+
  section('function siteNameForm(', '/* a stable element id');

function game(kind, nation, word='Karrow'){
  const S={nation,expShow:{s:0},siteName:'',siteEdit:null};
  const ctx=vm.createContext({S,SITES:[{k:'site',x:word}],SITE_KINDS:{site:kind},REGION:'Reach',
    esc:String,siteName:()=>'',clone:structuredClone,commit:n=>{S.nation=n;},
    discMemo:{},render(){},redrawMaps(){},toast(){}});
  vm.runInContext(code+'\nthis.api={siteDefault,siteNameForm,nameSite,cleanName};',ctx);
  return {S,...ctx.api};
}

test('only suggestions that save intact are offered, including the 40-character boundary',()=>{
  const g=game({n:'Sunken temple',dn:'the Sunken Temple of {X}'},
    {name:'The Wandering Isles',ruler:'Queen Extraordinarilylongname',disc:[{s:0,f:1}]});
  const html=g.siteNameForm(0);
  const names=[...html.matchAll(/data-act="site-sug" data-v="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(names,['the Sunken Temple of Karrow','the Sunken Temple of The Wandering Isles']);
  for(const name of names){g.nameSite(0,name);assert.equal(g.S.nation.disc[0].nm,name);}
  assert.match(html,/maxlength="40"/);
});

test('an unusually long generated default uses a complete shorter name',()=>{
  const g=game({n:'Petrified forest',dn:'the Petrified Forest of {X}'},
    {name:'Nation',ruler:'Leader',disc:[{s:0,f:1}]},'Thalardyyextended');
  assert.equal(g.siteDefault(0),'Thalardyyextended Petrified forest');
  assert.equal(g.cleanName(g.siteDefault(0)),g.siteDefault(0));
  g.nameSite(0,g.siteDefault(0));
  assert.equal(g.S.nation.disc[0].nm,'Thalardyyextended Petrified forest');
});
