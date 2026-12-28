// The chat's look and feel (18 Dec 2026, game/parts/js/2026-12-18-chat-look.js and css/2026-12-18-chat-look.css):
// your own lines stand apart with a You beside the name, names are plain words until pointed at, times read "now" and
// "5 min" within the hour and a day divider names the weekday within the week, the drawn notices are slim rows and three
// or more of a kind in a row fold into one line that opens, each channel has its colour, the region's landscape and
// banner sit in the head, a line on its way shows a clock and a refused one shakes the box, new lines slide in (not with
// reduced motion), a quiet region chat that wakes can play a soft note (off until chosen), and a quiet chat offers a few
// first lines.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const css = fs.readFileSync(new URL('../game/parts/css/2026-12-18-chat-look.css', import.meta.url), 'utf8');
const part = fs.readFileSync(new URL('../game/parts/js/2026-12-18-chat-look.js', import.meta.url), 'utf8');
const grab = (re, what) => { const m = re.exec(html); assert.ok(m, what + ' is in the game'); return m[0]; };
/* a top-level function: its first line, and its indented body down to the closing brace at the start of a line */
const fn = name => {
  const at = html.indexOf('\nfunction ' + name + '('); assert.ok(at >= 0, name + ' is in the game');
  const lines = html.slice(at + 1).split('\n'), out = [lines[0]];
  if (!lines[1].startsWith(' ') && lines[1] !== '}') return lines[0];
  for (const l of lines.slice(1)) { out.push(l); if (l === '}') break; }
  return out.join('\n');
};
const words = h => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

