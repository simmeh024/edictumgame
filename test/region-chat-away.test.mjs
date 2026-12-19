// Reading another region's chat (2026-12-07): a mentor, an ambassador or a member of staff who picks another region on
// the Region tab reads that region's chat, and only it. The writing box, the intro and a welcome line name that region,
// not the reader's own; the lines each game draws from its own region's records (the Games, the Conservatory's premieres,
// the milestone's gift) stay out of it; and every region line keeps its writer's flag and rank on the server, so the
// visitor, whose page does not hold that region's nations, still sees their flags. The flows, with the emulators and a
// browser, are in test/chat-categories-e2e.mjs.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { rcFlagOf } from '../functions/regionchat.js';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const lineAt = start => { const i = html.indexOf(start); assert.ok(i >= 0, 'the page has ' + start.slice(0, 50)); return html.slice(i, html.indexOf('\n', i) + 1); };
const block = (from, to) => { const i = html.indexOf(from), k = html.indexOf(to, i + 1); assert.ok(i >= 0 && k > i, 'the page has ' + from.slice(0, 50)); return html.slice(i, k); };

const ctx = vm.createContext({});
vm.runInContext([
  "const REG_BY_ID={meridian:{id:'meridian',name:'Meridian Reach',the:'the Meridian Reach'},sunken:{id:'sunken',name:'Sunken Kingdoms',the:'the Sunken Kingdoms'},frost:{id:'frost',name:'Frostmarch'}};",
  "let REG=REG_BY_ID.meridian,REGION='Meridian Reach',OBS=false;const RGC={reg:''};",
  "function gmChatMix(list){return list.concat([{id:'gm-open-1',sys:'games'},{id:'cb3-pm-a-1',sys:'prem'}]);}",
  block('const rgcHomeIn=', 'function rgcOnline('),
  lineAt('const rgcChan='),
  lineAt('const rgcAway='),
  lineAt('gmChatMix=(f=>function(list){return rgcAway()'),
  "this.T={RGC,gmChatMix:l=>gmChatMix(l),rgcIn,rgcHomeIn,rgcChan,rgcAway,obs:v=>{OBS=v;}};",
].join('\n'), ctx);
const T = ctx.T;

test('the writing box, the intro and the welcome line name the region whose chat is read', () => {
  T.RGC.reg = 'meridian';
  assert.equal(T.rgcIn(), 'the Meridian Reach');
  assert.equal(T.rgcChan(), 'Meridian Reach');
  T.RGC.reg = 'sunken';
  assert.equal(T.rgcAway(), true);
  assert.equal(T.rgcIn(), 'the Sunken Kingdoms', 'visiting: the region visited');
  assert.equal(T.rgcChan(), 'Sunken Kingdoms');
  assert.equal(T.rgcHomeIn(), 'the Meridian Reach', 'the Happenings tab stays at home');
  T.RGC.reg = 'frost';
  assert.equal(T.rgcIn(), 'Frostmarch', 'a region with no “the”');
  T.RGC.reg = '';
  assert.equal(T.rgcIn(), 'the Meridian Reach', 'no chat yet: the reader’s own');
  /* an admin observing another region reads it as its own (REG is that region): nothing changes there */
  T.obs(true); T.RGC.reg = 'sunken';
  assert.equal(T.rgcAway(), false); assert.equal(T.rgcIn(), 'the Meridian Reach');
  T.obs(false);
});

test('the lines drawn from the reader’s own region (Games, premieres, gift) stay out of another region’s chat', () => {
  const L = [{ id: 'x1', t: 1 }, { id: 'x2', t: 2 }];
  T.RGC.reg = 'meridian';
  assert.deepEqual(JSON.parse(JSON.stringify(T.gmChatMix(L))).map(m => m.id), ['x1', 'x2', 'gm-open-1', 'cb3-pm-a-1'], 'at home they are mixed in');
  T.RGC.reg = 'sunken';
  assert.equal(T.gmChatMix(L), L, 'visiting: the region’s own lines alone');
  T.RGC.reg = '';
});

