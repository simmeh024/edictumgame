// The 300-nation gift's new drawn things, before game/edictum.html is touched (2 Dec 2026).
// Slices hash, rng, czShieldPath and the two earlier card patterns (m100PatBody, m200PatBody) straight out of the
// game, adds the proposed Trecenti pattern and Triple arches shield beside them, and writes one sheet to look at:
//   node tools/mockups/render-milestone-300.mjs
// Output: tools/mockups/milestone-300.html (self-contained; open it).
import {readFileSync, writeFileSync} from 'node:fs';

const game = readFileSync(new URL('../../game/edictum.html', import.meta.url), 'utf8');

/* one function, by name, from the game source: from "function name(" to its matching brace */
function slice(name) {
  const head = `function ${name}(`;
  const i = game.indexOf(head);
  if (i < 0) throw new Error(`${name} not found in game/edictum.html`);
  let d = 0, start = game.indexOf('{', i);
  for (let k = start; k < game.length; k++) {
    if (game[k] === '{') d++;
    else if (game[k] === '}' && --d === 0) return game.slice(i, k + 1);
  }
  throw new Error(`${name}: unbalanced braces`);
}

const src = ['hash', 'rng', 'czShieldPath', 'm100PatBody', 'm200PatBody'].map(slice).join('\n');
const {hash, rng, czShieldPath, m100PatBody, m200PatBody} = new Function(
  `${src}\nreturn {hash,rng,czShieldPath,m100PatBody,m200PatBody};`)();

/* ── the two proposals ──────────────────────────────────────────────────────────────────────────── */

/* the Triple arches shield: three round arches in an arcade, after the one of the 100-nation gift and the two of
   the 200-nation gift */
const TRIARCH = 'M6,26C6,14 12,6 20.7,6C29.4,6 34.6,13 35.3,21C36.1,13 41.3,6 50,6C58.7,6 63.9,13 64.7,21C65.5,13 70.6,6 79.3,6C88,6 94,14 94,26V58C94,90 74,106 50,117C26,106 6,90 6,58Z';

/* the Trecenti card pattern: a rayed medal round a Roman CCC on the right, beside three hundred dots */
function m300PatBody(seed) {
  const q = v => (+v).toFixed(1), r = rng(seed || 13), cx = 835, cy = 160;
  let o = `<circle cx="${cx}" cy="${cy}" r="128"/><circle cx="${cx}" cy="${cy}" r="88"/><circle cx="${cx}" cy="${cy}" r="82" stroke-opacity=".6"/>`;
  /* thirty rays between the rim and the inner ring */
  for (let i = 0; i < 30; i++) {
    const a = i * Math.PI / 15, c = Math.cos(a), s = Math.sin(a);
    o += `<path d="M${q(cx + 92 * c)},${q(cy + 92 * s)}L${q(cx + 124 * c)},${q(cy + 124 * s)}" stroke-width="${i % 2 ? 1 : 2}"/>`;
  }
  /* CCC: three Roman Cs with serifs, side by side */
  const Ro = 27, Ri = 19.5, A = 0.72, ca = Math.cos(A), sa = Math.sin(A);
  for (const dx of [-47, 0, 47]) {
    const x0 = cx + dx, P = (rr, a) => q(x0 + rr * Math.cos(a)) + ',' + q(cy + rr * Math.sin(a)), xo = x0 + Ro * ca, xi = x0 + Ri * ca;
    o += `<path d="M${P(Ro, -A)}A${Ro},${Ro} 0 1 0 ${P(Ro, A)}L${P(Ri, A)}A${Ri},${Ri} 0 1 1 ${P(Ri, -A)}Z" stroke-width="1.4"/>`;
    for (const sg of [-1, 1]) o += `<path d="M${q(xo)},${q(cy + sg * (Ro * sa + 5))}V${q(cy + sg * Ri * sa)}H${q(xi)}" stroke-width="1.4"/>`;
  }
  /* three hundred dots, twenty-five by twelve */
  for (let i = 0; i < 12; i++) for (let j = 0; j < 25; j++) o += `<circle cx="${405 + j * 11}" cy="${99.5 + i * 11}" r="1.9" fill="currentColor" stroke="none"/>`;
  /* and small four-pointed stars further off */
  for (let i = 0; i < 14; i++) {
    const x = 26 + r() * 330, y = 24 + r() * 272, s = 3 + r() * 5;
    o += `<path d="M${q(x)},${q(y - s)}L${q(x + s * .25)},${q(y - s * .25)}L${q(x + s)},${q(y)}L${q(x + s * .25)},${q(y + s * .25)}L${q(x)},${q(y + s)}L${q(x - s * .25)},${q(y + s * .25)}L${q(x - s)},${q(y)}L${q(x - s * .25)},${q(y - s * .25)}Z" fill="currentColor" fill-opacity=".5"/>`;
  }
  return o;
}

