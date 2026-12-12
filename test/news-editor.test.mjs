// The admin news editor (game/edictum.html; bug run items 59 and 60).
// 59: the link field's message was kept in NWE.lerr, the post list's own error, so a message left in the field stopped
//     the list from loading and stood over an empty list until a reload. It has its own field now (NWE.lkErr).
// 60: a poll's closing day was saved as 23:59:59 of that day in the admin's time, but read back as a UTC date: west of
//     UTC that is the next day, so every save moved it a day later. It is read back in the admin's time now.
process.env.TZ = 'America/Mexico_City';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  if (at < 0) throw new Error('no function ' + name);
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}

test('a message in the link field does not stop the post list loading, nor show over it', () => {
  const ctx = vm.createContext({ listed: [] });
  vm.runInContext(`
    const NWE={node:null,list:null,lbusy:false,lerr:'',lkErr:'',lask:''},NW={stat:{}};
    const document={getElementById:()=>null},admShell=(v,h)=>h,esc=s=>String(s),NW_READS_TIP='',nweList=()=>listed.push(1),nwReachLoad=()=>{};
    ${fn('nweLinkErr')}
    ${fn('nwAdminView')}
    nweLinkErr('A link needs an address starting with https:// or mailto:.');
    this.NWE=NWE;this.out=nwAdminView();`, ctx);
  assert.equal(ctx.NWE.lerr, '', 'the list’s own error is untouched');
  assert.match(ctx.NWE.lkErr, /A link needs an address/);
  assert.equal(ctx.listed.length, 1, 'the list is read');
  assert.doesNotMatch(ctx.out, /A link needs an address/);
});
test('the editor shows the link message from its own field, and a new post starts without one', () => {
  assert.match(html, /id="nwe-lerr" role="alert"\$\{NWE\.lkErr\?'':' hidden'\}>\$\{esc\(NWE\.lkErr\|\|''\)\}/);
  assert.match(fn('nweOpen'), /lkErr:''/);
});
test('a poll’s closing day reads back as the day it was saved, west and east of UTC', () => {
  const ctx = vm.createContext({});
  vm.runInContext(`${fn('nweDay')} this.day=nweDay;`, ctx);
  for (const tz of ['America/Mexico_City', 'America/Los_Angeles', 'UTC', 'Europe/Amsterdam', 'Asia/Tokyo', 'Pacific/Auckland']) {
    process.env.TZ = tz;
    let day = '2026-11-20';
    for (let i = 0; i < 3; i++) {            // open and save three times, as the editor does
      const end = Date.parse(day + 'T23:59:59');
      day = ctx.day(end);
    }
    assert.equal(day, '2026-11-20', tz);
  }
  process.env.TZ = 'America/Mexico_City';
  assert.equal(new Date(Date.parse('2026-11-20T23:59:59')).toISOString().slice(0, 10), '2026-11-21', 'the old reading was a day on');
});
test('the editor reads the closing day with nweDay', () => {
  assert.match(fn('nweOpen'), /pend:p&&p\.pl&&p\.pl\.end\?nweDay\(p\.pl\.end\):''/);
});
/* the render wrapper as written, in a fake browser: a box taken out of the page forgets its scroll, as Chrome's does, and
   the page drawn without the box is shorter, so render's own scroll back stops at the bottom (clamped) */
const NWE_WRAP = (() => { const at = html.indexOf('const NWE_TYPE='), end = html.indexOf('})(render);', at) + '})(render);'.length; return at > 0 && end > at ? html.slice(at, end) : ''; })();
function runWrapper(sel, typed, o = {}) {
  const ctx = vm.createContext({ log: [] });
  vm.runInContext(`
    const st={bold:false,italic:false,underline:false,strikeThrough:false},dom={bold:true,italic:false,underline:false,strikeThrough:false};
    Object.assign(st,${JSON.stringify(typed)});
    const host={appendChild:e=>{e.parentNode=host;e.scrollTop=0;log.push('moved');}};
    const ed={isConnected:true,contains:()=>${o.focused !== false},focus:()=>{},parentNode:host,scrollTop:${o.top || 0}};
    const window={scrollY:${o.y || 0},scrollTo:a=>{window.scrollY=Math.min(a.top,window.max());}};window.max=()=>ed.parentNode?${o.max || 0}:${o.maxOut || 0};
    const NWE={node:ed};
    /* kept: patched in place, the box left in its host (rpOwn); otherwise the box is out and render scrolls back */
    let render=()=>{log.push('drawn');if(!${!!o.kept}){ed.parentNode=null;ed.scrollTop=0;const y=window.scrollY;window.scrollY=Math.min(y,window.max());}};
    const nweCaret=()=>${JSON.stringify(sel)},nweAt=()=>{Object.assign(st,dom);log.push('caret back');},nweState=()=>log.push('toolbar');
    const document={activeElement:{},getElementById:id=>id==='nwe-host'?host:null,queryCommandState:c=>st[c],
      execCommand:(c,u,v)=>{if(c in st)st[c]=!st[c];}};
    ${NWE_WRAP}
    render();this.out={st,log,top:ed.scrollTop,y:window.scrollY};`, ctx);
  return ctx.out;
}
test('a long post keeps where its box and the page were scrolled to when the page is drawn again (12 December 2026)', () => {
  assert.ok(NWE_WRAP, 'the wrapper is there');
  /* patched in place: the box stays in its host, nothing is moved, the caret is left alone */
  let r = runWrapper(['t', 9, 't', 9], { bold: false }, { kept: true, top: 640, y: 900, max: 1200 });
  assert.deepEqual(r.log, ['drawn']); assert.equal(r.top, 640); assert.equal(r.y, 900);
  /* drawn afresh: the box goes back in, scrolled where it was, and the page where it was before render stopped short */
  r = runWrapper(['t', 9, 't', 9], { bold: false }, { top: 640, y: 900, max: 1200, maxOut: 500 });
  assert.equal(r.log[0], 'drawn'); assert.equal(r.log[1], 'moved'); assert.equal(r.top, 640); assert.equal(r.y, 900);
  /* not being typed in (scrolled to read it), the same */
  r = runWrapper(null, {}, { focused: false, top: 300, y: 700, max: 1200, maxOut: 400 });
  assert.deepEqual(r.log, ['drawn', 'moved']); assert.equal(r.top, 300); assert.equal(r.y, 700);
});
test('the editor stays in its host when the page is patched, and rpOwn says so', () => {
  assert.match(html, /const rpOwn=x=>[^\n]*classList\.contains\('nwe-body'\)/);
});
test('a redraw keeps what the next letters will be: Bold turned off stays off (CI, 8 December 2026)', () => {
  const run = (sel, typed) => runWrapper(sel, typed);
  /* the caret alone after "Bold news", Bold turned off: off again once the page is drawn, and the toolbar says so */
  let r = run(['t', 9, 't', 9], { bold: false });
  assert.equal(r.st.bold, false); assert.deepEqual(r.log, ['drawn', 'moved', 'caret back', 'toolbar']);
  /* Bold turned on before a plain word: on again */
  r = run(['t', 3, 't', 3], { bold: true });
  assert.equal(r.st.bold, true);
  /* text selected: the selection's own formatting, nothing set */
  r = run(['t', 1, 't', 6], { bold: false });
  assert.equal(r.st.bold, true); assert.deepEqual(r.log, ['drawn', 'moved', 'caret back']);
});
