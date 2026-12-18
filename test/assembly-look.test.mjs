// The Assembly's chamber and count, a visual upgrade (18 Dec 2026, game/parts/js/2026-12-18-assembly-look.js and
// css/2026-12-18-assembly-look.css): each seat a flag in a ring of its vote's colour (dots in a big chamber), two tiers
// from eight seats, the Delegate on a rostrum, benches round a stone floor, the region's banner and motto over it, the
// sides shaded tier by tier, seats told apart by more than colour, a card for a seat, the key counting each group and
// showing one alone; the count once, with a provisional stamp, a bar with the mark to pass and the votes still out, and
// how the count built up. The part runs over stubs. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const part = fs.readFileSync(new URL('../game/parts/js/2026-12-18-assembly-look.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../game/parts/css/2026-12-18-assembly-look.css', import.meta.url), 'utf8');
const grab = (re, what) => { const m = re.exec(html); assert.ok(m, what + ' is in the game'); return m[0]; };
/* a top-level function of the game: its first line, and its indented body down to the closing brace at a line's start */
const fn = name => {
  const at = html.indexOf('\nfunction ' + name + '('); assert.ok(at >= 0, name + ' is in the game');
  const lines = html.slice(at + 1).split('\n'), out = [lines[0]];
  if (!lines[1].startsWith(' ') && lines[1] !== '}') return lines[0];
  for (const l of lines.slice(1)) { out.push(l); if (l === '}') break; }
  return out.join('\n');
};
const DAY = 864e5, T0 = Date.UTC(2026, 11, 16, 1), T1 = T0 + 3 * DAY, NOW = T0 + 2.3 * DAY;

function load(ident = {}) {
  const ctx = vm.createContext({ console, Math, Map, Set, String, Number, Array, Object, JSON, DAY, CSS: { escape: s => s },
    document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } }, matchMedia: () => ({ matches: false }), setTimeout() {} });
  vm.runInContext([grab(/const esc = v => [^\n]*/, 'esc'), grab(/const asmW=v=>[^\n]*/, 'asmW'), grab(/const asmCmp=[^\n]*/, 'asmCmp'),
    `const REG={id:'greywater',name:'Greywater'},IDENT=${JSON.stringify(ident)};
     const asmIdent=()=>IDENT,asmT0=c=>${T0}+c*3*DAY,asmVbWords=r=>r.vb==='s'?'by its standing instruction':'',asmFlag=n=>n&&n.flag?'<span class="mflag"><svg class="fl"></svg></span>':'';
     let fid=0;const flagSVG=(f,l)=>'<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="'+esc(l||'Flag')+'"><rect width="300" height="200" fill="'+(f.c||['#000'])[0]+'"/></svg>';`,
    part, 'this.api={ASMLK,asmLkPos,asmLkGrp,asmChamber,asmLkOut,asmLkSway,asmLkSwayWords,asmLkBar,asmLkStamp,asmLkTimeline,asmLkCard};'].join('\n'), ctx);
  return ctx.api;
}
/* a count: f/a/u/n players for, abstaining, not yet voted, against; F/A/U/N computer nations the same */
function count({ f = 0, a = 0, u = 0, n = 0, F = 0, A = 0, U = 0, N = 0, del = 'a', me = 'f', flags = true } = {}) {
  const rows = []; let i = 0;
  const add = (npc, v, t) => { const r = { id: (npc ? 'npc-' : 'p') + i, n: { name: 'Nation ' + i, ...(flags ? { flag: { c: ['#123456'] } } : {}) }, npc, w: npc ? 1 / 3 : 1, v, t }; i++; rows.push(r); };
  const t = k => T0 + (k + 1) * 3600e3;
  for (let k = 0; k < f; k++) add(false, 1, t(i)); for (let k = 0; k < a; k++) add(false, 0, t(i)); for (let k = 0; k < u; k++) add(false, 0, 0); for (let k = 0; k < n; k++) add(false, -1, t(i));
  for (let k = 0; k < F; k++) add(true, 1, t(i)); for (let k = 0; k < A; k++) add(true, 0, t(i)); for (let k = 0; k < U; k++) add(true, null, NOW + DAY); for (let k = 0; k < N; k++) add(true, -1, t(i));
  const pick = g => rows.find(r => !r.npc && (g === 'f' ? r.v > 0 : g === 'a' ? r.v === 0 && r.t : g === 'n' ? r.v < 0 : r.v === 0 && !r.t));
  const d = del && pick(del); if (d) { d.del = true; d.w = 3; }
  const m = me && rows.find(r => !r.npc && !r.del && (me === 'f' ? r.v > 0 : me === 'n' ? r.v < 0 : true)); if (m) m.me = true;
  let y = 0, no = 0; for (const r of rows) { if (r.v > 0) y += r.w; else if (r.v < 0) no += r.w; }
  y = Math.round(y * 100) / 100; no = Math.round(no * 100) / 100;
  return { c: 0, t1: T1, V: { rows, y, n: no, ok: y > no }, DD: { info: new Map() } };
}
const seatsOf = h => [...h.matchAll(/<g class="asm-seat ([^"]*)" data-seat="([^"]*)" data-g="(\w)"[^>]*>/g)].map(m => ({ cls: m[1], id: m[2], g: m[3] }));

