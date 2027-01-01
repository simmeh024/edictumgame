// Lazy sections (scripts/lazy-split.mjs, build.py lazy_sections; docs/game-source.md › Lazy sections): code the parts mark
// /*@lazy <name>*/ … /*@lazy-end*/ leaves the game for a lazy page of its own. These tests run the split on a small
// game and on the real one: what moves, what stays, the stand-ins, and that the file and the game still fit together.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { parse } from 'acorn';
import { lazySplit } from '../scripts/lazy-split.mjs';
import { buildSource } from '../scripts/lazy-default.mjs';

/* a small game: the loader's three names, a page that stays, and a section with a page of its own */
const game = body => `const NORM_HOOKS=[];
(function(){
'use strict';
const S={view:'home',n:0};let drawn=0;const out=[];
function render(){drawn++;}
const esc=s=>String(s);
const VIEWS={};
const LZ_API=Object.create(null),LZ={mods:Object.create(null)};
function lzMod(name){return LZ.mods[name]||null;}
function lzWait(name,label){return 'Loading '+label;}
let ROUND=1;function nextRound(){ROUND++;}
${body}
window.T={S,VIEWS,LZ,LZ_API,out,nextRound,get drawn(){return drawn;}};
})();`;
const REGION_ONLY = `/*@lazy staff*/\nfunction dkOnly(){return 1;}\n/*@lazy-end*/`;
const SECTION = `/*@lazy staff*/
const DESK={rows:[1,2,3]};
const DK_COLS=['a'];
DK_COLS.push('b');
function dkRow(r){return '<li>'+esc(r)+'</li>';}
/*@lazy-view*/function deskView(){return '<ul>'+DESK.rows.map(dkRow).join('')+'</ul>'+DK_COLS.join('')+' round '+ROUND;}
deskView=(f=>function(){return '['+f.apply(this,arguments)+']';})(deskView);
document.addEventListener('click',e=>{if(e.act==='dk-add'){DESK.rows.push(DESK.rows.length+1);render();}});
VIEWS.desk=()=>deskView();
function dkCount(){return DESK.rows.length;}
/*@lazy-end*/
function menu(){return 'Desk ('+dkCount()+')';}`;

function run(code, mods = {}) {
  const on = {};
  const ctx = vm.createContext({ document: { addEventListener: (t, f) => { (on[t] = on[t] || []).push(f); } }, console });
  ctx.window = ctx;
  vm.runInContext(code, ctx);
  for (const src of Object.values(mods)) vm.runInContext(src, ctx);
  const load = name => { ctx.T.LZ.mods[name] = ctx.window.EdictumLazy[name](ctx.T.LZ_API[name]()); };
  const click = act => (on.click || []).forEach(f => f({ act }));
  return { T: ctx.T, load, click, on, ctx };
}

test('a section\'s page moves to its file, and the game keeps a stand-in that draws it once the file is in', () => {
  const src = game(SECTION), whole = run(src), r = lazySplit(src), split = run(r.code, r.modules);
  assert.deepEqual(Object.keys(r.modules), ['staff']);
  assert.equal(whole.T.VIEWS.desk(), '[<ul><li>1</li><li>2</li><li>3</li></ul>ab round 1]');
  assert.equal(split.T.VIEWS.desk(), 'Loading this page', 'before the file is in');
  split.load('staff');
  assert.equal(split.T.VIEWS.desk(), whole.T.VIEWS.desk(), 'the same page, wrapper and the section\'s own push included');
  // the section's listener comes with the file, and works on the section's own state
  split.click('dk-add');
  assert.equal(split.T.VIEWS.desk(), '[<ul><li>1</li><li>2</li><li>3</li><li>4</li></ul>ab round 1]');
  assert.equal(split.T.drawn, 1);
  // ROUND is assigned again as the game runs: the file reads it through G, never an old copy
  split.T.nextRound();
  assert.match(split.T.VIEWS.desk(), /round 2\]$/);
  assert.match(r.modules.staff, /__lz\.ROUND/);
  assert.match(r.code, /get ROUND\(\)\{return ROUND\}/);
});

test('what the rest of the game uses stays in the game, with what it needs', () => {
  const src = game(SECTION), r = lazySplit(src), rep = r.report.staff;
  // menu() (outside the section) reads dkCount, which reads DESK: both stay, and the page's code reads DESK from what it is lent
  assert.match(r.code, /function dkCount\(\)/);
  assert.match(r.code, /const DESK=/);
  assert.ok(rep.kept.some(k => /^dkCount \(menu uses it\)/.test(k)), rep.kept.join(' | '));
  assert.doesNotMatch(r.code, /function dkRow/);
  assert.doesNotMatch(r.code, /DK_COLS/);
  // VIEWS.desk=… registers the page as the game starts: it stays, and the stand-in answers it
  assert.match(r.code, /VIEWS\.desk=\(\)=>deskView\(\)/);
  assert.ok(rep.kept.some(s => /^VIEWS\.desk.*as the game starts it touches what stays/.test(s)), rep.kept.join(' | '));
  assert.deepEqual(rep.views, ['deskView']);
  const split = run(r.code, r.modules); split.load('staff');
  assert.equal(split.T.VIEWS.desk(), '[<ul><li>1</li><li>2</li><li>3</li></ul>ab round 1]');
  assert.match(r.modules.staff, /const \{[^}]*\bDESK\b[^}]*\}=__lz;/);
});