const ctx = vm.createContext({ lang: 'en' });
vm.runInContext([grab(/const esc = v => [^\n]*/, 'esc'),
  `const CLK={bun:new Set()},RGC={goto:''},RGC_BUN_MIN=3,GM_MEDAL_SVG='<svg class="medal"></svg>';
   const uiLang=()=>lang,clFr=()=>lang==='fr',myId=()=>'me',fmtDate=t=>'2026-12-18',fmtTime=t=>'10:00',rgcName=m=>m.nm;
   const NAT={a:{n:{name:'Avalon',flag:{f:1}}}},findNation=id=>NAT[id]||null,rgcFlagSVG=()=>'<svg class="fl"></svg>',rgcFl=m=>m.fl||'',rgwFlag=f=>f?'<svg class="far"></svg>':'';`,
  grab(/const RGC_BUN_SVG='[^\n]*/, 'RGC_BUN_SVG'), fn('rgcBunKey'), fn('rgcAnd'), fn('rgcBunFlag'), fn('rgcBunHTML'), fn('rgcRelT'), fn('rgcMotif'), fn('rgcLum'), fn('rgcInkFor'),
  `this.api={rgcBunKey,rgcAnd,rgcBunHTML,rgcRelT,rgcMotif,rgcLum,rgcInkFor,CLK,RGC};`].join('\n'), ctx);
const { rgcBunKey, rgcAnd, rgcBunHTML, rgcRelT, rgcMotif, rgcLum, rgcInkFor, CLK, RGC } = ctx.api;
const sysLi = (cls, id, welcome) => `<li class="rgc-l rgc-sys ${cls}" data-id="${id}"><p class="rgc-sh"><span>New nation</span><time>10:00</time></p>${welcome ? '<button data-rgc="welcome">Welcome</button>' : ''}</li>`;

test('your own line wears a You after its name; the name stays, and runs, staff lines and notices get none', () => {
  const ctx2 = vm.createContext({});
  vm.runInContext(`let rgcLine=(m,run)=>m.sys?'<li class="rgc-l rgc-sys" data-id="'+m.id+'"></li>':'<li class="rgc-l'+(run?' run':'')+'"><div class="rgc-lh"><b class="rgc-nm rl-st">Avalon</b><time>10:00</time></div></li>';
    ${grab(/const RGC_CMP=new Set\([^\n]*/, 'RGC_CMP')}
    ${grab(/\nrgcLine=\(f=>function\(m,run,by,me\)\{[\s\S]*?\}\)\(rgcLine\);/, 'the rgcLine wrapper')}
    this.L=rgcLine;`, ctx2);
  const L = ctx2.L;
  const own = L({ a: 'me', id: '1' }, false, null, 'me');
  assert.match(own, /<b class="rgc-nm rl-st">Avalon<\/b><span class="rgc-you">You<\/span>/, 'the name is kept and You follows it');
  assert.doesNotMatch(L({ a: 'me', id: '2' }, true, null, 'me'), /rgc-you/, 'not on a line that runs on from the one before');
  assert.doesNotMatch(L({ a: 'me', id: '3', tm: 1 }, false, null, 'me'), /rgc-you/, 'not on a staff line');
  assert.doesNotMatch(L({ a: 'x', id: '4' }, false, null, 'me'), /rgc-you/, 'not on another nation’s line');
  assert.match(L({ a: 'x', id: '5', sys: 'found' }, false, null, 'me'), /class="rgc-l rgc-sys rgc-cmp"/, 'a new nation’s notice is a slim row');
  for (const k of ['games', 'prem', 'jvcall', 'xmas']) assert.match(L({ a: 'x', id: k, sys: k }, false, null, 'me'), /rgc-cmp/, k + ' is a slim row');
  for (const k of ['all', 'wac', 'ct', 'mile']) assert.doesNotMatch(L({ a: 'x', id: k, sys: k }, false, null, 'me'), /rgc-cmp/, 'a staff broadcast (' + k + ') stays a card');
});

test('notices that fold: new nations but the reader’s own, the Games, premieres and calls for partners', () => {
  assert.equal(rgcBunKey({ sys: 'found', a: 'x' }), 'found');
  assert.equal(rgcBunKey({ sys: 'found', a: 'me' }), '', 'the reader’s own new nation never folds away: its Say hello waits there');
  for (const k of ['games', 'prem', 'jvcall']) assert.equal(rgcBunKey({ sys: k, a: 'x' }), k);
  for (const k of ['all', 'wac', 'ct', 'mile', 'xmas', 'cc']) assert.equal(rgcBunKey({ sys: k, a: 'x' }), '', k + ' does not fold');
  assert.equal(rgcBunKey({ a: 'x' }), '', 'a line someone wrote never folds');
});

test('names are listed with and, and a long list ends with how many more', () => {
  assert.equal(rgcAnd(['A']), 'A');
  assert.equal(rgcAnd(['A', 'B']), 'A and B');
  assert.equal(rgcAnd(['A', 'B', 'C', 'D']), 'A, B, C and D');
  assert.equal(rgcAnd(['A', 'B', 'C', 'D', 'E', 'F']), 'A, B, C and 3 more');
});

test('three or more in a row fold into one line that names them and opens; fewer stay as they are', () => {
  CLK.bun.clear(); RGC.goto = '';
  const two = [1, 2].map(i => ({ k: 'found', m: { id: 'n' + i, a: 'a', nm: 'N' + i, t: i }, h: sysLi('', 'n' + i, true) }));
  assert.equal(rgcBunHTML(two), two.map(o => o.h).join(''), 'two stay two');
  const three = [1, 2, 3].map(i => ({ k: 'found', m: { id: 'n' + i, a: i === 1 ? 'a' : 'z' + i, nm: 'N' + i, t: i }, h: sysLi('', 'n' + i, i !== 2) }));
  const h = rgcBunHTML(three);
  assert.match(h, /^<li class="rgc-l rgc-sys rgc-cmp rgc-bun rgc-bun-found" data-bun="found:n1">/, 'one folded line, keyed by kind and its first line');
  assert.equal(words(h).includes('3 new nations: N1, N2 and N3'), true, 'it counts and names them');
  assert.match(h, /data-rgc="welcome-all" data-v="\[&quot;N1&quot;,&quot;N3&quot;\]">Welcome 2</, 'Welcome goes to those still to be welcomed');
  assert.match(h, /data-rgc="bun"[^>]*aria-expanded="false">Show all 3/, 'it opens on demand');
  assert.doesNotMatch(h, /data-id="n2"/, 'folded, the lines themselves are not drawn');
  CLK.bun.add('found:n1');
  const o = rgcBunHTML(three);
  assert.match(o, /aria-expanded="true">Hide them/, 'open, it offers to fold again');
  assert.equal((o.match(/rgc-bin/g) || []).length, 3, 'open, each line follows it, set in');
  CLK.bun.clear(); RGC.goto = 'n3';
  assert.match(rgcBunHTML(three), /data-id="n3"/, 'a line a link points to opens its fold by itself');
  RGC.goto = ''; CLK.bun.clear();
  const all = [1, 2, 3].map(i => ({ k: 'found', m: { id: 'w' + i, a: 'a', nm: 'W' + i, t: i }, h: sysLi('', 'w' + i, true) }));
  assert.match(rgcBunHTML(all), />Welcome all</, 'all three to welcome: Welcome all');
  const games = [1, 2, 3, 4].map(i => ({ k: 'games', m: { id: 'g' + i, a: 'x', nm: 'G', t: i }, h: sysLi('gm-chat', 'g' + i) }));
  const g = rgcBunHTML(games);
  assert.match(g, /4 lines from the Games, folded/);
  assert.doesNotMatch(g, /welcome-all/, 'only new nations are welcomed');
  ctx.lang = 'fr';
  assert.match(words(rgcBunHTML(three)), /3 nouvelles nations : N1, N2 et N3/, 'in French, written in French');
  ctx.lang = 'en';
});

test('times within the hour read now and minutes; older ones keep the clock', () => {
  const now = 10_000_000;
  assert.equal(rgcRelT(now - 20e3, now), 'now');
  assert.equal(rgcRelT(now - 5 * 60e3 - 1, now), '5 min');
  assert.equal(rgcRelT(now - 59 * 60e3, now), '59 min');
  assert.equal(rgcRelT(now - 60 * 60e3, now), '', 'an hour or more: the clock time stays');
  assert.equal(rgcRelT(now + 5e3, now), '', 'a clock a little ahead keeps the clock time');
  ctx.lang = 'fr'; assert.equal(rgcRelT(now - 5e3, now), 'à l’instant'); ctx.lang = 'en';
});

test('a day divider within the week names the weekday; today, yesterday and older days as before', () => {
  const f = fn('rgcDayWords');
  assert.match(f, /if\(now-t<6\*DAY\)try\{return new Intl\.DateTimeFormat\(uiLocale\(\),\{weekday:'long'\}\)/);
  const c = vm.createContext({});
  vm.runInContext(`const DAY=864e5,uiLang=()=>'en',uiLocale=()=>'en-GB',fmtDate=t=>'old';${grab(/const rgcDay=t=>[^\n]*/, 'rgcDay')}\n${f}\nthis.w=rgcDayWords;`, c);
  const d = new Date(); d.setHours(12, 0, 0, 0); const noon = d.getTime(), DAY = 864e5;
  assert.equal(c.w(noon), 'Today');
  assert.equal(c.w(noon - DAY), 'Yesterday');
  const three = noon - 3 * DAY, name = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(new Date(three));
  assert.equal(c.w(three), name);
  assert.equal(c.w(noon - 9 * DAY), 'old', 'more than a week ago: the date');
});

test('the list folds notices at drawing time, cut by day dividers and the New marker, and a line on its way shows a clock', () => {
  const at = html.indexOf('\nfunction rgcListHTML('), body = html.slice(at, html.indexOf('\n}\n', at)), pend = html.slice(html.indexOf('\nfunction rgcPendHTML('), at);
  assert.match(body, /if\(k!==day\)\{flush\(\);day=k;/, 'a new day ends a fold');
  assert.match(body, /m\.a!==me\)\{flush\(\);fresh=true;/, 'the New marker ends a fold');
  assert.match(body, /if\(b\)bun\.push\(\{k:b,m,h:lh\}\);else\{flush\(\);h\+=lh;\}\n\s*\}\n\s*flush\(\);/, 'a line that does not fold ends the fold before it, and the last fold is drawn');
  assert.match(body, /typeof rgcBunHTML==='function'\?rgcBunHTML\(bun\):bun\.map\(o=>o\.h\)\.join\(''\)/, 'without the look, the lines draw as they always did');
  assert.match(body, /for\(const p of P\)h\+=rgcPendHTML\(p\);/);
  assert.match(pend, /<li class="rgc-l me pend" data-pend="\$\{Number\(p\.t\)\|\|0\}">/);
  assert.match(pend, /\$\{RGC_WAIT\}<\/div><\/li>`;\}/);
  assert.match(html, /const RGC_WAIT='<span class="rgc-wait" title="Sending…"><svg viewBox="0 0 16 16" aria-hidden="true">[\s\S]*?<span class="u-sr">Sending…<\/span><\/span>/, 'the clock, and the words for a screen reader');
});

test('the head’s landscape is read from the region’s geography', () => {
  assert.equal(rgcMotif({ geo: { wet: -0.7, relief: 0.9 } }), 'dunes');
  assert.equal(rgcMotif({ geo: { relief: 0.9, isles: 0.8 } }), 'peaks');
  assert.equal(rgcMotif({ geo: { isles: 0.8, forest: 0.9 } }), 'isles');
  assert.equal(rgcMotif({ geo: { forest: 0.7 } }), 'forest');
  assert.equal(rgcMotif({ geo: { isles: 0.45 } }), 'isles');
  assert.equal(rgcMotif({ geo: {} }), 'hills');
  assert.equal(rgcMotif({}), 'hills');
  const real = [...html.matchAll(/\bgeo:\{([^}]*)\}/g)].length;
  assert.ok(real >= 10, 'the regions carry a geography to read (' + real + ')');
  for (const m of ['isles', 'peaks', 'forest', 'dunes', 'hills', 'globe']) assert.match(css, new RegExp(`\\.rgc-dock\\[data-motif="${m}"\\]\\{--rgc-mt:`), m + ' is drawn');
});

test('an alliance’s colour on Send stays readable: dark words on a light colour, a mid colour darkened for white words', () => {
  const ratio = (a, b) => { const [x, y] = [rgcLum(a), rgcLum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const c of ['#3A8FD1', '#FFD700', '#E63946', '#2A9D8F', '#F4A261', '#264653', '#90BE6D', '#FF66CC', '#777777', '#00FF00']) {
    const [bg, ink] = rgcInkFor(c);
    assert.ok(ratio(bg, ink) >= 4.5, `${c} → ${bg} with ${ink}: ${ratio(bg, ink).toFixed(2)}`);
  }
  assert.deepEqual([...rgcInkFor('not a colour')], ['#3A8FD1', '#ffffff']);
});

test('the looks: own lines, plain names, channel colours, slim rows, folds and calm motion', () => {
  assert.match(css, /\.rgc-l\.me:not\(\.rgc-sys\)\{[^}]*background:color-mix\(in srgb,var\(--rgc-c\) 7%,transparent\);box-shadow:inset -3px 0 0/, 'your own line: a tint and an edge');
  assert.match(css, /\.rgc-lh \.rgc-nm\.linkish,\.rgc-sx \.rgc-nm\.linkish\{text-decoration:none\}/, 'names ununderlined');
  assert.match(css, /\.rgc-nm\.linkish:hover,[^{]*\.rgc-nm\.linkish:focus-visible[^{]*\{text-decoration:underline/, 'underlined when pointed at or reached by keyboard');
  for (const ch of ['world', 'fr', 'es', 'pp', 'wac', 'amb', 'mentors', 'ally']) assert.match(css, new RegExp(`\\.rgc-dock\\[data-ch="${ch}"\\]\\{--rgc-c:`), ch + ' has its colour');
  assert.match(css, /\.rgc-dock #rgc-send,\.rgc-dock #rgc-asend\{border-color:var\(--rgc-c\);background:var\(--rgc-c\);color:var\(--rgc-ci\)\}/);
  assert.match(css, /\.rgc-dock \.rgc-tab\.on,\.rgc-dock \.rgc-catw\.on \.rgc-catc\{border-bottom-color:var\(--rgc-c\)\}/);
  assert.match(css, /\.rgc-cmp>\.rgc-sh,\.rgc-cmp>\.rgc-sw\{display:contents\}/, 'a slim row lays its parts out in one grid');
  assert.match(css, /\.rgc-cmp>\.rgc-sh>span:first-child\{position:absolute;width:1px/, 'the notice’s kind stays for screen readers');
  assert.match(css, /@media \(prefers-reduced-motion:no-preference\)\{\.rgc-l\.rgc-in\{animation:rgc-slide/, 'new lines slide only where motion is welcome');
  assert.match(css, /@media \(prefers-reduced-motion:no-preference\)\{\.rgc-f\.rgc-shake\{animation:rgc-shake/, 'the box shakes only where motion is welcome');
  assert.match(css, /\.rgc-f\.rgc-bad textarea\{border-color:var\(--down\)/, 'a refused line turns the edge red, motion or not');
  assert.doesNotMatch(css, /\.rgc-lw \.rgc-nm\{/, 'the name’s room in the heading is left to the chat header');
});

test('the sound of a quiet chat waking is a setting of its own, off until chosen, and reset puts it off', () => {
  assert.match(part, /SND\.k\.chat=k\.chat===1;/, 'off unless chosen');
  assert.match(part, /SND_OF\.chat='chat';/);
  assert.match(part, /SND_KINDS\.push\(\['chat','A quiet chat wakes up',/);
  assert.match(part, /const RGC_WAKE=10\*60000;/, 'after ten minutes with no line');
  assert.match(part, /now-CLK\.chimeAt<60000/, 'at most once a minute');
  assert.match(html, /x\('#sg-p-sound \[data-sgs="chat"\]',false\)/, 'Reset to defaults puts it off');
  assert.match(part, /else if\(at-CLK\.rhAt>5000&&RGC\.toastAt===t0&&!rgcAway\(\)\)rgcWake\(fresh\)/, 'not at the lines a chat brings when it connects, nor over a mention’s own chime, nor in a region visited');
});

test('a quiet chat offers first lines that go into the writing box, never sent by themselves', () => {
  assert.match(part, /const RGC_QUIET=3\*3600000;/, 'three hours with no line');
  assert.match(part, /'👋 Hello, neighbours!'/);
  assert.match(part, /data-rgc="starter" data-v="\$\{esc\(t\)\}"/);
  const st = part.slice(part.indexOf('function rgcStarter('), part.indexOf('\n}\n', part.indexOf('function rgcStarter(')));
  assert.doesNotMatch(st, /rgcSend|rgcAllySend|rcPost|alChatPost/, 'choosing one fills the box; the player sends it');
  assert.match(part, /const empty=list\.querySelector\('\.rgc-empty:not\(\.err\)'\);/, 'an empty chat keeps its own words and gains the choices');
});

test('the look runs after every drawing and stays clear of the clock rule', () => {
  /* called by both drawings once the new lines are in, and before anything is measured (28 Dec 2026) */
  for (const f of ['rgcPaint', 'faRgcPaint']) { const at = html.indexOf('\nfunction ' + f + '('), b = html.slice(at, html.indexOf('\n}\n', at)), o = ['rgcListPut(list,h,', 'rgcHead();rgcTabsPaint();', "if(typeof rgcLook==='function')try{rgcLook();}catch(e){}rgcFoot();", 'stickPin(body)'].map(x => b.indexOf(x));
    assert.ok(o.every((v, i) => v >= 0 && (!i || v > o[i - 1])), f + ': the lines, the head and tabs, the look, the box, then the place: ' + o); }
  const raw = /Date\.now\(\)\s*-\s*[\w.(]|<\s*Date\.now\(\)|-\s*Date\.now\(\)/;
  assert.doesNotMatch(part, raw, 'clock reads go through now');
});