test('seats fill a small chamber: one tier to seven, two to 24, more beyond; inside the drawing, apart, clear of the count', () => {
  const { asmLkPos } = load();
  for (let D = 1; D <= 140; D++) {
    const p = asmLkPos(D), tiers = p.R.length;
    assert.equal(p.length, D);
    assert.equal(tiers, D < 8 ? 1 : D <= 24 ? 2 : tiers, 'tiers for ' + D); if (D > 24) assert.ok(tiers >= 3);
    for (const [x, y] of p) {
      assert.ok(Math.abs(x) + p.dr + 3.2 <= 114 && y - p.dr - 3.2 >= -114 && y + p.dr <= 0.01, `seat (${x},${y}) of ${D} inside the drawing`);
      assert.ok(Math.hypot(x, y) - p.dr >= (tiers === 1 ? 68 : 50), `a seat of ${D} clear of the count and the rostrum`);
    }
    for (let i = 0; i < D; i++) for (let j = i + 1; j < D; j++) assert.ok(Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) >= 2 * p.dr - 0.05, `seats ${i} and ${j} of ${D} apart`);
    for (let i = 1; i < D; i++) assert.ok(p[i][2] <= p[i - 1][2], 'sorted from the left');
    if (D <= 40) assert.ok(p.dr >= 5, D + ' seats are big enough for flags');
  }
  assert.ok(asmLkPos(11).dr >= 10, 'the owner’s eleven-seat chamber has big seats');
});

