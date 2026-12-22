// The skill drills in the Games can be heard (VIT-JY9W0: "beat games don't play audio"). Every beat used to be the dice
// roll's tick, a 30 ms click some 25 dB under the stamp, and it fell under the Gambles switch. Now the count-in and the
// beats are sounds of their own, about as loud as the sounds a player does hear, under a switch of their own, and the
// press on Start wakes the browser's audio.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const cut = (a, b) => { const i = html.indexOf(a); assert.ok(i >= 0, a + ' is found'); const j = html.indexOf(b, i); assert.ok(j > i, b + ' follows'); return html.slice(i, j); };
const SOUND = cut('const SFX={ctx:null', 'function sfxSection(');
const DRILL = fs.readFileSync(new URL('../game/parts/js/2026-12-11-games-fun.js', import.meta.url), 'utf8');

/* an audio context that only takes notes: every oscillator with the gain it runs through, and what reaches the speakers */
function player(prefs = {}, store = {}, at = 1) {
  const made = [];
  const param = v => ({ value: v, pts: [], setValueAtTime(x, t) { this.pts.push([t, x]); }, exponentialRampToValueAtTime(x, t) { this.pts.push([t, x]); } });
  class Ctx {
    constructor() { this.state = 'suspended'; this.currentTime = Ctx.at; this.sampleRate = 48000; this.destination = { dest: true }; this.woken = 0; this.nodes = []; made.push(this); }
    resume() { this.woken++; this.state = 'running'; return Promise.resolve(); }
    node(kind, o) { const n = { kind, to: null, connect(x) { this.to = x; }, start(t) { this.at = t; }, stop(t) { this.end = t; }, ...o }; this.nodes.push(n); return n; }
    createGain() { return this.node('gain', { gain: param(1) }); }
    createOscillator() { return this.node('osc', { type: '', frequency: param(440) }); }
    createBuffer(c, len) { const d = new Float32Array(len); return { getChannelData: () => d }; }
    createBufferSource() { return this.node('noise', {}); }
    createBiquadFilter() { return this.node('filter', { frequency: param(0), Q: param(0) }); }
  }
  Ctx.at = at;
  const ls = { 'edictum.sfx.p': JSON.stringify(prefs), ...store };
  const c = vm.createContext({ window: { AudioContext: Ctx }, localStorage: { getItem: k => ls[k] ?? null, setItem: (k, v) => { ls[k] = String(v); } }, navigator: {}, matchMedia: () => ({ matches: false }), setTimeout, fxAuto: () => false });
  const wake = DRILL.match(/^function g4Sfx\(.*\n(?:.*\n)*?function g4Wake\(.*$/m);
  assert.ok(wake, 'the drills’ own sound helpers are found');
  const api = vm.runInContext(SOUND + '\n' + wake[0] + '\n;({SFX,SND,SND_OF,sfx,sndSave,g4Sfx,g4Wake})', c);
  return { ...api, made, ls };
}
/* the loudest eighth of a second of a sound's notes (the noise on top is left out, so this is a floor), in dB */
function loud(kind) {
  const p = player({ k: { letter: 1, mention: 1 } }); p.sfx(kind, 0);
  const out = [], R = 4000, level = (pts, t) => { for (let i = 1; i < pts.length; i++) { const [t0, a] = pts[i - 1], [t1, b] = pts[i]; if (t >= t0 && t <= t1) return a * Math.pow(b / a, (t - t0) / (t1 - t0)); } return 0; };
  for (const o of p.made[0].nodes.filter(n => n.kind === 'osc')) {
    const master = o.to.to; assert.ok(master.to.dest, 'it reaches the speakers');
    for (let i = 0; i < R; i++) out[i] = (out[i] || 0) + Math.pow(level(o.to.gain.pts, i / R) * master.gain.value, 2) / (o.type === 'triangle' ? 3 : 2);
  }
  let best = 0; for (let i = 0, W = R / 8, e = 0; i < out.length; i++) { e += out[i]; if (i >= W) e -= out[i - W]; best = Math.max(best, e / W); }
  return 10 * Math.log10(best || 1e-12);
}

test('a beat can be heard: about as loud as the stamp, and the count-in not far under a chat mention', () => {
  assert.ok(loud('drum') > loud('stamp') - 4, `drum ${loud('drum').toFixed(1)} dB, stamp ${loud('stamp').toFixed(1)} dB`);
  assert.ok(loud('count') > loud('mention') - 6, `count ${loud('count').toFixed(1)} dB, mention ${loud('mention').toFixed(1)} dB`);
  assert.ok(loud('tick') < -60, 'the dice roll’s tick has no note in it: it is not a sound to keep time by');
});

test('the drills play no tick: a count-in and a drum on every beat', () => {
  assert.ok(!/g4Sfx\([^)]*'tick'/.test(DRILL), 'no drill sound is the dice roll’s tick');
  assert.match(DRILL, /g4Sfx\(sc\?'drum':'count'\)/, 'the beats to tap on are the drum, the three before them the count-in');
});

test('they have their own switch: Gambles off leaves them on, their own turns every drill sound off', () => {
  const heard = (prefs, kind, store) => { const p = player(prefs, store); p.g4Sfx(kind); return p.made.length > 0 && p.made[0].nodes.length > 0; };
  for (const k of ['drum', 'count', 'win', 'lose']) {
    assert.ok(heard({}, k), k + ' sounds for a player who never opened Settings');
    assert.ok(heard({ k: { stamp: 1, dice: 0, letter: 0, mention: 0 } }, k), k + ' sounds with Gambles off');
    assert.ok(!heard({ k: { games: 0 } }, k), k + ' is silent with the drills’ switch off');
    assert.ok(!heard({}, k, { 'edictum.sfx': '0' }), k + ' is silent with all sounds off');
  }
  const g = player({ k: { games: 0 } }); g.sfx('win'); assert.ok(g.made.length, 'a gamble still sounds with the drills off');
  const s = player({ k: { games: 0 } }); s.sndSave(); assert.equal(JSON.parse(s.ls['edictum.sfx.p']).k.games, 0, 'the choice is kept on this device');
});

test('the presses that open and start a drill wake the audio, unless the drills are silent', () => {
  assert.match(DRILL, /g4Wake\(\);g4DrillIntro\(d,ev,D\);d\.showModal\(\);/);
  assert.match(DRILL, /function g4DrillRun\(d,ev,D\)\{\n  g4DrillStop\(\);g4Wake\(\);/);
  const p = player(); p.g4Wake(); assert.equal(p.made.length, 1); assert.equal(p.made[0].woken, 1);
  const q = player({ k: { games: 0 } }); q.g4Wake(); assert.equal(q.made.length, 0);
});

test('a beat the audio is not ready for is left out, so none pile up and sound at once', () => {
  const p = player({}, {}, 0), c = (p.g4Wake(), p.made[0]), four = () => { for (let i = 0; i < 4; i++) p.g4Sfx(i < 3 ? 'count' : 'drum'); };
  assert.equal(c.state, 'running'); four(); assert.equal(c.nodes.length, 0, 'it says it runs, but its clock stands still');
  c.resume = () => Promise.resolve(); c.state = 'suspended'; c.currentTime = 3; four(); assert.equal(c.nodes.length, 0, 'nor while it is suspended');
  c.state = 'running'; p.g4Sfx('drum'); assert.ok(c.nodes.length > 0, 'and it is back with the next one');
});

test('Settings › Sound lists them, on until switched off, in three languages', () => {
  assert.match(html, /\['games','Skill drills in the Games','The drum that keeps the beat, and how your run went\.'\]/);
  assert.match(html, /x\('#sg-p-sound \[data-sgs="games"\]',true\)/, 'Reset to defaults puts them on');
  assert.match(html, /sd\('games','Skill drills in the Games'\)/, 'and the table of notices has the same switch');
  for (const w of ['Skill drills in the Games', 'The drum that keeps the beat, and how your run went.']) assert.equal(html.split('"' + w + '":"').length, 3, w + ' has its French and its Spanish');
});
