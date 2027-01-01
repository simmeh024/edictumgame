/* ───────── Citadel Ares: the battle pop-up (#834; docs/ca-battle-report.md; ideas 207 to 210, 212, 261, 264 and 476; a lazy page) ─────────
   A battle, as this nation may know it (caForces/{uid}/rep/{battle}, written by the server: functions/ca-report-core.js). The
   page shows that document and works nothing out of its own.
     scene(r)      five seconds of it: the attacker comes from the left, the defender from the right, each drawn from its own
                   models (lazy page cakit) in its nation's colours, on the hex's ground; they fire; the loser falls back and
                   the winner's flag goes up. The scene as it is drawn is its last picture, and the class crp-go plays what
                   leads up to it: so a still picture, for reduced motion, is the same scene without that class.
     divFlag       a division's flag: its nation's, with the emblem of its branch and its number (idea 264); any page may use it.
     dialog        the pop-up: the scene, then Result (won or lost, the dice against the chance, what it cost) and Details.
     list          the last battles, on the Cities page.
   Every unit is a layer of its own that only moves (transform and opacity), and each model is drawn once and pointed at.
   When it opens, and what waits for what, is game/parts/js/2026-12-26-ca-battle-popup.js. The styles are here, not in app.css. */
(window.EdictumLazy || (window.EdictumLazy = {})).careport = function (G) {
  'use strict';
  const { S, CRP, DIE_SVG, esc, list, cap1, lzMod, flagSVG, nationColor, findNation, casName, placePhrase, fmtDate, peaceWhen, safeColor } = G;
  const K = () => lzMod('cadivcore'), kit = () => lzMod('cakit');
  const PLAY = 5000;
  const CSS = `
.crp-bg{z-index:121;align-items:start;padding:clamp(12px,calc((100dvh - 880px)/2),12vh) 12px 12px}
.crp{width:100%;max-width:780px;max-height:calc(100dvh - 24px);overflow:auto;padding:0;text-align:left;border-color:var(--rule);box-shadow:0 18px 60px rgb(0 0 0/.42)}
.crp .h2{margin:2px 0 0;font-size:24px}.crp .h2:focus{outline:none}
.crp-hd{display:flex;gap:12px;align-items:flex-start;padding:16px 18px 10px}.crp-hd>div{flex:1;min-width:0}
.crp-x{flex:none;width:40px;height:40px;margin:-6px -8px 0 0;border:0;border-radius:6px;background:none;color:var(--ink-2);font-size:24px;line-height:1;cursor:pointer}.crp-x:hover{background:var(--sheet-2);color:var(--ink)}
.crp-vs{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;padding:0 18px 12px}
.crp-side{display:flex;gap:12px;align-items:center;min-width:0}.crp-side.r{flex-direction:row-reverse;text-align:right}
.crp-side b{display:block;font-family:var(--f-display);font-size:18px;line-height:1.15;overflow-wrap:anywhere}.crp-side small{display:block;font-size:13px;color:var(--ink-2)}
.crp-vs>i{font:500 12px var(--f-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3)}
.crp-flag{flex:none;display:block;width:84px;aspect-ratio:3/2;border-radius:2px;box-shadow:0 1px 5px rgb(0 0 0/.35);overflow:hidden}.crp-flag svg{display:block;width:100%;height:100%}
.crp-st{position:relative;aspect-ratio:640/300;overflow:hidden;background:var(--k-sky);contain:strict;isolation:isolate;--gold:#f3cf73}
.crp-st>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.crp-u{position:absolute;pointer-events:none}.crp-u.r{transform:scaleX(-1)}
.crp-mv,.crp-mv>svg{display:block;width:100%;height:100%;overflow:visible}.crp-mv{position:relative;will-change:transform}
.crp-lose .crp-mv{transform:translateX(var(--back,-34%))}.crp-win .crp-mv{transform:translateX(var(--on,16%))}.crp-lose.gone .crp-mv{opacity:0}
.crp-fl{position:absolute;width:var(--w,30%);aspect-ratio:1;margin:calc(var(--w,30%)/-2) 0 0 0;opacity:0}
.crp-fl svg,.crp-bu svg{display:block;width:100%;height:100%;overflow:visible}
.crp-bu{position:absolute;opacity:0;transform-origin:50% 88%}
.crp-tr{position:absolute;height:3px;border-radius:2px;opacity:0;background:linear-gradient(90deg,transparent,#fff3b8 70%,#fff);transform-origin:0 50%}
.crp-tr.r{background:linear-gradient(270deg,transparent,#fff3b8 70%,#fff)}
.crp-sm{position:absolute;transform-origin:50% 100%}.crp-sm svg{display:block;width:100%;height:100%;overflow:visible}
.crp-pole{position:absolute}.crp-pole>svg{display:block;width:100%;height:100%;overflow:visible}
.crp-pf{position:absolute;left:54%;top:3%;width:112%;aspect-ratio:3/2;border-radius:1px;overflow:hidden;box-shadow:0 1px 3px rgb(0 0 0/.4);transform-origin:0 50%}
.crp-pole.l .crp-pf{left:auto;right:54%}.crp-pf svg{display:block;width:100%;height:100%}.crp-pf.down{opacity:0;transform:translateY(190%)}
.crp-ban{position:absolute;left:0;right:0;top:0;padding:18px 12px 34px;text-align:center;color:#fff;background:linear-gradient(rgb(8 14 18/.72),rgb(8 14 18/.46) 62%,transparent)}
.crp-ban b{display:block;font-family:var(--f-display);font-weight:650;font-size:clamp(30px,6.4vw,50px);line-height:1;letter-spacing:.005em;color:var(--gold);text-shadow:0 2px 12px rgb(0 0 0/.55)}.crp-ban.lost b{color:#f1b1a4}
.crp-ban span{display:block;margin-top:5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px;text-shadow:0 1px 4px rgb(0 0 0/.7)}
.crp-skip{position:absolute;right:10px;bottom:10px;min-height:40px;padding:0 16px;border:1px solid rgb(255 255 255/.55);border-radius:20px;background:rgb(10 18 22/.66);color:#fff;font:600 14px var(--f-body,inherit);cursor:pointer}.crp-skip:hover{background:rgb(10 18 22/.86)}
.crp-st:not(.crp-go) .crp-skip{display:none}
.crp-go .crp-ban{animation:crp-ban ${PLAY}ms both}
.crp-go .crp-mv{animation:crp-mv ${PLAY}ms both}.crp-go .crp-mv>svg{animation:crp-kick .34s var(--a,9s) ease-out,crp-kick .34s var(--b,9s) ease-out}
.crp-go .crp-foot .crp-mv>svg{animation:crp-step .17s linear 8 alternate,crp-kick .3s var(--a,9s) ease-out,crp-kick .3s var(--b,9s) ease-out}
.crp-go .crp-fl{animation:crp-fl .26s var(--a,9s) linear,crp-fl .26s var(--b,9s) linear}
.crp-go .crp-bu{animation:crp-bu .95s var(--a) cubic-bezier(.15,.7,.3,1)}
.crp-go .crp-tr{animation:crp-tr .22s var(--a) linear}
.crp-go .crp-sm{animation:crp-sm ${PLAY}ms both}
.crp-go .crp-pf.up{animation:crp-up ${PLAY}ms both}.crp-go .crp-pf.down{animation:crp-dn ${PLAY}ms both}
@keyframes crp-mv{0%{transform:translateX(var(--in,-190%));opacity:1;animation-timing-function:cubic-bezier(.2,.6,.3,1)}27%{transform:none;opacity:1}66%{transform:none;opacity:1;animation-timing-function:cubic-bezier(.5,0,.4,1)}}
@keyframes crp-step{from{transform:none}to{transform:translateY(-3.4%)}}
@keyframes crp-kick{0%,100%{transform:none}22%{transform:translateX(-3.6%)}}
@keyframes crp-fl{0%{opacity:1;transform:scale(.5)}45%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.1)}}
@keyframes crp-bu{0%{opacity:0;transform:scale(.2)}12%{opacity:1}55%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.25) translateY(-6%)}}
@keyframes crp-tr{0%{opacity:1;transform:translateX(0) scaleX(.4)}100%{opacity:1;transform:translateX(var(--go)) scaleX(1)}}
@keyframes crp-sm{0%,62%{opacity:0;transform:scale(.3)}84%{opacity:1}}
@keyframes crp-dn{0%,66%{opacity:1;transform:none}77%{opacity:1;transform:translateY(190%)}80%,100%{opacity:0;transform:translateY(190%)}}
@keyframes crp-up{0%,77%{opacity:0;transform:translateY(190%)}79%{opacity:1}92%,100%{opacity:1;transform:none}}
.crp-go .crp-pf.stay{animation:none}
@keyframes crp-ban{0%,86%{opacity:0;transform:translateY(-10px)}97%,100%{opacity:1;transform:none}}
.crp-quiet :is(.crp-fl,.crp-bu,.crp-tr){display:none}
.crp-body{padding:14px 18px 6px}.crp-body[hidden]{display:none}
.crp-tabs{display:flex;gap:2px;padding:0 18px;border-bottom:1px solid var(--rule);background:var(--sheet-2)}
.crp-tabs button{min-height:44px;padding:0 16px;border:0;border-bottom:3px solid transparent;background:none;color:var(--ink-2);font-weight:600;font-size:15px;cursor:pointer}.crp-tabs [aria-selected="true"]{color:var(--ink);border-bottom-color:var(--accent)}
.crp-say{font-size:16px;margin:0 0 12px!important}
.crp-dice{display:flex;gap:14px;align-items:center;margin:0 0 14px}.crp-dice .die{width:64px;height:64px}.crp-dice .die-n{font-size:15px}.crp-dice>div:last-child{flex:1;min-width:0}
.crp-bar{position:relative;height:12px;border-radius:6px;background:var(--away);border:1px solid var(--rule)}.crp-bar i{position:absolute;inset:0 auto 0 0;border-radius:6px 0 0 6px;background:var(--hit);border-right:2px solid var(--ink-3)}.crp-bar{--hit:var(--accent-soft);--away:var(--down-soft)}.crp-bar.def{--hit:var(--down-soft);--away:var(--accent-soft)}
.crp-bar u{position:absolute;top:-5px;bottom:-5px;width:4px;margin-left:-2px;border-radius:2px;background:var(--ink)}
.crp-dice p{margin:0 0 6px;font-size:14px}.crp-dice p+div+p{margin:7px 0 0;font-size:13px;color:var(--ink-2)}
.crp-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px 26px}
.crp-two h3{margin:0 0 6px;font-family:var(--f-display);font-size:17px}
.crp-ls{list-style:none;margin:0;padding:0}.crp-ls li{display:flex;justify-content:space-between;gap:14px;padding:6px 0;border-bottom:1px solid var(--rule-2);font-size:14.5px}.crp-ls li>span:last-child{flex:none;max-width:60%;text-align:right;font-variant-numeric:tabular-nums}
.crp-ls .z{color:var(--ink-3)}.crp-ls .x{color:var(--down);font-weight:600}
.crp-note{margin:8px 0 0!important;font-size:13px;color:var(--ink-2)}
.crp-gone{padding:8px 12px;border-left:3px solid var(--down);background:var(--down-soft);margin:0 0 12px!important}
.crp-ft{position:sticky;bottom:0;z-index:3;display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin-top:10px;padding:10px 18px 12px;background:var(--sheet);border-top:1px solid var(--rule-2)}.crp-ft label{display:flex;gap:8px;align-items:center;min-height:40px;margin-left:auto;font-size:14px;cursor:pointer}
.crp-list{list-style:none;margin:8px 0 0;padding:0}.crp-list li{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--rule-2)}
.crp-of{margin:0;padding:10px 18px 0}.crp-grp{padding:4px 18px 8px}.crp-grp .h3{margin:8px 0 2px}.crp-grp p{margin:0}
.crp-list .crp-flag{width:44px}.crp-list p{flex:1 1 240px;margin:0;min-width:0}.crp-list p small{display:block;font-size:13px;color:var(--ink-2)}.crp-list .won b{color:var(--up)}.crp-list .lost b{color:var(--down)}
@media (max-width:560px){.crp-bg{padding:12px 6px 6px}.crp-hd{padding:12px 14px 8px}.crp-vs{padding:0 14px 10px;gap:6px;align-items:start}.crp-vs>i{align-self:center}.crp-side{flex-direction:column;align-items:flex-start;gap:6px}.crp-side.r{flex-direction:column;align-items:flex-end}.crp-side b{font-size:16px}.crp-flag{width:66px}
.crp-st{aspect-ratio:1.8}.crp-in{position:absolute;inset:0 -9.4% 0 -9.4%}.crp-ban{padding:9px 10px 22px}.crp-ban b{font-size:28px}.crp-ban span{margin-top:3px;font-size:13px}.crp-body{padding:12px 14px 4px}.crp-tabs{padding:0 6px}.crp-ft{padding:8px 12px 10px;gap:6px 8px}.crp-ft .btn{flex:1 1 auto;padding-left:8px;padding-right:8px;font-size:14px}.crp-ft label{margin:0;flex-basis:100%;min-height:32px}.crp-dice .die{width:54px;height:54px}}
@media (min-width:561px){.crp-in{position:absolute;inset:0}}
.crp-in>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
`;
  function style() { if (!document.getElementById('crp-css')) { const s = document.createElement('style'); s.id = 'crp-css'; s.textContent = CSS; document.head.appendChild(s); } }

  /* ── small drawing tools, in the kits' own classes (game/lazy/cakit.js: k-b paint, k-un uniform, k-r rubber…) ── */
  const q = x => Math.round(x * 10) / 10, P = (c, d, st) => `<path class="k-${c}" d="${d}"${st ? ` style="${st}"` : ''}/>`;
  const dice = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const fill = (d, c, o = 1) => `<path d="${d}" style="fill:${c}${o < 1 ? `;fill-opacity:${o}` : ''}"/>`, k = c => `var(--k-${c})`;
  const ell = (x, y, a, b = a) => `M${q(x - a)} ${q(y)}a${q(a)} ${q(b)} 0 1 0 ${q(2 * a)} 0a${q(a)} ${q(b)} 0 1 0 ${q(-2 * a)} 0Z`;
  /* a limb: two rounds and what is between them */
  function limb([x1, y1, r1], [x2, y2, r2]) {
    const D = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / D, ny = (x2 - x1) / D, p = (x, y, r, s) => `${q(x + nx * r * s)} ${q(y + ny * r * s)}`;
    return `M${p(x1, y1, r1, 1)}L${p(x2, y2, r2, 1)}A${r2} ${r2} 0 0 0 ${p(x2, y2, r2, -1)}L${p(x1, y1, r1, -1)}A${r1} ${r1} 0 0 0 ${p(x1, y1, r1, 1)}Z`;
  }
  const part = (c, d, sh = 'gx') => P(c, d) + (sh ? P(sh, d) : '');

  /* ── a soldier, whole, facing right, with the real weapon at the shoulder: 120 by 130, standing on y 124 ── */
  const GUN = .275;
  function soldier(id, kneel, sec) {
    const y0 = kneel ? 18 : 0, x0 = kneel ? 2 : 0, at = (x, y, r) => [x + x0, y + y0, r], boot = (x, y) => part('lh d3', `M${x - 5} ${y - 9}L${x + 4} ${y - 9}L${x + 4.6} ${y - 5}C${x + 9} ${y - 4.6} ${x + 12} ${y - 3} ${x + 12} ${y}L${x - 5.4} ${y}Z`);
    const leg = (h, n, a, c) => part(c, limb(h, n)) + part(c, limb(n, a)), W = kit();
    const hip = kneel ? [43, 92, 8.6] : [46, 78, 8.6];
    const far = kneel ? leg(hip, [64, 97, 7], [61, 115, 5], 'un d2') + boot(61, 124) : leg(hip, [62, 97, 6.8], [66, 115, 4.8], 'un d2') + boot(66, 124);
    const near = kneel ? leg(hip, [42, 116, 7.2], [22, 119, 5], 'un d1') + part('lh d3', 'M24 113L14 113C11 116 11 121 13 124L24 124Z') : leg(hip, [41, 99, 7], [27, 115, 5], 'un d1') + boot(27, 124);
    const [sx, sy] = at(47, 53), T = `M${q(sx - 9)} ${q(sy - 4)}C${q(sx - 3)} ${q(sy - 9)} ${q(sx + 8)} ${q(sy - 9)} ${q(sx + 12)} ${q(sy - 2)}L${q(hip[0] + 11)} ${hip[1]}L${q(hip[0] - 9)} ${hip[1]}Z`;
    const pack = part('b2 d1', `M${q(sx - 23)} ${q(sy - 5)}C${q(sx - 23)} ${q(sy - 9)} ${q(sx - 9)} ${q(sy - 9)} ${q(sx - 8)} ${q(sy - 4)}L${q(sx - 6)} ${q(sy + 17)}L${q(sx - 21)} ${q(sy + 17)}Z`) + part('un u1', limb([sx - 21, sy - 9, 4], [sx - 9, sy - 9, 4])) + P('sm', `M${q(sx - 22)} ${q(sy + 4)}L${q(sx - 7)} ${q(sy + 4)}`);
    const belt = P('b3', `M${hip[0] - 9.6} ${hip[1] - 9}L${hip[0] + 11} ${hip[1] - 9}L${hip[0] + 11} ${hip[1] - 4.6}L${hip[0] - 9.4} ${hip[1] - 4.6}Z`) + part('b2', `M${hip[0] - 8} ${hip[1] - 8}h7v9h-7Z`) + part('b2', `M${hip[0] + 3} ${hip[1] - 8}h7v9h-7Z`) + part('lh', limb([hip[0] - 11, hip[1] - 1, 3.6], [hip[0] - 11, hip[1] + 5, 3.6]));
    const strap = P('b3', `M${q(sx - 3)} ${q(sy - 7.4)}L${q(sx + 1)} ${q(sy - 7.6)}L${hip[0] + 4} ${hip[1] - 9}L${hip[0]} ${hip[1] - 9}Z`);
    const [hx, hy] = at(57, 34);
    const head = part('s', limb([hx - 3, hy + 8, 4.4], [hx - 6, hy + 15, 4.6]), 'ga') + part('s', `M${q(hx - 8)} ${q(hy - 4)}L${q(hx + 6.4)} ${q(hy - 4)}L${q(hx + 7.6)} ${q(hy + 1)}L${q(hx + 9.4)} ${q(hy + 3.6)}L${q(hx + 7.2)} ${q(hy + 4.6)}L${q(hx + 7)} ${q(hy + 8)}C${q(hx + 5)} ${q(hy + 11)} ${q(hx)} ${q(hy + 11)} ${q(hx - 4)} ${q(hy + 8)}C${q(hx - 8)} ${q(hy + 5)} ${q(hx - 8.6)} ${q(hy)} ${q(hx - 8)} ${q(hy - 4)}Z`, 'ga')
      + P('h n', ell(hx + 4.4, hy + .4, 1)) + P('sp', `M${q(hx - 3)} ${q(hy - 1)}L${q(hx + 1)} ${q(hy + 9.6)}`)
      + part('b', `M${q(hx - 13)} ${q(hy + .6)}C${q(hx - 14)} ${q(hy - 15)} ${q(hx + 9)} ${q(hy - 17)} ${q(hx + 9.4)} ${q(hy - 4)}L${q(hx + 13)} ${q(hy - 2)}C${q(hx + 13)} ${q(hy - .2)} ${q(hx + 11)} ${q(hy)} ${q(hx + 8)} ${q(hy - .8)}C${q(hx + 1)} ${q(hy - 2.4)} ${q(hx - 5)} ${q(hy + 1)} ${q(hx - 13)} ${q(hy + .6)}Z`, 'gt') + P('hl', `M${q(hx - 9)} ${q(hy - 8)}C${q(hx - 6)} ${q(hy - 12)} ${q(hx)} ${q(hy - 13)} ${q(hx + 3)} ${q(hy - 12)}`);
    /* the weapon's butt at the shoulder, its bore along the eye */
    const gx = sx - 2 - 26 * GUN, gy = sy - 1 - 90 * GUN, on = (x, y) => [gx + x * GUN, gy + y * GUN], [tx, ty] = on(120, 95), [fx, fy] = on(184, 88);
    const gun = `<g transform="translate(${q(gx)} ${q(gy)}) scale(${GUN})">${W.model(id, { sec, alone: true })}</g>`, hand = (x, y) => part('s', ell(x, y, 3.4, 3.1), 'ga');
    return far + part('un d2', limb([sx + 7, sy + 1, 5.4], [(sx + 7 + fx) / 2, sy + 12, 4.6])) + part('un d2', limb([(sx + 7 + fx) / 2, sy + 12, 4.6], [fx - 3, fy + 2, 3.6])) + near + pack + part('un', T) + strap + belt + head + gun + hand(fx, fy + .6)
      + part('un u1', limb([sx - 1, sy + 1, 6.2], [sx + 7, sy + 17, 5])) + part('un u1', limb([sx + 7, sy + 17, 5], [tx - 3, ty + 1.6, 3.8])) + hand(tx, ty);
  }
  /* where its shot leaves, in the same box */
  const muzzleOf = (id, kneel, sec) => { const m = kit().muzzle(id, sec) || [260, 78], y0 = kneel ? 18 : 0, x0 = kneel ? 2 : 0; return [47 + x0 - 2 - 26 * GUN + m[0] * GUN, 53 + y0 - 1 - 90 * GUN + m[1] * GUN]; };

  /* ── each army's paint: a field colour after its nation's own, and never the same on both sides ── */
  function hsl(hex) {
    const n = parseInt(String(hex).slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
    return [d ? (M === r ? (g - b) / d + 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 % 360 : 80, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  }
  function tone(colour) {
    const [h, s, l] = hsl(safeColor(colour, '#76834F'));
    return s < .14 ? { h: 80, s: 6, l: l > .55 ? 58 : 38 } : { h: Math.round(h), s: Math.round(14 + Math.min(1, s) * 20), l: Math.round(37 + l * 12) };
  }
  const near = (a, b) => { const d = Math.abs(a.h - b.h), t = Math.min(d, 360 - d); return Math.abs(a.l - b.l) < 12 && (a.s < 10 && b.s < 10 || (a.s >= 10) === (b.s >= 10) && t < 34); };
  function paints(ca, cd) {
    const a = tone(ca), d = tone(cd);
    /* two nations of one colour: the defender in the pale paint of a winter or a desert */
    if (near(a, d)) Object.assign(d, { l: a.l > 48 ? 34 : 60, s: Math.max(6, d.s - 8), h: (d.h + 14) % 360 });
    const css = t => { const c = (l, s = 0) => `hsl(${t.h} ${Math.max(0, t.s + s)}% ${Math.max(8, Math.min(82, t.l + l))}%)`; return `--k-b:${c(0)};--k-b2:${c(6)};--k-b3:${c(-11)};--k-c:${c(-17, 4)};--k-un:${c(1, -5)}`; };
    return [css(a), css(d)];
  }

  /* ── a division's flag (idea 264): the nation's own, the emblem of its branch on a round shield, its number under it, and a
     gold fringe. flag: the nation's flag; d: {ty, n, hg, gone} ── */
  const EMB = {
    infantry: 'M-27 21L20 -25L25 -26L24 -21L-22 26L-29 28ZM27 21L-20 -25L-25 -26L-24 -21L22 26L29 28Z',
    armoured: 'M-15 -3L-11 -15H9L12 -9H31V-5H12L13 -3H24L31 5L25 16C23 20 20 21 16 21H-18C-22 21 -25 20 -27 16L-32 5L-27 -3ZM-20 7a4.6 4.6 0 1 0 .1 0ZM-7 7a4.6 4.6 0 1 0 .1 0ZM6 7a4.6 4.6 0 1 0 .1 0ZM19 7a4.6 4.6 0 1 0 .1 0Z',
    artillery: 'M-4 -3L29 -21L32 -15L2 3ZM-6 -3a13 13 0 1 0 .1 0ZM-6 4a6 6 0 1 1 -.1 0ZM-14 12L-32 22L-34 18L-16 7Z',
    mechanised: 'M-29 -9H7L18 -9L29 3V12H-29ZM7 -5V2H22L16 -5ZM-17 8a7.4 7.4 0 1 0 .1 0ZM15 8a7.4 7.4 0 1 0 .1 0Z',
    mixed: 'M0 -28L6.9 -9.5L26.6 -8.6L11.2 3.6L16.5 22.7L0 11.8L-16.5 22.7L-11.2 3.6L-26.6 -8.6L-6.9 -9.5Z',
    forming: 'M0 -26L22 -18V0C22 14 12 22 0 27C-12 22 -22 14 -22 0V-18ZM0 -19L-15 -13.6V0C-15 10 -8 15.6 0 19.4Z',
    guard: 'M0 -27L27 -5L22 -5V24H7V8H-7V24H-22V-5L-27 -5Z'
  };
  const plain = flag => flagSVG(flag, '').replace(/^<svg /, '<svg x="0" y="0" width="300" height="200" ').replace(/ role="img" aria-label="[^"]*"/, '');
  function divFlag(flag, d, label) {
    const sh = d && !d.no ? `<g transform="translate(150 ${d.hg ? 100 : 91})"><circle r="${d.hg ? 58 : 60}" fill="#f6edd6" stroke="#8a6a24" stroke-width="7"/><circle r="${d.hg ? 58 : 60}" fill="none" stroke="#e2bf62" stroke-width="3.4"/><path transform="translate(0 ${d.hg ? 0 : -7}) scale(1.24)" d="${EMB[d.hg ? 'guard' : d.ty] || EMB.mixed}" fill="#22302b" fill-rule="evenodd"/></g>`
      + (d.hg || !d.n ? '' : `<g transform="translate(150 158)"><path d="M-62 -20H62L52 1L62 22H-62L-52 1Z" fill="#22302b" stroke="#e2bf62" stroke-width="4" stroke-linejoin="round"/><text y="13" text-anchor="middle" font-family="var(--f-display),Georgia,serif" font-weight="700" font-size="36" fill="#f6edd6">${esc(String(d.n))}</text></g>`) : '';
    return `<svg viewBox="0 0 300 200" role="img" aria-label="${esc(label)}">${plain(flag)}${sh}<rect x="4" y="4" width="292" height="192" fill="none" stroke="#e2bf62" stroke-width="8"/><rect x="4" y="4" width="292" height="192" fill="none" stroke="#8a6a24" stroke-width="8" stroke-dasharray="3 5" stroke-opacity=".55"/>${d && d.gone ? '<path d="M-6 204L306 -4" stroke="#fff" stroke-width="22"/><path d="M-6 204L306 -4" stroke="#8e2a24" stroke-width="13"/>' : ''}</svg>`;
  }

  /* ── the ground ── */
  const ridge = (y, h, seed, step, foot, x0 = 0, x1 = 640) => { const R = dice(seed); let s = `M${x0} ${foot}`; for (let x = x0; x <= x1; x += step) s += `L${x} ${q(y - R() * h)}`; return s + `L${x1} ${foot}Z`; };
  /* round hills: waves of two lengths */
  const downs = (y, h, seed, foot) => { const R = dice(seed), a = R() * 6, b = R() * 6; let s = `M0 ${foot}`; for (let x = 0; x <= 640; x += 16) s += `L${x} ${q(y - h * (.5 + .34 * Math.sin(x / 78 + a) + .16 * Math.sin(x / 31 + b)))}`; return s + `L640 ${foot}Z`; };
  const pine = (x, y, h, c, c2) => { const w = h * .44; return `<path d="M${q(x - 1)} ${q(y)}h2v${q(-h * .2)}h-2Z" style="fill:${k('w2')}"/>` + [[0, .82], [.24, .66], [.48, .48]].map(([u, v], i) => fill(`M${q(x - w * v)} ${q(y - h * (.12 + u))}L${q(x)} ${q(y - h * (.52 + u))}L${q(x + w * v)} ${q(y - h * (.12 + u))}Z`, i % 2 ? c2 : c)).join(''); };
  const tree = (x, y, h) => fill(`M${q(x - 1.2)} ${y}h2.4v${q(-h * .5)}h-2.4Z`, k('w2')) + fill(ell(x, y - h * .66, h * .3, h * .36), k('hl3')) + fill(ell(x - h * .08, y - h * .74, h * .17, h * .2), k('b2'), .35);
  function land(r) {
    const t = r.g && r.g.terrain, wood = !!(r.g && r.g.forest), R = dice(97), out = [], HZ = 158, star = Array.from({ length: 60 }, () => ell(R() * 640, R() * 120, .4 + R() * .7)).join('');
    out.push(`<rect width="640" height="300" fill="url(#crp-sky)"/>`, fill(star, k('star')), `<circle cx="318" cy="112" r="120" fill="url(#crp-sun)"/>`, fill(ell(318, 106, 15), k('moon'), .92),
      fill('M96 58c14-13 36-11 45 0 16-5 30 2 34 11h-94c2-6 7-11 15-11ZM470 42c11-9 27-7 34 0 11-4 22 2 25 8h-74c2-4 7-8 15-8ZM548 92c9-6 21-5 26 0 9-3 17 0 20 6h-61c2-3 8-6 15-6ZM214 34c8-6 18-5 22 0 8-2 14 1 16 5h-52c2-3 7-5 14-5Z', k('cl')));
    if (t === 'mountains') {
      const peaks = [[70, 62, 92], [188, 44, 116], [300, 78, 90], [420, 38, 120], [548, 58, 104], [640, 80, 80]];
      out.push(fill(ridge(116, 40, 9, 22, HZ + 6), k('hl1'), .75));
      for (const [x, y, w] of peaks) out.push(fill(`M${x - w} ${HZ + 6}L${x - w * .42} ${y + 52}L${x - w * .3} ${y + 40}L${x} ${y}L${x + w * .22} ${y + 30}L${x + w * .46} ${y + 48}L${x + w} ${HZ + 6}Z`, k('hl2')), fill(`M${x} ${y}L${x + w * .22} ${y + 30}L${x + w * .46} ${y + 48}L${x + w} ${HZ + 6}H${x + 8}L${x + 14} ${y + 60}L${x - 4} ${y + 34}Z`, '#0b1a26', .2),
        fill(`M${x} ${y}L${q(x + w * .19)} ${y + 26}L${q(x + w * .08)} ${y + 21}L${x - 1} ${y + 31}L${q(x - w * .1)} ${y + 21}L${q(x - w * .22)} ${y + 29}Z`, '#f4f8fa', .92));
      out.push(fill(downs(152, 14, 21, HZ + 8), k('hl3')));
    } else if (t === 'hills') out.push(fill(downs(122, 40, 4, HZ + 8), k('hl1'), .85), fill(downs(140, 38, 12, HZ + 8), k('hl2')), fill(downs(154, 26, 30, HZ + 8), k('hl3')));
    else out.push(fill(ridge(138, 30, 5, 40, HZ + 6), k('hl1'), .7), fill(downs(150, 16, 12, HZ + 8), k('hl2')));
    /* a landing: the sea at the attacker's back */
    if (r.sea) out.push(fill(`M0 146H214C206 152 216 156 196 162H0Z`, '#5d93ab'), fill('M10 150h40M70 153h36M20 157h52M120 150h30M130 157h26', 'none'), `<path d="M10 150h40M70 153h36M20 157h52M120 150h30M130 157h26" stroke="#dcecf2" stroke-opacity=".7" stroke-width="1" fill="none"/>`);
    if (wood) { const a = []; for (let i = 0; i < 58; i++) { const x = i * 11.3 + R() * 7; if (x > 278 && x < 356) continue; a.push(pine(x, HZ + 3 + R() * 5, 26 + R() * 24, k('hl3'), 'color-mix(in srgb,var(--k-hl3) 80%,#0a1512)')); } out.push(a.join('')); }
    else if (t !== 'mountains') out.push([[24, 30], [40, 24], [250, 22], [398, 24], [412, 18], [598, 32], [616, 24]].map(([x, h]) => tree(x, HZ + 3, h)).join(''));
    out.push(`<rect y="${HZ}" width="640" height="${300 - HZ}" fill="url(#crp-gnd)"/>`);
    const tuft = [], stone = [];
    for (let i = 0; i < 90; i++) { const u = R() * 640, v = HZ + 5 + R() * R() * 130, s = .7 + (v - HZ) / 70; (i % 4 ? tuft : stone).push(i % 4 ? `M${q(u)} ${q(v)}l${q(-1.8 * s)} ${q(-3.4 * s)}M${q(u)} ${q(v)}l${q(.2 * s)} ${q(-4.4 * s)}M${q(u)} ${q(v)}l${q(2 * s)} ${q(-3 * s)}` : ell(u, v, 2.8 * s, 1.2 * s)); }
    out.push(`<path d="${tuft.join('')}" fill="none" stroke-linecap="round" style="stroke:${k('b3')};stroke-opacity:.75;stroke-width:.9"/>`, fill(stone.join(''), k('fl2'), .8));
    /* shell holes between the two */
    for (const [x, y, a] of [[286, 214, 22], [352, 246, 27], [306, 278, 18]]) out.push(fill(ell(x, y, a, a * .3), k('fl2')), fill(ell(x, y + a * .05, a * .74, a * .19), '#000', .3), `<path d="M${x - a} ${y}a${a} ${a * .3} 0 0 1 ${a * 2} 0" fill="none" stroke="#fff6d6" stroke-opacity=".22" stroke-width="1.2"/>`);
    return out.join('');
  }
  /* the base or the town at the defender's back: x from 392 to 640 */
  function wall() {
    const blk = (x, y, w, h, c) => part(c, `M${x} ${y}H${x + w}V${y + h}H${x}Z`, 'gv'), mer = (x, y, w, c) => { let d = ''; for (let i = x; i < x + w - 3; i += 12) d += `M${i} ${y}V${y - 6}H${i + 7}V${y}Z`; return P(c, d); }, slit = (x, y) => P('in', `M${x} ${y}h3v9h-3Z`);
    const bricks = []; for (let i = 0; i < 16; i++) bricks.push(`M${418 + (i * 37) % 216} ${132 + (i * 13) % 36}h9`);
    return `<g class="cak-pt">${blk(404, 124, 236, 46, 'tk')}${mer(404, 124, 236, 'tk')}<path d="${bricks.join('')}" stroke="#000" stroke-opacity=".22" stroke-width="1" fill="none"/>${blk(396, 100, 34, 72, 'tk u1')}${mer(396, 100, 36, 'tk u1')}${blk(560, 92, 40, 80, 'tk u1')}${mer(560, 92, 42, 'tk u1')}${slit(410, 116)}${slit(410, 138)}${slit(574, 110)}${slit(586, 110)}${slit(580, 136)}
      ${part('w2', 'M472 170V146C472 134 508 134 508 146V170Z')}<path d="M478 170V142M484 170V139M490 170V138M496 170V139M502 170V142" stroke="#000" stroke-opacity=".35" fill="none"/></g>`;
  }
  function town() {
    const R = dice(33), out = []; for (let i = 0; i < 17; i++) { const x = 380 + i * 16, w = 14 + R() * 8, h = 18 + R() * 44; out.push(fill(`M${q(x)} 162V${q(162 - h)}${i % 4 === 1 ? `L${q(x + w / 2)} ${q(150 - h)}L` : 'H'}${q(x + w)}${i % 4 === 1 ? ' ' + q(162 - h) : ''}V162Z`, i % 2 ? k('hl2') : k('m2')), `<path d="M${q(x + 3)} ${q(168 - h)}V158M${q(x + w - 4)} ${q(168 - h)}V158" style="stroke:${k('y')}" stroke-width="1.8" stroke-dasharray="2.4 4" stroke-opacity=".55"/>`); }
    return out.join('');
  }
  /* sandbags, where the defender stands dug in: 100 by 26, as the units in front of it */
  function bags() {
    const R = dice(5), out = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) { const x = 2 + r * 5.4 + i * 10.8, y = 18 - r * 6.4; const d = `M${q(x + 2)} ${q(y)}h${q(7.6 + R())}c3 0 3 7 0 7h${q(-7.6)}c-3 0-3-7 0-7Z`; out.push(`<path d="${d}" style="fill:color-mix(in srgb,var(--k-fl) ${Math.round(58 + R() * 30)}%,var(--k-md));stroke:var(--k-o);stroke-opacity:.6;stroke-width:.5"/>`, P('gv', d)); }
    return `<svg class="cak cak-pt" viewBox="0 0 100 26" aria-hidden="true">${out.join('')}</svg>`;
  }
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="crp-sky" x2="0" y2="1"><stop offset="0" style="stop-color:var(--k-sky)"/><stop offset=".56" style="stop-color:var(--k-sky2)"/></linearGradient><radialGradient id="crp-sun"><stop offset="0" style="stop-color:var(--k-sun);stop-opacity:.95"/><stop offset="1" style="stop-color:var(--k-sun);stop-opacity:0"/></radialGradient>
    <linearGradient id="crp-gnd" x2="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--k-fl),var(--k-hl3) 34%)"/><stop offset=".3" style="stop-color:var(--k-fl)"/><stop offset="1" style="stop-color:var(--k-fl2)"/></linearGradient>
    <radialGradient id="crp-shd"><stop offset="0" stop-opacity=".42"/><stop offset="1" stop-opacity="0"/></radialGradient><radialGradient id="crp-fire"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd45e"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
    <symbol id="crp-flash" viewBox="0 0 60 60"><circle cx="20" cy="30" r="20" fill="url(#crp-fire)"/><path d="M4 30L18 24L22 10L27 23L56 30L27 37L22 50L18 36Z" fill="#fff6c9"/><path d="M10 30L20 27L42 30L20 33Z" fill="#fff"/></symbol>
    <symbol id="crp-burst" viewBox="0 0 80 80"><circle cx="40" cy="58" r="22" fill="url(#crp-fire)"/><g fill="#5d503c" fill-opacity=".88"><circle cx="40" cy="62" r="13"/><circle cx="27" cy="64" r="9"/><circle cx="53" cy="64" r="9"/><circle cx="33" cy="49" r="10"/><circle cx="48" cy="48" r="10"/><circle cx="40" cy="35" r="9"/><circle cx="25" cy="50" r="6"/><circle cx="56" cy="46" r="6"/><circle cx="44" cy="22" r="6"/></g><g fill="#87775a" fill-opacity=".9"><circle cx="37" cy="59" r="9"/><circle cx="25" cy="62" r="6"/><circle cx="51" cy="61" r="6"/><circle cx="31" cy="46" r="7"/><circle cx="46" cy="45" r="7"/><circle cx="38" cy="32" r="6"/><circle cx="43" cy="20" r="4"/></g><g fill="#b3a27f" fill-opacity=".8"><circle cx="34" cy="56" r="4.5"/><circle cx="23" cy="60" r="3"/><circle cx="49" cy="58" r="3"/><circle cx="29" cy="43" r="3.5"/><circle cx="44" cy="42" r="3.5"/><circle cx="36" cy="30" r="3"/></g><path d="M36 66C35 60 39 58 38 52C44 56 43 60 46 58C47 62 46 65 44 67Z" fill="#ffc04a"/><g fill="#4d4333"><circle cx="16" cy="30" r="2"/><circle cx="63" cy="24" r="2.3"/><circle cx="30" cy="14" r="1.7"/><circle cx="56" cy="10" r="1.6"/><circle cx="69" cy="42" r="1.8"/><circle cx="11" cy="47" r="1.6"/></g></symbol>
    <symbol id="crp-smoke" viewBox="0 0 80 120"><g fill="#3a3d3d"><circle cx="38" cy="104" r="11" fill-opacity=".8"/><circle cx="46" cy="86" r="14" fill-opacity=".62"/><circle cx="36" cy="66" r="16" fill-opacity=".46"/><circle cx="48" cy="44" r="18" fill-opacity=".3"/><circle cx="40" cy="20" r="19" fill-opacity=".16"/></g><path d="M28 116C24 104 34 100 33 90C42 96 40 102 46 98C50 106 50 112 46 116Z" fill="#ffb13d" fill-opacity=".9"/><path d="M33 116C32 109 38 107 38 102C43 107 43 112 41 116Z" fill="#fff0a8"/></symbol></defs></svg>`;

  /* ── who stands where: attackers, from the left edge; the defenders are turned round ── */
  const SPOTS = {
    t: [[150, 204, .37], [84, 238, .46], [186, 270, .53]],
    b: [[126, 204, .37], [66, 240, .46]],
    f: [[74, 212, .5], [118, 204, .47], [160, 214, .52], [202, 206, .48], [96, 246, .6], [152, 254, .63], [212, 246, .6]],
    g: [[192, 212, .5], [226, 224, .53], [150, 262, .64], [200, 270, .66], [244, 252, .61]]
  };
  /* a side's units: which models, never how many the enemy had */
  function lineOf(side) {
    if (!side || side.no) return [];
    const W = kit(), of = (br, u) => (u.b ? u.b === br : (K().CAT[u.m] || {}).branch === br);
    const pick = br => { const l = []; for (const u of side.u || []) if (of(br, u)) for (const m of u.b ? u.m : [u.m]) if (W.has(m) && !l.some(x => x.m === m)) l.push({ m, sec: u.sc }); return l; };
    const tk = pick('tanks'), ft = pick('infantry');
    const put = (l, spots, foot) => (l.length ? spots.map((p, i) => ({ ...l[i % l.length], x: p[0], y: p[1], s: p[2], foot })) : []);
    return [...put(tk, SPOTS[ft.length ? 'b' : 't'], false), ...put(ft, SPOTS[tk.length ? 'g' : 'f'], true)];
  }
  const T = x => q(x) + 's', pc = (x, of) => q(x / of * 100) + '%';
  let count = 0;
  /* r: a report; o.still: no movement; o.quiet: movement without a flash. The scene's HTML */
  function scene(r, o = {}) {
    const W = kit(), at = r.s === 'a', me = nationOf(S.uid), him = nationOf(r.o), A = at ? r.me : r.him, D = at ? r.him : r.me, na = at ? me : him, nd = at ? him : me, attWon = r.w === at;
    /* once for the page's own shades (cakit), whatever is drawn */
    W.parts('landship'); W.back('landship');
    const [pa, pd] = paints(nationColor(na), nationColor(nd)), seen = new Map(), id = 'crp' + (++count), base = r.k === 'storm' || !!r.bs;
    let h = '';
    const unit = (u, i, right, won, n, dug) => {
      const kneel = u.foot && (dug || i % 2 === 1), key = u.m + (u.foot ? kneel ? 'k' : 's' : '') + (u.sec || []).join('') + (right ? 'r' : 'l');
      const [bw, bh, gx, gy] = u.foot ? [120, 130, 48, 124] : [320, 200, 156, 152], w = bw * u.s, ht = bh * u.s, x = right ? 640 - u.x : u.x, left = right ? x - (bw - gx) * u.s : x - gx * u.s, m = u.foot ? muzzleOf(u.m, kneel, u.sec) : W.muzzle(u.m, u.sec);
      let art; if (seen.has(key)) art = `<use href="#${seen.get(key)}"/>`; else { const g = id + '-' + seen.size; seen.set(key, g); art = `<g id="${g}" class="cak cak-pt">${u.foot ? soldier(u.m, kneel, u.sec) : W.model(u.m, { sec: u.sec })}</g>`; }
      /* each side fires in turn, the attackers first */
      const a = 1.45 + (right ? .28 : 0) + (i * .37) % .8, b = a + .95, far = u.foot ? 330 : 190;
      return `<div class="crp-u${right ? ' r' : ''}${u.foot ? ' crp-foot' : ''} ${won ? 'crp-win' : 'crp-lose'}${!won && i % 3 === 1 && u.foot ? ' gone' : ''}" style="left:${pc(left, 640)};top:${pc(u.y - gy * u.s, 300)};width:${pc(w, 640)};height:${pc(ht, 300)};z-index:${Math.round(u.y)};--a:${T(a)};--b:${T(b)};--in:${dug ? '0%' : `-${far + (i % 3) * 40}%`};--back:${u.foot ? -58 : -15}%;--on:${dug ? 0 : u.foot ? 44 : 15}%">`
        + `<div class="crp-mv"><svg class="cak cak-pt" viewBox="0 0 ${bw} ${bh}" style="${right ? pd : pa}" aria-hidden="true"><ellipse cx="${gx + (u.foot ? 0 : 4)}" cy="${gy + (u.foot ? 0 : 3)}" rx="${u.foot ? 30 : 138}" ry="${u.foot ? 5 : 11}" fill="url(#crp-shd)"/>${art}</svg>`
        + (m ? `<i class="crp-fl" style="left:${pc(m[0] - 2, bw)};top:${pc(m[1], bh)};--w:${u.foot ? 30 : 34}%"><svg><use href="#crp-flash"/></svg></i>` : '') + '</div></div>';
    };
    const LA = lineOf(A), LD = lineOf(D), dug = !!D.dug || base;
    h += LA.map((u, i) => unit(u, i, false, attWon, LA.length, false)).join('') + LD.map((u, i) => unit(u, i, true, !attWon, LD.length, dug)).join('');
    if (dug && LD.length) h += [[424, 252, 124], [506, 282, 140]].map(([x, y, w]) => `<div class="crp-u r" style="left:${pc(x - w / 2, 640)};top:${pc(y - w * .26, 300)};width:${pc(w, 640)};height:${pc(w * .26, 300)};z-index:${y + 1}">${bags()}</div>`).join('');
    /* what they shoot at: earth thrown up on either side, and the tracers between */
    if (LA.length && LD.length) {
      h += [[448, 240, 1.62, 92], [388, 216, 2.18, 70], [520, 268, 2.5, 112], [196, 244, 1.95, 88], [252, 222, 2.36, 68], [118, 270, 2.86, 106]].map(([x, y, t, w]) => `<i class="crp-bu" style="left:${pc(x - w / 2, 640)};top:${pc(y - w * .88, 300)};width:${pc(w, 640)};height:${pc(w, 300)};z-index:${y + 2};--a:${T(t)}"><svg viewBox="0 0 80 80"><use href="#crp-burst"/></svg></i>`).join('');
      h += [[214, 190, 1.5, 0], [230, 214, 1.82, 0], [206, 196, 2.3, 0], [222, 232, 2.62, 0], [384, 194, 1.76, 1], [370, 216, 2.06, 1], [392, 200, 2.44, 1], [378, 236, 2.84, 1]].map(([x, y, t, l]) => `<i class="crp-tr${l ? ' r' : ''}" style="left:${pc(l ? x - 60 : x, 640)};top:${pc(y, 300)};width:${pc(60, 640)};z-index:299;--a:${T(t)};--go:${l ? -250 : 250}%"></i>`).join('');
    }
    /* what is left of the loser's: smoke */
    const burn = (attWon ? LD : LA).find(u => !u.foot), bx = burn ? (attWon ? 640 - burn.x + 26 : burn.x - 26) : attWon ? 470 : 172, by = burn ? burn.y - 26 : 222;
    if (LA.length && LD.length) h += `<i class="crp-sm" style="left:${pc(bx - 24, 640)};top:${pc(by - 72, 300)};width:${pc(48, 640)};height:${pc(72, 300)};z-index:${burn ? Math.round(burn.y) + 1 : 200}"><svg viewBox="0 0 80 120"><use href="#crp-smoke"/></svg></i>`;
    /* the flag over the field, or over the base: the defender's until the attacker takes it down */
    const fl = (n, c) => `<div class="crp-pf ${c}">${plain(n && n.flag).replace(/^<svg x="0" y="0" width="300" height="200" /, '<svg ')}</div>`, px = base ? 580 : 320, pt = base ? 34 : 88, ph = base ? 60 : 100;
    h += `<div class="crp-pole${base ? ' l' : ''}" style="left:${pc(px - 24, 640)};top:${pc(pt, 300)};width:${pc(48, 640)};height:${pc(ph, 300)};z-index:${base ? 1 : 168}"><svg viewBox="0 0 48 ${ph}" preserveAspectRatio="none"><path d="M24 ${ph}V2" stroke="#2a2f2c" stroke-width="3"/><path d="M23.4 ${ph}V2" stroke="#d9dccd" stroke-width="1.2"/><circle cx="24" cy="2.4" r="2.6" fill="#f0bb35"/></svg>${attWon ? fl(nd, 'down') + fl(na, 'up') : fl(nd, 'stay')}</div>`;
    const say = sceneSay(r);
    return `<div class="crp-st${o.still ? '' : ' crp-go'}${o.quiet ? ' crp-quiet' : ''}"><div class="crp-in" role="img" aria-label="${esc(say)}">${DEFS}<svg viewBox="0 0 640 300" preserveAspectRatio="none" aria-hidden="true">${land(r)}${base ? wall() : /^(cap|city)$/.test(r.ls || '') ? town() : ''}</svg>${h}</div>`
      + `<div class="crp-ban ${r.w ? 'won' : 'lost'}" aria-hidden="true"><b>${r.w ? 'Victory' : 'Defeat'}</b><span>${esc(headOf(r))}</span></div><button type="button" class="crp-skip" data-crp="skip">Skip</button></div>`;
  }

  /* ── its words ── */
  const nationOf = id => { const x = findNation(id); return x ? x.n : null; };
  const him = r => casName(r.o, ''), ord = n => K().divName({ n });
  const plural = (n, one, many) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
  /* who fought, as a phrase: mine 'your 3rd Division', theirs 'its 2nd Division' */
  const who = (d, of) => (d.no ? 'nobody' : d.hg ? `${of} Home Guard` : d.n ? `${of} ${ord(d.n)}` : `${of} division`);
  const his = r => (r.him.no ? 'nobody' : r.him.hg ? `${him(r)}’s Home Guard` : `${him(r)}’s ${r.him.n ? ord(r.him.n) : 'division'}`);
  /* the few words under Victory or Defeat */
  function headOf(r) {
    const b = r.bs || 'the base';
    if (r.k === 'storm') return r.s === 'a' ? (r.w ? `${b} has fallen to you` : `${b} held out against you`) : r.w ? `${b} held` : `${b} has fallen`;
    return r.s === 'a' ? (r.w ? (r.ls === 'base' ? `The siege of ${b} begins` : r.ls === 'own' ? 'Your land is free again' : 'You take the hex') : `${him(r)} holds the hex`) : r.w ? 'You hold the hex' : r.ls === 'base' ? `${b} is besieged` : 'The hex is lost';
  }
  /* what became of it, in a sentence or two */
  function endOf(r) {
    const mine = cap1(who(r.me, 'your')), foe = esc(him(r)), b = esc(r.bs || 'the base'), it = esc(his(r)), at = r.s === 'a', stay = { raid: `A war to raid takes no land, so the hex stays ${at ? foe + '’s' : 'yours'}.`, border: `A border war may take no more hexes, so the land stays ${at ? foe + '’s' : 'yours'}.`, cap: `A capital does not pass with its hex: the land stays ${at ? foe + '’s' : 'yours'}.`,
      full: `${at ? foe + ' has' : 'You have'} lost as much land as ${at ? 'it' : 'you'} can in 21 hours, so the land stays ${at ? foe + '’s' : 'yours'}.`,
      city: `A city does not pass with its hex: the land stays ${at ? foe + '’s' : 'yours'}.`, field: `The land under it is ${at ? 'another nation’s' : 'not yours'}.`, war: `The land stays ${at ? foe + '’s' : 'yours'}.` }[r.ls] || '';
    if (r.k === 'storm') {
      if (at) return r.w ? `${mine} led the final storm, and ${b} has fallen. ${stay || 'Its hex is yours.'}` : `${b} made its last stand and held. The siege is over, and your divisions there are on their way home.`;
      return r.w ? `${foe} stormed ${b}, and ${r.me.hg ? 'your Home Guard' : esc(who(r.me, 'your'))} threw the storm back. The siege is over.` : `${foe} stormed ${b}, and it has fallen. ${stay || 'Its hex is lost too.'}`;
    }
    if (at) {
      if (!r.w) return `${mine} was thrown back by ${it}, and is on its way home.`;
      const beat = r.him.no ? `${mine} met nobody` : `${mine} beat ${it}`;
      return r.ls === 'base' ? `${beat} and stands outside ${b}. The siege has begun, and the base falls only to a final storm.` : r.ls === 'own' ? `${beat}: your own land is free again.` : stay ? `${beat} and holds the hex. ${stay}` : `${beat}, and the hex is yours.`;
    }
    if (r.w) return `${mine} held the hex against ${it}. The attackers are on their way home.`;
    const lost = r.me.no ? `Nobody of yours was near enough to stand in the way of ${it}` : `${it} beat ${esc(who(r.me, 'your'))}`;
    return r.ls === 'base' ? `${lost}, and ${b} is under siege. Win the hex back before the final storm, or the base makes a last stand.` : stay ? `${lost} and holds the hex. ${stay}` : `${lost}, and the hex is lost.`;
  }
  const titleOf = r => (r.k === 'storm' ? `The storm of ${r.bs || 'the base'}` : r.s === 'a' ? `Your attack on ${him(r)}` : `${him(r)} attacks you`);
  function sceneSay(r) {
    const g = r.g || {}, on = `${g.forest ? 'in the forest, ' : ''}${{ hills: 'in the hills', mountains: 'in the mountains' }[g.terrain] || 'on open ground'}`;
    return `${cap1(r.s === 'a' ? who(r.me, 'your') : his(r))} attacks from the left, ${r.s === 'a' ? his(r) : who(r.me, 'your')} defends on the right, ${on}.`;
  }
  const name = m => (K().CAT[m] || { name: m }).name;
  const ranged = u => (!u.lo ? 'None lost' : u.hi === null ? `${u.lo.toLocaleString('en-US')} or more lost` : `${u.lo} to ${u.hi} lost`);
  const BR = { infantry: 'Infantry', tanks: 'Tanks', artillery: 'Artillery', ships: 'Ships', planes: 'Aircraft' };

  function diceHTML(r) {
    const att = r.s === 'a', won = att === r.w;
    return `<div class="crp-dice"><div class="die war sm ${r.w ? 'won' : 'lost'}" aria-hidden="true">${DIE_SVG}<span class="die-n">${r.q}</span></div><div><p><b>${att ? 'Your chance' : 'Their chance'} was ${r.p}%</b>: the attack wins on a roll under ${r.p}. The dice showed <b>${r.q}</b>.</p><div class="crp-bar${att ? '' : ' def'}" role="img" aria-label="The attack won on a roll under ${r.p} of 100. Rolled ${r.q}: ${won ? 'the attack won' : 'the attack failed'}"><i style="width:${r.p}%"></i><u style="left:${r.q}%"></u></div></div></div>`;
  }
  function mineHTML(r) {
    const m = r.me;
    if (m.no) return '<p>No division of yours was in range, and you have no Home Guard yet.</p>';
    const rows = m.u.map(u => `<li><span>${esc(name(u.m))} Mk ${u.mk}</span><span class="${u.l ? 'x' : 'z'}">${m.hg ? `${u.c.toLocaleString('en-US')} stood` : u.l ? `lost ${u.l.toLocaleString('en-US')} of ${u.c.toLocaleString('en-US')}` : `none of ${u.c.toLocaleString('en-US')} lost`}${u.b ? `, ${u.b.toLocaleString('en-US')} battered` : ''}</span></li>`).join(''), bat = m.u.reduce((t, u) => t + (u.b || 0), 0);
    if (m.hg) return `<ul class="crp-ls">${rows}</ul><p class="crp-note">Your Home Guard loses no units. It stands wherever none of your divisions can.</p>`;
    const men = [m.k ? `${m.k.toLocaleString('en-US')} killed` : '', m.w ? `${m.w.toLocaleString('en-US')} wounded` : ''].filter(Boolean).join(', '), xp = Math.round((m.xg || 0) * 100);
    return `<ul class="crp-ls">${rows}<li><span>Soldiers</span><span class="${men ? 'x' : 'z'}">${men || 'no one hurt'}</span></li><li><span>Experience</span><span>${xp > 0 ? `+${xp}% of a band` : 'none'}</span></li>${m.rd ? `<li><span>Readiness left</span><span>${m.rd.p} of ${plural(m.rd.m, 'point', 'points')}</span></li>` : ''}</ul>${bat ? `<p class="crp-note" data-bat>${plural(bat, 'unit was', 'units were')} battered, not destroyed: you had lost as many units as a day of defence can cost you. A battered unit fights less well until its battalion is refitted.</p>` : ''}`;
  }
  function theirsHTML(r) {
    const h = r.him;
    if (h.no) return `<p>${esc(him(r))} had nobody there to defend the hex.</p>`;
    return `<ul class="crp-ls">${h.u.map(u => `<li><span>${BR[u.b] || esc(u.b)}</span><span class="${u.lo ? 'x' : 'z'}">${h.hg ? 'stood their ground' : ranged(u)}</span></li>`).join('')}</ul><p class="crp-note">${h.hg ? 'A Home Guard loses no units.' : `What the enemy lost is an estimate. Its soldiers, marks and experience stay its own secret.${h.hc ? ' It had lost as many units as a day of defence can cost it, so the others were battered, not destroyed.' : ''}`}</p>`;
  }
  function resultHTML(r) {
    const gone = r.me.gone ? `<p class="crp-gone">${esc(cap1(who(r.me, 'your')))} was wiped out.</p>` : r.him.gone ? `<p class="crp-gone">${esc(cap1(his(r)))} was wiped out.</p>` : '';
    return `<p class="crp-say"><b>${r.w ? 'Victory.' : 'Defeat.'}</b> ${endOf(r)}</p>${gone}${diceHTML(r)}<div class="crp-two"><section><h3>${r.me.hg ? 'Your Home Guard' : 'Your losses'}</h3>${mineHTML(r)}</section><section><h3>${esc(him(r))}${r.him.hg ? '’s Home Guard' : '’s losses'}</h3>${theirsHTML(r)}</section></div>`;
  }
  /* what counted for this side, each with what it changed its strength by */
  const sg = x => `${x > 0 ? '+' : '−'}${Math.round(Math.abs(x) * 100)}%`;
  function countsHTML(r) {
    const f = r.me.f || {}, W = { sea: 'the sea crossing', out: 'being out of supply', refit: 'a battalion in refit', bat: 'battered units', ground: 'the ground' }, g = r.g || {}, where = `${{ hills: 'the hills', mountains: 'the mountains' }[g.terrain] || 'open ground'}${g.forest ? ' and forest' : ''}`, rows = [];
    const add = (n, x, t) => rows.push(`<li><span><b>${n}</b><br><small>${t}</small></span><span class="${x < 0 ? 'x' : ''}">${typeof x === 'number' ? sg(x) : x}</span></li>`);
    if (f.su) add('Surprise', f.su, 'Nobody saw it coming.');
    if (f.hq) add('Staff HQ', f.hq, 'What your general staff adds to every division.');
    /* dug in, the base's own works and an alert (#860) are one figure: under the ground bucket's cap they are not told apart */
    const fx = [r.me.dug ? 'dug in' : '', r.bs ? (r.me.dug ? 'behind the base' : 'the base') : '', r.me.al ? 'on alert' : ''].filter(Boolean);
    if (f.fx) add(cap1(fx.join(', ') || 'dug in'), f.fx, [r.bs ? `What ${esc(r.bs)} and its works add to its defenders.` : r.me.dug || !r.me.al ? 'It was there first and had time to dig.' : '', r.me.al ? 'You had raised the alert there.' : ''].filter(Boolean).join(' '));
    if (f.te) add('Ground', f.te, `A defender’s help from ${where}.`);
    if (f.gr) add('At home on this ground', f.gr, `What ${where} gave your battalions.`);
    if (f.xp) add('Experience and morale', f.xp, 'Of the battalions that fought.');
    if (f.sl) add('Slowed down', f.sl, `By ${list((f.wy || ['ground']).map(x => W[x] || 'the ground'))}.`);
    if (f.mu) add('The match-up', f.mu > 0 ? 'in your favour' : 'against you', f.mu > 0 ? 'Your units are good against what they brought.' : 'Their units are good against what you brought.');
    return rows.length ? `<ul class="crp-ls">${rows.join('')}</ul>` : '<p class="hint">Nothing beyond the units themselves.</p>';
  }
  function detailsHTML(r) {
    const h = r.him, D = K().DIV_TYPES, saw = h.no ? 'Nobody.' : `${h.hg ? 'Its Home Guard' : `${h.n ? 'Its ' + ord(h.n) : 'A division'}, ${(D[h.ty] || 'Mixed').toLowerCase()}`}: ${list([...new Set(h.u.flatMap(u => u.m))].map(m => esc(name(m))))}.${h.dug ? ' It stood dug in.' : ''}`;
    return `<div class="crp-two"><section><h3>What counted for you</h3>${countsHTML(r)}</section><section><h3>What you saw of ${esc(him(r))}</h3><p>${saw}</p><h3 style="margin-top:14px">Where and when</h3><p>${esc(cap1(placePhrase(r.c)))}, ${{ hills: 'in the hills', mountains: 'in the mountains' }[(r.g || {}).terrain] || 'on lowland'}${(r.g || {}).forest ? ', in forest' : ''}${r.sea ? ', across the sea' : ''}. ${esc(fmtDate(r.at))}, ${esc(peaceWhen(r.at, r.at))}.</p></section></div>`;
  }

  /* ── the pop-up ── */
  const still = () => { try { return document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  let cur = null, timer = 0;
  const box = () => document.getElementById('crp-dlg');
  function sideHTML(r, mine, right) {
    const d = mine ? r.me : r.him, n = nationOf(mine ? S.uid : r.o), nm = mine ? (n && n.name) || 'You' : him(r), sub = d.no ? 'Nobody there' : d.hg ? 'Home Guard' : `${d.n ? ord(d.n) : 'Division'}${d.g ? ' (Guard)' : ''}${d.gone ? ', wiped out' : ''}`;
    return `<div class="crp-side${right ? ' r' : ''}"><span class="crp-flag">${divFlag(n && n.flag, d, `Flag of ${nm}${d.no ? '' : ', ' + sub}`)}</span><div><b>${esc(nm)}</b><small>${esc(sub)}</small></div></div>`;
  }
  /* r: the report; more: how many wait behind it; rest: the others against the same nation that opened with it; o.play: false for its last picture at once */
  function open(r, { more = 0, rest = [], play = true } = {}) {
    style(); shut(false); cur = { r, more, rest };
    if (!CRP.opener) CRP.opener = document.activeElement;
    const go = play && CRP.anim() && !still(), o = document.createElement('div'); o.id = 'crp-dlg'; o.className = 'm50-bg crp-bg'; o.dataset.ca = 'ca1';
    const kick = r.k === 'storm' ? 'A final storm' : r.s === 'a' ? 'Your attack' : 'Your land is attacked';
    o.innerHTML = `<div class="m50 crp" role="dialog" aria-modal="true" aria-labelledby="crp-h"><div class="crp-hd"><div><p class="eyebrow">${kick} · ${esc(peaceWhen(r.at, Date.now()))}</p><h2 class="h2" id="crp-h" tabindex="-1">${esc(titleOf(r))}</h2></div><button type="button" class="crp-x" data-crp="close" aria-label="Close">×</button></div>
      <div class="crp-vs">${sideHTML(r, r.s === 'a', false)}<i>against</i>${sideHTML(r, r.s !== 'a', true)}</div>
      <div id="crp-scene">${scene(r, { still: !go, quiet: CRP.quiet() })}</div>
      <div id="crp-rest"></div><p class="u-sr" role="status" id="crp-live"></p></div>`;
    document.body.appendChild(o);
    if (go) { document.getElementById('crp-rest').innerHTML = footHTML(true); timer = setTimeout(() => done(), PLAY); } else done(true);
    document.getElementById('crp-h').focus({ preventScroll: true });
    return true;
  }
  const firstBtn = n => (n ? `<button type="button" class="btn" data-crp="next">Next battle (${n} more)</button>` : '<button type="button" class="btn" data-crp="close">Close</button>');
  /* above the result, so that nobody closes it without knowing there were more */
  function ofHTML() {
    const { r, rest } = cur; if (!rest.length) return ''; const all = [r, ...rest], won = all.filter(x => x.w).length;
    return `<p class="crp-of"><b>One of ${all.length} battles against ${esc(him(r))}</b>: ${won} won, ${all.length - won} lost. <button type="button" class="linkish" data-crp="all">See them all</button></p>`;
  }
  /* the battles that opened as one: how they went together, and each to choose, the latest first */
  function groupHTML() {
    const { r, rest } = cur; if (!rest.length) return '';
    const all = [r, ...rest].sort((a, b) => b.at - a.at), won = all.filter(x => x.w).length, lost = all.reduce((t, x) => t + (x.me.hg ? 0 : (x.me.u || []).reduce((n, u) => n + (u.l || 0), 0)), 0);
    return `<section class="crp-grp" aria-labelledby="crp-g-h"><h3 class="h3" id="crp-g-h" tabindex="-1">${all.length} battles against ${esc(him(r))}</h3><p>${won} won, ${all.length - won} lost. ${lost ? `They cost you ${lost.toLocaleString('en-US')} ${lost === 1 ? 'unit' : 'units'} in all.` : 'They cost you no units.'}</p>
      <ul class="crp-list">${all.map(x => { const t = `${x.w ? 'Won' : 'Lost'}: ${lower(headOf(x))}`, w = peaceWhen(x.at, Date.now()); return `<li class="${x.w ? 'won' : 'lost'}"><p><b>${esc(t)}</b><small>${esc(titleOf(x))}, ${esc(w)}</small></p>${x.id === r.id ? '<span class="chip">Shown above</span>' : `<button type="button" class="btn ghost small" data-crp="pick" data-id="${esc(x.id)}" aria-label="${esc(`Show this battle: ${titleOf(x)}, ${w}`)}">Show it</button>`}</li>`; }).join('')}</ul></section>`;
  }
  /* more against the same nation came while this one is open */
  function join(L) {
    if (!cur) return; cur.rest = L.concat(cur.rest); const g = document.getElementById('crp-grp'); if (!g) return;
    const f = document.getElementById('crp-of'), top = f.contains(document.activeElement); f.innerHTML = ofHTML(); if (top) f.querySelector('button').focus({ preventScroll: true });
    const had = g.contains(document.activeElement) ? document.activeElement.dataset.id : ''; g.innerHTML = groupHTML(); if (had) { const b = [...g.querySelectorAll('[data-crp="pick"]')].find(x => x.dataset.id === had); if (b) b.focus({ preventScroll: true }); }
    document.getElementById('crp-live').textContent = `${L.length === 1 ? 'Another battle' : L.length + ' more battles'} against ${him(cur.r)}.`;
  }
  /* another battle came while this one is open */
  function wait(n) {
    const b = cur && box() && box().querySelector('.crp-ft .btn'); if (!b) return;
    cur.more = n; const had = document.activeElement === b; b.outerHTML = firstBtn(n); if (had) box().querySelector('.crp-ft .btn').focus();
  }
  function footHTML(playing) {
    const { r, more } = cur;
    return `<div class="crp-ft">${firstBtn(more)}${playing ? '' : `<button type="button" class="btn ghost" data-crp="map" data-act="cab-show" data-c="${r.c}">Show on the map</button>${still() ? '' : '<button type="button" class="btn ghost" data-crp="again">Watch it again</button>'}`}${still() ? '' : `<label><input type="checkbox" data-crp="anim"${CRP.anim() ? ' checked' : ''}> Play the animation</label>`}</div>`;
  }
  /* the end of the scene, or Skip: the last picture, and what came of it */
  function done(at) {
    clearTimeout(timer); timer = 0; const o = box(); if (!o || !cur) return;
    const st = o.querySelector('.crp-st'), had = o.contains(document.activeElement) ? document.activeElement : null, on = had && had.dataset ? had.dataset.crp : ''; if (st) st.classList.remove('crp-go');
    document.getElementById('crp-rest').innerHTML = `<div id="crp-of">${ofHTML()}</div><div class="crp-tabs" role="tablist" aria-label="The battle">${[['res', 'Result'], ['det', 'Details']].map(([k0, n], i) => `<button type="button" role="tab" id="crp-t-${k0}" data-crp="tab" data-k="${k0}" aria-controls="crp-p-${k0}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}>${n}</button>`).join('')}</div>
      <div class="crp-body" id="crp-p-res" role="tabpanel" aria-labelledby="crp-t-res">${resultHTML(cur.r)}</div><div class="crp-body" id="crp-p-det" role="tabpanel" aria-labelledby="crp-t-det" hidden>${detailsHTML(cur.r)}</div><div id="crp-grp">${groupHTML()}</div>${footHTML(false)}`;
    document.getElementById('crp-live').textContent = `${cur.r.w ? 'Victory' : 'Defeat'}. ${headOf(cur.r)}.`;
    if (at !== true && had && !had.isConnected || on === 'skip') { const b = o.querySelector(on === 'skip' ? '#crp-t-res' : `[data-crp="${on}"]`) || o.querySelector('#crp-t-res'); if (b) b.focus({ preventScroll: true }); }
  }
  /* gone; back: whether the focus goes back to where it was */
  function shut(back = true) {
    clearTimeout(timer); timer = 0; const o = box(); cur = null; if (o) o.remove();
    if (!back) return; let b = CRP.opener; CRP.opener = null;
    /* the page may have been drawn again since: then the same button in it */
    if (b && !b.isConnected && b.dataset && b.dataset.crp === 'see') b = [...document.querySelectorAll('[data-crp="see"]')].find(x => x.dataset.id === b.dataset.id);
    if (b && b.isConnected) try { b.focus(); } catch (e) {}
  }
  function tab(k0) { for (const b of box().querySelectorAll('[role="tab"]')) { const on = b.dataset.k === k0; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; document.getElementById('crp-p-' + b.dataset.k).hidden = !on; if (on) b.focus(); } }
  /* a press inside it; the page part does what is not the pop-up's own (next, map) and is told by its answer */
  function on(el) {
    const a = el.dataset.crp;
    if (a === 'skip') done();
    else if (a === 'tab') tab(el.dataset.k);
    else if (a === 'all') { const h = document.getElementById('crp-g-h'); if (h) { h.scrollIntoView({ block: 'start' }); h.focus({ preventScroll: true }); } }
    else if (a === 'pick' && cur) { const { more } = cur, all = [cur.r, ...cur.rest], r = all.find(x => x.id === el.dataset.id); if (r) open(r, { more, rest: all.filter(x => x !== r) }); }
    else if (a === 'again' && cur) { const { r } = cur, sc = document.getElementById('crp-scene'); sc.innerHTML = scene(r, { quiet: CRP.quiet() }); clearTimeout(timer); timer = setTimeout(() => { timer = 0; const s = sc.querySelector('.crp-st'); if (s) s.classList.remove('crp-go'); }, PLAY); box().firstElementChild.scrollTop = 0; }
    else return a;
    return '';
  }
  function key(e, o) {
    if (e.key === 'Escape') return 'close';
    if (/^Arrow(Left|Right)$/.test(e.key) && e.target.getAttribute && e.target.getAttribute('role') === 'tab') { e.preventDefault(); tab(e.target.dataset.k === 'res' ? 'det' : 'res'); return ''; }
    if (e.key !== 'Tab') return '';
    const L = [...o.querySelectorAll('button,input,[tabindex="0"]')].filter(b => !b.disabled && b.tabIndex >= 0 && b.getClientRects().length), i = L.indexOf(document.activeElement);
    if (!L.length) return '';
    if (e.shiftKey && i <= 0) { e.preventDefault(); L[L.length - 1].focus(); } else if (!e.shiftKey && (i === L.length - 1 || !o.contains(document.activeElement))) { e.preventDefault(); L[0].focus(); }
    return '';
  }

  /* ── the last battles, on the Cities page ── */
  function listHTML(all) {
    style();
    return `<ul class="crp-list">${all.map(r => { const n = nationOf(r.o), t = `${r.w ? 'Won' : 'Lost'}: ${lower(headOf(r))}`;
      return `<li class="${r.w ? 'won' : 'lost'}"><span class="crp-flag">${divFlag(n && n.flag, r.him, `Flag of ${him(r)}`)}</span><p><b>${esc(t)}</b><small>${esc(titleOf(r))} ${esc(placePhrase(r.c))}, ${esc(peaceWhen(r.at, Date.now()))}</small></p><button type="button" class="btn ghost small" data-crp="see" data-id="${esc(r.id)}" aria-label="${esc(`See the battle: ${titleOf(r)}, ${peaceWhen(r.at, Date.now())}`)}">See the battle</button></li>`; }).join('')}</ul>`;
  }
  const lower = s => (/^(You|Your|The)\b/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
  return { PLAY, scene, soldier, paints, divFlag, open, shut, wait, join, done, on, key, listHTML, resultHTML, detailsHTML, headOf, endOf, titleOf, box, now: () => cur };
};