test('the chamber: a flag seat per member, the Delegate on the rostrum, squares for computer nations, a dash, a wash, your ring', () => {
  const { asmChamber } = load({ mo: { x: 'Ever onward' }, fl: { flag: { c: ['#aa0000'] } } }), st = count({ f: 4, a: 2, u: 5, F: 2, U: 2, N: 1 });
  const h = asmChamber(st, NOW), seats = seatsOf(h);
  assert.equal(seats.length, st.V.rows.length, 'a seat for every member of the count');
  assert.equal(new Set(seats.map(s => s.id)).size, seats.length);
  const ros = h.slice(h.indexOf('<g class="asm-ros">')), arcs = h.slice(h.indexOf('<g class="asm-seats">'), h.indexOf('<g class="asm-ros">'));
  assert.match(ros, /data-seat="p4"/, 'the Delegate (an abstainer here) sits on the rostrum');
  assert.doesNotMatch(arcs, /data-seat="p4"/);
  assert.match(ros, />Delegate</);
  assert.match(h, /class="asm-ch fl"/, 'a small chamber shows flags');
  assert.equal((h.match(/<clipPath id="asmlk-c[^"]*">/g) || []).length, seats.length, 'one clip a seat');
  assert.equal(new Set(h.match(/id="asmlk-c[^"]*"/g)).size, seats.length, 'and every clip its own id');
  assert.doesNotMatch(h, /<svg x="[^"]*"[^>]*role="img"/, 'the seats’ flags carry no label of their own');
  for (const s of seats) {
    const g = h.slice(h.indexOf(`data-seat="${s.id}"`), h.indexOf('</g></g>', h.indexOf(`data-seat="${s.id}"`)));
    if (s.id.startsWith('npc')) assert.match(g, /<rect [^>]*class="asm-rg"/, 'a computer nation is square'); else assert.match(g, /<circle [^>]*class="asm-rg"/);
    if (s.g === 'a') assert.match(g, /class="asm-ds"/, 'an abstention carries a dash');
    if (s.g === 'u') assert.match(g, /class="asm-wash"/, 'a seat still to vote is washed out');
  }
  assert.equal((h.match(/class="asm-me"/g) || []).length, 1, 'your own seat is ringed');
  assert.match(seats.find(s => s.cls.includes('me')).cls, /^y /, 'you voted for');
  assert.deepEqual(seats.filter(s => s.id.startsWith('p')).filter(s => !s.cls.includes('del')).map(s => s.g), ['y', 'y', 'y', 'y', 'a', 'u', 'u', 'u', 'u', 'u'], 'for from the left');
  assert.match(h, /<path class="asm-wd y"/); assert.match(h, /<path class="asm-wd n"/, 'both sides shaded');
  assert.match(h, /<tspan class="y">4\.7<\/tspan><tspan class="d"> – <\/tspan><tspan class="n">0\.3<\/tspan>/, 'the count, once, in the chamber');
  assert.match(h, /The Greywater Assembly <span class="asm-ch-on">in session<\/span>/);
  assert.match(h, /<span class="asm-ch-mo">“Ever onward”<\/span>/, 'the motto');
  assert.match(h, /<span class="asm-ch-bn"><svg[^>]*aria-label="The banner of Greywater"/, 'the banner');
  assert.match(h, /data-g="y" aria-pressed="false"><i class="asm-sw y"><\/i>For <b class="num">6<\/b>/, 'the key counts each group');
  assert.match(h, /Still to vote <b class="num">7<\/b>/);
  assert.match(h, /<i class="asm-sw me"><\/i>You/); assert.match(h, /Computer nation, ⅓ vote/);
  assert.equal((h.match(/tabindex="0"/g) || []).length, 1, 'the seats are one stop for Tab');
  assert.match(h, /aria-label="Nation 4: abstains, 3 votes, the Delegate"/);
});

test('without banner, motto, Delegate, you or computer nations: an emblem, an empty chair and a shorter key', () => {
  const { asmChamber } = load(), st = count({ f: 3, n: 2, del: '', me: '' }), h = asmChamber(st, NOW);
  assert.match(h, /<svg class="asm-ch-em"/); assert.doesNotMatch(h, /asm-ch-mo/);
  assert.match(h, /<circle class="asm-ech"/); assert.match(h, />Chair empty</);
  assert.doesNotMatch(h, /asm-sw me|asm-sw npc/);
  assert.equal(seatsOf(h).length, 5);
});

test('a big chamber draws dots; the key’s group shown alone, and the card, survive a redraw', () => {
  const api = load(), st = count({ f: 30, a: 6, u: 20, n: 18, F: 10, A: 4, U: 8, N: 6 });
  api.ASMLK.hl = 'n'; api.ASMLK.pin = 'p3';
  const h = api.asmChamber(st, NOW);
  assert.equal(seatsOf(h).length, st.V.rows.length);
  assert.doesNotMatch(h, /class="asm-ch fl"/, 'no flags in a chamber of ' + st.V.rows.length);
  assert.ok((h.match(/class="asm-dt"/g) || []).length >= st.V.rows.length - 1, 'dots, the Delegate still a flag');
  assert.match(h, /data-hl="n"/); assert.match(h, /data-g="n" aria-pressed="true"/);
  assert.match(h, /<div class="asm-sc-slot"><div class="asm-sc pin" style="--x:[\d.]+%;--y:[\d.]+%;--r:[\d.]+%"/, 'the tapped seat’s card stays');
  api.ASMLK.hl = ''; api.ASMLK.pin = '';
});

test('a seat’s card: name, vote, weight, why; a computer nation’s third; the Delegate’s weight', () => {
  const api = load(), st = count({ f: 3, a: 1, u: 2, F: 1, U: 1 });
  st.V.rows[0].x = 'For the ducks.'; st.V.rows[0].vb = 's';
  api.asmChamber(st, NOW);
  const c0 = api.asmLkCard('p0');
  assert.match(c0, /<b>Nation 0<\/b>/); assert.match(c0, /chip ok">For/); assert.match(c0, /one vote/);
  assert.match(c0, /<q class="asm-vx">For the ducks\.<\/q>/); assert.match(c0, /by its standing instruction/);
  assert.match(c0, /chip you">You/); assert.doesNotMatch(c0, /class="asm-sc pin"/);
  assert.match(api.asmLkCard('p3'), /Delegate[^]*counts 3 times/);
  assert.match(api.asmLkCard('npc-7'), /Undeclared[^]*a third of a vote/);
  assert.match(api.asmLkCard('p5'), /Not yet/);
  assert.equal(api.asmLkCard('nobody'), '');
});

test('the votes still out, the mark to pass and whether they could still turn it', () => {
  const { asmLkOut, asmLkSway, asmLkSwayWords, asmLkBar } = load();
  const st = count({ f: 4, a: 2, u: 5, F: 1, A: 1, U: 3, N: 0 });
  assert.equal(asmLkOut(st.V), 6, 'five players without a vote and three computer nations undeclared; abstentions are not out');
  const V = (y, n, o) => ({ y, n, rows: [{ v: null, w: o, npc: true }] });
  assert.equal(asmLkSway(V(4, 0, 5), false).dec, ''); assert.match(asmLkSwayWords(V(4, 0, 5), false), /^5 votes still out, enough to turn it\.$/);
  assert.equal(asmLkSway(V(9, 3.7, 5), false).dec, 'pass'); assert.match(asmLkSwayWords(V(9, 3.7, 5), false), /carries even if all 5 votes still out go against/);
  assert.equal(asmLkSway(V(1, 6, 2), false).dec, 'fail'); assert.match(asmLkSwayWords(V(1, 6, 2), false), /cannot pass now, even if all 2 votes still out go for/);
  assert.equal(asmLkSway(V(9, 3.7, 5), true).dec, '', 'two votes for every one against is a higher mark');
  assert.equal(asmLkSway(V(12, 1, 2), true).dec, 'pass'); assert.equal(asmLkSway(V(5, 3, 1), true).dec, '', 'six for three is just enough'); assert.equal(asmLkSway(V(5, 3, 0.5), true).dec, 'fail');
  assert.equal(asmLkSwayWords(V(3, 1, 0), false), '', 'nothing to say once every vote is in');
  assert.equal(asmLkSwayWords(V(0, 0, 1), false), '1 vote still out.');
  const b = asmLkBar(V(4, 0, 5), false), w = [...b.matchAll(/width:([\d.]+)%/g)].map(m => +m[1]);
  assert.ok(Math.abs(w.reduce((a, x) => a + x, 0) - 100) < 0.05 && w.length === 3, 'For, still out and Against fill the bar');
  assert.match(b, /class="asm-cut" style="left:50%"[^>]*><span>½</); assert.match(asmLkBar(V(4, 0, 5), true), /left:66\.67%[^>]*><span>⅔</);
  assert.match(b, /aria-label="4 for, 0 against, 5 still out\. To pass, For must reach half of the votes\."/);
  assert.doesNotMatch(asmLkBar(V(0, 0, 0), false), /<i /, 'an empty bar with no votes');
});

test('the stamp: passing, failing, tied, short, none; it lands again only when it changes', () => {
  const api = load(), s = (V, mk) => api.asmLkStamp({ rows: [], ...V }, mk);
  assert.match(s({ y: 0, n: 0 }), /class="asm-pst none"><b>No votes yet/);
  assert.match(s({ y: 4, n: 0, ok: true }), /class="asm-pst up new"><b>Passing<\/b><small>as things stand/);
  assert.match(s({ y: 4, n: 0, ok: true }), /class="asm-pst up"><b>Passing/, 'the same stamp again does not land again');
  assert.match(s({ y: 2, n: 2, ok: true, cv: 'd' }), /class="asm-pst up/);
  assert.match(s({ y: 2, n: 2 }), /tie[^"]*"><b>Tied: the Delegate decides/);
  assert.match(s({ y: 2, n: 2 }, 'x'), /down[^"]*"><b>Tied, so failing/);
  assert.match(s({ y: 3, n: 2 }, 's'), /down[^"]*"><b>Short of two to one/);
  assert.match(s({ y: 3, n: 2, vt: 'p0' }), /Short of two to one/);
  assert.match(s({ y: 1, n: 2 }), /down[^"]*"><b>Failing/);
});

test('how the count built up: For and Against step by step to now, abstentions and votes yet to come left out', () => {
  const { asmLkTimeline } = load(), st = count({ f: 3, a: 2, u: 1, n: 2, F: 1, U: 2, del: '', me: '' });
  const h = asmLkTimeline(st, NOW), last = d => +[...d.matchAll(/V([\d.]+)/g)].pop()[1];
  const ly = /class="asm-tl-y" d="([^"]*)"/.exec(h)[1], ln = /class="asm-tl-n" d="([^"]*)"/.exec(h)[1];
  assert.equal(last(ly), 8, 'For, the larger, ends at the top');
  assert.ok(Math.abs(last(ln) - (58 - st.V.n / st.V.y * 50)) < 0.1, 'Against ends at its count');
  assert.equal((ly.match(/V/g) || []).length, 4, 'one step a For vote: three players and a computer nation');
  assert.equal((ln.match(/V/g) || []).length, 2);
  assert.ok(ly.endsWith('H' + +(2.3 / 3 * 300).toFixed(2)), 'the lines reach now');
  assert.match(h, /class="asm-tl-now"/); assert.equal((h.match(/class="asm-tl-d"/g) || []).length, 2, 'the days marked');
  assert.match(h, /<span>Day 1<\/span><span>Day 2<\/span><span>Day 3<\/span>/);
  assert.match(h, /aria-label="How the count built up over the 3 days: 3\.3 for and 2 against so far\."/);
  assert.equal(asmLkTimeline(count({ a: 2, u: 3, del: '', me: '' }), NOW), '', 'nothing to draw before the first vote for or against');
  assert.doesNotMatch(asmLkTimeline(st, T1 + 1000), /asm-tl-now/, 'no now line once the count has closed');
});

test('the vote card shows the count once, with the stamp, the bar, the chamber and the build-up; the list rows lead to their seats', () => {
  const v = fn('asmVoteCard');
  assert.match(v, /<div class="asm-tn lk">\$\{asmLkStamp\(V,mk\)\}<span class="asm-left">Closes in/);
  assert.match(v, /\$\{asmLkBar\(V,two\)\}/); assert.match(v, /\$\{asmLkSwayWords\(V,two\)\}/);
  assert.match(v, /\$\{asmChamber\(st,now\)\}\$\{asmLkTimeline\(st,now\)\}/);
  assert.match(v, /two=mk==='x'\|\|mk==='s'\|\|!!V\.vt/, 'the mark is two thirds for a condemnation, sanctions or a vetoed resolution, as asmTally counts');
  assert.match(fn('asmTally'), /two=asmTg\(L\.cat\)==='x'\|\|asmTg\(L\.cat\)==='s'\|\|!!vt/);
  assert.doesNotMatch(v, /asm-y|asm-n"/, 'no second count over the chamber');
  assert.equal((v.match(/<li data-seat="\$\{esc\(r\.id\)\}">/g) || []).length, 2, 'players and computer nations');
  assert.match(fn('asmEmCard'), /\$\{asmLkBar\(V,!!V\.vt\)\}/, 'the emergency session’s bar has the mark too');
  assert.equal((html.match(/\nfunction asmChamber\(/g) || []).length, 1, 'the chamber is drawn in one place');
  assert.match(html, /\nfunction asmHemiPos\(/, 'the summons’ ceremony keeps its own half circle');
});

test('styles: tokens only, motion only when wanted, the key in two columns on a phone', () => {
  assert.doesNotMatch(css.replace(/\/\*[^]*?\*\//g, ''), /#[0-9a-f]{3,8}\b/i, 'colours from the theme, so dark mode follows');
  for (const k of ['asm-pst-in', 'asm-sc-in']) assert.match(css, new RegExp(`@media \\(prefers-reduced-motion:no-preference\\)\\{[^}]*animation:${k}`), k + ' only without reduced motion');
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.asm-vl li\.asm-flash\{animation:none/);
  const phone = css.slice(css.indexOf('@media (max-width:560px)'));
  assert.match(phone, /\.asm-ch-k\{display:grid;grid-template-columns:1fr 1fr/); assert.match(phone, /\.asm-ch\{margin-left:-12px;margin-right:-12px\}/);
  assert.match(phone, /\.asm-ch-n\{font-size:calc\(var\(--fs,19px\) \* 1\.18\)\}/, 'a bigger count');
  assert.doesNotMatch(html, /\.asm-st\{|\.asm-st\.del/, 'the old dots’ styles are gone');
});