test('a statement that touches what stays as the game starts stays, and so does what it writes', () => {
  const src = game(`/*@lazy staff*/
const PAGES=['a'];
S.n=PAGES.length;
function helper(){return 1;}
let MODE='x';
function setMode(m){MODE=m;}
/*@lazy-end*/
function useMode(){return MODE;}`);
  const r = lazySplit(src);
  assert.match(r.code, /S\.n=PAGES\.length/, 'S.n=… stays');
  assert.match(r.code, /const PAGES=/, 'and PAGES with it');
  assert.match(r.code, /let MODE=/);
  assert.match(r.code, /function setMode/, 'setMode writes MODE, which stays: so it stays');
  assert.doesNotMatch(r.code, /function helper/);
});

test('a section the game fetches at start ("after") is asked for as the game ends; the tests\' probes stay', () => {
  const src = game(`/*@lazy after*/
const NOTES=['a'];
function noteCount(){return NOTES.length;}
if(typeof window.EDICTUM_PROBE==='function')window.EDICTUM_PROBE.notes=noteCount;
document.addEventListener('click',e=>{if(e.act==='note')NOTES.push('b');});
/*@lazy-end*/`);
  const r = lazySplit(src);
  assert.match(r.code, /\nconst LZ_API=[^\n]*\nLZ_API\.after=\(\)=>\(\{[^\n]*\}\);\n/, 'what it is lent stands beside LZ_API: the first page is drawn before the script ends');
  assert.match(r.code, /\nlzLoad\("after"\)\.catch\(\(\)=>\{\}\);\n\}\)\(\);$/);
  assert.match(r.code, /EDICTUM_PROBE\.notes=noteCount/, 'the probe stays');
  assert.match(r.code, /function noteCount/, 'and what it reads');
  assert.match(r.modules.after, /addEventListener\('click'/, 'the listener goes');
  assert.doesNotMatch(lazySplit(game(REGION_ONLY)).code, /lzLoad\(/, 'any other section waits until a page asks');
});

test('a gathering section ("help") takes what every part adds to its lists, and the functions only it uses', () => {
  const src = game(`/*@lazy help*/
const HELP_EXT=[];
const HELP_SUM={a:'A'};
/*@lazy-view*/
function helpBody(){return HELP_EXT.map(h=>h.k+':'+h.body()+(HELP_SUM[h.k]||'')).join('|');}
/*@lazy-end*/
let N=1;
function bump(){N++;}
function ownText(){return 'own'+N;}
function shared(){return 'shared';}
HELP_EXT.push({k:'a',body:()=>ownText()+shared()});
{const h=HELP_EXT.find(x=>x.k==='a');if(h){const f=h.body;h.body=()=>f()+'!';}}
HELP_SUM.b='B';
/*@lazy after*/
HELP_EXT.push({k:'b',body:()=>'late'});
/*@lazy-end*/
VIEWS.help=()=>helpBody()+shared();out.push(bump);`), whole = run(src), r = lazySplit(src), split = run(r.code, r.modules), rep = r.report.help;
  assert.doesNotMatch(r.code, /HELP_EXT|HELP_SUM|function ownText/, 'nothing of it is left in the game');
  assert.match(r.code, /function shared/, 'what the game uses too stays');
  assert.deepEqual(rep.alone, ['ownText']); assert.deepEqual(rep.stuck, []);
  assert.equal(split.T.VIEWS.help(), 'Loading this pageshared');
  split.load('help'); split.T.out[0](); whole.T.out[0]();
  assert.equal(split.T.VIEWS.help(), whole.T.VIEWS.help()); assert.equal(split.T.VIEWS.help(), 'a:own2shared!A|b:lateBshared', 'in the order of the parts');
  // a statement that touches something else as the game starts holds the list in the game, and the report says so
  const held = lazySplit(game(`/*@lazy help*/
const HELP_EXT=[];
/*@lazy-view*/
function helpBody(){return HELP_EXT.length;}
function other(){return 1;}
/*@lazy-end*/
const TEXT='x';
HELP_EXT.push({k:'a',t:TEXT});
VIEWS.help=()=>helpBody();`));
  assert.match(held.code, /const HELP_EXT/); assert.match(held.report.help.stuck.join(), /HELP_EXT\.push.* touches TEXT/);
});

