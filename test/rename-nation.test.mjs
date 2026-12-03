// Renaming a nation (game/edictum.html, the "renaming the nation" block): Settings › Your nation, under the flag,
// changes the name up to NM_MAX times in a rolling week. The new name must be free in the region, the rename goes into
// the nation's log as 'natren' so the region's Happenings, the Daily Dispatch and the nation's history carry it, and
// the nation page says what it was called before.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
function fn(name) {
  let at = html.indexOf('\nfunction ' + name + '(');
  if (at < 0) at = html.indexOf('\nasync function ' + name + '(');
  if (at < 0) throw new Error('no function ' + name);
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
const line = re => { const m = html.match(re); if (!m) throw new Error('no line ' + re); return m[0]; };

const DAY = 864e5;
function box() {
  const ctx = vm.createContext({});
  vm.runInContext(`
    const DAY=${DAY};
    ${line(/const NM_MAX=[^\n]*/)}
    ${line(/const nmHist=[^\n]*/)}
    ${line(/const nmWas=[^\n]*/)}
    ${line(/const nmRecent=[^\n]*/)}
    ${line(/const nmLeft=[^\n]*/)}
    ${line(/const nmFreeAt=[^\n]*/)}
    ${line(/const nameFold=[^\n]*/)}
    ${line(/function fmtDur\([^\n]*/)}
    ${line(/function fmtWait\([^\n]*/)}
    const REG={id:'meridian',name:'the Meridian Reach'},REGION=REG.name;
    const TAKEN=new Set(['vellmark','aldoria']);
    function nameTaken(v){return TAKEN.has(nameFold(v));}
    ${fn('nmProblem')}
    this.NM_MAX=NM_MAX;this.NM_WIN=NM_WIN;this.nmWas=nmWas;this.nmLeft=nmLeft;this.nmFreeAt=nmFreeAt;this.nmProblem=nmProblem;`, ctx);
  return ctx;
}

test('three renames a week, counted from the names the nation has had', () => {
  const g = box(), now = 2e12;
  assert.equal(g.NM_MAX, 3, 'the allowance the help text and the French pattern both name');
  assert.equal(g.NM_WIN, 7 * DAY);
  assert.equal(g.nmLeft({}, now), 3, 'a nation that has never been renamed has the whole allowance');
  assert.equal(g.nmLeft({ nmH: [{ n: 'Old', t: now - DAY }] }, now), 2);
  const three = { name: 'Corvania', nmH: [{ n: 'A', t: now - 3 * DAY }, { n: 'B', t: now - 2 * DAY }, { n: 'C', t: now - DAY }] };
  assert.equal(g.nmLeft(three, now), 0);
  assert.equal(g.nmFreeAt(three, now), now - 3 * DAY + 7 * DAY, 'the oldest of the three frees up first');
  // a rename older than the week no longer counts, and the allowance comes back
  const old = { name: 'Corvania', nmH: [{ n: 'A', t: now - 8 * DAY }, { n: 'B', t: now - 2 * DAY }, { n: 'C', t: now - DAY }] };
  assert.equal(g.nmLeft(old, now), 1);
  assert.equal(g.nmFreeAt(old, now), 0);
});

test('what a new name is checked against', () => {
  const g = box(), now = 2e12, n = { name: 'Corvania', reg: 'meridian' };
  assert.equal(g.nmProblem(n, 'Westmark', now), '', 'a free name of its own is taken');
  assert.match(g.nmProblem(n, 'A', now), /at least two characters/);
  assert.match(g.nmProblem(n, '42', now), /at least two characters/, 'a name needs a letter in it');
  assert.match(g.nmProblem(n, 'corvánia', now), /already its name/, 'its own name, folded, is no change');
  assert.match(g.nmProblem(n, 'Aldoria', now), /already has this name/, 'another nation of the region has it');
  assert.match(g.nmProblem(n, 'VELLMARK', now), /already has this name/, 'a computer-run nation counts, whatever the case');
  const spent = { name: 'Corvania', reg: 'meridian', nmH: [{ n: 'A', t: now - DAY }, { n: 'B', t: now - DAY }, { n: 'C', t: now - DAY }] };
  const why = g.nmProblem(spent, 'Westmark', now);
  assert.match(why, /3 renames a week is the limit/);
  assert.match(why, /free in 6 days/, 'and when the next one comes');
});

test('the name it was called before', () => {
  const g = box();
  assert.equal(g.nmWas({}), '');
  assert.equal(g.nmWas({ nmH: [{ n: 'Old Corvania', t: 1 }, { n: 'Mid Corvania', t: 2 }] }), 'Mid Corvania', 'the latest one only');
  assert.equal(g.nmWas({ nmH: [{ n: '', t: 1 }] }), '', 'a record without a name is ignored');
});

test('a record keeps its names through the normaliser', () => {
  const src = line(/NORM_HOOKS\.push\(\(n,d\)=>\{const h=Array\.isArray\(d&&d\.nmH\)[^\n]*/);
  const ctx = vm.createContext({});
  vm.runInContext(`const NM_KEEP=${line(/const NM_MAX=[^\n]*/).match(/NM_KEEP=(\d+)/)[1]};
    const NORM_HOOKS=[];${src}
    this.hook=NORM_HOOKS[0];this.NM_KEEP=NM_KEEP;`, ctx);
  const run = d => { const n = {}; ctx.hook(n, d); return n.nmH; };
  assert.equal(run({}), undefined, 'a nation never renamed carries nothing');
  assert.equal(JSON.stringify(run({ nmH: [{ n: '  Old Corvania ', t: 7 }] })), '[{"n":"Old Corvania","t":7}]');
  assert.equal(run({ nmH: [{ n: 'Old', t: 'soon' }, { t: 3 }, 'Old'] }), undefined, 'a record that is not a name and a time is dropped');
  assert.equal(run({ nmH: Array.from({ length: 40 }, (_, i) => ({ n: 'N' + i, t: i + 1 })) }).length, ctx.NM_KEEP, 'the list is capped');
  assert.equal(run({ nmH: [{ n: 'x'.repeat(90), t: 1 }] })[0].n.length, 40, 'and a name is no longer than a name may be');
});

test('where the rename lives on the page, and what it writes', () => {
  // Settings › Your nation: the card sits under the preview, which is where Design the flag is, and above the fields
  assert.match(html, /<div class="sg-pv-in" id="sg-pv-in">\$\{sgPreview\(st,n\)\}<\/div><\/div>\s*\n\s*\$\{sgNameCard\(n,now\)\}\s*\n\s*<form id="settings-form"/);
  assert.match(html, /data-act="go" data-v="customise">Design the flag<\/button>/, 'and Design the flag is still in that preview');
  assert.match(html, /<section class="sg-card sg-nm" id="set-name">/);
  assert.match(html, /data-act="nm-ask"/);
  assert.match(html, /e\.target\.id!=='nm-form'/, 'the form is submitted to nmRename');
  assert.match(html, /'set-name':'pub'/, 'the card says it is seen by other players');
  assert.ok(/const SG_WORDS=\{'set-name':'[^']*rename/.test(html), 'and the settings search knows it by "rename"');
  // the rename is written to the log, and only to the nation's own history of names
  const ren = fn('nmRename');
  assert.match(ren, /n\.log\.unshift\(\{t:now,k:'natren',a:v,b:old\}\)/);
  assert.match(ren, /n\.nmH=nmHist\(n0\)\.concat\(\{n:old,t:now\}\)/);
  assert.match(ren, /nmProblem\(n0,v,now\)/, 'nothing is written before the checks pass');
  // a moderator's forced rename and a name clash are not the player's own doing
  assert.ok(!fn('renSubmit').includes('nmH'), 'renSubmit spends no allowance and records no former name');
  // the nation page, the region's happenings, the nation's history and the Daily Dispatch
  assert.match(html, /\$\{scrHero\(n\)\}\$\{heroWas\(n\)\}/);
  assert.match(fn('heroWas'), /Formerly known as \$\{esc\(was\)\}/);
  assert.match(html, /if\(l\.k==='natren'\)return `\$\{nm\} changed its name from \$\{esc\(l\.b\)\} to \$\{esc\(l\.a\)\}\.`;/);
  assert.match(html, /case 'natren':return `\$\{l\.b\} changed its name to \$\{l\.a\}\.`;/);
  assert.match(html, /\n {2}natren:\{sec:'politics',w:7,kick:'Names',go:'nation',h:\[/, 'the Dispatch has a story for it');
  // the pages no longer call the name permanent
  assert.ok(!/The name \$\{esc\(n\.name\)\} is permanent/.test(html));
  assert.ok(!/name is permanent/.test(html), 'and nor does the founding page');
});