/* the proposed map colour, beside the two earlier gifts' */
const MCS = [['#7A1F5C', 'Triumph Purple', '100 nations'], ['#8EA4BC', 'Moonstone', '200 nations'], ['#6E2639', 'Porphyry', '300 nations (new)']];

/* ── the sheet ──────────────────────────────────────────────────────────────────────────────────── */

/* a card pattern as the nation cards draw it */
const pat = body => `<svg class="czp" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${body}</g></svg>`;

/* the arms, the way czArmsSVG builds them: the field clipped to the shield, a sheen over it, the outline on top */
let seq = 0;
function arms(path, t1, t2, half) {
  const id = 'a' + (++seq);
  return `<svg class="cz-arms" viewBox="-3 -3 106 126" aria-hidden="true"><defs><clipPath id="${id}"><path d="${path}"/></clipPath>
<radialGradient id="${id}g" cx=".3" cy=".2" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></radialGradient></defs>
<g clip-path="url(#${id})"><rect x="-5" y="-5" width="110" height="130" fill="${t1}"/>${half ? `<rect x="-5" y="58" width="110" height="67" fill="${t2}"/>` : ''}<rect x="-5" y="-5" width="110" height="130" fill="url(#${id}g)"/></g>
<path d="${path}" fill="none" stroke="#2b2b2b" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
}

const SH = [['triumph', 'Triumphal arch', 'one arch · 100 nations'], ['twin', 'Twin arches', 'two arches · 200 nations'], ['triarch', 'Triple arches', 'three arches · 300 nations (new)']];
const pathOf = s => s === 'triarch' ? TRIARCH : czShieldPath(s);
const seed = hash('Trecenti');

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The 300-nation gift</title>
<style>
:root{--ink:#241c10;--sheet:#fbf7ee;--line:#d9cfba;--hint:#6f6350}
*{box-sizing:border-box}
body{margin:0;padding:28px 20px 60px;background:#efe8da;color:var(--ink);font:15px/1.55 Georgia,'Times New Roman',serif}
.wrap{max-width:1000px;margin:0 auto}
h1{font-size:26px;margin:0 0 4px}h2{font-size:19px;margin:34px 0 10px;border-bottom:1px solid var(--line);padding-bottom:6px}
p.lede{margin:0 0 6px;color:var(--hint)}
.card{background:var(--sheet);border:1px solid var(--line);border-radius:8px;padding:16px 18px;margin:14px 0}
.cap{margin:8px 0 0;font-size:13px;color:var(--hint)}
.cap b{color:var(--ink)}
.new{box-shadow:0 0 0 2px rgba(110,38,57,.35)}
/* card patterns, as they sit on a nation card */
.pcard{position:relative;height:150px;border-radius:8px;overflow:hidden;background:linear-gradient(135deg,#2f3c52,#1d2635);color:rgba(255,255,255,.5)}
.pcard .czp{position:absolute;inset:0;width:100%;height:100%}
.pcard span{position:absolute;left:16px;bottom:12px;font:600 17px/1 Georgia,serif;color:#fff;letter-spacing:.04em}
/* shields */
.shelf{display:flex;gap:26px;flex-wrap:wrap;align-items:flex-end}
.sh{text-align:center}
.cz-arms{display:block}
.big .cz-arms{width:108px;height:130px}
.mid .cz-arms{width:62px;height:75px}
.sm .cz-arms{width:30px;height:36px}
.row3{display:flex;gap:14px;align-items:flex-end;justify-content:center}
.nm{font-weight:600;margin:8px 0 0}
.sub{font-size:12px;color:var(--hint)}
/* map colours */
.hexes{display:flex;gap:22px;flex-wrap:wrap}
.hx{text-align:center}
.hx i{display:block;width:62px;height:70px;background:var(--hx);clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}
.hx .nm{margin-top:6px}
.on{background:#e7dcc6;padding:10px 12px;border-radius:6px;display:inline-block}
ul{margin:6px 0 0;padding-left:20px}
li{margin:3px 0}
@media (prefers-color-scheme:dark){
 :root{--ink:#ece4d4;--sheet:#1f1b15;--line:#413a2e;--hint:#a99b84}
 body{background:#14110d}
 .on{background:#2b2519}
 .cz-arms path[stroke="#2b2b2b"]{stroke:#d8cfbb}
}
</style></head>
<body><div class="wrap">
<h1>The 300-nation gift</h1>
<p class="lede">Three new things for Customise, drawn here before the game is touched. The shield paths and the two
earlier card patterns are sliced out of <code>game/edictum.html</code>, so what is below is what the game would draw.</p>

<h2>1 &middot; The Trecenti card pattern</h2>
<p>After Centum (a laurel wreath round <b>C</b>, a hundred dots) and Ducenti (a beaded medal round <b>CC</b>, two
hundred dots): a rayed medal round <b>CCC</b>, with thirty rays, beside three hundred dots in twenty-five by twelve.</p>
<div class="card"><div class="pcard">${pat(m100PatBody(hash('Centum')))}<span>Centum &middot; 100</span></div><p class="cap">Today, the 100-nation gift.</p></div>
<div class="card"><div class="pcard">${pat(m200PatBody(hash('Ducenti')))}<span>Ducenti &middot; 200</span></div><p class="cap">Today, the 200-nation gift.</p></div>
<div class="card new"><div class="pcard">${pat(m300PatBody(seed))}<span>Trecenti &middot; 300</span></div><p class="cap"><b>New.</b> Thirty rays, three Cs, three hundred dots.</p></div>

<h2>2 &middot; The Triple arches shield</h2>
<p>The arcade grows by one arch a tier.</p>
<div class="card"><div class="shelf">
${SH.map(([s, nm, sub]) => `<div class="sh big"><div>${arms(pathOf(s), '#2457A6', '#E2B13C', 1)}</div><p class="nm">${nm}</p><p class="sub">${sub}</p></div>`).join('')}
</div><p class="cap">Azure and Or, party per fess, at the size of the big preview in Customise.</p></div>
<div class="card"><div class="shelf">
${SH.map(([s, nm]) => `<div class="sh"><div class="row3"><span class="mid">${arms(pathOf(s), '#C0282D', '#F2F1EA', 0)}</span><span class="mid">${arms(pathOf(s), '#23804A', '#F2F1EA', 1)}</span><span class="sm">${arms(pathOf(s), '#1E1E1E', '#C3CCD6', 1)}</span></div><p class="nm">${nm}</p></div>`).join('')}
</div><p class="cap">The tile size, and the 30&times;36 the gift list and the nation header use.</p></div>

<h2>3 &middot; The Porphyry map colour</h2>
<p>A deep imperial purple-red, beside the two colours the earlier gifts gave.</p>
<div class="card"><div class="hexes">
${MCS.map(([c, nm, sub], i) => `<div class="hx${i === 2 ? ' new' : ''}"><i style="--hx:${c}"></i><p class="nm">${nm}</p><p class="sub">${sub}</p><p class="sub">${c}</p></div>`).join('')}
</div><p class="cap">Shown as the hex chip in Settings and Customise. Against the eighteen everyone has
(Rose, Amber, Mustard, Lime, Green, Teal, Azure, Indigo, Violet, Magenta, Umber, Slate, Pine, Charcoal, Coral,
Blush, Sage, Sand) the nearest is Pine; Porphyry sits well clear of it.</p></div>
<div class="card"><p class="on">Every map colour, for the comparison:
${['#D1495B', '#E07A2F', '#D9A42B', '#8DB33A', '#3E9B5C', '#2A9D8F', '#3A8FD1', '#4E64C9', '#7B5BC4', '#B4539B', '#9C6B3F', '#6F8A99', '#15523C', '#30332F', '#F08D70', '#EFA9BF', '#87A37E', '#CFAE72', '#2B4C7E', '#A3243B', '#6B7F2A', '#7A1F5C', '#8EA4BC', '#6E2639'].map(c => `<span style="display:inline-block;width:26px;height:30px;margin:0 2px;background:${c};clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)" title="${c}"></span>`).join('')}
<br><span class="sub">The last one is Porphyry.</span></p></div>

<h2>The rest of the gift, for context</h2>
<ul>
<li>Two boxes, as at 100 and 200. The first holds <b>+300 of every material</b> (food, timber, iron, oil, goods),
the second the <b>Tercentenary regalia</b>: the three things above.</li>
<li>A prismatic achievement, <b>I Was Here at 300</b>, with the first box opened.</li>
<li>Shown once, to each of the first three hundred nations, in every region.</li>
</ul>
</div></body></html>`;

const out = new URL('./milestone-300.html', import.meta.url);
writeFileSync(out, html);
console.log('wrote', out.pathname.replace(/^\//, ''));