/* pages marked one by one (1 January 2027): the build finds out by itself what belongs to them */
test('a page marked alone takes what only such pages use, wherever it is written, and nothing else', () => {
  const src = game(`const HALLS=['a'];
function halls(){return HALLS.join('');}
HALLS.push('b');
function both(){return 'both';}
function row(x){return '<li>'+x+both()+'</li>';}
/*@lazy-page pages*/
function museumView(){return halls()+row(ROUND);}
museumView=(f=>function(){return '['+f()+']';})(museumView);
const TITLE='Space';
function startsIt(){return 1;}
/*@lazy-page pages*/
function spaceView(){return TITLE+row(2);}
VIEWS.museum=()=>museumView();VIEWS.space=()=>spaceView();
S.n=startsIt();
function nobody(){return museumView();}
if(typeof window.EDICTUM_PROBE==='function')window.EDICTUM_PROBE.t=()=>({TITLE});
/*@lazy after*/
museumView=(f=>function(){return f()+'!';})(museumView);
function late(){return row(3);}
document.addEventListener('click',e=>{if(e.act==='late')out.push(late());});
/*@lazy-end*/
out.push(both());`), whole = run(src), r = lazySplit(src), split = run('window=this;lzLoads=[];lzSoon=n=>lzLoads.push("soon "+n);lzLoad=n=>{lzLoads.push(n);return Promise.resolve();};' + r.code, r.modules), rep = r.report.pages;
  assert.deepEqual(rep.views, ['museumView', 'spaceView']);
  assert.doesNotMatch(r.code, /HALLS|function halls|museumView=/, 'the list, what adds to it, its reader and both wrappers went, the one in a default part as well');
  assert.match(r.code, /function both/); assert.match(r.code, /function row/, 'what the game or another file uses stays'); assert.match(r.code, /function startsIt/); assert.match(r.code, /const TITLE=/, 'and what a test looks at');
  assert.equal(rep.gathered, 7, 'the two pages, the list, its reader, what adds to it and the two wrappers'); assert.deepEqual([...split.ctx.lzLoads], ['after', 'soon pages'], 'fetched quietly, after what the first page uses');
  assert.equal(split.T.VIEWS.museum(), 'Loading this page'); split.load('pages');
  assert.equal(split.T.VIEWS.space(), 'Space<li>2both</li>');
  assert.equal(whole.T.VIEWS.museum(), '[ab<li>1both</li>]!'); assert.equal(split.T.VIEWS.museum(), whole.T.VIEWS.museum()); split.T.nextRound(); assert.equal(split.T.VIEWS.museum(), '[ab<li>2both</li>]!');
});
test('a marked page that must stay stops the build; two files never share; a mark stands right before a function', () => {
  assert.throws(() => lazySplit(game('let SEEN=0;\n/*@lazy-page pages*/\nfunction v(){SEEN++;return 1;}\nout.push(()=>SEEN);')), /v stays in the game, since it assigns SEEN/, 'a page that changes what the game reads');
  assert.throws(() => lazySplit(game('/*@lazy-page pages*/\nconst v=()=>1;')), /just before a function declaration/);
  assert.throws(() => lazySplit(game('/*@lazy staff*/\n/*@lazy-page pages*/\nfunction v(){return 1;}\n/*@lazy-end*/')), /is in the section staff/);
  assert.throws(() => lazySplit(game('/*@lazy pages*/\nfunction w(){return 1;}\n/*@lazy-end*/\n/*@lazy-page pages*/\nfunction v(){return 1;}')), /cannot be opened/);
  const r = lazySplit(game('function x(){return 1;}\nfunction one(){return 2;}\n/*@lazy-page pages*/\nfunction v(){return x()+one();}\n/*@lazy-page more*/\nfunction w(){return x();}'));
  assert.match(r.code, /function x\(/, 'what two files use stays in the game'); assert.match(r.modules.pages, /function one/); assert.match(r.modules.more, /function w/);
});

test('markers are checked', () => {
  assert.throws(() => lazySplit(game('/*@lazy staff*/\nconst A=1;')), /does not end/);
  assert.throws(() => lazySplit(game('const A=1;\n/*@lazy-end*/')), /without a section/);
  assert.throws(() => lazySplit(game('function f(){/*@lazy staff*/return 1;}\n/*@lazy-end*/')), /inside a statement/);
  assert.throws(() => lazySplit(game('/*@lazy staff*/\n/*@lazy-view*/const v=()=>1;\n/*@lazy-end*/')), /just before a function declaration/);
  assert.throws(() => lazySplit(game('/*@lazy-view*/function v(){return 1;}')), /not in a section/);
  assert.throws(() => lazySplit(game('/*@lazy Staff*/\n/*@lazy-end*/')), /unknown marker/);
  // a page that must stay (the game writes to it) cannot be a stand-in
  assert.throws(() => lazySplit(game('/*@lazy staff*/\n/*@lazy-view*/function v(){return 1;}\n/*@lazy-end*/\nv=null;')), /stays in the game, since/);
});

/* the real game: the staff section splits, both halves parse, and the players' own buttons stay in the game */
test('the game\'s staff section: what moves, what stays, and that the file only takes what the game lends', () => {
  const script = buildSource().match(/<script>([\s\S]*)<\/script>\s*$/)[1];
  const r = lazySplit(script), mod = r.modules.staff, rep = r.report.staff;
  assert.ok(mod, 'there is a staff section');
  parse(r.code, { ecmaVersion: 'latest' }); parse(mod, { ecmaVersion: 'latest' });
  assert.ok(rep.moved > 300, 'most of the staff pages move (' + rep.moved + ' statements)');
  for (const v of ['adminView', 'adminStatsView', 'bgaView', 'adminHelpView', 'nwAdminView', 'ambView'])
    assert.ok(rep.views.includes(v), v + ' is drawn from the file');
  // every name the file destructures from what it is lent (__lz) is one the game lends it, and the other way round
  const lend = /LZ_API\.staff=\(\)=>\(\{([^\n]*)\}\);\n/.exec(r.code)[1];
  const given = new Set(lend.split(',').map(x => x.replace(/^get (\w+)\(\)\{return \w+\}$/, '$1')));
  const taken = /const \{([^}]*)\}=__lz;/.exec(mod)[1].split(',');
  for (const n of taken) assert.ok(given.has(n), n + ' is lent');
  for (const m of mod.matchAll(/\b__lz\.(\w+)/g)) assert.ok(given.has(m[1]), m[1] + ' is lent');
  // a player's buttons whose clicks once sat beside the staff's stay with every player: in the game, or in the file
  // every page fetches as the game runs ("after", the parts that are lazy by default)
  const players = r.code + (r.modules.after || '');
  assert.match(players, /a==='sup-new'/, 'Support: New ticket');
  assert.match(players, /\.nw-body a\.nw-go\[data-go\]/, 'a game link in a development post');
  assert.match(players, /data-act="region-recheck"\]'\)\;if\(el\)regionControls\(\)/, 'Check again on a closed region');
  assert.match(players, /AON_ACT\.t=AON_ACT\.k=Date\.now\(\)/, 'the Doing column\'s keyboard activity');
  assert.match(players, /t\.name==='cb-r-as'/, 'the board\'s Reply as');
  assert.doesNotMatch(mod, /a==='sup-new'|region-recheck|AON_ACT\.t=|cb-r-as/);
  // the staff's tab asks for the file as soon as it knows who they are
  assert.match(r.code, /\nshell=\(f=>function\(\)\{if\(LZ_API\.staff&&\(portalRole\(\)\|\|S\.isDesk\)\)lzMod\('staff'\);return f\.apply\(this,arguments\);\}\)\(shell\);/);
});