test('the page reads the flag every line carries, sends its rank, and keeps lines meant for home at home', () => {
  /* the line names its writer's flag by key (fk; an older line carries it, fl), whoever wrote it; the flag is drawn
     from it (rgcFl) where the page does not hold the nation */
  assert.match(html, /\.\.\.\(!w&&typeof v\.fl==='string'&&v\.fl\.length<=4000\?\{fl:v\.fl\}:\{\}\),/);
  assert.match(html, /\.\.\.\(typeof v\.fk==='string'&&RGC_FK_ID\.test\(v\.fk\)\?\{fk:v\.fk\}:\{\}\),/);
  assert.match(html, /const wf=!x&&!m\.tm&&rgcFl\(m\)\?rgwFlag\(rgcFl\(m\),nm\):''/);
  assert.match(html, /sf=!x&&rgcFl\(m\)\?rgwFlag\(rgcFl\(m\),nm\):''/, 'a new nation’s welcome line too');
  assert.match(html, /\.\.\.\(cd\?\{cd\}:\{\}\),\.\.\.\(D\?\{du:D\}:\{\}\),rk:rgwRank\(\),rkn:RK_MARK_VER\}\);/, 'the rank goes with every line');
  /* the writing box is drawn again when another region is picked, and an answer to a line of the last one is dropped */
  assert.match(html, /key=\(w\?'r:'\+w\.why:'w'\)\+'\|'\+REGION\+'\|'\+RGC\.reg\+'\|'\+tab/);
  assert.match(html, /markTop:0,foot:'',re:null,nc:'',who:''\}\);/);
  /* a welcome from Happenings, thanks for a basket, the tutorial's hello and a banknote question go home first */
  assert.match(html, /function rgcHome\(\)\{if\(!rgcAway\(\)\)return;RGC\.pick='';/);
  assert.match(html, /if\(x\|\|a==='hello'\)rgcHome\(\);/);
  assert.match(html, /if\(rgcOn\(\)\)\{rgcHome\(\);RGC\.tab='region';/);
  assert.match(html, /rgcHome\(\);RGC\.draft=`Thank you for the welcome basket/);
  assert.match(html, /try\{rgcHome\(\);\}catch\(e\)\{\}rgcOpen\(true\);requestAnimationFrame\(\(\)=>\{const ta=document\.getElementById\('rgc-x'\);if\(ta&&!ta\.value\)\{ta\.value=`I am designing new banknotes/);
  /* a mention in the bell opens the chat of the region its line is in */
  assert.match(html, /if\(!rgsOf\(r\)&&REG_BY_ID\[r\]&&r!==\(RGC\.reg\|\|REG\.id\)\)\{if\(r===REG\.id\)rgcHome\(\);else if\(rgcRoam\(\)\)rgcPickReg\(r\);\}/);
});

test('the server names a nation’s flag on its lines by key, and keeps the flag (its JSON, within 4,000 characters) once', () => {
  const f = { c: ['#112233', '#445566'], p: 'h2' };
  assert.equal(rcFlagOf({ flag: f }), JSON.stringify(f));
  assert.equal(rcFlagOf({ flag: null }), '');
  assert.equal(rcFlagOf({ flag: ['#fff'] }), '', 'not a flag');
  assert.equal(rcFlagOf({ flag: 'x' }), '');
  assert.equal(rcFlagOf(null), '');
  assert.equal(rcFlagOf({ flag: { big: 'x'.repeat(4000) } }), '', 'too long to carry');
  const src = fs.readFileSync(new URL('../functions/regionchat.js', import.meta.url), 'utf8');
  assert.match(src, /else if \(!world && !team\) marks = \{ \.\.\.\(fk \? \{ fk \} : \{\}\), \.\.\.\(rk != null \? \{ rk, \.\.\.rkVer\(d\) \} : \{\}\) \};/, 'a region line of one’s own region');
  assert.match(src, /sys: 'found', \.\.\.\(fk \? \{ fk \} : \{\}\) \}\);/, 'a new nation’s welcome line');
  assert.match(src, /if \(marks\.fk\) rcFlagPut\(tx, db, fl, flagsPut\);\n    tx\.create\(ref,/, 'its flag kept beside the line');
});