test('the game\'s less-visited pages are in a file of their own, with everything only they use', () => {
  const r = lazySplit(buildSource().match(/<script>([\s\S]*)<\/script>\s*$/)[1]), mod = r.modules.pages, rep = r.report.pages;
  parse(r.code, { ecmaVersion: 'latest' }); parse(mod, { ecmaVersion: 'latest' });
  assert.deepEqual(rep.views, ['alPageView', 'almView', 'bgView', 'cbView', 'ccView', 'chrView', 'ctView', 'cuView', 'cvView', 'damView', 'dspView', 'fadeBackView', 'gwsView', 'halView', 'lthView', 'museumView', 'nwView', 'rsView', 'spView', 'wacView', 'wndView', 'xmView']);
  assert.ok(rep.chars > 550000, 'about 630 KB as written left the game: ' + rep.chars);
  for (const v of rep.views) assert.match(r.code, new RegExp('\\nfunction ' + v + '\\(\\.\\.\\.a\\)\\{const m=lzMod\\("pages"\\);'), v + ' has its stand-in');
  assert.match(r.code, /\nlzLoad\("after"\)[^\n]*\n+lzSoon\("pages"\);\n/);
  const lend = new Set(/LZ_API\.pages=\(\)=>\(\{([^\n]*)\}\);\n/.exec(r.code)[1].split(',').map(x => x.replace(/^get (\w+)\(\)\{return \w+\}$/, '$1')));
  for (const n of /const \{([^}]*)\}=__lz;/.exec(mod)[1].split(',')) assert.ok(lend.has(n), n + ' is lent');
});
